const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const deviceService = require('./deviceService');

const ANDROID_CHANNEL_ID = 'jsk_booking_alerts_v1';
const PERMANENT_INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/mismatched-credential',
]);
const TRANSIENT_ERROR_CODES = new Set([
  'messaging/internal-error',
  'messaging/server-unavailable',
  'messaging/unknown-error',
  'messaging/quota-exceeded',
]);

let firebaseAppInstance = null;
let firebaseInitAttempted = false;
let firebaseInitError = '';

function parseFirebaseCredential() {
  const rawJson = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed.private_key) {
        parsed.private_key = String(parsed.private_key).replace(/\\n/g, '\n');
      }
      return parsed;
    } catch (err) {
      firebaseInitError = `Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${err.message}`;
      return null;
    }
  }

  const servicePath = String(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '').trim();
  if (servicePath) {
    const resolved = path.isAbsolute(servicePath)
      ? servicePath
      : path.resolve(__dirname, '..', '..', servicePath);
    if (fs.existsSync(resolved)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
        if (parsed.private_key) {
          parsed.private_key = String(parsed.private_key).replace(/\\n/g, '\n');
        }
        return parsed;
      } catch (err) {
        firebaseInitError = `Invalid FIREBASE_SERVICE_ACCOUNT_PATH file: ${err.message}`;
        return null;
      }
    }
  }

  const projectId = String(process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = String(process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = String(process.env.FIREBASE_PRIVATE_KEY || '')
    .trim()
    .replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }

  return null;
}

let firebaseMessagingInstance = null;

function getFirebaseMessaging() {
  if (firebaseMessagingInstance) {
    return firebaseMessagingInstance;
  }
  if (firebaseInitAttempted) {
    return null;
  }
  firebaseInitAttempted = true;

  const serviceAccount = parseFirebaseCredential();
  if (!serviceAccount) {
    if (!firebaseInitError) {
      firebaseInitError = 'Firebase Admin credentials not configured in environment.';
    }
    console.warn(`[FCM] ${firebaseInitError}`);
    return null;
  }

  try {
    const adminApp = require('firebase-admin/app');
    const adminMessaging = require('firebase-admin/messaging');
    const existingApps = typeof adminApp.getApps === 'function' ? adminApp.getApps() : [];
    firebaseAppInstance = existingApps.length
      ? adminApp.getApp()
      : adminApp.initializeApp({
          credential: adminApp.cert(serviceAccount),
        });
    firebaseMessagingInstance =
      typeof adminMessaging.getMessaging === 'function'
        ? adminMessaging.getMessaging(firebaseAppInstance)
        : firebaseAppInstance.messaging();
    console.log(`[FCM] Firebase Admin initialized for project: ${serviceAccount.project_id}`);
    return firebaseMessagingInstance;
  } catch (err) {
    firebaseInitError = err.message || 'Failed to initialize Firebase Admin SDK';
    console.error(`[FCM] Initialization error: ${firebaseInitError}`);
    return null;
  }
}

function splitTimeRange(timeSlot) {
  const parts = String(timeSlot || '').split(/\s*[–-]\s*/);
  let startTime = (parts[0] || '').trim();
  const endTime = (parts[1] || '').trim();
  if (startTime && !/(AM|PM)$/i.test(startTime)) {
    const endMer = endTime.match(/(AM|PM)$/i);
    if (endMer) {
      startTime = `${startTime} ${endMer[1].toUpperCase()}`;
    }
  }
  return { startTime, endTime };
}

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function buildMulticastPayload(tokens, { title, body, data }) {
  return {
    tokens,
    notification: {
      title,
      body,
    },
    data: Object.fromEntries(
      Object.entries(data || {}).map(([k, v]) => [k, String(v ?? '')]),
    ),
    android: {
      priority: 'high',
      notification: {
        channelId: ANDROID_CHANNEL_ID,
        sound: 'badminton_alert',
        color: '#E7192D',
        icon: 'notification_icon',
        defaultVibrateTimings: true,
        visibility: 'public',
      },
    },
    apns: {
      headers: {
        'apns-priority': '10',
      },
      payload: {
        aps: {
          sound: 'badminton_alert.wav',
          badge: 1,
          'content-available': 1,
        },
      },
    },
  };
}

async function deactivateInvalidTokens(tokens) {
  if (!tokens.length) return;
  await pool.query(
    'UPDATE admin_device_tokens SET is_active = 0, updated_at = NOW() WHERE device_token IN (?)',
    [tokens],
  );
}

async function sendBatchWithRetry(messaging, tokens, payloadContent, attempt = 1) {
  const message = buildMulticastPayload(tokens, payloadContent);
  const res = await messaging.sendEachForMulticast(message);

  let successCount = res.successCount || 0;
  let failureCount = 0;
  const invalidTokens = [];
  const transientTokens = [];
  const errorMessages = [];

  (res.responses || []).forEach((item, idx) => {
    if (item.success) return;
    const code = item.error?.code || 'unknown';
    const msg = item.error?.message || code;
    if (PERMANENT_INVALID_TOKEN_CODES.has(code)) {
      invalidTokens.push(tokens[idx]);
      failureCount += 1;
      errorMessages.push(`${code}`);
    } else if (TRANSIENT_ERROR_CODES.has(code) && attempt < 3) {
      transientTokens.push(tokens[idx]);
    } else {
      failureCount += 1;
      errorMessages.push(`${code}: ${msg}`);
    }
  });

  if (invalidTokens.length) {
    await deactivateInvalidTokens(invalidTokens).catch(() => {});
  }

  if (transientTokens.length && attempt < 3) {
    await new Promise((resolve) => setTimeout(resolve, attempt * 600));
    const retryRes = await sendBatchWithRetry(messaging, transientTokens, payloadContent, attempt + 1);
    successCount += retryRes.successCount;
    failureCount += retryRes.failureCount;
    errorMessages.push(...retryRes.errorMessages);
  }

  return { successCount, failureCount, errorMessages };
}

async function sendBookingEventPush({
  eventKey,
  notificationType,
  bookingId,
  title,
  body,
  data,
}) {
  const uniqueEventKey = String(eventKey || `${notificationType}:${bookingId || Date.now()}`).slice(0, 120);

  // Idempotency lock: prevent duplicate push notifications for the same event
  try {
    await pool.query(
      `INSERT INTO push_notification_logs (event_key, notification_type, booking_id, status)
       VALUES (?, ?, ?, 'pending')`,
      [uniqueEventKey, notificationType, bookingId || null],
    );
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      return { skipped: true, duplicate: true, eventKey: uniqueEventKey };
    }
    throw err;
  }

  try {
    const devices = await deviceService.listEligibleAdminDevices();
    const uniqueTokens = [...new Set(devices.map((d) => d.device_token).filter(Boolean))];

    if (!uniqueTokens.length) {
      await pool.query(
        `UPDATE push_notification_logs
         SET status = 'skipped', targeted_count = 0, error_summary = ?
         WHERE event_key = ?`,
        ['No active logged-in admin devices registered.', uniqueEventKey],
      );
      return { skipped: true, targetedCount: 0 };
    }

    const messaging = getFirebaseMessaging();
    if (!messaging) {
      await pool.query(
        `UPDATE push_notification_logs
         SET status = 'skipped', targeted_count = ?, error_summary = ?
         WHERE event_key = ?`,
        [uniqueTokens.length, firebaseInitError || 'Firebase Admin unavailable', uniqueEventKey],
      );
      return { skipped: true, targetedCount: uniqueTokens.length, reason: firebaseInitError };
    }

    const batches = chunkArray(uniqueTokens, 500);
    let totalSuccess = 0;
    let totalFailure = 0;
    const errors = [];

    for (const batchTokens of batches) {
      const batchResult = await sendBatchWithRetry(messaging, batchTokens, {
        title,
        body,
        data,
      });
      totalSuccess += batchResult.successCount;
      totalFailure += batchResult.failureCount;
      errors.push(...batchResult.errorMessages);
    }

    const finalStatus =
      totalSuccess > 0 && totalFailure === 0
        ? 'sent'
        : totalSuccess > 0
          ? 'partial'
          : 'failed';

    await pool.query(
      `UPDATE push_notification_logs
       SET status = ?, targeted_count = ?, success_count = ?, failure_count = ?, error_summary = ?
       WHERE event_key = ?`,
      [
        finalStatus,
        uniqueTokens.length,
        totalSuccess,
        totalFailure,
        errors.length ? errors.slice(0, 10).join(' | ').slice(0, 900) : null,
        uniqueEventKey,
      ],
    );

    return {
      status: finalStatus,
      targetedCount: uniqueTokens.length,
      successCount: totalSuccess,
      failureCount: totalFailure,
    };
  } catch (err) {
    await pool.query(
      `UPDATE push_notification_logs SET status = 'failed', error_summary = ? WHERE event_key = ?`,
      [String(err.message || 'Push delivery error').slice(0, 900), uniqueEventKey],
    ).catch(() => {});
    return { status: 'failed', error: err.message };
  }
}

async function sendNewBookingPush({
  bookingId,
  customerId,
  customerName,
  bookingDate,
  startTime,
  endTime,
  amount,
}) {
  const cleanTimeRange = startTime && endTime ? `${startTime} - ${endTime}` : startTime || '';
  const body = [
    `Customer: ${customerName}`,
    `Date: ${bookingDate}`,
    `Time: ${cleanTimeRange}`,
    'Court: Jai Shivaray Kelivanam',
    `Fee: ₹${Number(amount || 0)}`,
  ].join('\n');

  return sendBookingEventPush({
    eventKey: `NEW_BOOKING:${bookingId}`,
    notificationType: 'NEW_BOOKING',
    bookingId,
    title: '🏸 New Booking Received!',
    body,
    data: {
      notification_type: 'NEW_BOOKING',
      booking_id: bookingId,
      customer_id: customerId || '',
      booking_date: bookingDate,
      start_time: startTime || '',
      end_time: endTime || '',
      route: 'BookingDetails',
    },
  });
}

module.exports = {
  ANDROID_CHANNEL_ID,
  splitTimeRange,
  sendBookingEventPush,
  sendNewBookingPush,
  getFirebaseMessaging,
};

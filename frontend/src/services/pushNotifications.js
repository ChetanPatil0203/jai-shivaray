import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api, getAuthToken } from './api';

export const ANDROID_BOOKING_CHANNEL_ID = 'jsk_booking_alerts_v1';
const DEVICE_ID_STORAGE_KEY = 'jsk_admin_device_id';
const PUSH_TOKEN_STORAGE_KEY = 'jsk_admin_push_token';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

function isRemoteJwt(token) {
  return Boolean(token && token !== 'local-offline-session-token');
}

export async function getOrCreateDeviceId() {
  if (Platform.OS === 'web') {
    return 'web-browser';
  }
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const generated = `jsk-${Platform.OS}-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `jsk-${Platform.OS}-device`;
  }
}

export async function ensureAndroidBookingChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_BOOKING_CHANNEL_ID, {
      name: 'New Booking Alerts',
      description: 'Instant push alerts with custom badminton sound when customers book court slots.',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'badminton_alert.wav',
      vibrationPattern: [0, 220, 120, 260],
      enableVibrate: true,
      lightColor: '#E7192D',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
  } catch (err) {
    console.warn('[Push] Failed to configure Android notification channel:', err?.message || err);
  }
}

export async function registerAuthenticatedDeviceForPush() {
  if (Platform.OS === 'web') {
    return { ok: false, skipped: true, reason: 'Web platform does not receive native FCM push.' };
  }
  const authToken = getAuthToken();
  if (!isRemoteJwt(authToken)) {
    return { ok: false, skipped: true, reason: 'No active remote admin session.' };
  }

  await ensureAndroidBookingChannel();

  if (!Device.isDevice) {
    return { ok: false, skipped: true, reason: 'Push notifications require a physical device.' };
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return { ok: false, permissionDenied: true, reason: 'Notification permission denied.' };
    }

    const tokenRes = await Notifications.getDevicePushTokenAsync();
    const deviceToken = String(tokenRes?.data || '').trim();
    if (!deviceToken) {
      return { ok: false, reason: 'Empty FCM/APNs device token returned.' };
    }

    const deviceId = await getOrCreateDeviceId();
    await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, deviceToken);

    const serverRes = await api.registerAdminDevice({
      deviceToken,
      devicePlatform: Platform.OS,
      deviceId,
    });
    return { ok: true, deviceToken, deviceId, serverRes };
  } catch (err) {
    console.warn('[Push] Device token registration skipped/failed:', err?.message || err);
    return { ok: false, reason: err?.message || 'Could not register FCM device token.' };
  }
}

export async function handlePushTokenRefresh(rawToken) {
  if (Platform.OS === 'web') return;
  const newToken = String(rawToken || '').trim();
  if (!newToken) return;

  const authToken = getAuthToken();
  if (!isRemoteJwt(authToken)) {
    return;
  }

  try {
    const oldToken = await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY);
    const deviceId = await getOrCreateDeviceId();
    await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, newToken);
    await api.refreshAdminDeviceToken({
      oldToken: oldToken || undefined,
      newToken,
      devicePlatform: Platform.OS,
      deviceId,
    });
  } catch (err) {
    console.warn('[Push] Token refresh sync warning:', err?.message || err);
  }
}

export async function unregisterDeviceOnLogout() {
  const authToken = getAuthToken();
  const deviceId = await getOrCreateDeviceId();
  let deviceToken = '';
  try {
    deviceToken = (await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY)) || '';
  } catch {
    deviceToken = '';
  }

  if (isRemoteJwt(authToken)) {
    try {
      await api.logoutAdminDevice({ deviceToken: deviceToken || undefined, deviceId });
    } catch {
      try {
        await api.logoutAdmin({ deviceToken: deviceToken || undefined, deviceId });
      } catch {
        // Offline or expired session still clears client auth token cleanly
      }
    }
  }

  try {
    await AsyncStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage cleanup errors
  }
}

export function extractNotificationPayload(input) {
  const content =
    input?.notification?.request?.content ||
    input?.request?.content ||
    input?.content ||
    {};
  const data = content?.data || {};
  return {
    notificationId:
      input?.notification?.request?.identifier ||
      input?.request?.identifier ||
      `${data.booking_id || ''}:${data.notification_type || ''}:${Date.now()}`,
    title: content?.title || '🏸 New Booking Received!',
    body: content?.body || '',
    notificationType: data.notification_type || 'NEW_BOOKING',
    bookingId: data.booking_id || null,
    customerId: data.customer_id || null,
    bookingDate: data.booking_date || '',
    startTime: data.start_time || '',
    endTime: data.end_time || '',
  };
}

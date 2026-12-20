import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { DEFAULT_ADMIN_PROFILE, DEFAULT_COURT_SETTINGS } from '../data/mockData';

const STATE_KEY = 'jsk_offline_state_v1';
const AUTH_KEY = 'jsk_offline_auth_v1';

export const LOCAL_OFFLINE_TOKEN = 'local-offline-session';

export function isRemoteToken(token) {
  return Boolean(token && token !== LOCAL_OFFLINE_TOKEN);
}

const DEFAULT_AUTH = {
  username: 'jskclub',
  phone: '9876510001',
  password: 'shivaray123',
  resetOtp: null,
};

const normalizeDigits = (val) => String(val || '').replace(/\D/g, '');

async function readJson(key, fallback) {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(key, value) {
  const serialized = JSON.stringify(value);
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, serialized);
    } catch {
      // ignore web quota issues
    }
    return;
  }
  try {
    await AsyncStorage.setItem(key, serialized);
  } catch {
    // ignore storage errors
  }
}

export async function loadOfflineState() {
  const stored = await readJson(STATE_KEY, null);
  return {
    bookings: Array.isArray(stored?.bookings) ? stored.bookings : [],
    customers: Array.isArray(stored?.customers) ? stored.customers : [],
    blockedByDate: stored?.blockedByDate && typeof stored.blockedByDate === 'object' ? stored.blockedByDate : {},
    notifications: Array.isArray(stored?.notifications) ? stored.notifications : [],
    activities: Array.isArray(stored?.activities) ? stored.activities : [],
    memberships: Array.isArray(stored?.memberships) ? stored.memberships : [],
    expenses: Array.isArray(stored?.expenses) ? stored.expenses : [],
    adminProfile: stored?.adminProfile || DEFAULT_ADMIN_PROFILE,
    courtSettings: stored?.courtSettings || DEFAULT_COURT_SETTINGS,
    notificationPrefs: stored?.notificationPrefs || {
      bookingAlerts: true,
      paymentAlerts: true,
      cancellationAlerts: true,
      dailyReport: false,
    },
    pendingSync: Boolean(stored?.pendingSync),
    lastSyncedAt: stored?.lastSyncedAt || null,
    serverUrl: stored?.serverUrl || '',
    deletedBlocks: Array.isArray(stored?.deletedBlocks) ? stored.deletedBlocks : [],
    deletedMembershipIds: Array.isArray(stored?.deletedMembershipIds) ? stored.deletedMembershipIds : [],
    deletedExpenseIds: Array.isArray(stored?.deletedExpenseIds) ? stored.deletedExpenseIds : [],
  };
}

export async function getOfflineCredentials() {
  const auth = await loadAuth();
  return { username: auth.username, phone: auth.phone, password: auth.password };
}

export async function saveOfflineState(state) {
  await writeJson(STATE_KEY, state);
}

async function loadAuth() {
  const stored = await readJson(AUTH_KEY, null);
  return {
    username: String(stored?.username || DEFAULT_AUTH.username).trim() || DEFAULT_AUTH.username,
    phone: normalizeDigits(stored?.phone || DEFAULT_AUTH.phone) || DEFAULT_AUTH.phone,
    password: stored?.password || DEFAULT_AUTH.password,
    resetOtp: stored?.resetOtp || null,
  };
}

function matchesAdminIdentifier(auth, identifier) {
  const clean = String(identifier || '').trim().toLowerCase();
  const digits = normalizeDigits(identifier);
  return (
    (clean && clean === String(auth.username || '').trim().toLowerCase()) ||
    (digits.length === 10 && digits === auth.phone)
  );
}

export async function verifyOfflineLogin(identifier, password) {
  const auth = await loadAuth();
  if (!matchesAdminIdentifier(auth, identifier)) {
    return { error: 'Invalid username or password.' };
  }
  if (String(password) !== String(auth.password)) {
    return { error: 'Invalid username or password.' };
  }
  return { ok: true, token: LOCAL_OFFLINE_TOKEN };
}

export async function requestOfflineOtp(identifier) {
  const auth = await loadAuth();
  if (!matchesAdminIdentifier(auth, identifier)) {
    return { error: 'This username or mobile number is not registered.' };
  }
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  await writeJson(AUTH_KEY, { ...auth, resetOtp: otp });
  return { ok: true, devOtp: otp };
}

export async function resetOfflinePassword(identifier, otp, newPassword) {
  const auth = await loadAuth();
  if (!matchesAdminIdentifier(auth, identifier)) {
    return { error: 'This username or mobile number is not registered.' };
  }
  if (!auth.resetOtp || String(otp).trim() !== String(auth.resetOtp)) {
    return { error: 'Invalid OTP. Please check the 4-digit code.' };
  }
  if (!newPassword || String(newPassword).length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }
  await writeJson(AUTH_KEY, {
    ...auth,
    password: String(newPassword),
    resetOtp: null,
  });
  return { ok: true };
}

export async function changeOfflinePassword(currentPassword, newPassword) {
  const auth = await loadAuth();
  if (String(currentPassword) !== String(auth.password)) {
    return { error: 'Current password is incorrect.' };
  }
  if (!newPassword || String(newPassword).length < 6) {
    return { error: 'New password must be at least 6 characters.' };
  }
  await writeJson(AUTH_KEY, {
    ...auth,
    password: String(newPassword),
    resetOtp: null,
  });
  return { ok: true };
}

export async function updateOfflineAdminPhone(phone) {
  const digits = normalizeDigits(phone);
  if (digits.length < 10) return;
  const auth = await loadAuth();
  await writeJson(AUTH_KEY, { ...auth, phone: digits });
}

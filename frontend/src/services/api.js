import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

const TOKEN_STORAGE_KEY = 'jsk_admin_token';

function extractHost(uri) {
  if (!uri || typeof uri !== 'string') return '';
  const cleaned = uri.replace(/^https?:\/\//, '');
  const hostPort = cleaned.split('/')[0];
  return hostPort.split(':')[0] || '';
}

function resolveApiBaseUrl() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return `http://${window.location.hostname}:5000/api`;
    }
    return 'http://localhost:5000/api';
  }
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }
  const hostUri =
    Constants?.expoConfig?.hostUri ||
    Constants?.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants?.manifest?.debuggerHost ||
    '';
  const expoHost = extractHost(hostUri);
  if (expoHost) {
    return `http://${expoHost}:5000/api`;
  }
  const scriptUrl = NativeModules?.SourceCode?.scriptURL || '';
  const scriptHost = extractHost(scriptUrl);
  if (scriptHost) {
    return `http://${scriptHost}:5000/api`;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
}

function normalizeServerUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  let url = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  url = url.replace(/\/+$/, '');
  if (!/^https:\/\//i.test(url) && !/:\d+($|\/)/.test(url)) {
    url = `${url}:5000`;
  }
  if (!url.endsWith('/api')) {
    url = `${url}/api`;
  }
  return url;
}

export const DEFAULT_API_BASE_URL = resolveApiBaseUrl();
let customApiBaseUrl = '';

export function setApiBaseUrlOverride(url) {
  customApiBaseUrl = normalizeServerUrl(url);
}

export function getApiBaseUrl() {
  return customApiBaseUrl || DEFAULT_API_BASE_URL;
}

export const API_BASE_URL = DEFAULT_API_BASE_URL;

let memoryToken = '';

export async function initAuthToken() {
  if (memoryToken) return memoryToken;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      memoryToken = localStorage.getItem(TOKEN_STORAGE_KEY) || '';
      return memoryToken;
    } catch {
      return '';
    }
  }
  try {
    const stored = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    memoryToken = stored || '';
    return memoryToken;
  } catch {
    return '';
  }
}

export function getAuthToken() {
  if (memoryToken) return memoryToken;
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }
  return '';
}

export function setAuthToken(token) {
  memoryToken = token || '';
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    try {
      if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
      else localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore web storage errors
    }
    return;
  }
  if (token) {
    AsyncStorage.setItem(TOKEN_STORAGE_KEY, token).catch(() => {});
  } else {
    AsyncStorage.removeItem(TOKEN_STORAGE_KEY).catch(() => {});
  }
}

async function request(path, { method = 'GET', body, auth = true, timeoutMs = 8000 } = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = getAuthToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller?.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const api = {
  health: () => request('/health', { auth: false, timeoutMs: 1800 }),
  sync: (payload) => request('/sync', { method: 'POST', body: payload, timeoutMs: 6000 }),
  login: (usernameOrPhone, password) =>
    request('/auth/login', {
      method: 'POST',
      body: { username: usernameOrPhone, phone: usernameOrPhone, password },
      auth: false,
    }),
  forgotPassword: (usernameOrPhone) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: { username: usernameOrPhone, phone: usernameOrPhone },
      auth: false,
    }),
  resetPassword: (usernameOrPhone, otp, newPassword) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: { username: usernameOrPhone, phone: usernameOrPhone, otp, newPassword },
      auth: false,
    }),
  bootstrap: () => request('/bootstrap'),
  createBookings: (payload) => request('/bookings', { method: 'POST', body: payload }),
  confirmBooking: (id) => request(`/bookings/${encodeURIComponent(id)}/confirm`, { method: 'PATCH' }),
  cancelBooking: (id) => request(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }),
  updateBookingAddons: (id, addons) =>
    request(`/bookings/${encodeURIComponent(id)}/addons`, { method: 'PATCH', body: { addons } }),
  updatePayment: (bookingId, payload) =>
    request(`/payments/${encodeURIComponent(bookingId)}`, { method: 'PATCH', body: payload }),
  blockSlot: (date, time, reason) =>
    request('/slots/block', { method: 'POST', body: { date, time, reason } }),
  unblockSlot: (date, time) =>
    request('/slots/block', { method: 'DELETE', body: { date, time } }),
  blockSlotsBulk: (date, times, reason) =>
    request('/slots/block-bulk', { method: 'POST', body: { date, times, reason } }),
  unblockSlotsBulk: (date, times) =>
    request('/slots/unblock-bulk', { method: 'POST', body: { date, times } }),
  markNotificationRead: (id) =>
    request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    request('/notifications/read-all', { method: 'PATCH' }),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    }),
  updateSettings: (payload) => request('/settings', { method: 'PUT', body: payload }),
  listMemberships: () => request('/memberships'),
  createMembership: (payload) => request('/memberships', { method: 'POST', body: payload }),
  renewMembership: (id, payload) =>
    request(`/memberships/${encodeURIComponent(id)}/renew`, { method: 'PATCH', body: payload }),
  updateMembershipStatus: (id, payload) =>
    request(`/memberships/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: payload }),
  deleteMembership: (id) => request(`/memberships/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listExpenses: () => request('/expenses'),
  createExpense: (payload) => request('/expenses', { method: 'POST', body: payload }),
  deleteExpense: (id) => request(`/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

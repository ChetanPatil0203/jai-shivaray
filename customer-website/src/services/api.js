const DEFAULT_CLOUD_API = 'https://jai-shivaray.onrender.com/api';

const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_CLOUD_API).replace(/\/+$/, '');
const CUSTOMER_TOKEN_KEY = 'jsk_customer_token';
const CUSTOMER_PHONE_KEY = 'jsk_customer_phone';

export function getApiBaseUrl() {
  return API_BASE;
}

export function getCustomerSession() {
  try {
    return {
      token: localStorage.getItem(CUSTOMER_TOKEN_KEY) || '',
      phone: localStorage.getItem(CUSTOMER_PHONE_KEY) || '',
    };
  } catch {
    return { token: '', phone: '' };
  }
}

export function setCustomerSession(token, phone) {
  try {
    if (token) {
      localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
      if (phone) localStorage.setItem(CUSTOMER_PHONE_KEY, phone);
    } else {
      localStorage.removeItem(CUSTOMER_TOKEN_KEY);
      localStorage.removeItem(CUSTOMER_PHONE_KEY);
    }
  } catch {
    // ignore storage limits
  }
}

async function request(path, { method = 'GET', body, token, timeoutMs = 45000 } = {}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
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
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Server is taking too long to respond. Please wait a moment and try again.');
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const publicApi = {
  getInfo: () => request('/public/info'),
  getSlots: (date) => request(`/public/slots?date=${encodeURIComponent(date)}`),
  createBooking: (payload) =>
    request('/public/bookings', {
      method: 'POST',
      body: payload,
    }),
  requestOtp: (phone) =>
    request('/public/my-bookings/request-otp', {
      method: 'POST',
      body: { phone },
    }),
  verifyOtp: (phone, otp, challengeToken) =>
    request('/public/my-bookings/verify-otp', {
      method: 'POST',
      body: { phone, otp, challengeToken },
    }),
  getMyBookings: (token) =>
    request('/public/my-bookings', {
      token,
    }),
  cancelMyBooking: (bookingId, token) =>
    request(`/public/my-bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'PATCH',
      token,
    }),
};

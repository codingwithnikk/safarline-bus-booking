const TOKEN_KEY = 'safarline_admin_token';

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getAdminToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const err = new Error(
      (data && typeof data === 'object' && data.error) || `Request failed (${res.status})`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

import { demoApi } from './demoStore.js';

const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';

const httpApi = {
  getPublicSettings: () => request('/api/public/settings'),
  getBuses: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/buses${suffix}`);
  },
  getBusDetail: (id) => request(`/api/buses/${encodeURIComponent(id)}`),
  createBooking: (payload) =>
    request('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  getBooking: (id) => request(`/api/bookings/${encodeURIComponent(id)}`),
  lookupBooking: (query) => request(`/api/bookings/lookup/${encodeURIComponent(query)}`),
  completeSandboxPayment: (payload) =>
    request('/api/payments/sandbox/complete', { method: 'POST', body: JSON.stringify(payload) }),

  // Admin
  adminLogin: (email, password) =>
    request('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  adminLogout: () => request('/api/admin/logout', { method: 'POST' }),
  adminSession: () => request('/api/admin/session'),
  adminMe: () => request('/api/admin/me'),
  adminOverview: () => request('/api/admin/overview'),
  adminCreateBus: (payload) =>
    request('/api/admin/buses', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateBus: (id, payload) =>
    request(`/api/admin/buses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminDeleteBus: (id) =>
    request(`/api/admin/buses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminBusManifest: (id) => request(`/api/admin/buses/${encodeURIComponent(id)}/manifest`),
  adminToggleBlockSeat: (id, seatId) =>
    request(`/api/admin/buses/${encodeURIComponent(id)}/toggle-block`, {
      method: 'POST',
      body: JSON.stringify({ seatId }),
    }),
  adminBookings: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'all') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/admin/bookings${suffix}`);
  },
  adminUpdateBookingStatus: (id, status) =>
    request(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  adminGetPaymentConfig: () => request('/api/admin/payment-config'),
  adminSavePaymentConfig: (payload) =>
    request('/api/admin/payment-config', { method: 'PUT', body: JSON.stringify(payload) }),
  adminTestWebhook: (bookingId, status = 'paid') =>
    request('/api/admin/payment-config/test-webhook', {
      method: 'POST',
      body: JSON.stringify({ bookingId, status }),
    }),
  adminSaveSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};

export const api = IS_DEMO ? demoApi : httpApi;

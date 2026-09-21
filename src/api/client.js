// One place for every call to the DogSkin API.
const BASE = (import.meta.env.VITE_API_URL || 'https://dogskin-api.vercel.app') + '/api';

let accessToken = localStorage.getItem('ds_access');
let refreshToken = localStorage.getItem('ds_refresh');
let onSessionExpired = null;

export function setOnSessionExpired(fn) { onSessionExpired = fn; }

export function setTokens(access, refresh) {
  accessToken = access; refreshToken = refresh;
  localStorage.setItem('ds_access', access);
  localStorage.setItem('ds_refresh', refresh);
}

export function clearTokens() {
  accessToken = null; refreshToken = null;
  localStorage.removeItem('ds_access');
  localStorage.removeItem('ds_refresh');
}

export const hasSession = () => !!refreshToken;

export class ApiError extends Error {
  constructor(message, code, details = []) {
    super(message); this.code = code; this.details = details;
  }
  // "Password needs a number" instead of the generic "Validation failed"
  get friendly() { return this.details.length ? this.details[0].message : this.message; }
}

let refreshing = null;

async function doRefresh() {
  if (!refreshToken) return false;
  try {
    const r = await fetch(BASE + '/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!r.ok) { clearTokens(); if (onSessionExpired) onSessionExpired(); return false; }
    const data = await r.json();
    setTokens(data.access_token, data.refresh_token);
    return true;
  } catch {
    return false; // offline: keep the session, a later call can retry
  }
}

function refresh() {
  if (!refreshing) refreshing = doRefresh().finally(() => { refreshing = null; });
  return refreshing;
}

async function request(path, options) {
  const { method = 'GET', body, query, retry = true } = options || {};
  const url = new URL(BASE + path, window.location.origin);
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  });

  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: 'Bearer ' + accessToken } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection. If the server was asleep, wait a minute and try again.', 'NETWORK');
  }

  if (res.status === 204) return {};
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = data.error || {};
    if (res.status === 401 && err.code === 'TOKEN_EXPIRED' && retry) {
      if (await refresh()) return request(path, { method, body, query, retry: false });
      if (onSessionExpired) onSessionExpired();
    }
    if (res.status === 401 && ['TOKEN_INVALID', 'UNAUTHORIZED', 'REFRESH_INVALID'].includes(err.code)) {
      if (onSessionExpired) onSessionExpired();
    }
    throw new ApiError(err.message || ('Request failed (' + res.status + ')'), err.code, err.details || []);
  }
  return data;
}

export const api = {
  get: (p, query) => request(p, { query }),
  post: (p, body) => request(p, { method: 'POST', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  del: (p, body) => request(p, { method: 'DELETE', body }),
};

// ---------- auth ----------
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  registerVet: (payload) => api.post('/auth/register-vet', payload),
  verifyEmail: (email, code) => api.post('/auth/verify-email', { email, code }),
  resendCode: (email, purpose = 'verify_email') => api.post('/auth/resend-code', { email, purpose }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (email, code, new_password) => api.post('/auth/reset-password', { email, code, new_password }),
  me: () => api.get('/auth/me'),
  updateMe: (payload) => api.patch('/auth/me', payload),
  changePassword: (current_password, new_password) => api.post('/auth/change-password', { current_password, new_password }),
  logout: () => api.post('/auth/logout', { refresh_token: refreshToken }),
};

// ---------- vet ----------
export const vetApi = {
  stats: () => api.get('/vet/stats'),
  queue: (filter, page = 1) => api.get('/vet/queue', { filter, page, limit: 50 }),
  scan: (id) => api.get('/vet/scans/' + id),
  claim: (id) => api.post('/vet/scans/' + id + '/claim'),
  release: (id) => api.post('/vet/scans/' + id + '/release'),
  review: (id, payload) => api.post('/vet/scans/' + id + '/review', payload),
  reviews: (page = 1) => api.get('/vet/reviews', { page, limit: 50 }),
  messages: (id) => api.get('/vet/scans/' + id + '/messages'),
  sendMessage: (id, body) => api.post('/vet/scans/' + id + '/messages', { body }),
  profile: () => api.get('/vet/profile'),
  updateProfile: (payload) => api.patch('/vet/profile', payload),
};

// ---------- admin ----------
export const adminApi = {
  stats: () => api.get('/admin/stats'),
  users: (query) => api.get('/admin/users', query),
  user: (id) => api.get('/admin/users/' + id),
  createUser: (payload) => api.post('/admin/users', payload),
  setStatus: (id, status, reason) => api.patch('/admin/users/' + id + '/status', { status, reason }),
  deleteUser: (id) => api.del('/admin/users/' + id),
  approveVet: (id) => api.post('/admin/vets/' + id + '/approve'),
  revokeVet: (id, reason) => api.post('/admin/vets/' + id + '/revoke', { reason }),
  diseases: () => api.get('/admin/diseases'),
  createDisease: (payload) => api.post('/admin/diseases', payload),
  updateDisease: (id, payload) => api.patch('/admin/diseases/' + id, payload),
  instructions: (query) => api.get('/admin/instructions', query),
  createInstruction: (payload) => api.post('/admin/instructions', payload),
  updateInstruction: (id, payload) => api.patch('/admin/instructions/' + id, payload),
  deleteInstruction: (id) => api.del('/admin/instructions/' + id),
  models: () => api.get('/admin/models'),
  createModel: (payload) => api.post('/admin/models', payload),
  activateModel: (id) => api.post('/admin/models/' + id + '/activate'),
  pages: () => api.get('/admin/pages'),
  savePage: (slug, payload) => api.put('/admin/pages/' + slug, payload),
  auditLogs: (page = 1) => api.get('/admin/audit-logs', { page, limit: 100 }),
};

// ---------- public ----------
export const publicApi = {
  diseases: () => api.get('/public/diseases'),
};

/** '/uploads/x.jpg' or a Cloudinary URL -> full address */
export const fileUrl = (p) => (!p ? null : p.startsWith('http') ? p : (import.meta.env.VITE_API_URL || 'https://dogskin-api.vercel.app') + p);

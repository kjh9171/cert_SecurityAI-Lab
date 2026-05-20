const API_BASE = '/api';

let token: string | null = localStorage.getItem('auth_token');

export function setAuthToken(newToken: string | null) {
  token = newToken;
  if (newToken) localStorage.setItem('auth_token', newToken);
  else localStorage.removeItem('auth_token');
}

export function getAuthToken() { return token; }

export async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 401) { setAuthToken(null); window.location.href = '/login'; throw new Error('Unauthorized'); }
  if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Request failed' })); throw new Error(err.error || 'Request failed'); }
  return res.json();
}

export const auth = {
  login: (email: string, password: string) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string, role?: string) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, role }) }),
  me: () => request('/auth/me'),
  signupRequest: (data: { name: string; email: string; password: string; organization_name?: string; phone?: string; reason?: string }) =>
    request('/auth/signup-request', { method: 'POST', body: JSON.stringify(data) }),
  recoveryRequest: (email: string, reason?: string) => request('/auth/recovery-request', { method: 'POST', body: JSON.stringify({ email, reason }) }),
};

export const assets = {
  list: () => request('/assets'),
  create: (data: any) => request('/assets', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: any) => request(`/assets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: string) => request(`/assets/${id}`, { method: 'DELETE' }),
};

export const audit = {
  start: (assetId: string) => request('/audit/start', { method: 'POST', body: JSON.stringify({ asset_id: assetId }) }),
  results: (assetId: string) => request(`/audit/results/${assetId}`),
  analyze: (data: { asset_name: string; asset_type: string; os: string }) =>
    request('/audit/analyze', { method: 'POST', body: JSON.stringify(data) }),
};

export const gap = {
  items: (year?: number) => request(`/gap/items${year ? `?year=${year}` : ''}`),
  update: (id: string, data: any) => request(`/gap/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  comparison: (start_year?: number, end_year?: number) =>
    request(`/gap/comparison?start_year=${start_year || new Date().getFullYear() - 1}&end_year=${end_year || new Date().getFullYear()}`),
};

export const operations = {
  save: (data: any) => request('/operations', { method: 'POST', body: JSON.stringify(data) }),
};

export const reports = {
  list: () => request('/reports'),
  vulnerabilities: (assetId: string) => request(`/reports/vulnerabilities/${assetId}`),
  gap: (year?: number) => request(`/reports/gap${year ? `?year=${year}` : ''}`),
  operations: (year?: number) => request(`/reports/operations${year ? `?year=${year}` : ''}`),
  comparison: (start_year?: number, end_year?: number) =>
    request(`/reports/comparison?start_year=${start_year || new Date().getFullYear() - 1}&end_year=${end_year || new Date().getFullYear()}`),
};

export const dashboard = {
  stats: () => request('/dashboard/stats'),
};

export const admin = {
  users: () => request('/admin/users'),
  updateUser: (id: string, data: any) => request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  signupRequests: () => request('/admin/signup-requests'),
  approveSignup: (id: string, status: string, rejection_reason?: string) =>
    request(`/admin/signup-requests/${id}`, { method: 'PATCH', body: JSON.stringify({ status, rejection_reason }) }),
  recoveryRequests: () => request('/admin/recovery-requests'),
  approveRecovery: (id: string, status: string, rejection_reason?: string) =>
    request(`/admin/recovery-requests/${id}`, { method: 'PATCH', body: JSON.stringify({ status, rejection_reason }) }),
  settings: () => request('/admin/settings'),
  updateSettings: (settings: { key: string; value: string }[]) =>
    request('/admin/settings', { method: 'PUT', body: JSON.stringify({ settings }) }),
  notices: () => request('/admin/notices'),
  createNotice: (data: any) => request('/admin/notices', { method: 'POST', body: JSON.stringify(data) }),
  deleteNotice: (id: string) => request(`/admin/notices/${id}`, { method: 'DELETE' }),
  payments: () => request('/admin/payments'),
  updatePayment: (id: string, status: string) => request(`/admin/payments/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  createPayment: (data: any) => request('/admin/payments', { method: 'POST', body: JSON.stringify(data) }),
};

export const payments = {
  createOrder: (plan_type: string) => request('/payments/create-order', { method: 'POST', body: JSON.stringify({ plan_type }) }),
  captureOrder: (order_id: string, plan_type: string) =>
    request('/payments/capture-order', { method: 'POST', body: JSON.stringify({ order_id, plan_type }) }),
};

export const inquiries = {
  list: () => request('/inquiries'),
  create: (data: { title: string; content: string; category?: string }) => request('/inquiries', { method: 'POST', body: JSON.stringify(data) }),
  answer: (id: string, answer: string, status: string) => request(`/inquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ answer, status }) }),
};

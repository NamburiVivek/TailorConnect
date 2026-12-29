import { firebaseAuth } from '../firebase/config';

const RAW_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, isFormData = false, headers = {} } = options;

  let authToken = token;
  if (!authToken && firebaseAuth?.currentUser) {
    authToken = await firebaseAuth.currentUser.getIdToken();
  }

  const finalHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: finalHeaders,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.code = payload?.code || 'REQUEST_FAILED';
    err.details = payload?.details || null;
    throw err;
  }

  return payload;
}

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('careernest_token');
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('careernest_token', token);
  } else {
    localStorage.removeItem('careernest_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (
      response.status === 401 &&
      !path.startsWith('/auth/login') &&
      !path.startsWith('/auth/register')
    ) {
      setToken(null);
      window.dispatchEvent(new Event('careernest:unauthorized'));
    }
    const fallback =
      response.status >= 500
        ? `Server error (${response.status}). Please ensure the backend server is running.`
        : `Request failed (${response.status})`;
    throw new Error(data.error || fallback);
  }
  return data;
}

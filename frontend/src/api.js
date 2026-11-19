const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080')
  .trim()
  .replace(/\/+$/, '');

/**
 * Shared API client.
 * Protected requests automatically receive the current session's Bearer token.
 * Public authentication requests explicitly pass auth: false.
 */
async function request(path, { auth = true, ...options } = {}) {
  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = sessionStorage.getItem('cc_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Cannot reach the API Gateway at ${API_BASE_URL}. Make sure the gateway and User Service are running.`,
    );
  }

  const rawBody = await response.text();
  let data = null;

  if (rawBody) {
    try {
      data = JSON.parse(rawBody);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      sessionStorage.removeItem('cc_token');
      window.dispatchEvent(new Event('cc:unauthorized'));
    }

    const message = data?.message || data?.error || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export function registerStudent(formData) {
  // The backend always assigns STUDENT to self-registered accounts.
  const { name, email, password, department, semester } = formData;

  return request('/api/auth/register', {
    auth: false,
    method: 'POST',
    body: JSON.stringify({ name, email, password, department, semester: Number(semester) }),
  });
}

export function loginStudent(credentials) {
  return request('/api/auth/login', {
    auth: false,
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function fetchMyProfile() {
  return request('/api/users/me', { method: 'GET' });
}

export function updateMyProfile(profileData) {
  return request('/api/users/me', {
    method: 'PUT',
    body: JSON.stringify(profileData),
  });
}

export { API_BASE_URL };

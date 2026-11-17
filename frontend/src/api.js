const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080')
  .trim()
  .replace(/\/+$/, '');

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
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
    const message = data?.message || data?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
}

export function registerStudent(formData) {
  // Do not send a role. The backend always creates self-registered accounts as STUDENT.
  const { name, email, password, department, semester } = formData;

  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, department, semester: Number(semester) }),
  });
}

export function loginStudent(credentials) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function fetchMyProfile(token) {
  return request('/api/users/me', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export { API_BASE_URL };

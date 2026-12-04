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
      `Cannot reach the API Gateway at ${API_BASE_URL}. Make sure the gateway and requested service are running.`,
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

export function fetchUsersForAdmin(q = '') {
  const query = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  return request(`/api/users${query}`, { method: 'GET' });
}

export function fetchApprovedClubs() {
  return request('/api/clubs', { auth: false, method: 'GET' });
}

export function fetchClub(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}`, { auth: false, method: 'GET' });
}

export function createClub(clubData) {
  return request('/api/clubs', {
    method: 'POST',
    body: JSON.stringify(clubData),
  });
}

export function fetchPendingClubs() {
  return request('/api/clubs/pending', { method: 'GET' });
}

export function fetchAllClubsForAdmin(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return request(`/api/clubs/admin${query}`, { method: 'GET' });
}

export function reviewClub(clubId, review) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/approval`, {
    method: 'PATCH',
    body: JSON.stringify(review),
  });
}

export function requestClubMembership(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/join`, {
    method: 'POST',
  });
}

export function fetchMyClubMemberships() {
  return request('/api/clubs/memberships/me', { method: 'GET' });
}

export function fetchClubMembershipRequests(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/membership-requests`, { method: 'GET' });
}

export function reviewClubMembership(clubId, membershipId, status) {
  return request(
    `/api/clubs/${encodeURIComponent(clubId)}/memberships/${encodeURIComponent(membershipId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
}

export function fetchClubMembers(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/members`, { method: 'GET' });
}

export function updateClub(clubId, clubData) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}`, {
    method: 'PUT',
    body: JSON.stringify(clubData),
  });
}

export function fetchOpenClubPositions(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/positions`, { method: 'GET' });
}

export function fetchEligibleOpenPositions() {
  return request('/api/position-applications/open', { method: 'GET' });
}

export function createClubPosition(clubId, position) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/positions`, {
    method: 'POST',
    body: JSON.stringify(position),
  });
}

export function reviewClubPosition(clubId, positionId, status) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/positions/${encodeURIComponent(positionId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function applyForClubPosition(clubId, positionId, statement) {
  return request(
    `/api/clubs/${encodeURIComponent(clubId)}/positions/${encodeURIComponent(positionId)}/applications`,
    {
      method: 'POST',
      body: JSON.stringify({ statement }),
    },
  );
}

export function fetchClubPositionApplications(clubId, positionId) {
  return request(
    `/api/clubs/${encodeURIComponent(clubId)}/positions/${encodeURIComponent(positionId)}/applications`,
    { method: 'GET' },
  );
}

export function reviewClubPositionApplication(clubId, positionId, applicationId, status) {
  return request(
    `/api/clubs/${encodeURIComponent(clubId)}/positions/${encodeURIComponent(positionId)}/applications/${encodeURIComponent(applicationId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
}

export function fetchMyPositionApplications() {
  return request('/api/position-applications/me', { method: 'GET' });
}

export function fetchEvents(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.category?.trim()) params.set('category', filters.category.trim());
  if (filters.clubId) params.set('clubId', filters.clubId);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  const query = params.toString();
  return request(`/api/events${query ? `?${query}` : ''}`, { auth: false, method: 'GET' });
}

export function fetchEvent(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}`, { method: 'GET' });
}

export function fetchAdminEvents(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return request(`/api/events/admin${query}`, { method: 'GET' });
}

export function fetchClubEvents(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/events`, { auth: false, method: 'GET' });
}

export function fetchManageClubEvents(clubId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/events/manage`, { method: 'GET' });
}

export function createClubEvent(clubId, event) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/events`, {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

export function updateClubEvent(clubId, eventId, event) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/events/${encodeURIComponent(eventId)}`, {
    method: 'PUT',
    body: JSON.stringify(event),
  });
}

export function submitClubEvent(clubId, eventId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/events/${encodeURIComponent(eventId)}/submit`, {
    method: 'POST',
  });
}

export function reviewEvent(eventId, status) {
  return request(`/api/events/${encodeURIComponent(eventId)}/approval`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function cancelClubEvent(clubId, eventId) {
  return request(`/api/clubs/${encodeURIComponent(clubId)}/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
  });
}

export function cancelEventById(eventId) {
  return request(`/api/events/${encodeURIComponent(eventId)}/cancel`, {
    method: 'PATCH',
  });
}

export function registerForEvent(eventId) {
  return request(`/api/registrations/events/${encodeURIComponent(eventId)}`, {
    method: 'POST',
  });
}

export function cancelEventRegistration(eventId) {
  return request(`/api/registrations/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
  });
}

export function fetchMyRegistrations() {
  return request('/api/registrations/me', { method: 'GET' });
}

export function fetchEventParticipants(eventId) {
  return request(`/api/registrations/events/${encodeURIComponent(eventId)}`, { method: 'GET' });
}

export { API_BASE_URL };

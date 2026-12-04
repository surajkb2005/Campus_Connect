import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  cancelEventById,
  cancelEventRegistration,
  fetchAdminEvents,
  fetchApprovedClubs,
  fetchEvent,
  fetchEventParticipants,
  fetchEvents,
  fetchMyRegistrations,
  registerForEvent,
  reviewEvent,
} from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

function EventsLayout({ Header, children }) {
  const { user } = useAuth();

  return (
    <main className="dashboard-shell">
      <Header role={user?.role || 'STUDENT'} />
      <section className="dashboard-content club-page-content">{children}</section>
    </main>
  );
}

function EventStatusBadge({ status }) {
  return <span className={`club-status club-status-${String(status || '').toLowerCase()}`}>{status}</span>;
}

function formatSeats(event) {
  const capacity = Number(event?.capacity || 0);
  const registered = Number(event?.registeredCount || 0);
  const remaining = Math.max(0, capacity - registered);
  return `${registered}/${capacity} registered (${remaining} left)`;
}

export function ClubEventsPage({ Header }) {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [filters, setFilters] = useState({ q: '', category: '', clubId: '', date: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async (activeFilters) => {
    setError('');
    setLoading(true);
    try {
      const apiFilters = {
        q: activeFilters.q,
        category: activeFilters.category,
        clubId: activeFilters.clubId,
      };
      if (activeFilters.date) {
        const dayStart = new Date(`${activeFilters.date}T00:00:00`);
        const dayEnd = new Date(`${activeFilters.date}T23:59:59.999`);
        apiFilters.from = dayStart.toISOString();
        apiFilters.to = dayEnd.toISOString();
      }
      const [eventResults, clubResults, myRegs] = await Promise.all([
        fetchEvents(apiFilters),
        fetchApprovedClubs(),
        isStudent ? fetchMyRegistrations().catch(() => []) : Promise.resolve([]),
      ]);
      setEvents(eventResults);
      setClubs(clubResults);
      setRegistrations(myRegs);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load club events.');
    } finally {
      setLoading(false);
    }
  }, [isStudent]);

  useEffect(() => {
    loadData(filters);
  }, [loadData]);

  const clubNames = useMemo(
    () => new Map(clubs.map((club) => [club.id, club.name])),
    [clubs],
  );

  const registeredEventIds = useMemo(
    () => new Set(registrations.filter((reg) => reg.status === 'CONFIRMED').map((reg) => reg.eventId)),
    [registrations],
  );

  const categories = useMemo(() => {
    const set = new Set(events.map((event) => event.category).filter(Boolean));
    return Array.from(set).sort();
  }, [events]);

  function handleFilterSubmit(event) {
    event.preventDefault();
    loadData(filters);
  }

  function handleReset() {
    const empty = { q: '', category: '', clubId: '', date: '' };
    setFilters(empty);
    loadData(empty);
  }

  return (
    <EventsLayout Header={Header}>
      <div className="club-page-heading">
        <div>
          <p className="page-date">Campus happenings</p>
          <h1>Club events</h1>
          <p className="dashboard-lead">
            Discover approved events across campus clubs and reserve your seat.
          </p>
        </div>
        <div className="club-heading-actions">
          {isStudent && (
            <Link className="club-secondary-link" to="/my-registrations">
              My registrations
            </Link>
          )}
          <Link className="club-primary-link" to="/clubs">
            Explore clubs <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>

      <form className="club-panel event-filter-bar" onSubmit={handleFilterSubmit}>
        <label className="club-form-field">
          Search
          <input
            type="search"
            value={filters.q}
            onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))}
            placeholder="Title, description, or venue"
          />
        </label>
        <label className="club-form-field">
          Category
          <input
            type="text"
            list="event-category-options"
            value={filters.category}
            onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
            placeholder="All categories"
          />
          <datalist id="event-category-options">
            {categories.map((cat) => <option key={cat} value={cat} />)}
          </datalist>
        </label>
        <label className="club-form-field">
          Club
          <select
            value={filters.clubId}
            onChange={(event) => setFilters((current) => ({ ...current, clubId: event.target.value }))}
          >
            <option value="">All clubs</option>
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>{club.name}</option>
            ))}
          </select>
        </label>
        <label className="club-form-field">
          Date
          <input
            type="date"
            value={filters.date}
            onChange={(event) => setFilters((current) => ({ ...current, date: event.target.value }))}
          />
        </label>
        <div className="event-filter-actions">
          <button className="club-button club-button-primary" type="submit">Apply</button>
          <button className="club-button" type="button" onClick={handleReset}>Reset</button>
        </div>
      </form>

      {error && <div className="club-message" role="alert">{error}</div>}
      {loading ? (
        <div className="club-empty-state" role="status">Loading events...</div>
      ) : events.length ? (
        <div className="club-event-grid">
          {events.map((event) => {
            const isRegistered = registeredEventIds.has(event.id);
            const isFull = event.registeredCount >= event.capacity;
            return (
              <article className="club-panel club-event-card" key={event.id}>
                <div className="club-card-topline">
                  <span className="club-category">
                    {clubNames.get(event.clubId) || 'Campus club'} · {event.category}
                  </span>
                  {isRegistered ? (
                    <EventStatusBadge status="CONFIRMED" />
                  ) : isFull ? (
                    <EventStatusBadge status="FULL" />
                  ) : null}
                </div>
                <h2>{event.title}</h2>
                <p>{event.description}</p>
                <div className="club-feed-meta">
                  <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                  <span>{event.location}</span>
                </div>
                <div className="club-feed-meta">
                  <span>{formatSeats(event)}</span>
                  <span>Reg. closes {new Date(event.registrationDeadline).toLocaleString()}</span>
                </div>
                <div className="event-card-footer">
                  <Link className="club-card-link" to={`/events/${event.id}`}>
                    View details &amp; register →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="club-empty-state">
          No upcoming published events match your filters.
        </div>
      )}
    </EventsLayout>
  );
}

export function EventDetailsPage({ Header }) {
  const { eventId } = useParams();
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isAdmin = user?.role === 'ADMIN';

  const [event, setEvent] = useState(null);
  const [club, setClub] = useState(null);
  const [myRegistration, setMyRegistration] = useState(null);
  const [participants, setParticipants] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDetails = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [eventResult, clubs] = await Promise.all([
        fetchEvent(eventId),
        fetchApprovedClubs().catch(() => []),
      ]);
      setEvent(eventResult);
      setClub(clubs.find((item) => item.id === eventResult.clubId) || null);

      const [myRegs, participantList] = await Promise.all([
        isStudent ? fetchMyRegistrations().catch(() => []) : Promise.resolve([]),
        user ? fetchEventParticipants(eventId).catch(() => null) : Promise.resolve(null),
      ]);
      const match = myRegs.find((item) => item.eventId === eventId) || null;
      setMyRegistration(match);
      setParticipants(Array.isArray(participantList) ? participantList : null);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load this event.');
    } finally {
      setLoading(false);
    }
  }, [eventId, isStudent]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  async function handleRegister() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await registerForEvent(eventId);
      setMyRegistration(saved);
      if (saved.event) setEvent(saved.event);
      else await loadDetails();
      setNotice('Your seat is confirmed for this event.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to register for this event.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelRegistration() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const cancelled = await cancelEventRegistration(eventId);
      setMyRegistration(cancelled);
      if (cancelled.event) setEvent(cancelled.event);
      else await loadDetails();
      setNotice('Your registration has been cancelled and your seat was released.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel your registration.');
    } finally {
      setBusy(false);
    }
  }

  const now = Date.now();
  const isConfirmed = myRegistration?.status === 'CONFIRMED';
  const deadlinePassed = event ? new Date(event.registrationDeadline).getTime() <= now : false;
  const eventStarted = event ? new Date(event.startsAt).getTime() <= now : false;
  const isFull = event ? event.registeredCount >= event.capacity : false;
  const canRegister = isStudent
    && event?.status === 'PUBLISHED'
    && !isConfirmed
    && !deadlinePassed
    && !eventStarted
    && !isFull;

  return (
    <EventsLayout Header={Header}>
      <Link className="club-back-link" to="/events">← Back to events</Link>
      {loading ? (
        <div className="club-empty-state" role="status">Loading event details...</div>
      ) : event ? (
        <>
          {notice && <div className="club-message club-message-success" role="status">{notice}</div>}
          {error && <div className="club-message" role="alert">{error}</div>}

          <section className="club-panel event-detail-hero">
            <div className="club-card-topline">
              <span className="club-category">
                {club ? <Link to={`/clubs/${club.id}`}>{club.name}</Link> : 'Campus club'} · {event.category}
              </span>
              <EventStatusBadge status={event.status} />
            </div>
            <h1>{event.title}</h1>
            <p className="event-detail-description">{event.description}</p>

            <dl className="event-meta-grid">
              <div><dt>Venue</dt><dd>{event.location}</dd></div>
              <div><dt>Starts</dt><dd>{new Date(event.startsAt).toLocaleString()}</dd></div>
              <div><dt>Ends</dt><dd>{new Date(event.endsAt).toLocaleString()}</dd></div>
              <div><dt>Registration deadline</dt><dd>{new Date(event.registrationDeadline).toLocaleString()}</dd></div>
              <div><dt>Capacity</dt><dd>{formatSeats(event)}</dd></div>
              <div><dt>Status</dt><dd>{event.status}</dd></div>
            </dl>

            {!user && event.status === 'PUBLISHED' && (
              <div className="event-detail-actions">
                <Link className="club-primary-link" to="/login">Sign in to register for this event</Link>
              </div>
            )}

            {isStudent && (
              <div className="event-detail-actions">
                {isConfirmed ? (
                  <>
                    <EventStatusBadge status="CONFIRMED" />
                    <button
                      className="club-button club-button-danger"
                      type="button"
                      onClick={handleCancelRegistration}
                      disabled={busy || eventStarted}
                    >
                      {busy ? 'Cancelling...' : eventStarted ? 'Event already started' : 'Cancel registration'}
                    </button>
                  </>
                ) : (
                  <button
                    className="club-button club-button-primary"
                    type="button"
                    onClick={handleRegister}
                    disabled={busy || !canRegister}
                  >
                    {busy
                      ? 'Reserving seat...'
                      : event.status !== 'PUBLISHED'
                        ? `Event is ${event.status.toLowerCase()}`
                        : eventStarted
                          ? 'Event already started'
                          : deadlinePassed
                            ? 'Registration closed'
                            : isFull
                              ? 'Event is full'
                              : 'Register for event'}
                  </button>
                )}
              </div>
            )}
          </section>

          {(participants !== null || isAdmin) && (
            <section className="club-panel event-participants-panel">
              <div className="club-panel-heading">
                <h2>Registered participants</h2>
                <span>{participants ? `${participants.length} confirmed` : '0 confirmed'}</span>
              </div>
              {participants?.length ? (
                <div className="participant-table-wrap">
                  <table className="participant-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Semester</th>
                        <th>Registered at</th>
                      </tr>
                    </thead>
                    <tbody>
                      {participants.map((participant) => (
                        <tr key={participant.registrationId}>
                          <td>{participant.name || participant.userId}</td>
                          <td>{participant.email || '—'}</td>
                          <td>{participant.department || '—'}</td>
                          <td>{participant.semester ?? '—'}</td>
                          <td>{new Date(participant.registeredAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="club-inline-empty">No confirmed participants yet.</div>
              )}
            </section>
          )}
        </>
      ) : (
        <div className="club-empty-state" role="alert">{error || 'Event not found.'}</div>
      )}
    </EventsLayout>
  );
}

export function MyRegistrationsPage({ Header }) {
  const [registrations, setRegistrations] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyEventId, setBusyEventId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadRegistrations() {
    setError('');
    try {
      const [regs, clubList] = await Promise.all([
        fetchMyRegistrations(),
        fetchApprovedClubs().catch(() => []),
      ]);
      setRegistrations(regs);
      setClubs(clubList);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your registrations.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRegistrations();
  }, []);

  const clubNames = useMemo(
    () => new Map(clubs.map((club) => [club.id, club.name])),
    [clubs],
  );

  async function handleCancel(registration) {
    setBusyEventId(registration.eventId);
    setError('');
    setNotice('');
    try {
      const updated = await cancelEventRegistration(registration.eventId);
      setRegistrations((current) => current.map((item) => (
        item.eventId === updated.eventId ? updated : item
      )));
      setNotice('Registration cancelled and seat released.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel registration.');
    } finally {
      setBusyEventId('');
    }
  }

  const active = registrations.filter((reg) => reg.status === 'CONFIRMED');
  const cancelled = registrations.filter((reg) => reg.status === 'CANCELLED');

  return (
    <EventsLayout Header={Header}>
      <div className="club-page-heading">
        <div>
          <p className="page-date">Participation</p>
          <h1>My registrations</h1>
          <p className="dashboard-lead">Track your confirmed seats and past event registrations.</p>
        </div>
        <Link className="club-primary-link" to="/events">
          Browse events <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {notice && <div className="club-message club-message-success" role="status">{notice}</div>}
      {error && <div className="club-message" role="alert">{error}</div>}

      {loading ? (
        <div className="club-empty-state" role="status">Loading your registrations...</div>
      ) : registrations.length ? (
        <>
          <section className="club-panel">
            <div className="club-panel-heading">
              <h2>Confirmed seats</h2>
              <span>{active.length}</span>
            </div>
            {active.length ? (
              <div className="club-feed-list">
                {active.map((reg) => {
                  const event = reg.event;
                  const started = event ? new Date(event.startsAt).getTime() <= Date.now() : false;
                  return (
                    <article className="club-feed-card" key={reg.id}>
                      <div className="club-panel-heading">
                        <div>
                          <span className="club-category">
                            {event ? `${clubNames.get(event.clubId) || 'Campus club'} · ${event.category}` : 'Event'}
                          </span>
                          <h3>
                            <Link to={`/events/${reg.eventId}`}>
                              {event?.title || `Event ${reg.eventId}`}
                            </Link>
                          </h3>
                        </div>
                        <EventStatusBadge status={reg.status} />
                      </div>
                      {event && (
                        <div className="club-feed-meta">
                          <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                          <span>{event.location}</span>
                          <span>{formatSeats(event)}</span>
                        </div>
                      )}
                      <div className="event-card-footer">
                        <Link className="club-card-link" to={`/events/${reg.eventId}`}>View event →</Link>
                        {!started && (
                          <button
                            className="club-button club-button-danger"
                            type="button"
                            onClick={() => handleCancel(reg)}
                            disabled={busyEventId === reg.eventId}
                          >
                            {busyEventId === reg.eventId ? 'Cancelling...' : 'Cancel registration'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="club-inline-empty">No confirmed registrations right now.</div>
            )}
          </section>

          {cancelled.length > 0 && (
            <section className="club-panel club-public-feed">
              <div className="club-panel-heading">
                <h2>Cancelled registrations</h2>
                <span>{cancelled.length}</span>
              </div>
              <div className="club-feed-list">
                {cancelled.map((reg) => (
                  <article className="club-feed-card" key={reg.id}>
                    <div className="club-panel-heading">
                      <h3>
                        <Link to={`/events/${reg.eventId}`}>
                          {reg.event?.title || `Event ${reg.eventId}`}
                        </Link>
                      </h3>
                      <EventStatusBadge status={reg.status} />
                    </div>
                    <small>
                      Cancelled {reg.cancelledAt ? new Date(reg.cancelledAt).toLocaleString() : '—'}
                    </small>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="club-empty-state">
          You have not registered for any events yet. <Link to="/events">Browse upcoming events</Link>.
        </div>
      )}
    </EventsLayout>
  );
}

export function AdminEventsPage({ Header }) {
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminEvents(), fetchApprovedClubs()])
      .then(([eventResults, clubResults]) => {
        if (!active) return;
        setEvents(eventResults);
        setClubs(clubResults);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const clubNames = useMemo(
    () => new Map(clubs.map((club) => [club.id, club.name])),
    [clubs],
  );

  async function handleReview(event, status) {
    setBusyId(event.id);
    setError('');
    setNotice('');
    try {
      const updated = await reviewEvent(event.id, status);
      setEvents((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(`${event.title} was ${status === 'PUBLISHED' ? 'approved and published' : 'rejected'}.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to review this event.');
    } finally {
      setBusyId('');
    }
  }

  async function handleAdminCancel(event) {
    setBusyId(event.id);
    setError('');
    setNotice('');
    try {
      const updated = await cancelEventById(event.id);
      setEvents((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(`${event.title} was cancelled.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel this event.');
    } finally {
      setBusyId('');
    }
  }

  const pendingEvents = events.filter((event) => event.status === 'PENDING');
  const filteredEvents = statusFilter === 'ALL'
    ? events
    : events.filter((event) => event.status === statusFilter);

  return (
    <EventsLayout Header={Header}>
      <div className="club-page-heading">
        <div>
          <p className="page-date">Administration</p>
          <h1>Event approvals &amp; tracker</h1>
          <p className="dashboard-lead">
            Review coordinator event submissions and monitor all campus events.
          </p>
        </div>
        <Link className="club-primary-link" to="/admin/dashboard">
          Admin dashboard <span aria-hidden="true">↗</span>
        </Link>
      </div>

      {notice && <div className="club-message club-message-success" role="status">{notice}</div>}
      {error && <div className="club-message" role="alert">{error}</div>}

      {loading ? (
        <div className="club-empty-state" role="status">Loading events...</div>
      ) : (
        <>
          <section className="club-panel">
            <div className="club-panel-heading">
              <h2>Pending event approvals</h2>
              <span>{pendingEvents.length} awaiting review</span>
            </div>
            {pendingEvents.length ? (
              <div className="club-feed-list">
                {pendingEvents.map((event) => (
                  <article className="club-feed-card" key={event.id}>
                    <div className="club-panel-heading">
                      <div>
                        <span className="club-category">
                          {clubNames.get(event.clubId) || 'Campus club'} · {event.category}
                        </span>
                        <h3>{event.title}</h3>
                      </div>
                      <EventStatusBadge status={event.status} />
                    </div>
                    <p>{event.description}</p>
                    <div className="club-feed-meta">
                      <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                      <span>{event.location}</span>
                      <span>Capacity: {event.capacity}</span>
                    </div>
                    <div className="event-card-footer">
                      <Link className="club-secondary-link" to={`/events/${event.id}`}>Inspect details ↗</Link>
                      <div className="club-review-actions">
                        <button
                          className="club-button club-button-danger"
                          type="button"
                          onClick={() => handleReview(event, 'REJECTED')}
                          disabled={busyId === event.id}
                        >
                          Reject
                        </button>
                        <button
                          className="club-button club-button-primary"
                          type="button"
                          onClick={() => handleReview(event, 'PUBLISHED')}
                          disabled={busyId === event.id}
                        >
                          Approve &amp; publish
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="club-inline-empty">No events are waiting for approval.</div>
            )}
          </section>

          <section className="club-panel club-public-feed">
            <div className="club-panel-heading">
              <h2>All events</h2>
              <span>{filteredEvents.length} shown</span>
            </div>
            <div className="event-status-tabs">
              {['ALL', 'PENDING', 'PUBLISHED', 'DRAFT', 'REJECTED', 'CANCELLED', 'COMPLETED'].map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`club-button ${statusFilter === status ? 'club-button-primary' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'ALL' ? 'All' : status}
                </button>
              ))}
            </div>
            {filteredEvents.length ? (
              <div className="club-event-grid">
                {filteredEvents.map((event) => (
                  <article className="club-feed-card" key={event.id}>
                    <div className="club-card-topline">
                      <span className="club-category">
                        {clubNames.get(event.clubId) || 'Campus club'} · {event.category}
                      </span>
                      <EventStatusBadge status={event.status} />
                    </div>
                    <h3>{event.title}</h3>
                    <p>{event.description}</p>
                    <div className="club-feed-meta">
                      <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                      <span>{event.location}</span>
                      <span>{formatSeats(event)}</span>
                    </div>
                    <div className="event-card-footer">
                      <Link className="club-secondary-link" to={`/events/${event.id}`}>View details &amp; participants ↗</Link>
                      {event.status !== 'CANCELLED' && event.status !== 'COMPLETED' && (
                        <button
                          className="club-button club-button-danger"
                          type="button"
                          onClick={() => handleAdminCancel(event)}
                          disabled={busyId === event.id}
                        >
                          {busyId === event.id ? 'Cancelling...' : 'Cancel event'}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="club-inline-empty">No events match this status filter.</div>
            )}
          </section>
        </>
      )}
    </EventsLayout>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAdminEvents, fetchApprovedClubs, fetchEvents } from '../api.js';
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

function EventListPage({ Header, admin = false }) {
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      admin ? fetchAdminEvents() : fetchEvents(),
      fetchApprovedClubs(),
    ])
      .then(([eventResults, clubResults]) => {
        if (!active) return;
        setEvents(eventResults);
        setClubs(clubResults);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load club events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [admin]);

  const clubNames = useMemo(
    () => new Map(clubs.map((club) => [club.id, club.name])),
    [clubs],
  );

  return (
    <EventsLayout Header={Header}>
      <div className="club-page-heading">
        <div>
          <p className="page-date">{admin ? 'Administration' : 'Campus happenings'}</p>
          <h1>{admin ? <>Event tracker</> : <>Club events</>}</h1>
          <p className="dashboard-lead">
            {admin
              ? 'Track published and cancelled events across approved clubs.'
              : 'See upcoming events posted by approved club coordinators.'}
          </p>
        </div>
        <Link className="club-primary-link" to={admin ? '/admin/dashboard' : '/clubs'}>
          {admin ? 'Admin dashboard' : 'Explore clubs'} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      {error && <div className="club-message" role="alert">{error}</div>}
      {loading ? (
        <div className="club-empty-state" role="status">Loading events...</div>
      ) : events.length ? (
        <div className="club-event-grid">
          {events.map((event) => (
            <article className="club-panel club-event-card" key={event.id}>
              <div className="club-card-topline">
                <span className="club-category">{clubNames.get(event.clubId) || 'Campus club'}</span>
                {admin && <span className={`club-status club-status-${event.status.toLowerCase()}`}>{event.status}</span>}
              </div>
              <h2>{event.title}</h2>
              <p>{event.description}</p>
              <div className="club-feed-meta">
                <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                <span>{event.location}</span>
              </div>
              {admin && <small className="club-event-id">Club ID: {event.clubId}</small>}
            </article>
          ))}
        </div>
      ) : (
        <div className="club-empty-state">
          {admin ? 'No events have been posted yet.' : 'No upcoming events yet. Check back soon.'}
        </div>
      )}
    </EventsLayout>
  );
}

export function ClubEventsPage({ Header }) {
  return <EventListPage Header={Header} />;
}

export function AdminEventsPage({ Header }) {
  return <EventListPage Header={Header} admin />;
}

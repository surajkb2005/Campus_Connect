import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  fetchApprovedClubs,
  fetchClub,
  fetchClubMembers,
  fetchClubMembershipRequests,
  fetchClubPositionApplications,
  fetchClubEvents,
  fetchMyPositionApplications,
  fetchMyClubMemberships,
  fetchOpenClubPositions,
  fetchPendingClubs,
  createClubEvent,
  createClubPosition,
  cancelClubEvent,
  applyForClubPosition,
  requestClubMembership,
  reviewClub,
  reviewClubMembership,
  reviewClubPosition,
  reviewClubPositionApplication,
  updateClubEvent,
  updateClub,
  createClub,
} from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

function PageLayout({ Header, children }) {
  const { user } = useAuth();

  return (
    <main className="dashboard-shell">
      <Header role={user?.role || 'STUDENT'} />
      <section className="dashboard-content club-page-content">{children}</section>
    </main>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="club-page-heading">
      <div>
        <p className="page-date">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="dashboard-lead">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function Message({ type = 'error', children }) {
  if (!children) return null;
  return <div className={`club-message club-message-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}

function LoadingMessage() {
  return <div className="club-empty-state" role="status">Loading clubs...</div>;
}

function StatusBadge({ status }) {
  return <span className={`club-status club-status-${(status || '').toLowerCase()}`}>{status}</span>;
}

function ClubCard({ club, membership, showJoin = true }) {
  return (
    <article className="club-card">
      <div className="club-card-topline">
        <span className="club-category">{club.category}</span>
        {membership && <StatusBadge status={membership.status} />}
      </div>
      <h2><Link to={`/clubs/${club.id}`}>{club.name}</Link></h2>
      <p>{club.description}</p>
      <div className="club-card-footer">
        {membership ? (
          <span className="club-membership-note">
            {membership.clubRole === 'COORDINATOR' ? 'Club coordinator' : 'Membership'}
            {' · '}
            {membership.status.toLowerCase()}
          </span>
        ) : showJoin ? (
          <Link className="club-text-link" to={`/clubs/${club.id}`}>View club <span aria-hidden="true">↗</span></Link>
        ) : null}
        {membership?.clubRole === 'COORDINATOR' && membership.clubStatus === 'APPROVED' && (
          <Link className="club-text-link" to={`/clubs/${club.id}/manage`}>Manage club <span aria-hidden="true">↗</span></Link>
        )}
      </div>
    </article>
  );
}

export function ExploreClubsPage({ Header }) {
  const [clubs, setClubs] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchApprovedClubs(), fetchMyClubMemberships()])
      .then(([clubResults, membershipResults]) => {
        if (!active) return;
        setClubs(clubResults);
        setMemberships(membershipResults);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load clubs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const membershipByClub = useMemo(
    () => new Map(memberships.map((membership) => [membership.clubId, membership])),
    [memberships],
  );
  const filteredClubs = clubs.filter((club) => (
    `${club.name} ${club.category} ${club.description}`.toLowerCase().includes(search.trim().toLowerCase())
  ));

  return (
    <PageLayout Header={Header}>
      <PageHeading
        eyebrow="Find your community"
        title={<>Explore clubs</>}
        description="Discover approved campus communities and see your membership status."
        action={(
          <div className="club-heading-actions">
            <Link className="club-secondary-link" to="/clubs/new">Submit a club</Link>
            <Link className="club-primary-link" to="/my-clubs">My clubs <span aria-hidden="true">↗</span></Link>
          </div>
        )}
      />
      <label className="club-search">
        <span aria-hidden="true">⌕</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by club name, category, or interest"
          aria-label="Search clubs"
        />
      </label>
      <Message>{error}</Message>
      {loading ? <LoadingMessage /> : filteredClubs.length ? (
        <div className="club-grid">
          {filteredClubs.map((club) => (
            <ClubCard key={club.id} club={club} membership={membershipByClub.get(club.id)} />
          ))}
        </div>
      ) : (
        <div className="club-empty-state">
          {clubs.length ? 'No clubs match your search.' : 'No approved clubs yet. Check back soon.'}
        </div>
      )}
    </PageLayout>
  );
}

export function CreateClubPage({ Header }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', description: '', category: '', contactEmail: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await createClub({
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        contactEmail: form.contactEmail.trim() || null,
      });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit the club request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageLayout Header={Header}>
      <Link className="club-back-link" to="/clubs">← Back to clubs</Link>
      <PageHeading
        eyebrow="Grow campus life"
        title={<>Start a club</>}
        description="Submit your club for administrator review. It will appear in Explore Clubs after approval."
      />
      {submitted ? (
        <div className="club-success-card">
          <span className="student-activity-icon student-activity-green">✓</span>
          <h2>Club request submitted</h2>
          <p>Your club is pending administrator approval. You can check back in Explore Clubs once it has been reviewed.</p>
          <button type="button" className="club-button club-button-primary" onClick={() => navigate('/clubs')}>Return to clubs</button>
        </div>
      ) : (
        <form className="club-panel club-create-form" onSubmit={handleSubmit}>
          <Message>{error}</Message>
          <label className="club-form-field">Club name
            <input required maxLength={120} value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Robotics Club" />
          </label>
          <label className="club-form-field">Category
            <input required maxLength={80} value={form.category} onChange={(event) => update('category', event.target.value)} placeholder="e.g. Technical, Cultural, Sports" />
          </label>
          <label className="club-form-field">Description
            <textarea required maxLength={2000} rows={5} value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="What does your club do?" />
          </label>
          <label className="club-form-field">Contact email <span className="club-field-optional">Optional</span>
            <input type="email" maxLength={150} value={form.contactEmail} onChange={(event) => update('contactEmail', event.target.value)} placeholder="club@campus.edu" />
          </label>
          <button className="club-button club-button-primary" type="submit" disabled={busy}>
            {busy ? 'Submitting...' : 'Submit for approval'}
          </button>
        </form>
      )}
    </PageLayout>
  );
}

export function MyClubsPage({ Header }) {
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchMyClubMemberships()
      .then((results) => { if (active) setMemberships(results); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load your memberships.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <PageLayout Header={Header}>
      <PageHeading
        eyebrow="Your communities"
        title={<>My clubs</>}
        description="Follow your membership requests and open clubs you coordinate."
        action={<Link className="club-primary-link" to="/clubs">Explore clubs <span aria-hidden="true">↗</span></Link>}
      />
      <Message>{error}</Message>
      {loading ? <LoadingMessage /> : memberships.length ? (
        <div className="club-grid">
          {memberships.map((membership) => (
            <article className="club-card" key={membership.membershipId}>
              <div className="club-card-topline">
                <span className="club-category">{membership.category}</span>
                <StatusBadge status={membership.status} />
              </div>
              <h2>
                {membership.clubStatus === 'APPROVED'
                  ? <Link to={`/clubs/${membership.clubId}`}>{membership.clubName}</Link>
                  : membership.clubName}
              </h2>
              <p>
                {membership.clubRole === 'COORDINATOR' ? 'You are assigned as this club’s coordinator.' : 'Your club membership request.'}
              </p>
              <div className="club-card-footer">
                <span className="club-membership-note">{membership.status.toLowerCase()}</span>
                {membership.clubRole === 'COORDINATOR' && membership.clubStatus === 'APPROVED' && (
                  <Link className="club-text-link" to={`/clubs/${membership.clubId}/manage`}>Manage club <span aria-hidden="true">↗</span></Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="club-empty-state">You haven’t joined or been assigned to a club yet.</div>
      )}
    </PageLayout>
  );
}

export function MyPositionApplicationsPage({ Header }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchMyPositionApplications()
      .then((results) => { if (active) setApplications(results); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load your applications.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <PageLayout Header={Header}>
      <PageHeading
        eyebrow="Your opportunities"
        title={<>My applications</>}
        description="Only you and each club's coordinator can see the details of your applications."
        action={<Link className="club-primary-link" to="/clubs">Find openings <span aria-hidden="true">↗</span></Link>}
      />
      <Message>{error}</Message>
      {loading ? <LoadingMessage /> : applications.length ? (
        <div className="club-grid">
          {applications.map((application) => (
            <article className="club-card" key={application.id}>
              <div className="club-card-topline">
                <span className="club-category">{application.clubName}</span>
                <StatusBadge status={application.status} />
              </div>
              <h2>{application.positionTitle}</h2>
              <p>{application.statement}</p>
              <div className="club-card-footer">
                <span className="club-membership-note">
                  Applied {new Date(application.appliedAt).toLocaleDateString()}
                </span>
                <Link className="club-text-link" to={`/clubs/${application.clubId}`}>View club <span aria-hidden="true">↗</span></Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="club-empty-state">You haven’t applied for a club position yet.</div>
      )}
    </PageLayout>
  );
}

export function ClubDetailsPage({ Header }) {
  const { clubId } = useParams();
  const { user } = useAuth();
  const [club, setClub] = useState(null);
  const [membership, setMembership] = useState(null);
  const [positions, setPositions] = useState([]);
  const [events, setEvents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [applicationStatements, setApplicationStatements] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchClub(clubId),
      fetchMyClubMemberships(),
      fetchOpenClubPositions(clubId),
      fetchClubEvents(clubId),
      user?.role === 'STUDENT' ? fetchMyPositionApplications() : Promise.resolve([]),
    ])
      .then(([clubResult, membershipResults, positionResults, eventResults, applicationResults]) => {
        if (!active) return;
        setClub(clubResult);
        setMembership(membershipResults.find((item) => item.clubId === clubId) || null);
        setPositions(positionResults);
        setEvents(eventResults);
        setApplications(applicationResults.filter((item) => item.clubId === clubId));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load this club.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [clubId, user?.role]);

  async function handlePositionApplication(positionId) {
    setBusyId(positionId);
    setError('');
    setNotice('');
    try {
      const application = await applyForClubPosition(
        clubId,
        positionId,
        (applicationStatements[positionId] || '').trim(),
      );
      setApplications((current) => [
        ...current.filter((item) => item.positionId !== positionId),
        application,
      ]);
      setNotice('Your position application was sent to the club coordinator.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your application.');
    } finally {
      setBusyId('');
    }
  }

  async function handleJoin() {
    setBusyId('membership');
    setError('');
    setNotice('');
    try {
      const result = await requestClubMembership(clubId);
      setMembership(result);
      setNotice('Your membership request was sent to the club coordinator.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to request membership.');
    } finally {
      setBusyId('');
    }
  }

  const applicationByPosition = new Map(applications.map((application) => [application.positionId, application]));

  return (
    <PageLayout Header={Header}>
      <Link className="club-back-link" to="/clubs">← Back to clubs</Link>
      {loading ? <LoadingMessage /> : club ? (
        <article className="club-detail-card">
          <div className="club-detail-topline">
            <span className="club-category">{club.category}</span>
            <span className="club-status club-status-approved">APPROVED</span>
          </div>
          <h1>{club.name}</h1>
          <p className="club-detail-description">{club.description}</p>
          {club.contactEmail && <p className="club-contact">Contact: <a href={`mailto:${club.contactEmail}`}>{club.contactEmail}</a></p>}
          <div className="club-detail-actions">
            {membership && membership.status !== 'REJECTED' ? (
              <div className="club-current-membership">
                <span>Your status</span>
                <StatusBadge status={membership.status} />
                {membership.clubRole === 'COORDINATOR' && (
                  <Link className="club-text-link" to={`/clubs/${clubId}/manage`}>Manage this club <span aria-hidden="true">↗</span></Link>
                )}
              </div>
            ) : (
              <button className="club-primary-link" type="button" onClick={handleJoin} disabled={busyId === 'membership'}>
                {busyId === 'membership' ? 'Sending request...' : membership ? 'Request to join again' : 'Request to join'}
              </button>
            )}
          </div>
        </article>
      ) : <div className="club-empty-state">{error || 'Club not found.'}</div>}
      {!loading && club && (
        <>
          <Message type="success">{notice}</Message>
          <Message>{error}</Message>
          <section className="club-panel club-public-feed">
            <div className="club-panel-heading"><h2>Club posts &amp; events</h2><span>{events.length} upcoming</span></div>
            {events.length ? (
              <div className="club-feed-list">
                {events.map((event) => (
                  <article className="club-feed-card" key={event.id}>
                    <div className="club-feed-meta">
                      <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                      <span>{event.location}</span>
                    </div>
                    <h3>{event.title}</h3>
                    <p>{event.description}</p>
                    <small>Ends {new Date(event.endsAt).toLocaleString()}</small>
                  </article>
                ))}
              </div>
            ) : <div className="club-inline-empty">No upcoming club posts yet.</div>}
          </section>
          <section className="club-panel club-public-feed">
            <div className="club-panel-heading"><h2>Open positions</h2><span>{positions.length} open</span></div>
            {positions.length ? (
              <div className="club-feed-list">
                {positions.map((position) => {
                  const application = applicationByPosition.get(position.id);
                  return (
                    <article className="club-feed-card" key={position.id}>
                      <div className="club-feed-meta"><span>Open position</span></div>
                      <h3>{position.title}</h3>
                      <p>{position.description}</p>
                      {application ? (
                        <div className="club-current-membership">
                          <span>Your application</span><StatusBadge status={application.status} />
                        </div>
                      ) : (
                        <form
                          className="club-position-apply"
                          onSubmit={(event) => {
                            event.preventDefault();
                            handlePositionApplication(position.id);
                          }}
                        >
                          <label className="club-form-field">
                            Why are you interested? <span className="club-field-optional">Up to 2000 characters</span>
                            <textarea
                              required
                              maxLength={2000}
                              rows={3}
                              value={applicationStatements[position.id] || ''}
                              onChange={(event) => setApplicationStatements((current) => ({
                                ...current,
                                [position.id]: event.target.value,
                              }))}
                            />
                          </label>
                          <button className="club-button club-button-primary" type="submit" disabled={busyId === position.id}>
                            {busyId === position.id ? 'Sending...' : 'Apply for position'}
                          </button>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : <div className="club-inline-empty">No open positions at the moment.</div>}
          </section>
        </>
      )}
    </PageLayout>
  );
}

export function AdminClubApprovalsPage({ Header }) {
  const [clubs, setClubs] = useState([]);
  const [coordinatorIds, setCoordinatorIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyClubId, setBusyClubId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadPendingClubs() {
    setError('');
    try {
      setClubs(await fetchPendingClubs());
    } catch (requestError) {
      setError(requestError.message || 'Unable to load club requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadPendingClubs(); }, []);

  async function handleReview(club, status) {
    const coordinatorUserId = coordinatorIds[club.id]?.trim();
    if (status === 'APPROVED' && !coordinatorUserId) {
      setError('Enter the initial coordinator’s user ID before approving this club.');
      return;
    }
    setBusyClubId(club.id);
    setError('');
    setNotice('');
    try {
      await reviewClub(club.id, {
        status,
        ...(status === 'APPROVED' ? { coordinatorUserId } : {}),
      });
      setClubs((current) => current.filter((item) => item.id !== club.id));
      setNotice(`${club.name} was ${status.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message || `Unable to ${status.toLowerCase()} this club.`);
    } finally {
      setBusyClubId('');
    }
  }

  return (
    <PageLayout Header={Header}>
      <PageHeading
        eyebrow="Administration"
        title={<>Club approvals</>}
        description="Review student-submitted club requests and assign an initial coordinator when approving."
      />
      <Message type="success">{notice}</Message>
      <Message>{error}</Message>
      {loading ? <LoadingMessage /> : clubs.length ? (
        <div className="club-approval-list">
          {clubs.map((club) => (
            <article className="club-approval-card" key={club.id}>
              <div className="club-card-topline">
                <span className="club-category">{club.category}</span>
                <StatusBadge status={club.status} />
              </div>
              <h2>{club.name}</h2>
              <p>{club.description}</p>
              <small>Submitted by {club.createdByUserId}</small>
              {club.contactEmail && <small>Contact: {club.contactEmail}</small>}
              <label className="club-form-field">
                Initial coordinator user ID
                <input
                  type="text"
                  value={coordinatorIds[club.id] || ''}
                  onChange={(event) => setCoordinatorIds((current) => ({ ...current, [club.id]: event.target.value }))}
                  placeholder="Paste the coordinator’s user ID"
                  disabled={busyClubId === club.id}
                />
              </label>
              <div className="club-review-actions">
                <button type="button" className="club-button club-button-danger" onClick={() => handleReview(club, 'REJECTED')} disabled={busyClubId === club.id}>
                  Reject
                </button>
                <button type="button" className="club-button club-button-primary" onClick={() => handleReview(club, 'APPROVED')} disabled={busyClubId === club.id}>
                  {busyClubId === club.id ? 'Saving...' : 'Approve club'}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="club-empty-state">There are no pending club requests.</div>
      )}
    </PageLayout>
  );
}

export function CoordinatorClubPage({ Header }) {
  const { clubId } = useParams();
  const [club, setClub] = useState(null);
  const [requests, setRequests] = useState([]);
  const [members, setMembers] = useState([]);
  const [positions, setPositions] = useState([]);
  const [positionApplications, setPositionApplications] = useState({});
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', category: '', contactEmail: '' });
  const [positionForm, setPositionForm] = useState({ title: '', description: '' });
  const [eventForm, setEventForm] = useState({
    title: '', description: '', location: '', startsAt: '', endsAt: '',
  });
  const [editingEventId, setEditingEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [savingClub, setSavingClub] = useState(false);
  const [savingPosition, setSavingPosition] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadClubData() {
    setError('');
    try {
      const [clubResult, requestResults, memberResults, positionResults, eventResults] = await Promise.all([
        fetchClub(clubId),
        fetchClubMembershipRequests(clubId),
        fetchClubMembers(clubId),
        fetchOpenClubPositions(clubId),
        fetchClubEvents(clubId),
      ]);
      const applicationGroups = await Promise.all(positionResults.map(async (position) => [
        position.id,
        await fetchClubPositionApplications(clubId, position.id),
      ]));
      setClub(clubResult);
      setRequests(requestResults);
      setMembers(memberResults);
      setPositions(positionResults);
      setPositionApplications(Object.fromEntries(applicationGroups));
      setEvents(eventResults);
      setForm({
        name: clubResult.name,
        description: clubResult.description,
        category: clubResult.category,
        contactEmail: clubResult.contactEmail || '',
      });
    } catch (requestError) {
      setError(requestError.message || 'Unable to load club management.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadClubData(); }, [clubId]);

  async function handleMembershipReview(membership, status) {
    setBusyId(membership.id);
    setError('');
    setNotice('');
    try {
      await reviewClubMembership(clubId, membership.id, status);
      setRequests((current) => current.filter((item) => item.id !== membership.id));
      if (status === 'APPROVED') {
        setMembers((current) => [...current, { ...membership, status }]);
      }
      setNotice(`Membership request ${status.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to review this membership request.');
    } finally {
      setBusyId('');
    }
  }

  async function handleClubUpdate(event) {
    event.preventDefault();
    setSavingClub(true);
    setError('');
    setNotice('');
    try {
      const updatedClub = await updateClub(clubId, form);
      setClub(updatedClub);
      setNotice('Club information saved.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to save club information.');
    } finally {
      setSavingClub(false);
    }
  }

  async function handleCreatePosition(event) {
    event.preventDefault();
    setSavingPosition(true);
    setError('');
    setNotice('');
    try {
      const position = await createClubPosition(clubId, {
        title: positionForm.title.trim(),
        description: positionForm.description.trim(),
      });
      setPositions((current) => [position, ...current]);
      setPositionApplications((current) => ({ ...current, [position.id]: [] }));
      setPositionForm({ title: '', description: '' });
      setNotice('Position opening published.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to publish this position.');
    } finally {
      setSavingPosition(false);
    }
  }

  async function handlePositionReview(position, status) {
    setBusyId(position.id);
    setError('');
    setNotice('');
    try {
      await reviewClubPosition(clubId, position.id, status);
      setPositions((current) => current.filter((item) => item.id !== position.id));
      setNotice(`Position ${status.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this position.');
    } finally {
      setBusyId('');
    }
  }

  async function handleApplicationReview(position, application, status) {
    setBusyId(application.id);
    setError('');
    setNotice('');
    try {
      const updated = await reviewClubPositionApplication(
        clubId, position.id, application.id, status,
      );
      setPositionApplications((current) => ({
        ...current,
        [position.id]: (current[position.id] || []).map((item) => (
          item.id === updated.id ? updated : item
        )),
      }));
      setNotice(`Position application ${status.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to review this position application.');
    } finally {
      setBusyId('');
    }
  }

  async function handleCreateEvent(event) {
    event.preventDefault();
    setSavingEvent(true);
    setError('');
    setNotice('');
    try {
      const eventData = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim(),
        location: eventForm.location.trim(),
        startsAt: new Date(eventForm.startsAt).toISOString(),
        endsAt: new Date(eventForm.endsAt).toISOString(),
      };
      if (editingEventId) {
        const updated = await updateClubEvent(clubId, editingEventId, eventData);
        setEvents((current) => current.map((item) => item.id === updated.id ? updated : item)
          .sort((first, second) => new Date(first.startsAt) - new Date(second.startsAt)));
        setNotice('Club event updated.');
      } else {
        const created = await createClubEvent(clubId, eventData);
        setEvents((current) => [...current, created].sort(
          (first, second) => new Date(first.startsAt) - new Date(second.startsAt),
        ));
        setNotice('Club event published.');
      }
      setEditingEventId('');
      setEventForm({ title: '', description: '', location: '', startsAt: '', endsAt: '' });
    } catch (requestError) {
      setError(requestError.message || 'Unable to publish this event.');
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleCancelEvent(event) {
    setBusyId(event.id);
    setError('');
    setNotice('');
    try {
      await cancelClubEvent(clubId, event.id);
      setEvents((current) => current.filter((item) => item.id !== event.id));
      if (editingEventId === event.id) stopEditingEvent();
      setNotice(`${event.title} was cancelled.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel this event.');
    } finally {
      setBusyId('');
    }
  }

  function startEditingEvent(event) {
    const toLocalInput = (value) => {
      const date = new Date(value);
      return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };
    setEventForm({
      title: event.title,
      description: event.description,
      location: event.location,
      startsAt: toLocalInput(event.startsAt),
      endsAt: toLocalInput(event.endsAt),
    });
    setEditingEventId(event.id);
  }

  function stopEditingEvent() {
    setEditingEventId('');
    setEventForm({ title: '', description: '', location: '', startsAt: '', endsAt: '' });
  }

  return (
    <PageLayout Header={Header}>
      <Link className="club-back-link" to="/my-clubs">← Back to my clubs</Link>
      {loading ? <LoadingMessage /> : club ? (
        <>
          <PageHeading
            eyebrow="Coordinator workspace"
            title={<>{club.name} management</>}
            description="Update your club and review membership requests."
          />
          <Message type="success">{notice}</Message>
          <Message>{error}</Message>
          <div className="club-management-grid">
            <section className="club-panel">
              <div className="club-panel-heading"><h2>Club details</h2><span>{members.length} member{members.length === 1 ? '' : 's'}</span></div>
              <form className="club-edit-form" onSubmit={handleClubUpdate}>
                <label className="club-form-field">Club name
                  <input required maxLength={120} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
                </label>
                <label className="club-form-field">Category
                  <input required maxLength={80} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} />
                </label>
                <label className="club-form-field">Description
                  <textarea required maxLength={2000} rows={4} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
                </label>
                <label className="club-form-field">Contact email
                  <input type="email" maxLength={150} value={form.contactEmail} onChange={(event) => setForm((current) => ({ ...current, contactEmail: event.target.value }))} />
                </label>
                <button className="club-button club-button-primary" type="submit" disabled={savingClub}>
                  {savingClub ? 'Saving...' : 'Save club details'}
                </button>
              </form>
            </section>
            <section className="club-panel">
              <div className="club-panel-heading"><h2>Membership requests</h2><span>{requests.length} pending</span></div>
              {requests.length ? (
                <div className="club-member-list">
                  {requests.map((membership) => (
                    <article className="club-member-row" key={membership.id}>
                      <div><b>Student request</b><small>User ID: {membership.userId}</small></div>
                      <div className="club-review-actions">
                        <button className="club-button club-button-danger" type="button" onClick={() => handleMembershipReview(membership, 'REJECTED')} disabled={busyId === membership.id}>Reject</button>
                        <button className="club-button club-button-primary" type="button" onClick={() => handleMembershipReview(membership, 'APPROVED')} disabled={busyId === membership.id}>Approve</button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : <div className="club-inline-empty">No pending membership requests.</div>}
              <div className="club-panel-heading club-members-heading"><h2>Current members</h2><span>{members.length}</span></div>
              {members.length ? (
                <div className="club-member-list">
                  {members.map((membership) => (
                    <div className="club-member-row club-member-static" key={membership.id}>
                      <div><b>{membership.clubRole === 'COORDINATOR' ? 'Coordinator' : 'Member'}</b><small>User ID: {membership.userId}</small></div>
                      <StatusBadge status={membership.status} />
                    </div>
                  ))}
                </div>
              ) : <div className="club-inline-empty">No approved members yet.</div>}
            </section>
          </div>
          <div className="club-management-grid club-management-grid-lower">
            <section className="club-panel">
              <div className="club-panel-heading"><h2>Position openings</h2><span>{positions.length} open</span></div>
              <form className="club-edit-form" onSubmit={handleCreatePosition}>
                <label className="club-form-field">Position title
                  <input required maxLength={120} value={positionForm.title} onChange={(event) => setPositionForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Events Coordinator" />
                </label>
                <label className="club-form-field">Description
                  <textarea required maxLength={2000} rows={3} value={positionForm.description} onChange={(event) => setPositionForm((current) => ({ ...current, description: event.target.value }))} placeholder="Describe the role and what applicants will do." />
                </label>
                <button className="club-button club-button-primary" type="submit" disabled={savingPosition}>
                  {savingPosition ? 'Publishing...' : 'Publish opening'}
                </button>
              </form>
              <div className="club-position-management-list">
                {positions.map((position) => (
                  <article className="club-feed-card" key={position.id}>
                    <div className="club-panel-heading">
                      <h3>{position.title}</h3>
                      <button
                        className="club-button club-button-danger"
                        type="button"
                        onClick={() => handlePositionReview(position, 'CLOSED')}
                        disabled={busyId === position.id}
                      >
                        Close
                      </button>
                    </div>
                    <p>{position.description}</p>
                    {(positionApplications[position.id] || []).length ? (
                      <div className="club-member-list">
                        {positionApplications[position.id].map((application) => (
                          <article className="club-member-row" key={application.id}>
                            <div>
                              <b>Student application · {application.status.toLowerCase()}</b>
                              <small>User ID: {application.userId}</small>
                              <p>{application.statement}</p>
                            </div>
                            {application.status === 'PENDING' && (
                              <div className="club-review-actions">
                                <button
                                  className="club-button club-button-danger"
                                  type="button"
                                  onClick={() => handleApplicationReview(position, application, 'REJECTED')}
                                  disabled={busyId === application.id}
                                >Reject</button>
                                <button
                                  className="club-button club-button-primary"
                                  type="button"
                                  onClick={() => handleApplicationReview(position, application, 'APPROVED')}
                                  disabled={busyId === application.id}
                                >Approve</button>
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : <div className="club-inline-empty">No applications received yet.</div>}
                  </article>
                ))}
                {!positions.length && <div className="club-inline-empty">No open positions yet.</div>}
              </div>
            </section>
            <section className="club-panel">
              <div className="club-panel-heading"><h2>Club events</h2><span>{events.length} published</span></div>
              <form className="club-edit-form" onSubmit={handleCreateEvent}>
                <h3 className="club-form-subheading">{editingEventId ? 'Edit event' : 'Publish a new event'}</h3>
                <label className="club-form-field">Event title
                  <input required maxLength={160} value={eventForm.title} onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))} />
                </label>
                <label className="club-form-field">Description
                  <textarea required maxLength={3000} rows={3} value={eventForm.description} onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))} />
                </label>
                <label className="club-form-field">Location
                  <input required maxLength={200} value={eventForm.location} onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))} />
                </label>
                <div className="club-date-fields">
                  <label className="club-form-field">Starts
                    <input required type="datetime-local" value={eventForm.startsAt} onChange={(event) => setEventForm((current) => ({ ...current, startsAt: event.target.value }))} />
                  </label>
                  <label className="club-form-field">Ends
                    <input required type="datetime-local" value={eventForm.endsAt} onChange={(event) => setEventForm((current) => ({ ...current, endsAt: event.target.value }))} />
                  </label>
                </div>
                <button className="club-button club-button-primary" type="submit" disabled={savingEvent}>
                  {savingEvent ? 'Saving...' : editingEventId ? 'Save event changes' : 'Publish event'}
                </button>
                {editingEventId && (
                  <button className="club-button" type="button" onClick={stopEditingEvent} disabled={savingEvent}>
                    Stop editing
                  </button>
                )}
              </form>
              <div className="club-position-management-list">
                {events.map((event) => (
                  <article className="club-feed-card" key={event.id}>
                    <div className="club-panel-heading">
                      <h3>{event.title}</h3>
                      <div className="club-review-actions">
                        <button className="club-button" type="button" onClick={() => startEditingEvent(event)}>Edit</button>
                        <button
                          className="club-button club-button-danger"
                          type="button"
                          onClick={() => handleCancelEvent(event)}
                          disabled={busyId === event.id}
                        >Cancel</button>
                      </div>
                    </div>
                    <p>{event.description}</p>
                    <div className="club-feed-meta">
                      <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                      <span>{event.location}</span>
                    </div>
                  </article>
                ))}
                {!events.length && <div className="club-inline-empty">No published events yet.</div>}
              </div>
            </section>
          </div>
        </>
      ) : <div className="club-empty-state">{error || 'Club not found.'}</div>}
    </PageLayout>
  );
}

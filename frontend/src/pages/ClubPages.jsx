import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  fetchApprovedClubs,
  fetchAllClubsForAdmin,
  fetchClub,
  fetchClubMembers,
  fetchClubMembershipRequests,
  fetchClubPositionApplications,
  fetchClubEvents,
  fetchEligibleOpenPositions,
  fetchManageClubEvents,
  fetchMyPositionApplications,
  fetchMyClubMemberships,
  fetchOpenClubPositions,
  fetchPendingClubs,
  fetchUsersForAdmin,
  createClubEvent,
  createClubPosition,
  cancelClubEvent,
  submitClubEvent,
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
  const [memberships, setMemberships] = useState([]);
  const [openPositions, setOpenPositions] = useState([]);
  const [applications, setApplications] = useState([]);
  const [statements, setStatements] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadApplicationWorkspace() {
    setError('');
    try {
      const membershipResults = await fetchMyClubMemberships();
      setMemberships(membershipResults);
      const hasApprovedClub = membershipResults.some((item) => item.status === 'APPROVED');
      if (!hasApprovedClub) {
        setOpenPositions([]);
        setApplications([]);
        return;
      }
      const [eligiblePositions, applicationResults] = await Promise.all([
        fetchEligibleOpenPositions(),
        fetchMyPositionApplications(),
      ]);
      setOpenPositions(eligiblePositions);
      setApplications(applicationResults);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your applications.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplicationWorkspace();
  }, []);

  const approvedMemberships = useMemo(
    () => memberships.filter((item) => item.status === 'APPROVED'),
    [memberships],
  );

  const applicationByPosition = useMemo(
    () => new Map(applications.map((item) => [item.positionId, item])),
    [applications],
  );

  async function handleApply(position) {
    setBusyId(position.id);
    setError('');
    setNotice('');
    try {
      await applyForClubPosition(
        position.clubId,
        position.id,
        (statements[position.id] || '').trim(),
      );
      setStatements((current) => ({ ...current, [position.id]: '' }));
      const updatedApps = await fetchMyPositionApplications();
      setApplications(updatedApps);
      setNotice(`Your application for ${position.title} in ${position.clubName} was sent to the club coordinator.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your application.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <PageLayout Header={Header}>
      <PageHeading
        eyebrow="Your opportunities"
        title={<>Applications &amp; openings</>}
        description="Apply for open positions inside clubs you belong to, and track your submitted applications."
        action={<Link className="club-primary-link" to="/clubs">Explore clubs <span aria-hidden="true">↗</span></Link>}
      />
      <Message type="success">{notice}</Message>
      <Message>{error}</Message>
      {loading ? <LoadingMessage /> : approvedMemberships.length === 0 ? (
        <div className="club-empty-state">
          You have not been accepted into any club yet. Once a club coordinator approves your membership request, open club positions and your applications will appear here.
        </div>
      ) : (
        <>
          <section className="club-panel">
            <div className="club-panel-heading">
              <h2>Open positions in your clubs</h2>
              <span>{openPositions.length} open</span>
            </div>
            {openPositions.length ? (
              <div className="club-feed-list">
                {openPositions.map((position) => {
                  const existing = applicationByPosition.get(position.id);
                  const alreadyActive = existing && existing.status !== 'REJECTED';
                  return (
                    <article className="club-feed-card" key={position.id}>
                      <div className="club-panel-heading">
                        <div>
                          <span className="club-category">{position.clubName}</span>
                          <h3>{position.title}</h3>
                        </div>
                        {existing && <StatusBadge status={existing.status} />}
                      </div>
                      <p>{position.description}</p>
                      {alreadyActive ? (
                        <div className="club-current-membership">
                          <span>Your application status</span>
                          <StatusBadge status={existing.status} />
                        </div>
                      ) : (
                        <form
                          className="club-position-apply"
                          onSubmit={(event) => {
                            event.preventDefault();
                            handleApply(position);
                          }}
                        >
                          <label className="club-form-field">
                            Why are you interested? <span className="club-field-optional">Up to 2000 characters</span>
                            <textarea
                              required
                              maxLength={2000}
                              rows={3}
                              value={statements[position.id] || ''}
                              onChange={(event) => setStatements((current) => ({
                                ...current,
                                [position.id]: event.target.value,
                              }))}
                            />
                          </label>
                          <button className="club-button club-button-primary" type="submit" disabled={busyId === position.id}>
                            {busyId === position.id ? 'Sending...' : existing ? 'Apply again' : 'Apply for position'}
                          </button>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="club-inline-empty">None of your joined clubs have open positions right now.</div>
            )}
          </section>

          <section className="club-panel club-public-feed">
            <div className="club-panel-heading">
              <h2>Submitted applications</h2>
              <span>{applications.length}</span>
            </div>
            {applications.length ? (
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
              <div className="club-inline-empty">You haven’t applied for a club position yet.</div>
            )}
          </section>
        </>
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
    async function loadClubDetails() {
      try {
        const [clubResult, membershipResults, eventResults] = await Promise.all([
          fetchClub(clubId),
          user ? fetchMyClubMemberships().catch(() => []) : Promise.resolve([]),
          fetchClubEvents(clubId),
        ]);
        if (!active) return;
        const currentMembership = membershipResults.find((item) => item.clubId === clubId) || null;
        const canSeePositions = user && (user.role === 'ADMIN' || currentMembership?.status === 'APPROVED');
        const [positionResults, applicationResults] = canSeePositions
          ? await Promise.all([
              fetchOpenClubPositions(clubId).catch(() => []),
              user.role === 'STUDENT' ? fetchMyPositionApplications().catch(() => []) : Promise.resolve([]),
            ])
          : [[], []];
        if (!active) return;
        setClub(clubResult);
        setMembership(currentMembership);
        setPositions(positionResults);
        setEvents(eventResults);
        setApplications(applicationResults.filter((item) => item.clubId === clubId));
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load this club.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadClubDetails();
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
          {(club.coordinatorName || club.coordinatorUserId) && (
            <p className="club-contact">
              Coordinator: {club.coordinatorName || club.coordinatorUserId}
              {club.coordinatorEmail ? ` (${club.coordinatorEmail})` : ''}
            </p>
          )}
          {club.contactEmail && <p className="club-contact">Contact: <a href={`mailto:${club.contactEmail}`}>{club.contactEmail}</a></p>}
          <div className="club-detail-actions">
            {!user ? (
              <Link className="club-primary-link" to="/login">Sign in to join or apply</Link>
            ) : membership && membership.status !== 'REJECTED' ? (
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
                      <span>{event.category}</span>
                    </div>
                    <h3><Link to={`/events/${event.id}`}>{event.title}</Link></h3>
                    <p>{event.description}</p>
                    <small>
                      {event.registeredCount}/{event.capacity} registered · Ends {new Date(event.endsAt).toLocaleString()}
                    </small>
                  </article>
                ))}
              </div>
            ) : <div className="club-inline-empty">No upcoming club posts yet.</div>}
          </section>
          {membership?.status === 'APPROVED' && (
            <section className="club-panel club-public-feed">
              <div className="club-panel-heading"><h2>Open positions</h2><span>{positions.length} open</span></div>
              {positions.length ? (
                <div className="club-feed-list">
                  {positions.map((position) => {
                    const application = applicationByPosition.get(position.id);
                    const alreadyActive = application && application.status !== 'REJECTED';
                    return (
                      <article className="club-feed-card" key={position.id}>
                        <div className="club-feed-meta"><span>Open position</span></div>
                        <h3>{position.title}</h3>
                        <p>{position.description}</p>
                        {alreadyActive ? (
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
                            {application?.status === 'REJECTED' && (
                              <div className="club-current-membership">
                                <span>Previous application</span><StatusBadge status={application.status} />
                              </div>
                            )}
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
                              {busyId === position.id ? 'Sending...' : application ? 'Apply again' : 'Apply for position'}
                            </button>
                          </form>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : <div className="club-inline-empty">No open positions at the moment.</div>}
            </section>
          )}
        </>
      )}
    </PageLayout>
  );
}

export function AdminClubApprovalsPage({ Header }) {
  const [clubs, setClubs] = useState([]);
  const [allClubs, setAllClubs] = useState([]);
  const [students, setStudents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [coordinatorIds, setCoordinatorIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyClubId, setBusyClubId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadClubAdminData() {
    setError('');
    try {
      const [pendingList, allList, userList] = await Promise.all([
        fetchPendingClubs(),
        fetchAllClubsForAdmin(),
        fetchUsersForAdmin().catch(() => []),
      ]);
      setClubs(pendingList);
      setAllClubs(allList);
      setStudents(userList.filter((item) => item.role === 'STUDENT'));
    } catch (requestError) {
      setError(requestError.message || 'Unable to load club requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadClubAdminData(); }, []);

  async function handleReview(club, status) {
    const coordinatorUserId = coordinatorIds[club.id]?.trim();
    if (status === 'APPROVED' && !coordinatorUserId) {
      setError('Select or enter the initial coordinator before approving this club.');
      return;
    }
    setBusyClubId(club.id);
    setError('');
    setNotice('');
    try {
      const updated = await reviewClub(club.id, {
        status,
        ...(status === 'APPROVED' ? { coordinatorUserId } : {}),
      });
      setClubs((current) => current.filter((item) => item.id !== club.id));
      setAllClubs((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(`${club.name} was ${status.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError.message || `Unable to ${status.toLowerCase()} this club.`);
    } finally {
      setBusyClubId('');
    }
  }

  const studentMap = useMemo(
    () => new Map(students.map((student) => [student.id, student])),
    [students],
  );

  const filteredAllClubs = statusFilter === 'ALL'
    ? allClubs
    : allClubs.filter((club) => club.status === statusFilter);

  return (
    <PageLayout Header={Header}>
      <PageHeading
        eyebrow="Administration"
        title={<>Clubs &amp; approvals</>}
        description="Review student-submitted club requests, assign an initial coordinator, and browse all campus clubs."
      />
      <Message type="success">{notice}</Message>
      <Message>{error}</Message>
      {loading ? <LoadingMessage /> : (
        <>
          {clubs.length ? (
            <div className="club-approval-list">
              {clubs.map((club) => {
                const creator = studentMap.get(club.createdByUserId);
                return (
                  <article className="club-approval-card" key={club.id}>
                    <div className="club-card-topline">
                      <span className="club-category">{club.category}</span>
                      <StatusBadge status={club.status} />
                    </div>
                    <h2>{club.name}</h2>
                    <p>{club.description}</p>
                    <small>
                      Submitted by {creator ? `${creator.name} (${creator.email})` : club.createdByUserId}
                    </small>
                    {club.contactEmail && <small>Contact: {club.contactEmail}</small>}
                    {students.length > 0 && (
                      <label className="club-form-field">
                        Assign initial coordinator
                        <select
                          value={coordinatorIds[club.id] || ''}
                          onChange={(event) => setCoordinatorIds((current) => ({ ...current, [club.id]: event.target.value }))}
                          disabled={busyClubId === club.id}
                        >
                          <option value="">Select a student...</option>
                          {students.map((student) => (
                            <option key={student.id} value={student.id}>
                              {student.name} ({student.email})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="club-form-field">
                      Coordinator user ID
                      <input
                        type="text"
                        value={coordinatorIds[club.id] || ''}
                        onChange={(event) => setCoordinatorIds((current) => ({ ...current, [club.id]: event.target.value }))}
                        placeholder="Paste or select the coordinator’s user ID"
                        disabled={busyClubId === club.id}
                      />
                    </label>
                    <div className="club-review-actions">
                      <button
                        type="button"
                        className="club-button"
                        onClick={() => setCoordinatorIds((current) => ({ ...current, [club.id]: club.createdByUserId }))}
                        disabled={busyClubId === club.id}
                      >
                        Use club creator
                      </button>
                      <button type="button" className="club-button club-button-danger" onClick={() => handleReview(club, 'REJECTED')} disabled={busyClubId === club.id}>
                        Reject
                      </button>
                      <button type="button" className="club-button club-button-primary" onClick={() => handleReview(club, 'APPROVED')} disabled={busyClubId === club.id}>
                        {busyClubId === club.id ? 'Saving...' : 'Approve club'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="club-empty-state">There are no pending club requests.</div>
          )}

          <section className="club-panel club-public-feed">
            <div className="club-panel-heading">
              <h2>All campus clubs</h2>
              <span>{filteredAllClubs.length} shown</span>
            </div>
            <div className="event-status-tabs">
              {['ALL', 'APPROVED', 'PENDING', 'REJECTED'].map((status) => (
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
            {filteredAllClubs.length ? (
              <div className="club-grid">
                {filteredAllClubs.map((club) => (
                  <article className="club-card" key={club.id}>
                    <div className="club-card-topline">
                      <span className="club-category">{club.category}</span>
                      <StatusBadge status={club.status} />
                    </div>
                    <h3>
                      {club.status === 'APPROVED'
                        ? <Link to={`/clubs/${club.id}`}>{club.name}</Link>
                        : club.name}
                    </h3>
                    <p>{club.description}</p>
                    <small>
                      Coordinator: {club.coordinatorName || club.coordinatorUserId || 'Not assigned'}
                    </small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="club-inline-empty">No clubs match this filter.</div>
            )}
          </section>
        </>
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
    title: '', description: '', category: '', location: '', startsAt: '', endsAt: '', registrationDeadline: '', capacity: '50',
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
        fetchManageClubEvents(clubId),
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
        category: eventForm.category.trim(),
        location: eventForm.location.trim(),
        startsAt: new Date(eventForm.startsAt).toISOString(),
        endsAt: new Date(eventForm.endsAt).toISOString(),
        registrationDeadline: new Date(eventForm.registrationDeadline).toISOString(),
        capacity: Number(eventForm.capacity),
      };
      if (editingEventId) {
        const updated = await updateClubEvent(clubId, editingEventId, eventData);
        setEvents((current) => current.map((item) => item.id === updated.id ? updated : item));
        setNotice('Draft event updated.');
      } else {
        const created = await createClubEvent(clubId, eventData);
        setEvents((current) => [created, ...current]);
        setNotice('Event saved as draft. Submit it for admin approval when ready.');
      }
      setEditingEventId('');
      setEventForm({
        title: '', description: '', category: '', location: '', startsAt: '', endsAt: '', registrationDeadline: '', capacity: '50',
      });
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this event.');
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleSubmitEvent(event) {
    setBusyId(event.id);
    setError('');
    setNotice('');
    try {
      const updated = await submitClubEvent(clubId, event.id);
      setEvents((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(`${event.title} submitted for administrator approval.`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit this event.');
    } finally {
      setBusyId('');
    }
  }

  async function handleCancelEvent(event) {
    setBusyId(event.id);
    setError('');
    setNotice('');
    try {
      const updated = await cancelClubEvent(clubId, event.id);
      setEvents((current) => current.map((item) => item.id === updated.id ? updated : item));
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
      category: event.category || '',
      location: event.location,
      startsAt: toLocalInput(event.startsAt),
      endsAt: toLocalInput(event.endsAt),
      registrationDeadline: event.registrationDeadline ? toLocalInput(event.registrationDeadline) : '',
      capacity: String(event.capacity || 50),
    });
    setEditingEventId(event.id);
  }

  function stopEditingEvent() {
    setEditingEventId('');
    setEventForm({
      title: '', description: '', category: '', location: '', startsAt: '', endsAt: '', registrationDeadline: '', capacity: '50',
    });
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
                      <div>
                        <b>{membership.userName || 'Student request'}</b>
                        <small>
                          {membership.userEmail
                            ? `${membership.userEmail}${membership.department ? ` · ${membership.department}` : ''}`
                            : `User ID: ${membership.userId}`}
                        </small>
                      </div>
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
                      <div>
                        <b>
                          {membership.userName || (membership.clubRole === 'COORDINATOR' ? 'Coordinator' : 'Member')}
                          {membership.userName ? ` · ${membership.clubRole === 'COORDINATOR' ? 'Coordinator' : 'Member'}` : ''}
                        </b>
                        <small>
                          {membership.userEmail
                            ? `${membership.userEmail}${membership.department ? ` · ${membership.department}` : ''}`
                            : `User ID: ${membership.userId}`}
                        </small>
                      </div>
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
              <div className="club-panel-heading"><h2>Club events</h2><span>{events.length} total</span></div>
              <form className="club-edit-form" onSubmit={handleCreateEvent}>
                <h3 className="club-form-subheading">{editingEventId ? 'Edit draft event' : 'Create a draft event'}</h3>
                <label className="club-form-field">Event title
                  <input required maxLength={160} value={eventForm.title} onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))} />
                </label>
                <div className="club-date-fields">
                  <label className="club-form-field">Category
                    <input required maxLength={80} placeholder="Workshop, Hackathon, Cultural..." value={eventForm.category} onChange={(event) => setEventForm((current) => ({ ...current, category: event.target.value }))} />
                  </label>
                  <label className="club-form-field">Capacity
                    <input required type="number" min={1} value={eventForm.capacity} onChange={(event) => setEventForm((current) => ({ ...current, capacity: event.target.value }))} />
                  </label>
                </div>
                <label className="club-form-field">Description
                  <textarea required maxLength={3000} rows={3} value={eventForm.description} onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))} />
                </label>
                <label className="club-form-field">Venue / Location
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
                <label className="club-form-field">Registration deadline
                  <input required type="datetime-local" value={eventForm.registrationDeadline} onChange={(event) => setEventForm((current) => ({ ...current, registrationDeadline: event.target.value }))} />
                </label>
                <button className="club-button club-button-primary" type="submit" disabled={savingEvent}>
                  {savingEvent ? 'Saving...' : editingEventId ? 'Save draft changes' : 'Save as draft'}
                </button>
                {editingEventId && (
                  <button className="club-button" type="button" onClick={stopEditingEvent} disabled={savingEvent}>
                    Stop editing
                  </button>
                )}
              </form>
              <div className="club-position-management-list">
                {events.map((event) => {
                  const canEditOrSubmit = event.status === 'DRAFT' || event.status === 'REJECTED';
                  const canCancel = event.status !== 'CANCELLED' && event.status !== 'COMPLETED';
                  return (
                    <article className="club-feed-card" key={event.id}>
                      <div className="club-panel-heading">
                        <div>
                          <span className="club-category">{event.category}</span>
                          <h3>{event.title}</h3>
                        </div>
                        <StatusBadge status={event.status} />
                      </div>
                      <p>{event.description}</p>
                      <div className="club-feed-meta">
                        <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString()}</time>
                        <span>{event.location}</span>
                        <span>{event.registeredCount}/{event.capacity} seats</span>
                      </div>
                      <div className="event-card-footer">
                        <Link className="club-card-link" to={`/events/${event.id}`}>
                          Details &amp; participants →
                        </Link>
                        <div className="club-review-actions">
                          {canEditOrSubmit && (
                            <>
                              <button className="club-button" type="button" onClick={() => startEditingEvent(event)}>Edit</button>
                              <button
                                className="club-button club-button-primary"
                                type="button"
                                onClick={() => handleSubmitEvent(event)}
                                disabled={busyId === event.id}
                              >
                                {busyId === event.id ? 'Submitting...' : 'Submit for approval'}
                              </button>
                            </>
                          )}
                          {canCancel && (
                            <button
                              className="club-button club-button-danger"
                              type="button"
                              onClick={() => handleCancelEvent(event)}
                              disabled={busyId === event.id}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
                {!events.length && <div className="club-inline-empty">No club events yet.</div>}
              </div>
            </section>
          </div>
        </>
      ) : <div className="club-empty-state">{error || 'Club not found.'}</div>}
    </PageLayout>
  );
}

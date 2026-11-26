import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  fetchApprovedClubs,
  fetchClub,
  fetchClubMembers,
  fetchClubMembershipRequests,
  fetchMyClubMemberships,
  fetchPendingClubs,
  requestClubMembership,
  reviewClub,
  reviewClubMembership,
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
      <footer className="dashboard-footer">CAMPUSCONNECT <span>YOUR CAMPUS. YOUR COMMUNITY.</span></footer>
    </main>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="club-page-heading">
      <div>
        <div className="welcome-badge"><span /> {eyebrow}</div>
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
        eyebrow="FIND YOUR COMMUNITY"
        title={<>Explore <em>clubs.</em></>}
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
        eyebrow="GROW CAMPUS LIFE"
        title={<>Start a <em>club.</em></>}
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
        eyebrow="YOUR COMMUNITIES"
        title={<>My <em>clubs.</em></>}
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

export function ClubDetailsPage({ Header }) {
  const { clubId } = useParams();
  const [club, setClub] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchClub(clubId), fetchMyClubMemberships()])
      .then(([clubResult, membershipResults]) => {
        if (!active) return;
        setClub(clubResult);
        setMembership(membershipResults.find((item) => item.clubId === clubId) || null);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load this club.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [clubId]);

  async function handleJoin() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await requestClubMembership(clubId);
      setMembership(result);
      setNotice('Your membership request was sent to the club coordinator.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to request membership.');
    } finally {
      setBusy(false);
    }
  }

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
          <Message type="success">{notice}</Message>
          <Message>{error}</Message>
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
              <button className="club-primary-link" type="button" onClick={handleJoin} disabled={busy}>
                {busy ? 'Sending request...' : membership ? 'Request to join again' : 'Request to join'}
              </button>
            )}
          </div>
        </article>
      ) : <div className="club-empty-state">{error || 'Club not found.'}</div>}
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
        eyebrow="ADMINISTRATION"
        title={<>Club <em>approvals.</em></>}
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
  const [form, setForm] = useState({ name: '', description: '', category: '', contactEmail: '' });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [savingClub, setSavingClub] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadClubData() {
    setError('');
    try {
      const [clubResult, requestResults, memberResults] = await Promise.all([
        fetchClub(clubId),
        fetchClubMembershipRequests(clubId),
        fetchClubMembers(clubId),
      ]);
      setClub(clubResult);
      setRequests(requestResults);
      setMembers(memberResults);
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

  return (
    <PageLayout Header={Header}>
      <Link className="club-back-link" to="/my-clubs">← Back to my clubs</Link>
      {loading ? <LoadingMessage /> : club ? (
        <>
          <PageHeading
            eyebrow="COORDINATOR WORKSPACE"
            title={<>{club.name} <em>management.</em></>}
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
        </>
      ) : <div className="club-empty-state">{error || 'Club not found.'}</div>}
    </PageLayout>
  );
}

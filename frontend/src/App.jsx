import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { updateMyProfile } from './api.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';
import Icon from './components/Icons.jsx';
import { Donut, StepChart } from './components/Charts.jsx';
import useDashboardData, { weeklyBuckets } from './hooks/useDashboardData.js';
import {
  AdminClubApprovalsPage,
  ClubDetailsPage,
  CoordinatorClubPage,
  CreateClubPage,
  ExploreClubsPage,
  MyClubsPage,
  MyPositionApplicationsPage,
} from './pages/ClubPages.jsx';
import {
  AdminEventsPage,
  ClubEventsPage,
  EventDetailsPage,
  MyRegistrationsPage,
} from './pages/EventPages.jsx';

const initialRegistration = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  department: '',
  semester: '1',
};

const departments = [
  'Computer Science and Engineering',
  'Information Technology',
  'Electronics and Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Arts and Sciences',
];

function BrandMark({ light = false }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`}>
      <div className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <span>Campus<span className="brand-accent">Connect</span></span>
    </div>
  );
}

function EyeIcon({ visible }) {
  return visible ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 3l18 18M10.6 6.2A10.8 10.8 0 0 1 12 6c6.2 0 9.5 6 9.5 6a15.8 15.8 0 0 1-3.1 3.7M6.2 6.8C3.8 8.3 2.5 12 2.5 12s3.3 6 9.5 6c1 0 2-.2 2.8-.5" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

function CampusIllustration() {
  return (
    <div className="illustration" aria-hidden="true">
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="float-chip chip-club">
        <span className="chip-icon chip-purple">✳</span>
        <span><b>Find your club</b><small>Meet your people</small></span>
      </div>
      <div className="campus-card">
        <div className="campus-card-top">
          <span className="live-dot" /> CAMPUS LIFE
          <span className="card-menu">•••</span>
        </div>
        <div className="campus-scene">
          <div className="sun" />
          <div className="scene-cloud cloud-a" />
          <div className="scene-cloud cloud-b" />
          <div className="building building-back"><i /><i /><i /></div>
          <div className="building building-front"><i /><i /><i /><i /></div>
          <div className="scene-ground" />
          <div className="tree tree-a"><i /></div>
          <div className="tree tree-b"><i /></div>
          <div className="person person-a"><i /></div>
          <div className="person person-b"><i /></div>
        </div>
        <div className="campus-card-footer">
          <div><b>Make campus count.</b><small>Discover. Connect. Participate.</small></div>
          <span className="arrow-bubble">↗</span>
        </div>
      </div>
      <div className="float-chip chip-event">
        <span className="chip-icon chip-orange">✦</span>
        <span><b>Events worth joining</b><small>Your next story starts here</small></span>
      </div>
      <div className="sparkle sparkle-one">✳</div>
      <div className="sparkle sparkle-two">✦</div>
    </div>
  );
}

function MarketingPanel() {
  return (
    <aside className="marketing-panel">
      <div className="marketing-inner">
        <BrandMark light />
        <div className="marketing-copy">
          <span className="eyebrow"><span /> THE CAMPUS, IN ONE PLACE</span>
          <h1>Your campus life,<br /><em>connected.</em></h1>
          <p>Find your community, discover what’s happening, and make every moment on campus count.</p>
          <div className="feature-list">
            <div><span className="feature-icon">⌘</span><span><b>Communities that inspire</b><small>Discover clubs that match your interests.</small></span></div>
            <div><span className="feature-icon">✳</span><span><b>Events you don’t want to miss</b><small>Stay in the loop with campus happenings.</small></span></div>
          </div>
        </div>
        <CampusIllustration />
        <div className="marketing-bottom"><span>BUILT FOR CAMPUS LIFE</span><span>DISCOVER YOUR NEXT THING <b>↗</b></span></div>
      </div>
    </aside>
  );
}

function Field({ id, label, icon, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        <Icon name={icon} size={18} className="field-icon" />
        {children}
      </div>
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}

function PasswordField({ id, label, value, onChange, placeholder = 'Enter your password', autoComplete, hint, children }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        <Icon name="lock" size={18} className="field-icon" />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
        />
        <button className="password-toggle" type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'}>
          <EyeIcon visible={visible} />
        </button>
      </div>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}

function strengthOf(password) {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
  return { score, label: password.length < 8 ? labels[0] : labels[Math.max(score, 1)] };
}

function StrengthMeter({ password }) {
  const { score, label } = strengthOf(password);
  if (!password) return null;
  return (
    <div className="strength" data-level={password.length < 8 ? 0 : score} aria-live="polite">
      <div className="strength-bars" aria-hidden="true"><i /><i /><i /><i /></div>
      <span>{label}</span>
    </div>
  );
}

function Alert({ type = 'error', children }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon name={type === 'error' ? 'shield' : 'check'} size={17} />
      <span>{children}</span>
    </div>
  );
}

function LoginForm({ onLogin, onShowRegister, initialEmail = '', successMessage = '' }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setEmail(initialEmail), [initialEmail]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onLogin({ email: email.trim(), password });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="form-heading">
        <h2>Welcome back</h2>
        <p>Sign in with your college email to pick up where you left off.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <Alert type="success">{successMessage}</Alert>
        <Field id="login-email" label="College email" icon="mail">
          <input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@college.edu" autoComplete="username" required />
        </Field>
        <PasswordField id="login-password" label="Password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? <><span className="button-spinner" /> Signing in...</> : <>Sign in <Icon name="arrow" size={18} /></>}
        </button>
      </form>
      <div className="or-divider"><span>or</span></div>
      <button type="button" className="secondary-button" onClick={onShowRegister}>Create an account</button>
    </>
  );
}

function RegisterForm({ onRegister, onShowLogin }) {
  const [form, setForm] = useState(initialRegistration);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      await onRegister({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        department: form.department.trim(),
        semester: Number(form.semester),
      });
      setForm(initialRegistration);
    } catch (err) {
      setError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const mismatch = form.confirmPassword && form.password !== form.confirmPassword;

  return (
    <>
      <div className="form-heading">
        <h2>Create your account</h2>
        <p>Join your campus community. It takes under a minute.</p>
      </div>
      <form className="auth-form register-form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <Field id="register-name" label="Full name" icon="user">
          <input id="register-name" type="text" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Your full name" autoComplete="name" maxLength={100} required />
        </Field>
        <Field id="register-email" label="College email" icon="mail">
          <input id="register-email" type="email" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="you@college.edu" autoComplete="email" maxLength={150} required />
        </Field>
        <div className="field-row">
          <Field id="register-department" label="Department" icon="school">
            <input id="register-department" type="text" list="department-options" value={form.department} onChange={(event) => update('department', event.target.value)} placeholder="Choose or type" maxLength={100} required />
            <datalist id="department-options">
              {departments.map((department) => <option key={department} value={department} />)}
            </datalist>
          </Field>
          <div className="field semester-field">
            <label htmlFor="register-semester">Semester</label>
            <div className="field-control no-icon">
              <select id="register-semester" value={form.semester} onChange={(event) => update('semester', event.target.value)} required>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((semester) => <option key={semester} value={semester}>{semester}</option>)}
              </select>
            </div>
          </div>
        </div>
        <PasswordField id="register-password" label="Password" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder="At least 8 characters" autoComplete="new-password">
          <StrengthMeter password={form.password} />
        </PasswordField>
        <PasswordField id="register-confirm-password" label="Confirm password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} placeholder="Re-enter your password" autoComplete="new-password" hint={mismatch ? 'Passwords do not match yet.' : ''} />
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? <><span className="button-spinner" /> Creating account...</> : <>Create account <Icon name="arrow" size={18} /></>}
        </button>
        <p className="role-note"><Icon name="check" size={15} /> New accounts are created with the Student role.</p>
      </form>
      <p className="switch-copy">Already have an account? <button type="button" onClick={onShowLogin}>Sign in</button></p>
    </>
  );
}

function AuthPage({ mode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const initialEmail = location.state?.email || '';
  const successMessage = location.state?.message || '';

  async function handleLogin(credentials) {
    const user = await login(credentials);
    const requestedPath = location.state?.from?.pathname;
    const dashboardPath = user.role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard';
    navigate(requestedPath || dashboardPath, { replace: true });
  }

  async function handleRegister(formData) {
    await register(formData);
    navigate('/login', {
      replace: true,
      state: {
        email: formData.email,
        message: 'Your account was created. Sign in with your new credentials.',
      },
    });
  }

  return (
    <main className="page-shell">
      <MarketingPanel />
      <section className="form-panel">
        <div className="form-panel-top">
          <div className="mobile-brand"><BrandMark /></div>
          <span className="top-switch">
            {mode === 'login' ? 'New here?' : 'Have an account?'}
            <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Create account' : 'Sign in'}</Link>
          </span>
        </div>
        <div className="form-content" key={mode}>
          {mode === 'login' ? (
            <LoginForm
              onLogin={handleLogin}
              onShowRegister={() => navigate('/register')}
              initialEmail={initialEmail}
              successMessage={successMessage}
            />
          ) : (
            <RegisterForm onRegister={handleRegister} onShowLogin={() => navigate('/login')} />
          )}
        </div>
        <div className="form-panel-bottom"><span>© {new Date().getFullYear()} CampusConnect</span><span className="secure-label"><i /> Secure sign-in</span></div>
      </section>
    </main>
  );
}

function getInitials(name) {
  return (name || 'Campus User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function DashboardHeader({ role }) {
  const { user, logout } = useAuth();
  if (!user) {
    return (
      <>
        <div className="mobile-bar">
          <Link to="/"><BrandMark /></Link>
          <Link className="club-primary-link" to="/login">Sign in</Link>
        </div>
        <aside className="sidebar">
          <Link to="/" className="sidebar-brand" aria-label="CampusConnect home"><BrandMark light /></Link>
          <nav className="sidebar-nav" aria-label="Public navigation">
            <NavLink to="/" end><Icon name="grid" size={20} /><span className="nav-label">Overview</span><span className="nav-short">Home</span></NavLink>
            <NavLink to="/clubs"><Icon name="compass" size={20} /><span className="nav-label">Explore clubs</span><span className="nav-short">Clubs</span></NavLink>
            <NavLink to="/events"><Icon name="calendar" size={20} /><span className="nav-label">Club events</span><span className="nav-short">Events</span></NavLink>
            <NavLink to="/login"><Icon name="user" size={20} /><span className="nav-label">Sign in</span><span className="nav-short">Sign in</span></NavLink>
            <NavLink to="/register"><Icon name="plus" size={20} /><span className="nav-label">Create account</span><span className="nav-short">Join</span></NavLink>
          </nav>
        </aside>
      </>
    );
  }
  const isAdmin = role === 'ADMIN';
  const dashboardPath = isAdmin ? '/admin/dashboard' : '/student/dashboard';
  const items = isAdmin
    ? [
        { to: dashboardPath, label: 'Dashboard', icon: 'grid', end: true },
        { to: '/admin/clubs', label: 'Club approvals', short: 'Approvals', icon: 'shield' },
        { to: '/admin/events', label: 'Event tracker', short: 'Events', icon: 'calendar' },
        { to: '/profile', label: 'My profile', short: 'Profile', icon: 'user' },
      ]
    : [
        { to: dashboardPath, label: 'Dashboard', short: 'Home', icon: 'grid', end: true },
        { to: '/clubs', label: 'Explore clubs', short: 'Explore', icon: 'compass' },
        { to: '/my-clubs', label: 'My clubs', short: 'Clubs', icon: 'users' },
        { to: '/my-applications', label: 'Applications', short: 'Apply', icon: 'briefcase' },
        { to: '/events', label: 'Club events', short: 'Events', icon: 'calendar' },
        { to: '/my-registrations', label: 'Registrations', short: 'Tickets', icon: 'check' },
        { to: '/profile', label: 'My profile', short: 'Profile', icon: 'user' },
      ];

  return (
    <>
      <div className="mobile-bar">
        <BrandMark />
        <button className="icon-button" type="button" onClick={logout} aria-label="Sign out"><Icon name="logout" size={19} /></button>
      </div>
      <aside className="sidebar">
        <Link to={dashboardPath} className="sidebar-brand" aria-label="CampusConnect home"><BrandMark light /></Link>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <Icon name={item.icon} size={20} />
              <span className="nav-label">{item.label}</span>
              <span className="nav-short">{item.short || item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <NavLink to="/profile" className="sidebar-user-link" aria-label="Open your profile">
            <span className="avatar-sm">{getInitials(user?.name)}</span>
            <span className="sidebar-user-text">
              <b>{user?.name || 'Campus user'}</b>
              <small>{isAdmin ? 'Administrator' : 'Student'}</small>
            </span>
          </NavLink>
          <button className="icon-button" type="button" onClick={logout} aria-label="Sign out" title="Sign out"><Icon name="logout" size={19} /></button>
        </div>
      </aside>
    </>
  );
}

function formatDay(value) {
  return new Date(value).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function StatCard({ to, icon, value, label, note, tone = 'plain', loading }) {
  return (
    <Link className={`stat-card stat-${tone}`} to={to}>
      <span className="stat-icon"><Icon name={icon} size={20} /></span>
      <span className="stat-value">{loading ? '–' : value}</span>
      <span className="stat-label">{label}</span>
      <span className="stat-note">{loading ? 'Loading...' : note}</span>
      <Icon name="arrowUp" size={18} className="stat-arrow" />
    </Link>
  );
}

function Legend({ segments }) {
  return (
    <ul className="legend">
      {segments.map((segment) => (
        <li key={segment.label}>
          <i style={{ background: segment.color }} />
          <span>{segment.label}</span>
          <b>{segment.value}</b>
        </li>
      ))}
    </ul>
  );
}

function UpcomingList({ events, clubs, emptyText }) {
  const names = useMemo(() => new Map(clubs.map((club) => [club.id, club.name])), [clubs]);
  if (!events.length) return <p className="panel-empty">{emptyText}</p>;
  return (
    <ul className="upcoming">
      {events.map((event) => {
        const date = new Date(event.startsAt);
        return (
          <li key={event.id}>
            <time className="date-tile" dateTime={event.startsAt}>
              <b>{date.getDate()}</b>
              <span>{date.toLocaleDateString(undefined, { month: 'short' })}</span>
            </time>
            <div>
              <strong>{event.title}</strong>
              <small>{names.get(event.clubId) || 'Campus club'} · {formatTime(event.startsAt)}{event.location ? ` · ${event.location}` : ''}</small>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Dashboard({ role }) {
  const { user } = useAuth();
  const isAdmin = role === 'ADMIN';
  const { loading, failed, data } = useDashboardData(role);
  const firstName = user?.name?.trim().split(/\s+/)[0] || (isAdmin ? 'Admin' : 'Student');
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const view = useMemo(() => {
    if (!data) return null;
    const now = Date.now();
    const upcoming = data.events
      .filter((event) => event.status === 'PUBLISHED' && new Date(event.startsAt).getTime() >= now)
      .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    const weeks = weeklyBuckets(data.events);

    if (isAdmin) {
      const published = data.events.filter((event) => event.status === 'PUBLISHED').length;
      const pendingEvents = data.events.filter((event) => event.status === 'PENDING').length;
      const cancelled = data.events.filter((event) => event.status === 'CANCELLED').length;
      return {
        upcoming,
        weeks,
        stats: [
          { to: '/admin/clubs', icon: 'shield', value: data.pendingClubs.length, label: 'Clubs awaiting review', note: data.pendingClubs.length ? 'Needs your decision' : 'Nothing waiting', tone: 'feature' },
          { to: '/admin/events', icon: 'inbox', value: pendingEvents, label: 'Events awaiting review', note: pendingEvents ? 'Needs approval' : 'Nothing waiting' },
          { to: '/admin/clubs', icon: 'users', value: data.clubs.length, label: 'Approved clubs', note: 'Active on campus' },
          { to: '/admin/events', icon: 'calendar', value: published, label: 'Published events', note: `${cancelled} cancelled` },
        ],
        donutTitle: 'Event status',
        donutLabel: 'events',
        segments: [
          { label: 'Published', value: published, color: 'var(--mint)' },
          { label: 'Pending', value: pendingEvents, color: 'var(--amber)' },
          { label: 'Cancelled', value: cancelled, color: 'var(--coral)' },
        ],
      };
    }

    const count = (list, status) => list.filter((item) => item.status === status).length;
    const joined = data.memberships.filter((item) => item.status === 'APPROVED');
    const pending = count(data.memberships, 'PENDING');
    const appsPending = count(data.applications, 'PENDING');
    const openPositions = data.openPositions || [];
    const confirmedRegs = (data.registrations || []).filter((item) => item.status === 'CONFIRMED');
    const applicationsNote = !joined.length
      ? 'Join a club to unlock positions'
      : appsPending
        ? `${appsPending} awaiting reply`
        : openPositions.length
          ? `${openPositions.length} open position${openPositions.length > 1 ? 's' : ''} to apply`
          : 'No open positions';
    const segments = [
      { label: 'Approved', value: count(data.memberships, 'APPROVED') + count(data.applications, 'APPROVED'), color: 'var(--mint)' },
      { label: 'Pending', value: pending + appsPending, color: 'var(--amber)' },
      { label: 'Declined', value: count(data.memberships, 'REJECTED') + count(data.applications, 'REJECTED'), color: 'var(--coral)' },
    ];
    return {
      upcoming,
      weeks,
      stats: [
        { to: '/my-clubs', icon: 'users', value: joined.length, label: 'Clubs joined', note: pending ? `${pending} request${pending > 1 ? 's' : ''} pending` : 'All caught up', tone: 'feature' },
        { to: '/my-registrations', icon: 'check', value: confirmedRegs.length, label: 'My registrations', note: confirmedRegs.length ? 'Active event seats' : 'None yet' },
        { to: '/events', icon: 'calendar', value: upcoming.length, label: 'Upcoming events', note: upcoming[0] ? `Next: ${formatDay(upcoming[0].startsAt)}` : 'Nothing scheduled' },
        { to: '/my-applications', icon: 'briefcase', value: data.applications.length, label: 'Applications', note: applicationsNote },
      ],
      donutTitle: 'Your activity',
      donutLabel: 'requests',
      segments,
    };
  }, [data, isAdmin]);

  return (
    <main className="dashboard-shell">
      <DashboardHeader role={role} />
      <section className="dashboard-content">
        <header className="page-head">
          <div>
            <p className="page-date">{today}</p>
            <h1>Welcome back, {firstName}</h1>
            <p className="dashboard-lead">
              {isAdmin
                ? 'Here is what needs attention across campus clubs and events.'
                : 'Here is what is happening across your clubs and campus.'}
            </p>
          </div>
          <Link className="club-primary-link" to={isAdmin ? '/admin/clubs' : '/clubs'}>
            <Icon name={isAdmin ? 'shield' : 'compass'} size={18} />
            {isAdmin ? 'Review clubs' : 'Explore clubs'}
          </Link>
        </header>

        {failed === 'all' && <div className="club-message" role="alert">We could not load your campus data. Check that the API Gateway is running, then refresh.</div>}
        {failed === 'some' && <div className="club-message" role="status">Some figures could not be loaded and may look low.</div>}

        <div className="stat-grid">
          {(view?.stats || Array.from({ length: 4 }, () => ({ to: '#', icon: 'sparkle', value: 0, label: 'Loading', note: '' }))).map((stat, index) => (
            <StatCard key={stat.label + index} {...stat} loading={loading} />
          ))}
        </div>

        <div className="insight-grid">
          <section className="panel chart-panel" aria-labelledby="chart-title">
            <div className="panel-head">
              <div>
                <h2 id="chart-title">Events coming up</h2>
                <p>Published events per week, next six weeks</p>
              </div>
              <Link className="panel-link" to={isAdmin ? '/admin/events' : '/events'}>View all <Icon name="arrow" size={16} /></Link>
            </div>
            <StepChart data={view?.weeks || []} emptyText="No events are scheduled in the next six weeks." />
          </section>

          <section className="panel donut-panel" aria-labelledby="donut-title">
            <div className="panel-head">
              <div><h2 id="donut-title">{view?.donutTitle || 'Activity'}</h2><p>{isAdmin ? 'Across all clubs' : 'Memberships and applications'}</p></div>
            </div>
            <div className="donut-body">
              <Donut segments={view?.segments || []} centerLabel={view?.donutLabel || ''} />
              <Legend segments={view?.segments || []} />
            </div>
          </section>
        </div>

        <div className="lower-grid">
          <section className="panel" aria-labelledby="next-title">
            <div className="panel-head">
              <div><h2 id="next-title">Next on campus</h2><p>The next events from approved clubs</p></div>
            </div>
            <UpcomingList events={(view?.upcoming || []).slice(0, 4)} clubs={data?.clubs || []} emptyText="No upcoming events yet. When a club posts one, it will show up here." />
          </section>

          <section className="panel account-panel" aria-labelledby="account-title">
            <div className="panel-head"><div><h2 id="account-title">Your account</h2><p>{user?.email}</p></div></div>
            <dl className="account-list">
              <div><dt>Department</dt><dd>{user?.department || 'Not provided'}</dd></div>
              <div><dt>Semester</dt><dd>{user?.semester || 'Not provided'}</dd></div>
              <div><dt>Role</dt><dd>{isAdmin ? 'Administrator' : 'Student'}</dd></div>
            </dl>
            <Link className="panel-link" to="/profile">Open profile <Icon name="arrow" size={16} /></Link>
          </section>
        </div>
      </section>
    </main>
  );
}

function ProfilePage() {
  const { user, setUser } = useAuth();
  const role = user?.role || 'STUDENT';
  const isAdmin = role === 'ADMIN';
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    semester: String(user?.semester || 1),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setForm({
      name: user?.name || '',
      department: user?.department || '',
      semester: String(user?.semester || 1),
    });
  }, [user]);

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateMyProfile({
        name: form.name.trim(),
        department: form.department.trim(),
        semester: Number(form.semester),
      });
      setUser(updated);
      setNotice('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="dashboard-shell">
      <DashboardHeader role={role} />
      <section className="dashboard-content profile-page-content">
        <header className="page-head">
          <div>
            <p className="page-date">Account</p>
            <h1>My profile</h1>
            <p className="dashboard-lead">View and update your CampusConnect account information.</p>
          </div>
        </header>
        <div className="profile-hero">
          <div className="profile-hero-cover" aria-hidden="true" />
          <div className="profile-hero-body">
            <div className="avatar-lg">{getInitials(user?.name)}</div>
            <div className="profile-hero-id">
              <h2>{user?.name}</h2>
              <p>{user?.email}</p>
            </div>
            <span className={`role-pill ${isAdmin ? 'admin-role' : ''}`}>{isAdmin ? 'Administrator' : 'Student'}</span>
          </div>
          <dl className="profile-grid">
            <div><dt>Department</dt><dd>{user?.department || '—'}</dd></div>
            <div><dt>Semester</dt><dd>{user?.semester || '—'}</dd></div>
            <div><dt>Account role</dt><dd>{isAdmin ? 'Admin' : 'Student'}</dd></div>
            <div><dt>User ID</dt><dd className="student-user-id">{user?.id || '—'}</dd></div>
          </dl>
        </div>
        <section className="club-panel profile-edit-panel">
          <div className="club-panel-heading"><h2>Edit profile</h2><span>Updates take effect immediately</span></div>
          {notice && <div className="club-message club-message-success" role="status">{notice}</div>}
          {error && <div className="club-message" role="alert">{error}</div>}
          <form className="club-edit-form" onSubmit={handleSave}>
            <label className="club-form-field">Full name
              <input
                required
                maxLength={100}
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              />
            </label>
            <div className="club-date-fields">
              <label className="club-form-field">Department
                <input
                  required
                  list="department-options"
                  maxLength={100}
                  value={form.department}
                  onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
                />
              </label>
              <label className="club-form-field">Semester
                <select
                  required
                  value={form.semester}
                  onChange={(event) => setForm((current) => ({ ...current, semester: event.target.value }))}
                >
                  {Array.from({ length: 12 }, (_, index) => index + 1).map((semester) => (
                    <option key={semester} value={semester}>{semester}</option>
                  ))}
                </select>
              </label>
            </div>
            <datalist id="department-options">
              {departments.map((department) => <option key={department} value={department} />)}
            </datalist>
            <button className="club-button club-button-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}

function LandingPage() {
  return (
    <main className="dashboard-shell">
      <DashboardHeader role="GUEST" />
      <section className="dashboard-content landing-content">
        <div className="landing-hero">
          <p className="page-date">Campus Connect</p>
          <h1>One place for campus clubs, events, and student participation.</h1>
          <p className="dashboard-lead">
            Discover approved student clubs, explore upcoming campus events, apply for club memberships, and register for events in seconds.
          </p>
          <div className="landing-actions">
            <Link className="club-primary-link" to="/events">Explore events <Icon name="arrow" size={18} /></Link>
            <Link className="club-secondary-link" to="/clubs">Browse clubs</Link>
            <Link className="club-secondary-link" to="/login">Sign in</Link>
            <Link className="club-secondary-link" to="/register">Create student account</Link>
          </div>
        </div>
        <div className="landing-grid">
          <article className="club-panel">
            <h2>For Students</h2>
            <p>Browse approved campus clubs, request membership, filter upcoming events, and manage your seat registrations.</p>
          </article>
          <article className="club-panel">
            <h2>For Club Coordinators</h2>
            <p>Update club details, review membership requests, draft and submit events for approval, and view event participants.</p>
          </article>
          <article className="club-panel">
            <h2>For Administrators</h2>
            <p>Review new club proposals, assign initial coordinators, approve submitted events, and track campus-wide activity.</p>
          </article>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes
        LandingPage={LandingPage}
        AuthPage={AuthPage}
        DashboardPage={Dashboard}
        ProfilePage={ProfilePage}
        Header={DashboardHeader}
        ExploreClubsPage={ExploreClubsPage}
        ClubDetailsPage={ClubDetailsPage}
        CreateClubPage={CreateClubPage}
        MyClubsPage={MyClubsPage}
        MyPositionApplicationsPage={MyPositionApplicationsPage}
        AdminClubApprovalsPage={AdminClubApprovalsPage}
        AdminEventsPage={AdminEventsPage}
        ClubEventsPage={ClubEventsPage}
        EventDetailsPage={EventDetailsPage}
        MyRegistrationsPage={MyRegistrationsPage}
        CoordinatorClubPage={CoordinatorClubPage}
      />
    </AuthProvider>
  );
}

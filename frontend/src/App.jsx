import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';
import {
  AdminClubApprovalsPage,
  ClubDetailsPage,
  CoordinatorClubPage,
  CreateClubPage,
  ExploreClubsPage,
  MyClubsPage,
} from './pages/ClubPages.jsx';

const initialRegistration = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  department: 'Computer Science and Engineering',
  semester: '5',
};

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

function PasswordField({ id, label, value, onChange, placeholder = 'Enter your password', autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      <div className="password-wrap">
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
    </div>
  );
}

function Alert({ type = 'error', children }) {
  if (!children) return null;
  return <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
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
        <span className="form-kicker">WELCOME BACK</span>
        <h2>Sign in to your<br /><span>campus community.</span></h2>
        <p>Pick up where you left off.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <Alert type="success">{successMessage}</Alert>
        <div className="field-group">
          <label htmlFor="login-email">College email</label>
          <input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@college.edu" autoComplete="username" required />
        </div>
        <PasswordField id="login-password" label="Password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? <><span className="button-spinner" /> Signing in...</> : <>Sign in <span>↗</span></>}
        </button>
      </form>
      <p className="switch-copy">New to CampusConnect? <button type="button" onClick={onShowRegister}>Create an account</button></p>
      <p className="form-footnote">By continuing, you agree to use your campus account responsibly.</p>
    </>
  );
}

function RegisterForm({ onRegister, onShowLogin }) {
  const [form, setForm] = useState(initialRegistration);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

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
        department: form.department,
        semester: Number(form.semester),
      });
      setSuccess('Your student account was created. You can now sign in.');
      setForm(initialRegistration);
    } catch (err) {
      setError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="form-heading register-heading">
        <span className="form-kicker">GET STARTED</span>
        <h2>Make campus<br /><span>more yours.</span></h2>
        <p>Create your student account to get connected.</p>
      </div>
      <form className="auth-form register-form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <Alert type="success">{success}</Alert>
        <div className="field-group">
          <label htmlFor="register-name">Full name</label>
          <input id="register-name" type="text" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Your full name" autoComplete="name" maxLength={100} required />
        </div>
        <div className="field-group">
          <label htmlFor="register-email">College email</label>
          <input id="register-email" type="email" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="you@college.edu" autoComplete="email" maxLength={150} required />
        </div>
        <div className="field-row">
          <div className="field-group">
            <label htmlFor="register-department">Department</label>
            <input id="register-department" type="text" value={form.department} onChange={(event) => update('department', event.target.value)} placeholder="e.g. CSE" maxLength={100} required />
          </div>
          <div className="field-group semester-field">
            <label htmlFor="register-semester">Semester</label>
            <select id="register-semester" value={form.semester} onChange={(event) => update('semester', event.target.value)} required>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((semester) => <option key={semester} value={semester}>{semester}{semester === 1 ? 'st' : semester === 2 ? 'nd' : semester === 3 ? 'rd' : 'th'}</option>)}
            </select>
          </div>
        </div>
        <PasswordField id="register-password" label="Password" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder="At least 8 characters" autoComplete="new-password" />
        <PasswordField id="register-confirm-password" label="Confirm password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} placeholder="Re-enter your password" autoComplete="new-password" />
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? <><span className="button-spinner" /> Creating account...</> : <>Create account <span>↗</span></>}
        </button>
        <p className="role-note"><span>✓</span> New accounts are registered with the Student role.</p>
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
        message: 'Your account was created successfully. Sign in with your new credentials.',
      },
    });
  }

  return (
    <main className="page-shell">
      <MarketingPanel />
      <section className="form-panel">
        <div className="mobile-brand"><BrandMark /></div>
        <div className="form-panel-top"><span>YOUR CAMPUS. YOUR COMMUNITY.</span><span className="secure-label"><i /> SECURE ACCESS</span></div>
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
        <div className="form-panel-bottom"><span>© {new Date().getFullYear()} CAMPUSCONNECT</span><span>MADE FOR STUDENT LIFE</span></div>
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
  const { logout } = useAuth();
  const dashboardPath = role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard';

  return (
    <header className="dashboard-header">
      <BrandMark />
      <nav className="dashboard-nav" aria-label="Main navigation">
        <NavLink to={dashboardPath} end>Dashboard</NavLink>
        {role === 'ADMIN' ? (
          <NavLink to="/admin/clubs">Club approvals</NavLink>
        ) : (
          <>
            <NavLink to="/clubs">Explore clubs</NavLink>
            <NavLink to="/my-clubs">My clubs</NavLink>
          </>
        )}
        <NavLink to="/profile">My Profile</NavLink>
      </nav>
      <button className="logout-button" onClick={logout}>Sign out <span>↗</span></button>
    </header>
  );
}

function Dashboard({ role }) {
  const { user } = useAuth();
  const isAdmin = role === 'ADMIN';
  const firstName = user?.name?.trim().split(/\s+/)[0] || (isAdmin ? 'Admin' : 'Student');
  const dashboardTitle = isAdmin ? 'ADMIN WORKSPACE' : 'STUDENT WORKSPACE';

  if (!isAdmin) {
    return (
      <main className="dashboard-shell">
        <DashboardHeader role={role} />
        <section className="dashboard-content student-dashboard-content">
          <div className="welcome-badge"><span /> YOUR STUDENT DASHBOARD</div>
          <div className="student-dashboard-heading">
            <div>
              <h1>Welcome back,<br /><em>{firstName}.</em></h1>
              <p className="dashboard-lead">Your campus life starts here. Keep your profile close and find your place in the campus community.</p>
            </div>
            <div className="student-avatar" aria-hidden="true">{getInitials(user?.name)}</div>
          </div>

          <section className="student-account-card" aria-label="Your student profile">
            <div className="student-account-heading">
              <div>
                <span className="profile-label">YOUR CAMPUS CONNECT ACCOUNT</span>
                <h2>{user?.name || 'Student'}</h2>
                <p>{user?.email}</p>
              </div>
              <span className="role-pill">STUDENT</span>
            </div>
            <div className="student-account-details">
              <div><span>DEPARTMENT</span><b>{user?.department || 'Not provided'}</b></div>
              <div><span>SEMESTER</span><b>{user?.semester || 'Not provided'}</b></div>
              <div><span>USER ID</span><b className="student-user-id">{user?.id || '—'}</b></div>
              <NavLink to="/profile">View profile <span aria-hidden="true">↗</span></NavLink>
            </div>
          </section>

          <div className="student-section-heading dashboard-feature-heading">
            <div>
              <span className="profile-label">FEATURE TRACKER</span>
              <h2>What can you do?</h2>
            </div>
            <p>Available features have an action button. Planned features are marked clearly.</p>
          </div>
          <div className="student-activity-grid">
            <Link className="student-activity-card student-activity-card-link" to="/clubs">
              <div className="student-card-topline">
                <span className="student-activity-icon">⌕</span>
                <span className="feature-status feature-status-ready">AVAILABLE</span>
              </div>
              <h3>Explore clubs</h3>
              <p>Browse approved campus clubs and request to join.</p>
              <span className="student-card-action">Browse clubs <span aria-hidden="true">→</span></span>
            </Link>
            <Link className="student-activity-card student-activity-card-link" to="/my-clubs">
              <div className="student-card-topline">
                <span className="student-activity-icon student-activity-green">✳</span>
                <span className="feature-status feature-status-ready">AVAILABLE</span>
              </div>
              <h3>My clubs</h3>
              <p>Track memberships and see the status of your requests.</p>
              <span className="student-card-action">View memberships <span aria-hidden="true">→</span></span>
            </Link>
            <article className="student-activity-card student-activity-card-planned">
              <div className="student-card-topline">
                <span className="student-activity-icon student-activity-orange">✦</span>
                <span className="feature-status">IN DEVELOPMENT</span>
              </div>
              <h3>My registrations</h3>
              <p>See the campus events you have registered for, all in one place.</p>
            </article>
            <article className="student-activity-card student-activity-card-planned">
              <div className="student-card-topline">
                <span className="student-activity-icon student-activity-purple">◷</span>
                <span className="feature-status">IN DEVELOPMENT</span>
              </div>
              <h3>Upcoming events</h3>
              <p>Discover what is happening on campus and plan what you want to attend.</p>
            </article>
          </div>
        </section>
        <footer className="dashboard-footer">CAMPUSCONNECT <span>YOUR CAMPUS. YOUR COMMUNITY.</span></footer>
      </main>
    );
  }

  return (
    <main className="dashboard-shell">
      <DashboardHeader role={role} />
      <section className="dashboard-content admin-dashboard-content">
        <div className="welcome-badge"><span /> {dashboardTitle}</div>
        <h1>Welcome back,<br /><em>{firstName}.</em></h1>
        <p className="dashboard-lead">Your admin workspace. Open an available feature to manage campus activity.</p>
        <div className="profile-card">
          <div className="avatar">{getInitials(user?.name)}</div>
          <div className="profile-main"><span className="profile-label">SIGNED IN AS</span><h2>{user?.name}</h2><p>{user?.email}</p></div>
          <span className={`role-pill ${isAdmin ? 'admin-role' : ''}`}>{user?.role || role}</span>
          <div className="profile-details">
            <div><span>DEPARTMENT</span><b>{user?.department || '—'}</b></div>
            <div><span>SEMESTER</span><b>{user?.semester || '—'}</b></div>
            <div><span>ACCOUNT</span><b className="account-active"><i /> Active</b></div>
          </div>
        </div>
        <div className="student-section-heading dashboard-feature-heading">
          <div><span className="profile-label">FEATURE TRACKER</span><h2>Admin tools</h2></div>
          <p>Available tools are ready to use. Upcoming tools are still in development.</p>
        </div>
        <div className="dashboard-shortcuts">
          <Link className="shortcut-card shortcut-card-link" to="/admin/clubs">
            <span className="shortcut-icon">⌘</span>
            <div className="shortcut-copy"><b>Club approvals</b><p>Review club requests and assign coordinators.</p><span className="feature-status feature-status-ready">AVAILABLE</span></div>
            <span className="shortcut-action">Open <span aria-hidden="true">→</span></span>
          </Link>
          <article className="shortcut-card shortcut-card-planned">
            <span className="shortcut-icon shortcut-orange">✦</span>
            <div className="shortcut-copy"><b>Event approvals</b><p>Review events submitted by coordinators.</p><span className="feature-status">IN DEVELOPMENT</span></div>
          </article>
        </div>
      </section>
      <footer className="dashboard-footer">CAMPUSCONNECT <span>YOUR CAMPUS. YOUR COMMUNITY.</span></footer>
    </main>
  );
}

function ProfilePage() {
  const { user } = useAuth();
  const role = user?.role || 'STUDENT';

  return (
    <main className="dashboard-shell">
      <DashboardHeader role={role} />
      <section className="dashboard-content profile-page-content">
        <div className="welcome-badge"><span /> ACCOUNT SETTINGS</div>
        <h1>My <em>profile.</em></h1>
        <p className="dashboard-lead">Your CampusConnect account information.</p>
        <div className="profile-card profile-page-card">
          <div className="avatar">{getInitials(user?.name)}</div>
          <div className="profile-main"><span className="profile-label">ACCOUNT HOLDER</span><h2>{user?.name}</h2><p>{user?.email}</p></div>
          <span className={`role-pill ${role === 'ADMIN' ? 'admin-role' : ''}`}>{role}</span>
          <div className="profile-details">
            <div><span>DEPARTMENT</span><b>{user?.department || '—'}</b></div>
            <div><span>SEMESTER</span><b>{user?.semester || '—'}</b></div>
            <div><span>GLOBAL ROLE</span><b>{role}</b></div>
            <div><span>USER ID</span><b className="student-user-id">{user?.id || '—'}</b></div>
          </div>
        </div>
        <div className="next-step-card"><div className="next-step-icon">✳</div><div><b>Profile editing is the next enhancement.</b><p>Your profile is currently read-only. We will connect the edit form to PUT /api/users/me after confirming the backend request fields.</p></div></div>
      </section>
      <footer className="dashboard-footer">CAMPUSCONNECT <span>YOUR CAMPUS. YOUR COMMUNITY.</span></footer>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes
        AuthPage={AuthPage}
        DashboardPage={Dashboard}
        ProfilePage={ProfilePage}
        Header={DashboardHeader}
        ExploreClubsPage={ExploreClubsPage}
        ClubDetailsPage={ClubDetailsPage}
        CreateClubPage={CreateClubPage}
        MyClubsPage={MyClubsPage}
        AdminClubApprovalsPage={AdminClubApprovalsPage}
        CoordinatorClubPage={CoordinatorClubPage}
      />
    </AuthProvider>
  );
}

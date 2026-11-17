import { useEffect, useState } from 'react';
import { fetchMyProfile, loginStudent, registerStudent } from './api.js';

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

function AuthPage({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [registrationNotice, setRegistrationNotice] = useState('');

  async function handleRegister(formData) {
    await onRegister(formData);
    setRegisteredEmail(formData.email);
    setRegistrationNotice('Your account was created successfully. Sign in with your new credentials.');
    setMode('login');
  }

  return (
    <main className="page-shell">
      <MarketingPanel />
      <section className="form-panel">
        <div className="mobile-brand"><BrandMark /></div>
        <div className="form-panel-top"><span>YOUR CAMPUS. YOUR COMMUNITY.</span><span className="secure-label"><i /> SECURE ACCESS</span></div>
        <div className="form-content" key={mode}>
          {mode === 'login' ? (
            <LoginForm onLogin={onLogin} onShowRegister={() => { setRegistrationNotice(''); setMode('register'); }} initialEmail={registeredEmail} successMessage={registrationNotice} />
          ) : (
            <RegisterForm onRegister={handleRegister} onShowLogin={() => setMode('login')} />
          )}
        </div>
        <div className="form-panel-bottom"><span>© {new Date().getFullYear()} CAMPUSCONNECT</span><span>MADE FOR STUDENT LIFE</span></div>
      </section>
    </main>
  );
}

function Dashboard({ user, onLogout }) {
  const initials = (user?.name || 'Student')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header"><BrandMark /><button className="logout-button" onClick={onLogout}>Sign out <span>↗</span></button></header>
      <section className="dashboard-content">
        <div className="welcome-badge"><span /> AUTHENTICATED SESSION</div>
        <h1>You're connected,<br /><em>{user?.name?.split(' ')[0] || 'Student'}.</em></h1>
        <p className="dashboard-lead">Your CampusConnect account is ready. This is the starting point for your campus dashboard.</p>
        <div className="profile-card">
          <div className="avatar">{initials}</div>
          <div className="profile-main"><span className="profile-label">SIGNED IN AS</span><h2>{user?.name}</h2><p>{user?.email}</p></div>
          <span className={`role-pill ${user?.role === 'ADMIN' ? 'admin-role' : ''}`}>{user?.role || 'STUDENT'}</span>
          <div className="profile-details">
            <div><span>DEPARTMENT</span><b>{user?.department || '—'}</b></div>
            <div><span>SEMESTER</span><b>{user?.semester || '—'}</b></div>
            <div><span>ACCOUNT</span><b className="account-active"><i /> Active</b></div>
          </div>
        </div>
        <div className="next-step-card"><div className="next-step-icon">✳</div><div><b>Your campus space is coming together.</b><p>Club discovery, event listings, and your personal dashboard will connect here next.</p></div></div>
      </section>
      <footer className="dashboard-footer">CAMPUSCONNECT <span>YOUR CAMPUS. YOUR COMMUNITY.</span></footer>
    </main>
  );
}

export default function App() {
  const [auth, setAuth] = useState(() => ({ token: sessionStorage.getItem('cc_token') || '', user: null }));
  const [checkingSession, setCheckingSession] = useState(Boolean(sessionStorage.getItem('cc_token')));

  useEffect(() => {
    const token = sessionStorage.getItem('cc_token');
    if (!token) return;

    let active = true;
    fetchMyProfile(token)
      .then((user) => {
        if (active) setAuth({ token, user });
      })
      .catch(() => {
        sessionStorage.removeItem('cc_token');
        if (active) setAuth({ token: '', user: null });
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => { active = false; };
  }, []);

  async function handleLogin(credentials) {
    const result = await loginStudent(credentials);
    if (!result?.token || !result?.user) {
      throw new Error('The login response did not contain a token and user profile.');
    }
    sessionStorage.setItem('cc_token', result.token);
    setAuth({ token: result.token, user: result.user });
  }

  async function handleRegister(formData) {
    await registerStudent(formData);
  }

  function handleLogout() {
    sessionStorage.removeItem('cc_token');
    setAuth({ token: '', user: null });
  }

  if (checkingSession) {
    return <div className="loading-screen"><div className="loading-mark"><span /><span /><span /><span /></div><p>Checking your session...</p></div>;
  }

  return auth.token && auth.user
    ? <Dashboard user={auth.user} onLogout={handleLogout} />
    : <AuthPage onLogin={handleLogin} onRegister={handleRegister} />;
}

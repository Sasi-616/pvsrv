import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Arrow } from '../components/Icons.jsx';
import '../styles/admin.css';

/** Only same-site studio paths are allowed as the page to return to. */
export function safeNext(next) {
  return /^\/admin(\/(?!login)[\w\-./]*)?(\?[^\s]*)?$/.test(next || '') && !next.includes('//') ? next : '/admin';
}

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get('next'));
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [show, setShow] = useState(false);
  const forgot = useRef(null);
  const pass = useRef(null);

  useEffect(() => {
    document.title = 'Sign In | CMS Studio';
    document.body.classList.add('admin-body');
    api('/api/auth/me').then(d => {
      if (d.signedIn) navigate(next, { replace: true });
      else if (d.configured === false) setAlert({ type: 'error', text: 'Admin sign-in is not set up yet. Set the ADMIN_EMAIL and ADMIN_PASSWORD_HASH secrets in Cloudflare (see DEPLOY_CLOUDFLARE.md).' });
    }).catch(() => {});
    return () => document.body.classList.remove('admin-body');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async e => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.currentTarget));
    if (!email.trim() || !password) { setAlert({ type: 'error', text: 'Please enter your email and password.' }); return; }
    setBusy(true);
    setAlert(null);
    try {
      await api('/api/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      setAlert({ type: 'success', text: 'Signed in. Opening CMS Studio…' });
      navigate(next, { replace: true });
    } catch (err) {
      setBusy(false);
      setAlert({ type: 'error', text: err.message });
      pass.current?.select();
    }
  };

  return (
    <div className="login-viewport">
      <div className="ambient-glow-1" /><div className="ambient-glow-2" />
      <div className="login-card-container">
        <div className="login-card">
          <div className="login-brand-header">
            <Link to="/" className="login-logo-link" title="Return to the public site"><img src="/assets/logo.png" alt="PVS Ravindra Varma" className="login-logo-img" /></Link>
            <div className="login-badge-secure"><span>Authorized Management Only</span></div>
            <h1 className="login-title">Executive CMS Studio</h1>
            <p className="login-subtitle">Sign in to manage stories, books, quizzes and messages</p>
          </div>
          {alert && <div id="loginAlert" role="alert" className={`login-alert is-${alert.type}`}>{alert.text}</div>}
          <form id="adminLoginForm" onSubmit={submit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="adminEmail">Admin Email</label>
              <div className="input-with-icon">
                <input type="email" id="adminEmail" name="email" className="admin-input" placeholder="you@example.com" required autoComplete="username" autoFocus />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="adminPassword">Password</label>
              <div className="input-with-icon">
                <input ref={pass} type={show ? 'text' : 'password'} id="adminPassword" name="password" className="admin-input" placeholder="Enter your password" required autoComplete="current-password" />
                <button type="button" className="password-toggle-btn" aria-label="Show or hide the password" aria-pressed={show} onClick={() => setShow(s => !s)}>{show ? '🙈' : '👁'}</button>
              </div>
            </div>
            <div className="form-row-utility">
              <span className="login-hint">You stay signed in for 12 hours.</span>
              <button type="button" className="link-gold link-btn" onClick={() => forgot.current.showModal()}>Forgot password?</button>
            </div>
            <button type="submit" className="btn-admin-primary" id="loginSubmitBtn" disabled={busy}>
              {busy && <span className="spinner" style={{ display: 'inline-block' }} />}
              <span>{busy ? 'Checking…' : 'Sign In to CMS Studio'}</span>{!busy && <Arrow size={16} />}
            </button>
          </form>
          <div className="login-footer-links"><Link to="/" className="login-back-site"><span>← Back to Public Website</span></Link></div>
        </div>
      </div>
      <dialog className="cmd-dialog" ref={forgot}>
        <div className="cmd-box login-forgot">
          <h3>Resetting the password</h3>
          <p>The admin password is kept as a secret in the Cloudflare dashboard, not on this page. Whoever manages the website can set a new one: run <code>npm run hash-password</code>, then paste the result into the <code>ADMIN_PASSWORD_HASH</code> secret of the Pages project.</p>
          <div className="login-forgot-actions"><button type="button" className="btn-action-primary" onClick={() => forgot.current.close()}>Understood</button></div>
        </div>
      </dialog>
    </div>
  );
}

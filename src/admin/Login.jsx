import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import '../styles/login.css';

/** Only same-site studio paths are allowed as the page to return to. */
export function safeNext(next) {
  return /^\/admin(\/(?!login)[\w\-./]*)?(\?[^\s]*)?$/.test(next || '') && !next.includes('//') ? next : '/admin';
}

const REMEMBER_KEY = 'pvsrv.studio.email';

const Svg = ({ children, size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const MailIcon = () => <Svg><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></Svg>;
const KeyIcon = () => <Svg><circle cx="8" cy="15" r="4" /><path d="m10.85 12.15 8.65-8.65" /><path d="m18 5 2 2" /><path d="m15 8 2 2" /></Svg>;
const EyeIcon = () => <Svg><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Svg>;
const EyeOffIcon = () => <Svg><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.4 3.4" /><path d="M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /><path d="m3 3 18 18" /></Svg>;
const SignInIcon = () => <Svg size={19}><path d="M15 3h3a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-3" /><path d="m10 17 5-5-5-5" /><path d="M15 12H3" /></Svg>;
const ShieldIcon = () => <Svg size={18}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></Svg>;
const LockIcon = () => <Svg size={18}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></Svg>;
const ClockIcon = () => <Svg size={18}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>;
const AlertIcon = () => <Svg size={18}><circle cx="12" cy="12" r="9" /><path d="M12 8v5" /><path d="M12 16.5h.01" /></Svg>;
const CheckIcon = () => <Svg size={18}><circle cx="12" cy="12" r="9" /><path d="m8.5 12 2.5 2.5 4.5-5" /></Svg>;
const ExternalIcon = () => <Svg size={16}><path d="M14 4h6v6" /><path d="M20 4 10 14" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></Svg>;

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get('next'));
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState(null);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [savedEmail] = useState(() => { try { return localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; } });
  const [remember, setRemember] = useState(Boolean(savedEmail));
  const forgot = useRef(null);
  const emailRef = useRef(null);
  const pass = useRef(null);

  useEffect(() => {
    document.title = 'Sign In | CMS Studio · PVS Ravindra Varma';
    document.body.classList.add('login-body');
    (savedEmail ? pass : emailRef).current?.focus();
    api('/api/auth/me').then(d => {
      if (d.signedIn) navigate(next, { replace: true });
      else if (d.configured === false) setAlert({ type: 'error', text: 'Admin sign-in is not set up yet. Add the ADMIN_EMAIL and ADMIN_PASSWORD_HASH secrets to the Worker in Cloudflare (see DEPLOY_CLOUDFLARE.md).' });
    }).catch(() => {});
    return () => document.body.classList.remove('login-body');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async e => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.currentTarget));
    if (!email.trim() || !password) {
      setAlert({ type: 'error', text: 'Please enter your email address and password.' });
      (email.trim() ? pass : emailRef).current?.focus();
      return;
    }
    setBusy(true);
    setAlert(null);
    try {
      await api('/api/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      try { remember ? localStorage.setItem(REMEMBER_KEY, email.trim()) : localStorage.removeItem(REMEMBER_KEY); } catch { /* private mode */ }
      setAlert({ type: 'success', text: 'Signed in. Opening the studio…' });
      navigate(next, { replace: true });
    } catch (err) {
      setBusy(false);
      setAlert({ type: 'error', text: err.message });
      pass.current?.select();
    }
  };

  return (
    <div className="lg-shell">
      <aside className="lg-visual" aria-hidden="true">
        <img src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="60vw" alt="" className="lg-visual-img" />
        <div className="lg-visual-shade" />
        <span className="lg-visual-tag">CMS Studio</span>
        <div className="lg-visual-copy">
          <p className="lg-visual-title">When people grow,<br />organizations thrive.</p>
          <p className="lg-visual-lead">Publish stories, books, quizzes and videos, and answer every enquiry, all from one studio.</p>
          <ul className="lg-visual-features">
            <li>Stories &amp; articles</li><li>Books &amp; reader</li><li>Quizzes</li><li>Enquiries</li>
          </ul>
        </div>
      </aside>

      <main className="lg-panel">
        <header className="lg-top">
          <Link to="/" className="lg-logo" title="Go to the website">
            <img src="/assets/img/logo-full.png" alt="PVS Ravindra Varma" width="640" height="307" />
          </Link>
          <Link to="/" className="lg-top-link"><ExternalIcon /><span>Visit website</span></Link>
        </header>

        <div className="lg-body">
          <h1 className="lg-title">Welcome back</h1>
          <p className="lg-subtitle">Sign in to manage stories, books, quizzes and enquiries.</p>

          {alert && (
            <div id="loginAlert" role="alert" className={`login-alert lg-alert is-${alert.type}`}>
              <span className="lg-alert-icon">{alert.type === 'error' ? <AlertIcon /> : <CheckIcon />}</span>
              <span>{alert.text}</span>
            </div>
          )}

          <form id="adminLoginForm" className="lg-form" onSubmit={submit} noValidate>
            <div className="lg-field">
              <label className="lg-label" htmlFor="adminEmail">Email address <span className="lg-req" aria-hidden="true">*</span></label>
              <div className="lg-input-wrap">
                <span className="lg-input-icon"><MailIcon /></span>
                <input ref={emailRef} type="email" id="adminEmail" name="email" className="lg-input" placeholder="Enter your email address"
                  defaultValue={savedEmail} required autoComplete="username" spellCheck="false" />
              </div>
            </div>

            <div className="lg-field">
              <div className="lg-label-row">
                <label className="lg-label" htmlFor="adminPassword">Password <span className="lg-req" aria-hidden="true">*</span></label>
                <button type="button" className="lg-link" onClick={() => forgot.current.showModal()}>Forgot password?</button>
              </div>
              <div className="lg-input-wrap">
                <span className="lg-input-icon"><KeyIcon /></span>
                <input ref={pass} type={show ? 'text' : 'password'} id="adminPassword" name="password" className="lg-input has-toggle"
                  placeholder="Enter your password" required autoComplete="current-password"
                  onKeyUp={e => setCaps(e.getModifierState?.('CapsLock') || false)} onKeyDown={e => setCaps(e.getModifierState?.('CapsLock') || false)}
                  onBlur={() => setCaps(false)} aria-describedby={caps ? 'capsHint' : undefined} />
                <button type="button" className="lg-eye" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(s => !s)}>
                  {show ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {caps && <p className="lg-caps" id="capsHint" role="status"><AlertIcon /> Caps Lock is on</p>}
            </div>

            <label className="lg-check">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
              <span>Remember my email on this device</span>
            </label>

            <button type="submit" className="lg-submit" id="loginSubmitBtn" disabled={busy}>
              {busy ? <span className="lg-spinner" aria-hidden="true" /> : <SignInIcon />}
              <span>{busy ? 'Signing in…' : 'Sign In'}</span>
            </button>
          </form>

          <div className="lg-trust">
            <p className="lg-trust-title"><span>Secure sign-in</span></p>
            <ul>
              <li><span className="lg-trust-icon"><ShieldIcon /></span>Encrypted connection</li>
              <li><span className="lg-trust-icon"><LockIcon /></span>Limited sign-in attempts</li>
              <li><span className="lg-trust-icon"><ClockIcon /></span>Signs out after 12 hours</li>
            </ul>
          </div>
        </div>

        <footer className="lg-footer">
          <span>© {new Date().getFullYear()} PVS Ravindra Varma. All rights reserved.</span>
          <nav aria-label="Website links"><Link to="/">Home</Link><Link to="/contact">Contact</Link></nav>
        </footer>
      </main>

      <dialog className="lg-dialog" ref={forgot} aria-labelledby="forgotTitle">
        <h2 id="forgotTitle">Resetting the password</h2>
        <p>For security, the studio password is not stored on this page and cannot be emailed. Whoever manages the website can set a new one:</p>
        <ol>
          <li>On the project computer, run <code>npm run hash-password</code> and type the new password.</li>
          <li>In Cloudflare, open the Worker's <strong>Settings → Variables and secrets</strong> and replace <code>ADMIN_PASSWORD_HASH</code> with the result.</li>
        </ol>
        <div className="lg-dialog-actions"><button type="button" className="lg-submit is-compact" onClick={() => forgot.current.close()}>Understood</button></div>
      </dialog>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, StudioContext } from './lib.jsx';
import Dashboard from './Dashboard.jsx';
import Posts, { PostEditor } from './Posts.jsx';
import BooksAdmin from './BooksAdmin.jsx';
import QuizAdmin from './QuizAdmin.jsx';
import BulkImport from './BulkImport.jsx';
import Media from './Media.jsx';
import { Inbox, Subscribers } from './Audience.jsx';
import Settings from './Settings.jsx';
import {
  IconHome, IconPen, IconBook, IconQuiz, IconUpload, IconImage, IconInbox, IconUsers, IconSettings,
  IconPlus, IconExternal, IconLogout, IconMenu, IconClose, IconChevron
} from './icons.jsx';
import '../styles/admin.css';
import '../styles/studio.css';
import '../styles/studio-pages.css';

// [path, label, count key, icon]
const NAV = [
  ['Overview', [['', 'Dashboard', null, IconHome]]],
  ['Publishing', [
    ['posts', 'Stories & Articles', 'content_items', IconPen],
    ['books', 'Books', 'books', IconBook],
    ['quiz', 'Quizzes', 'quiz_questions', IconQuiz],
    ['import', 'Bulk Upload', null, IconUpload],
    ['media', 'Images & PDFs', 'media', IconImage]
  ]],
  ['Audience', [
    ['inbox', 'Enquiries', 'newInquiries', IconInbox],
    ['subscribers', 'Subscribers', 'subscribers', IconUsers],
    ['settings', 'Backup & Settings', null, IconSettings]
  ]]
];

const TITLES = {
  '': 'Dashboard', posts: 'Stories & Articles', books: 'Books', quiz: 'Quizzes', import: 'Bulk Upload',
  media: 'Images & PDFs', inbox: 'Enquiries', subscribers: 'Subscribers', settings: 'Backup & Settings'
};

const NEW_ITEMS = [
  ['Story or article', '/admin/posts/new', IconPen],
  ['Book', '/admin/books?new=1', IconBook],
  ['Quiz question', '/admin/quiz?new=mcq', IconQuiz],
  ['Bulk upload from Excel', '/admin/import', IconUpload],
  ['Image or PDF', '/admin/media', IconImage]
];

function pageTitle(pathname) {
  const parts = pathname.replace(/^\/admin\/?/, '').split('/');
  if (parts[0] === 'posts' && parts[1]) return parts[1] === 'new' ? 'New story or article' : 'Edit story or article';
  return TITLES[parts[0]] ?? 'Dashboard';
}

function NewMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return undefined;
    const close = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <div className="st-new" ref={ref}>
      <button type="button" className="st-btn st-btn-primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <IconPlus size={18} /><span>New</span><IconChevron size={16} className="st-new-chevron" />
      </button>
      {open && (
        <div className="st-new-menu" role="menu">
          {NEW_ITEMS.map(([label, to, Icon]) => (
            <button type="button" role="menuitem" key={label} onClick={() => { setOpen(false); navigate(to); }}>
              <span className="st-new-icon"><Icon size={18} /></span>{label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Studio() {
  const [me, setMe] = useState(null);
  const [status, setStatus] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const toast = useCallback((msg, kind = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), kind === 'error' ? 6000 : 3200);
  }, []);
  const refreshStatus = useCallback(() => api('/api/status', { allow401: true }).then(s => { setStatus(s); return s; }).catch(() => null), []);

  useEffect(() => {
    document.body.classList.add('admin-body');
    api('/api/auth/me', { allow401: true })
      .then(d => { if (!d.signedIn) throw new Error(); setMe(d); })
      .catch(() => { location.href = '/admin/login?next=' + encodeURIComponent(location.pathname); });
    refreshStatus();
    return () => document.body.classList.remove('admin-body');
  }, [refreshStatus]);

  const title = pageTitle(pathname);
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
    document.title = `${title} | CMS Studio`;
  }, [pathname, title]);

  useEffect(() => {
    document.body.classList.toggle('st-menu-open', menu);
    if (!menu) return undefined;
    const esc = e => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [menu]);

  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST', allow401: true }); } catch (e) { /* signed out anyway */ }
    navigate('/admin/login', { replace: true });
  };

  const count = key => key && status ? (key === 'newInquiries' ? status.newInquiries : status.counts?.[key]) ?? 0 : null;
  const allOk = status && status.database && status.storage && status.adminLogin;

  if (!me) return <div className="app-loading admin-loading" role="status">Opening the studio…</div>;

  return (
    <StudioContext.Provider value={{ toast, status, refreshStatus, me, logout }}>
      <div className="st-shell">
        <aside className={`st-side${menu ? ' is-open' : ''}`} id="cmsSidebar" aria-label="Studio menu">
          <div className="st-side-head">
            <Link to="/admin" className="st-brand" title="Studio dashboard">
              <img src="/assets/img/logo-full.png" alt="PVS Ravindra Varma" width="640" height="307" />
            </Link>
            <span className="st-brand-tag">CMS Studio</span>
            <button type="button" className="st-icon-btn st-side-close" aria-label="Close menu" onClick={() => setMenu(false)}><IconClose /></button>
          </div>

          <nav className="st-nav" aria-label="Studio sections">
            {NAV.map(([group, items]) => (
              <div className="st-nav-group" key={group}>
                <div className="st-nav-label">{group}</div>
                <ul>
                  {items.map(([path, label, key, Icon]) => {
                    const n = count(key);
                    const alert = key === 'newInquiries' && n > 0;
                    return (
                      <li key={label}>
                        <NavLink to={`/admin${path ? '/' + path : ''}`} end={!path} data-tab={path || 'dashboard'}
                          className={({ isActive }) => `st-nav-link${isActive ? ' active' : ''}`}>
                          <Icon size={19} />
                          <span className="st-nav-text">{label}</span>
                          {n != null && <span className={`nav-badge-count st-count${alert ? ' is-alert' : ''}`} data-count={path}>{n}</span>}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="st-side-foot">
            <div className="st-profile">
              <img src="/assets/ravindravarma.jpeg" alt="" className="st-avatar" width="40" height="40" />
              <div className="st-profile-text">
                <div className="st-profile-name">PVS Ravindra Varma</div>
                <div className="st-profile-mail" id="adminEmailLabel" title={me.email}>{me.email}</div>
              </div>
            </div>
            <button type="button" className="st-signout" id="logoutBtn" onClick={logout}><IconLogout size={18} /><span>Sign out</span></button>
          </div>
        </aside>
        {menu && <div className="st-scrim" onClick={() => setMenu(false)} aria-hidden="true" />}

        <div className="st-main">
          <header className="st-top">
            <div className="st-top-left">
              <button type="button" className="st-icon-btn st-menu-btn" aria-label="Open menu" aria-controls="cmsSidebar" aria-expanded={menu} onClick={() => setMenu(true)}><IconMenu /></button>
              <div>
                <div className="st-crumb">CMS Studio</div>
                <div className="st-page-title">{title}</div>
              </div>
            </div>
            <div className="st-top-right">
              {status && (status.database
                ? <span className={`st-status ${allOk ? 'ok' : 'warn'}`} id="dbStatusPill" title={allOk ? 'Database, storage and sign-in are all working' : 'Some services need attention: see the dashboard'}>
                    <span className="st-dot" />{allOk ? 'Database connected' : 'Database connected · check services'}
                  </span>
                : <span className="st-status bad" id="dbStatusPill"><span className="st-dot" />{status.databaseError || 'Database not connected'}</span>)}
              <a href="/" target="_blank" rel="noopener" className="st-btn st-btn-ghost st-hide-sm"><IconExternal size={17} /><span>View website</span></a>
              <NewMenu />
            </div>
          </header>

          <main className="st-content">
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="posts" element={<Posts />} />
              <Route path="posts/new" element={<PostEditor />} />
              <Route path="posts/:id" element={<PostEditor />} />
              <Route path="books" element={<BooksAdmin />} />
              <Route path="quiz" element={<QuizAdmin />} />
              <Route path="import" element={<BulkImport />} />
              <Route path="media" element={<Media />} />
              <Route path="inbox" element={<Inbox />} />
              <Route path="subscribers" element={<Subscribers />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Dashboard />} />
            </Routes>
          </main>
        </div>
      </div>
      <div className="toast-container" id="toastContainer" aria-live="polite">
        {toasts.map(t => <div key={t.id} className={`admin-toast ${t.kind}`}>{t.msg}</div>)}
      </div>
    </StudioContext.Provider>
  );
}

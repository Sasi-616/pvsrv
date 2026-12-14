import { useCallback, useEffect, useState } from 'react';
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
import '../styles/admin.css';

const NAV = [
  ['Overview', [['', 'Dashboard', null]]],
  ['Publishing', [['posts', 'Stories & Articles', 'content_items'], ['books', 'Books', 'books'], ['quiz', 'Quizzes', 'quiz_questions'], ['import', 'Bulk Upload', null], ['media', 'Images & PDFs', 'media']]],
  ['Audience', [['inbox', 'Enquiries', 'newInquiries'], ['subscribers', 'Subscribers', 'subscribers'], ['settings', 'Backup & Settings', null]]]
];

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
    document.title = 'CMS Studio | PVS Ravindra Varma';
    document.body.classList.add('admin-body');
    api('/api/auth/me', { allow401: true })
      .then(d => { if (!d.signedIn) throw new Error(); setMe(d); })
      .catch(() => { location.href = '/admin/login?next=' + encodeURIComponent(location.pathname); });
    refreshStatus();
    return () => document.body.classList.remove('admin-body');
  }, [refreshStatus]);

  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [pathname]);

  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST', allow401: true }); } catch (e) { /* signed out anyway */ }
    navigate('/admin/login', { replace: true });
  };

  const count = key => key && status ? (key === 'newInquiries' ? status.newInquiries : status.counts?.[key]) ?? 0 : null;

  if (!me) return <div className="app-loading admin-loading" role="status">Opening the studio…</div>;

  return (
    <StudioContext.Provider value={{ toast, status, refreshStatus }}>
      <div className="cms-layout">
        <aside className={`cms-sidebar${menu ? ' mobile-open' : ''}`} id="cmsSidebar">
          <div className="cms-sidebar-header">
            <Link to="/" className="cms-brand-lockup" title="Visit the public website">
              <img src="/assets/logo.png" alt="PVS Ravindra Varma" className="cms-brand-logo" />
              <div><div className="cms-brand-title">PVS VARMA</div><span className="cms-badge-tag">CMS Studio</span></div>
            </Link>
            <button type="button" className="sidebar-toggle-btn" aria-label="Close menu" onClick={() => setMenu(false)}>✕</button>
          </div>
          <nav className="cms-sidebar-nav" aria-label="Studio sections">
            {NAV.map(([group, items]) => (
              <div key={group}>
                <div className="nav-section-label">{group}</div>
                <ul className="nav-menu-list">
                  {items.map(([path, label, key]) => (
                    <li className="nav-menu-item" key={label}>
                      <NavLink to={`/admin${path ? '/' + path : ''}`} end={!path} data-tab={path || 'dashboard'} className={({ isActive }) => `nav-menu-link${isActive ? ' active' : ''}`}>
                        <span className="nav-link-left"><span>{label}</span></span>
                        {count(key) != null && <span className="nav-badge-count" data-count={path}>{count(key)}</span>}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="cms-sidebar-footer">
            <div className="admin-profile-pill">
              <img src="/assets/ravindravarma.jpeg" alt="" className="admin-avatar" />
              <div className="admin-profile-info"><div className="admin-name">PVS Ravindra Varma</div><div className="admin-role" id="adminEmailLabel">{me.email}</div></div>
              <button type="button" className="btn-sidebar-logout" id="logoutBtn" title="Sign out" aria-label="Sign out" onClick={logout}>⎋</button>
            </div>
          </div>
        </aside>

        <div className="cms-main-wrapper">
          <header className="cms-topbar">
            <div className="topbar-left">
              <button type="button" className="mobile-menu-open-btn" aria-label="Open menu" onClick={() => setMenu(true)}>☰</button>
              {status && (status.database
                ? <span className="studio-pill ok" id="dbStatusPill">Database connected</span>
                : <span className="studio-pill bad" id="dbStatusPill">{status.databaseError || 'Database not connected'}</span>)}
            </div>
            <div className="topbar-right">
              <button type="button" className="btn-action-primary" onClick={() => navigate('/admin/posts/new')}><span>+ New Story / Article</span></button>
              <a href="/" target="_blank" rel="noopener" className="btn-view-site"><span>Public Site</span></a>
            </div>
          </header>
          <main className="cms-body-container">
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

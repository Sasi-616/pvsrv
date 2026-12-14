import { Link, useNavigate } from 'react-router-dom';
import { useAdmin, useStudio, StatusBadge, sectionTitle, categoryTitle } from './lib.jsx';
import { fmtDate, fmtDateTime } from '../lib/format.js';
import {
  IconPen, IconBook, IconQuiz, IconUpload, IconImage, IconInbox, IconUsers, IconArrow,
  IconDatabase, IconCloud, IconLock, IconMail, IconSheet
} from './icons.jsx';

/** The website's services and whether each one is working (also used on the Settings page). */
export function ServiceList({ status, id }) {
  if (!status) return <ul className="st-services" id={id}><li className="st-service">Checking…</li></ul>;
  const items = [
    ['Database', 'Cloudflare D1', IconDatabase, status.database, 'Connected', status.databaseError || 'Not connected', 'bad'],
    ['File storage', 'Cloudflare R2', IconCloud, status.storage, 'Connected', 'Not connected: uploads are off', 'bad'],
    ['Admin sign-in', 'Email and password', IconLock, status.adminLogin, 'Set up', 'Not set up', 'bad'],
    ['Enquiry emails', 'Optional alerts', IconMail, status.emailAlerts, 'On', 'Off (optional)', 'warn']
  ];
  return (
    <ul className="st-services" id={id}>
      {items.map(([label, sub, Icon, ok, okText, badText, badKind]) => (
        <li className="st-service" key={label}>
          <span className={`st-service-icon ${ok ? 'ok' : badKind}`}><Icon size={18} /></span>
          <span className="st-service-text"><strong>{label}</strong><span>{sub}</span></span>
          <span className={`studio-pill ${ok ? 'ok' : badKind}`}>{ok ? okText : badText}</span>
        </li>
      ))}
    </ul>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const ACTIONS = [
  ['Write a story or article', 'Stories, blogs, publications, videos', '/admin/posts/new', IconPen],
  ['Add a book', 'Cover, PDF, chapters and reader', '/admin/books?new=1', IconBook],
  ['Add a quiz question', 'Multiple choice or question & answer', '/admin/quiz?new=mcq', IconQuiz],
  ['Bulk upload', 'Many items at once from Excel or CSV', '/admin/import', IconSheet],
  ['Upload images & PDFs', 'For posts, books and the gallery', '/admin/media', IconImage]
];

const initials = name => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

export default function Dashboard() {
  const { status } = useStudio();
  const navigate = useNavigate();
  const inbox = useAdmin('/api/inquiries');
  const content = useAdmin('/api/content?all=1&limit=1000');
  const c = status?.counts || {};
  const newCount = status?.newInquiries ?? null;

  const cards = [
    ['Stories & articles', c.content_items, 'posts', 'Across all sections', IconPen],
    ['Books', c.books, 'books', 'Catalogue and 3D reader', IconBook],
    ['Quiz questions', c.quiz_questions, 'quiz', 'Both formats', IconQuiz],
    ['New enquiries', newCount, 'inbox', newCount ? 'Waiting for a reply' : 'All caught up', IconInbox],
    ['Subscribers', c.subscribers, 'subscribers', 'Newsletter sign-ups', IconUsers],
    ['Images & PDFs', c.media, 'media', 'Uploaded files', IconUpload]
  ];

  const recent = [...(content.data?.items || [])]
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 6);
  const latest = (inbox.data?.inquiries || []).slice(0, 5);
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <section className="cms-tab-panel st-dash" id="panel-dashboard">
      <div className="st-hero">
        <div>
          <p className="st-hero-date">{today}</p>
          <h1 className="st-hero-title">{greeting()}, Ravindra</h1>
          <p className="st-hero-lead">Everything you publish here goes live on the website straight away.</p>
        </div>
        {newCount > 0 && (
          <Link to="/admin/inbox" className="st-hero-alert">
            <IconInbox size={18} /><span><strong>{newCount}</strong> new {newCount === 1 ? 'enquiry' : 'enquiries'} waiting</span><IconArrow size={16} />
          </Link>
        )}
      </div>

      <h2 className="st-section-title">Quick actions</h2>
      <div className="st-actions">
        {ACTIONS.map(([title, sub, to, Icon]) => (
          <button type="button" className="st-action" key={title} onClick={() => navigate(to)}>
            <span className="st-action-icon"><Icon size={20} /></span>
            <span className="st-action-text"><strong>{title}</strong><span>{sub}</span></span>
          </button>
        ))}
      </div>

      <h2 className="st-section-title">At a glance</h2>
      <div className="st-stats" id="dashStats">
        {cards.map(([label, n, tab, note, Icon]) => (
          <button type="button" className={`stat-card st-stat${tab === 'inbox' && n > 0 ? ' is-alert' : ''}`} key={tab} onClick={() => navigate('/admin/' + tab)}>
            <span className="st-stat-icon"><Icon size={20} /></span>
            <span className="st-stat-body">
              <span className="st-stat-label">{label}</span>
              <span className="st-stat-number">{n == null ? '—' : n.toLocaleString('en-IN')}</span>
              <span className="st-stat-note">{note}</span>
            </span>
            <IconArrow size={16} className="st-stat-go" />
          </button>
        ))}
      </div>

      <div className="st-grid-2">
        <div className="st-card">
          <div className="st-card-head">
            <h2>Recently updated</h2>
            <Link to="/admin/posts" className="st-card-link">All posts <IconArrow size={15} /></Link>
          </div>
          {content.loading ? <div className="st-empty">Loading…</div>
            : content.error ? <div className="st-empty">{content.error.message}</div>
              : !recent.length ? <div className="st-empty">Nothing published yet. <Link to="/admin/posts/new">Write the first story</Link>.</div>
                : (
                  <ul className="st-list">
                    {recent.map(p => (
                      <li key={p.id}>
                        <Link to={`/admin/posts/${encodeURIComponent(p.id)}`} className="st-list-row">
                          <span className="st-list-main">
                            <strong>{p.title}</strong>
                            <span>{sectionTitle(p.section)} · {categoryTitle(p.section, p.category)}</span>
                          </span>
                          <span className="st-list-side">
                            <StatusBadge status={p.status} />
                            <span className="st-list-date">{fmtDate(p.updatedAt || p.date)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
        </div>

        <div className="st-card">
          <div className="st-card-head">
            <h2>Latest enquiries</h2>
            <Link to="/admin/inbox" className="st-card-link">Open inbox <IconArrow size={15} /></Link>
          </div>
          {inbox.loading ? <div className="st-empty">Loading…</div>
            : inbox.error ? <div className="st-empty">{inbox.error.message}</div>
              : !latest.length ? (
                <div className="st-empty st-empty-icon">
                  <span><IconInbox size={26} /></span>
                  No enquiries yet. Messages from the website's contact forms will appear here.
                </div>
              ) : (
                <ul className="st-list">
                  {latest.map(q => (
                    <li key={q.id}>
                      <Link to="/admin/inbox" className="st-list-row">
                        <span className="st-initials" aria-hidden="true">{initials(q.name)}</span>
                        <span className="st-list-main">
                          <strong>{q.name}</strong>
                          <span>{q.topic || 'General'} · {fmtDateTime(q.createdAt)}</span>
                        </span>
                        <StatusBadge status={q.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
        </div>
      </div>

      <h2 className="st-section-title">Website services</h2>
      <ServiceList status={status} id="dashServices" />
    </section>
  );
}

import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  useAdmin, useStudio, StatusBadge, sectionTitle, categoryTitle, relTime, hueOf, initials, CONTENT_SECTIONS
} from './lib.jsx';
import { fmtSize } from '../lib/format.js';
import {
  IconPen, IconBook, IconQuiz, IconUpload, IconImage, IconInbox, IconUsers, IconArrow,
  IconDatabase, IconCloud, IconLock, IconMail, IconSheet, IconExternal, IconCheck, IconAlert,
  IconFile, IconClock, IconPlus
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

const n = v => (v == null ? '—' : Number(v).toLocaleString('en-IN'));
const plural = (k, one, many) => `${n(k)} ${k === 1 ? one : many}`;
const monthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

function Thumb({ p }) {
  if (p.image) return <img src={p.image} alt="" className="sp-thumb" loading="lazy" />;
  return <span className={`sp-thumb sp-thumb-fallback hue-${hueOf(p.section)}`} aria-hidden="true">{sectionTitle(p.section).charAt(0)}</span>;
}

/** Posts per month over the last 12 months, by publish date. One series, so one colour and no legend. */
function ActivityChart({ items }) {
  const [hover, setHover] = useState(null);
  const months = useMemo(() => {
    const now = new Date();
    const list = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      list.push({ key: monthKey(d), short: d.toLocaleDateString('en-IN', { month: 'short' }), long: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), count: 0, year: d.getMonth() === 0 || i === 11 ? d.getFullYear() : null });
    }
    const index = Object.fromEntries(list.map((m, i) => [m.key, i]));
    for (const p of items) {
      const d = new Date(p.date || p.createdAt || '');
      if (isNaN(d)) continue;
      const i = index[monthKey(d)];
      if (i != null) list[i].count++;
    }
    return list;
  }, [items]);
  const total = months.reduce((s, m) => s + m.count, 0);
  const max = Math.max(1, ...months.map(m => m.count));
  const top = Math.max(2, Math.ceil(max / 2) * 2);
  const busiest = months.reduce((a, b) => (b.count > a.count ? b : a), months[0]);

  return (
    <div className="db-chart">
      <div className="db-chart-summary">
        <div><span className="db-big">{n(total)}</span><span>{total === 1 ? 'post' : 'posts'} dated in the last 12 months</span></div>
        {total > 0 && <div><span className="db-big">{busiest.short}</span><span>busiest month, {plural(busiest.count, 'post', 'posts')}</span></div>}
      </div>
      <div className="db-bars" role="img" aria-label={`Posts per month: ${months.map(m => `${m.long} ${m.count}`).join(', ')}`}>
        <div className="db-grid" aria-hidden="true">
          <span data-v={top} /><span data-v={top / 2} /><span data-v={0} />
        </div>
        {months.map((m, i) => (
          <div className={`db-bar-col${hover === i ? ' is-hover' : ''}`} key={m.key}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
            aria-label={`${m.long}: ${plural(m.count, 'post', 'posts')}`}>
            <div className="db-bar-track">
              <span className={`db-bar${m.count ? '' : ' is-zero'}`} style={{ height: m.count ? `${(m.count / top) * 100}%` : undefined }} />
            </div>
            <span className="db-bar-label">{m.short}</span>
            {hover === i && (
              <span className="db-tip" role="tooltip"><strong>{plural(m.count, 'post', 'posts')}</strong>{m.long}</span>
            )}
          </div>
        ))}
      </div>
      <table className="sp-sr-only">
        <caption>Posts per month</caption>
        <thead><tr><th>Month</th><th>Posts</th></tr></thead>
        <tbody>{months.map(m => <tr key={m.key}><td>{m.long}</td><td>{m.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** How the posts split across the website's sections. */
function SectionBreakdown({ items }) {
  const rows = useMemo(() => {
    const counts = {};
    for (const p of items) counts[p.section] = (counts[p.section] || 0) + 1;
    return CONTENT_SECTIONS
      .map(s => ({ id: s.id, title: s.title, count: counts[s.id] || 0 }))
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  }, [items]);
  const max = Math.max(1, ...rows.map(r => r.count));
  const used = rows.filter(r => r.count).length;
  return (
    <>
      <p className="db-muted-line">{used} of {rows.length} sections have posts</p>
      <ul className="db-hbars">
        {rows.map(r => (
          <li key={r.id} className={r.count ? '' : 'is-empty'}>
            <Link to={`/admin/posts?section=${r.id}`}>
              <span className="db-hbar-name">{r.title}</span>
              <span className="db-hbar-track"><span className="db-hbar" style={{ width: r.count ? `${Math.max(4, (r.count / max) * 100)}%` : 0 }} /></span>
              <span className="db-hbar-value">{r.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Dashboard() {
  const { status } = useStudio();
  const navigate = useNavigate();
  const inbox = useAdmin('/api/inquiries');
  const content = useAdmin('/api/content?all=1&limit=1000');
  const booksRes = useAdmin('/api/books?all=1');
  const quizRes = useAdmin('/api/quiz?all=1');
  const mediaRes = useAdmin('/api/media');
  const subsRes = useAdmin('/api/subscribers');
  const c = status?.counts || {};
  const newCount = status?.newInquiries ?? null;

  const posts = content.data?.items || [];
  const books = booksRes.data?.books || [];
  const questions = quizRes.data?.questions || [];
  const media = mediaRes.data?.media || mediaRes.data?.items || [];
  const subs = subsRes.data?.subscribers || [];
  const enquiries = inbox.data?.inquiries || [];

  const live = posts.filter(p => p.status === 'published').length;
  const drafts = posts.filter(p => p.status === 'draft').length;
  const mcq = questions.filter(q => (q.format || (q.options?.length ? 'mcq' : 'qa')) !== 'qa').length;
  const withPdf = books.filter(b => b.pdfUrl).length;
  const monthAgo = Date.now() - 30 * 864e5;
  const newSubs = subs.filter(s => new Date(s.createdAt).getTime() > monthAgo).length;
  const space = media.reduce((s, m) => s + (Number(m.size) || 0), 0);

  const cards = [
    ['Stories & articles', c.content_items, 'posts', content.data ? `${n(live)} live · ${n(drafts)} ${drafts === 1 ? 'draft' : 'drafts'}` : 'Across all sections', IconPen],
    ['Books', c.books, 'books', booksRes.data ? `${n(withPdf)} with a readable PDF` : 'Catalogue and 3D reader', IconBook],
    ['Quiz questions', c.quiz_questions, 'quiz', quizRes.data ? `${n(mcq)} MCQ · ${n(questions.length - mcq)} Q&A` : 'Both formats', IconQuiz],
    ['New enquiries', newCount, 'inbox', newCount ? 'Waiting for a reply' : 'All caught up', IconInbox],
    ['Subscribers', c.subscribers, 'subscribers', subsRes.data ? `${newSubs ? '+' + n(newSubs) : 'None'} in the last 30 days` : 'Newsletter sign-ups', IconUsers],
    ['Images & PDFs', c.media, 'media', mediaRes.data ? `${space ? fmtSize(space) : '0 KB'} stored` : 'Uploaded files', IconUpload]
  ];

  const todo = [
    [newCount, 'enquiry waiting for a reply', 'enquiries waiting for a reply', '/admin/inbox', IconInbox, 'gold'],
    [media.filter(m => m.usedIn !== undefined && m.usedIn?.status !== 'published').length, 'uploaded file not on the website yet', 'uploaded files not on the website yet', '/admin/media?show=waiting', IconUpload, 'gold'],
    [drafts, 'draft not yet published', 'drafts not yet published', '/admin/posts?status=draft', IconPen, ''],
    [posts.filter(p => !p.image && !p.video).length, 'post without a cover image', 'posts without a cover image', '/admin/posts', IconImage, ''],
    [posts.filter(p => !String(p.excerpt || '').trim()).length, 'post without a short summary', 'posts without a short summary', '/admin/posts', IconFile, ''],
    [books.length - withPdf, 'book without a PDF for the reader', 'books without a PDF for the reader', '/admin/books', IconBook, ''],
    [questions.filter(q => q.status === 'draft').length, 'quiz question in draft', 'quiz questions in draft', '/admin/quiz', IconQuiz, '']
  ].filter(([k]) => k > 0);
  const loadingAny = content.loading || booksRes.loading || quizRes.loading;

  const recent = [...posts]
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 6);
  const latest = enquiries.slice(0, 4);
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const allGood = status && status.database && status.storage && status.adminLogin;

  return (
    <section className="cms-tab-panel st-dash db" id="panel-dashboard">
      <div className="db-hero">
        <div className="db-hero-text">
          <p className="db-hero-date">{today}</p>
          <h1 className="db-hero-title">{greeting()}, Ravindra</h1>
          <p className="db-hero-lead">Everything you publish here goes live on the website straight away.</p>
          <ul className="db-hero-facts">
            <li><b>{n(live || c.content_items)}</b> posts live</li>
            <li><b>{n(c.books)}</b> books</li>
            <li><b>{n(c.quiz_questions)}</b> quiz questions</li>
            <li className={allGood ? 'is-ok' : 'is-warn'}>
              {allGood ? <IconCheck size={14} /> : <IconAlert size={14} />}
              {status ? (allGood ? 'Website running normally' : 'A service needs attention') : 'Checking services…'}
            </li>
          </ul>
        </div>
        <div className="db-hero-side">
          {newCount > 0 && (
            <Link to="/admin/inbox" className="db-hero-alert">
              <span className="db-hero-alert-icon"><IconInbox size={18} /></span>
              <span><strong>{newCount} new {newCount === 1 ? 'enquiry' : 'enquiries'}</strong><small>Waiting for your reply</small></span>
              <IconArrow size={16} />
            </Link>
          )}
          <div className="db-hero-buttons">
            <Link to="/admin/posts/new" className="db-hero-btn is-gold"><IconPlus size={16} />Write a story</Link>
            <a href="/" target="_blank" rel="noopener" className="db-hero-btn"><IconExternal size={16} />View website</a>
          </div>
        </div>
      </div>

      <div className="st-stats db-stats" id="dashStats">
        {cards.map(([label, num, tab, note, Icon]) => (
          <button type="button" className={`stat-card st-stat${tab === 'inbox' && num > 0 ? ' is-alert' : ''}`} key={tab} onClick={() => navigate('/admin/' + tab)}>
            <span className="st-stat-icon"><Icon size={20} /></span>
            <span className="st-stat-body">
              <span className="st-stat-label">{label}</span>
              <span className="st-stat-number">{n(num)}</span>
              <span className="st-stat-note">{note}</span>
            </span>
            <IconArrow size={16} className="st-stat-go" />
          </button>
        ))}
      </div>

      <div className="db-row db-row-main">
        <div className="sp-card sp-pad db-card">
          <div className="db-card-head">
            <div><h2>Publishing activity</h2><p>Posts by their publish date</p></div>
            <Link to="/admin/posts" className="st-card-link">All posts <IconArrow size={15} /></Link>
          </div>
          {content.loading ? <div className="db-skeleton is-chart" /> : <ActivityChart items={posts} />}
        </div>
        <div className="sp-card sp-pad db-card">
          <div className="db-card-head">
            <div><h2>Needs attention</h2><p>Small things that make the website better</p></div>
          </div>
          {loadingAny ? <div className="db-skeleton" />
            : !todo.length ? (
              <div className="db-allclear"><span><IconCheck size={22} /></span><strong>All tidy</strong><p>Every post has a cover and summary, and nothing is waiting.</p></div>
            ) : (
              <ul className="db-todo">
                {todo.map(([k, one, many, to, Icon, tone]) => (
                  <li key={one}>
                    <Link to={to} className={tone ? `is-${tone}` : ''}>
                      <span className="db-todo-icon"><Icon size={16} /></span>
                      <span className="db-todo-text"><b>{n(k)}</b> {k === 1 ? one : many}</span>
                      <IconArrow size={15} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>

      <div className="db-row db-row-even">
        <div className="sp-card db-card db-list-card">
          <div className="db-card-head sp-pad-x">
            <div><h2>Recently updated</h2><p>Your latest edits</p></div>
            <Link to="/admin/posts" className="st-card-link">All posts <IconArrow size={15} /></Link>
          </div>
          {content.loading ? <div className="db-skeleton sp-pad-x" />
            : content.error ? <p className="db-note">{content.error.message}</p>
              : !recent.length ? <p className="db-note">Nothing published yet. <Link to="/admin/posts/new">Write the first story</Link>.</p>
                : (
                  <ul className="db-list">
                    {recent.map(p => (
                      <li key={p.id}>
                        <Link to={`/admin/posts/${encodeURIComponent(p.id)}`} className="db-list-row">
                          <Thumb p={p} />
                          <span className="db-list-main">
                            <strong>{p.title}</strong>
                            <span>{sectionTitle(p.section)} · {categoryTitle(p.section, p.category)}</span>
                          </span>
                          <span className="db-list-side">
                            <StatusBadge status={p.status} />
                            <span><IconClock size={12} /> {relTime(p.updatedAt || p.date)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
        </div>

        <div className="sp-card db-card db-list-card">
          <div className="db-card-head sp-pad-x">
            <div><h2>Latest enquiries</h2><p>From the website's contact forms</p></div>
            <Link to="/admin/inbox" className="st-card-link">Open inbox <IconArrow size={15} /></Link>
          </div>
          {inbox.loading ? <div className="db-skeleton sp-pad-x" />
            : inbox.error ? <p className="db-note">{inbox.error.message}</p>
              : !latest.length ? (
                <div className="db-allclear"><span><IconInbox size={22} /></span><strong>No enquiries yet</strong><p>Messages from the website's contact forms will appear here.</p></div>
              ) : (
                <ul className="db-list">
                  {latest.map(q => (
                    <li key={q.id}>
                      <Link to="/admin/inbox" className={`db-list-row db-enq${q.status === 'new' ? ' is-new' : ''}`}>
                        <span className={`sp-avatar hue-${hueOf(q.email || q.name)}`} aria-hidden="true">{initials(q.name)}</span>
                        <span className="db-list-main">
                          <strong>{q.name}{q.organisation ? <em> · {q.organisation}</em> : null}</strong>
                          <span className="db-enq-msg">{q.message}</span>
                          <span className="db-enq-meta">
                            <span className={`sp-chip hue-${hueOf(q.topic || 'General')}`}>{q.topic || 'General'}</span>
                            <span>{relTime(q.createdAt)}</span>
                          </span>
                        </span>
                        <StatusBadge status={q.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
        </div>
      </div>

      <div className="db-row db-row-even">
        <div className="sp-card sp-pad db-card">
          <div className="db-card-head">
            <div><h2>Posts by section</h2><p>Where your writing appears on the website</p></div>
          </div>
          {content.loading ? <div className="db-skeleton" /> : <SectionBreakdown items={posts} />}
        </div>
        <div className="sp-card sp-pad db-card">
          <div className="db-card-head">
            <div><h2>Quick actions</h2><p>Jump straight in</p></div>
          </div>
          <div className="db-actions">
            {ACTIONS.map(([title, sub, to, Icon]) => (
              <button type="button" className="db-action" key={title} onClick={() => navigate(to)}>
                <span className="db-action-icon"><Icon size={18} /></span>
                <span className="db-action-text"><strong>{title}</strong><span>{sub}</span></span>
                <IconArrow size={15} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="db-card-head db-services-head">
        <div><h2>Website services</h2><p>What the website runs on</p></div>
        <Link to="/admin/settings" className="st-card-link">Backup & settings <IconArrow size={15} /></Link>
      </div>
      <ServiceList status={status} id="dashServices" />
    </section>
  );
}

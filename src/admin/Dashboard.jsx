import { useNavigate } from 'react-router-dom';
import { useAdmin, useStudio, PanelHeader, StatusBadge } from './lib.jsx';
import { fmtDateTime } from '../lib/format.js';

export function ServiceList({ status, id }) {
  if (!status) return <ul className="studio-status-list"><li>Checking…</li></ul>;
  const line = (label, ok, okText, badText, warn) => (
    <li key={label}><span>{label}</span><span className={`studio-pill ${ok ? 'ok' : warn ? 'warn' : 'bad'}`}>{ok ? okText : badText}</span></li>
  );
  return (
    <ul className="studio-status-list" id={id}>
      {line('Database (Cloudflare D1)', status.database, 'Connected', status.databaseError || 'Not connected')}
      {line('File storage (Cloudflare R2)', status.storage, 'Connected', 'Not connected: uploads are off')}
      {line('Admin sign-in', status.adminLogin, 'Set up', 'Not set up')}
      {line('Email alerts for new enquiries', status.emailAlerts, 'On', 'Off (optional)', true)}
    </ul>
  );
}

export default function Dashboard() {
  const { status } = useStudio();
  const navigate = useNavigate();
  const inbox = useAdmin('/api/inquiries');
  const c = status?.counts || {};
  const cards = [
    ['Stories & articles', c.content_items, 'posts', 'All sections'],
    ['Books', c.books, 'books', 'Catalogue and reader'],
    ['Quiz questions', c.quiz_questions, 'quiz', 'Both formats'],
    ['New enquiries', status?.newInquiries, 'inbox', 'Waiting for a reply'],
    ['Subscribers', c.subscribers, 'subscribers', 'Newsletter'],
    ['Images & PDFs', c.media, 'media', 'Stored in R2']
  ];
  const latest = (inbox.data?.inquiries || []).slice(0, 5);
  return (
    <section className="cms-tab-panel" id="panel-dashboard">
      <PanelHeader title="Welcome back" lead="Everything published here goes live on the website straight away." />
      <div className="stats-grid" id="dashStats">
        {cards.map(([label, n, tab, note]) => (
          <button type="button" className="stat-card" key={tab} onClick={() => navigate('/admin/' + tab)}>
            <div className="stat-card-top"><span className="stat-label">{label}</span></div>
            <div className="stat-number">{n == null ? '—' : n}</div>
            <div className="stat-trend"><span>{note}</span></div>
          </button>
        ))}
      </div>
      <div className="studio-grid-2 studio-gap-top">
        <div className="cms-card studio-pad">
          <div className="cms-card-header"><h2 className="cms-card-title">Latest enquiries</h2></div>
          {inbox.loading ? <div className="studio-empty">Loading…</div>
            : !latest.length ? <div className="studio-empty">{inbox.error ? inbox.error.message : 'No enquiries yet.'}</div>
              : (
                <ul className="studio-status-list">
                  {latest.map(q => (
                    <li key={q.id}><span><strong>{q.name}</strong> · {q.topic}<br /><span className="studio-hint">{fmtDateTime(q.createdAt)}</span></span><StatusBadge status={q.status} /></li>
                  ))}
                </ul>
              )}
        </div>
        <div className="cms-card studio-pad">
          <div className="cms-card-header"><h2 className="cms-card-title">Website services</h2></div>
          <ServiceList status={status} id="dashServices" />
        </div>
      </div>
    </section>
  );
}

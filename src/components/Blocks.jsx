import { Link } from 'react-router-dom';
import { People, Bars, Bulb, Gear, Leaf, Target, Globe } from './Icons.jsx';

export const PILLARS = [
  { name: 'People Development', Icon: People, desc: 'Architecting robust career journeys, individualized competency mapping, and high-impact learning ecosystems that transform potential into leadership mastery.' },
  { name: 'Organizational Effectiveness', Icon: Bars, desc: 'Optimizing structural hierarchy, governance processes, and cross-functional agility to eliminate bottlenecks and accelerate corporate velocity.' },
  { name: 'Leadership Advisory', Icon: Bulb, desc: 'Confidential executive coaching and strategic counsel for CEOs, Founders, and Senior Executives navigating high-stakes change and scale.' },
  { name: 'Inclusive Growth', Icon: Gear, desc: 'Fostering psychological safety, diverse perspective integration, and equitable workplace cultures that unlock innovation across all organizational tiers.' },
  { name: 'Culture & Engagement', Icon: Leaf, desc: 'Instilling values-based institutional memory, transparent communication rituals, and genuine employee connection to drive enduring retention.' },
  { name: 'Talent & Leadership', Icon: Target, desc: 'Strategic executive search, leadership succession planning, and future-proof talent pipeline development aligned with long-term enterprise roadmaps.' },
  { name: 'Social Impact', Icon: Globe, desc: 'Championing ethical business governance, youth mentorship, and community leadership through Rotary International and philanthropic initiatives.' }
];

/** Gold-labelled page banner with optional breadcrumbs. crumbs: [{label, to}] */
export function PageHero({ label, title, lead, crumbs }) {
  return (
    <section className="page-hero-banner">
      <div className="content-wrapper">
        {crumbs && crumbs.length > 0 && (
          <nav className="ia-breadcrumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={i}>
                {i > 0 && <span className="ia-crumb-sep">/</span>}
                {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        {label && <span className="section-label-gold">{label}</span>}
        <h1 className="page-main-heading">{title}</h1>
        {lead && <p className="page-sub-lead">{lead}</p>}
      </div>
    </section>
  );
}

export function QuoteBanner({ text = 'When people grow, organizations thrive, and societies move forward.' }) {
  return (
    <section className="quote-mountain-banner" aria-label="Inspirational Quote">
      <div className="banner-photo-wrapper">
        <img src="/assets/banner-mountain.jpg" alt="" className="banner-full-img" width="1752" height="240" loading="lazy" aria-hidden="true" />
        <div className="banner-text-overlay">
          <blockquote className="banner-quote-text">“{text}”</blockquote>
          <cite className="banner-quote-author">— PVS RAVINDRA VARMA</cite>
        </div>
      </div>
    </section>
  );
}

export function SectionTitle({ label, title, lead, action }) {
  return (
    <div className="section-title-strip">
      <div>
        {label && <span className="section-label-gold">{label}</span>}
        <h2 className="section-title-serif">{title}</h2>
        {lead && <p className="section-lead-text">{lead}</p>}
      </div>
      {action}
    </div>
  );
}

export const Spinner = ({ label = 'Loading…' }) => <div className="app-loading inline" role="status">{label}</div>;

export function ErrorNote({ error, onRetry }) {
  return (
    <div className="ia-empty" role="alert">
      <p>{error?.message || 'Something went wrong.'}</p>
      {onRetry && <button type="button" className="btn btn-brown-pill" onClick={onRetry}>Try again</button>}
    </div>
  );
}

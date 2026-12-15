import { Link } from 'react-router-dom';
import { section, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { ItemCard, EmptyState } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow, Bars, Briefcase, Cap, People } from '../components/Icons.jsx';
import '../styles/about.css';
import '../styles/blogs.css';
import '../styles/stories.css';
import '../styles/knowledge.css';

const SEC = section('knowledge');
// A photo for each area (CC0, StockSnap)
const PICS = {
  'hr-analytics': ['Printed charts and a phone showing graphs on a desk', 'Data & metrics'],
  'interview-skills': ['Two women talking across a table by a window', 'Get the job'],
  'corporate-training': ['A trainer presenting at a whiteboard covered in notes', 'For teams'],
  'learning-resources': ['A to-do list written in a spiral notebook', 'Templates & toolkits'],
  'professional-development': ['A bright staircase rising towards the sky', 'Keep growing']
};
const pic = id => [`/assets/img/knowledge/${id}.jpg`, ...(PICS[id] || ['', ''])];
const AUDIENCES = [
  [People, 'HR practitioners', 'Analytics, frameworks and training outlines to run people work on evidence, not guesswork.'],
  [Briefcase, 'Job seekers', 'How to prepare for interviews, tell your story and choose the right role.'],
  [Cap, 'Working professionals', 'Habits, skills and reading to keep growing at every stage of a career.']
];

export default function Knowledge() {
  usePageMeta(SEC.title, SEC.lead);
  const { data, error, loading, reload } = useApi('/api/content?section=knowledge');
  const items = data?.items || [];
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});
  const metrics = [
    [String(SEC.categories.length), 'Learning areas'],
    items.length ? [String(items.length), items.length === 1 ? 'Resource' : 'Resources'] : ['New', 'Resources on the way'],
    [String(AUDIENCES.length), 'Audiences'],
    ['Free', 'To use']
  ];

  return (
    <>
      <section className="ab-hero st-hero kn-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className="content-wrapper ab-hero-grid st-hero-grid">
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Knowledge &amp; professional development</p>
            <h1 className="ab-hero-title st-hero-title">Learn, grow &amp; lead.</h1>
            <p className="ab-hero-lead">
              Guides, frameworks and resources for HR practitioners, job seekers and professionals building their careers.
            </p>
            <div className="ab-hero-actions">
              <a href="#areas" className="ab-btn-gold"><span>Explore the areas</span><Arrow /></a>
              <Link to={`/contact?subject=${encodeURIComponent('Corporate training')}`} className="ab-btn-outline">Ask about training</Link>
            </div>
          </div>
          <div className="kn-path">
            <figure className="kn-path-photo">
              <img src="/assets/img/knowledge/path.jpg" width="960" height="640" alt="Three young colleagues working together at a laptop" />
            </figure>
            <div className="kn-path-body">
              <span className="kn-path-head">Your learning path</span>
              <ol className="kn-path-list">
                {SEC.categories.map((c, i) => (
                  <li key={c.id}>
                    <Link to={urls.category(SEC.id, c.id)}>
                      <span className="kn-step">{String(i + 1).padStart(2, '0')}</span>
                      <span className="kn-step-title">{c.title}</span>
                      <Arrow size={13} />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <div className="content-wrapper ab-metrics-wrap">
        <ul className={`ab-metrics n-${metrics.length}`}>
          {metrics.map(([v, l]) => <li key={l}><span className="ab-metric-val">{v}</span><span className="ab-metric-lbl">{l}</span></li>)}
        </ul>
      </div>

      <section className="kn-who">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Who it's for</span>
            <h2 className="bl-section-title">Practical help for three kinds of reader</h2>
          </div>
          <ul className="kn-who-grid">
            {AUDIENCES.map(([Icon, t, d]) => (
              <li key={t}>
                <span className="kn-who-ico" aria-hidden="true"><Icon size={24} sw={1.7} /></span>
                <strong>{t}</strong>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="st-collections kn-areas" id="areas">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">The learning areas</span>
            <h2 className="bl-section-title">Five areas to build on</h2>
            <p>Pick an area to see its guides and resources.</p>
          </div>
          <div className="st-col-grid kn-area-grid">
            {SEC.categories.map(c => {
              const [src, alt, tag] = pic(c.id);
              const n = data ? counts[c.id] || 0 : null;
              return (
                <Link key={c.id} to={urls.category(SEC.id, c.id)} className="st-col">
                  <img src={src} alt={alt} loading="lazy" />
                  <span className="st-col-shade" aria-hidden="true" />
                  <span className="st-col-body">
                    <span className="st-col-tag">{tag}</span>
                    <span className="st-col-title">{c.title}</span>
                    <span className="st-col-desc">{c.desc}</span>
                    <span className="st-col-foot">
                      {n != null && <span className="st-col-count">{n ? `${n} ${n === 1 ? 'resource' : 'resources'}` : 'Coming soon'}</span>}
                      <span className="st-col-go">Open <Arrow size={13} /></span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="blogs-archive-section bl-archive st-all" id="all">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Every resource</span>
            <h2 className="bl-section-title">The complete library</h2>
            <p>Search guides, frameworks and toolkits across all five areas.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} defaultSort={SEC.sort || 'new'} placeholder="Search resources…"
              filters={SEC.categories.filter(c => counts[c.id]).map(c => ({ id: c.id, label: c.title }))}
              render={it => <ItemCard key={it.id} item={it} showCategory />}
              empty={<EmptyState title="The first resources are on the way" text="Guides, templates and frameworks will appear here soon." />} />
          )}
        </div>
      </section>

      <section className="ab-cta kn-cta">
        <div className="content-wrapper">
          <div className="ab-cta-card">
            <span className="ab-cta-icon" aria-hidden="true"><Bars size={24} sw={1.8} /></span>
            <div className="ab-cta-text">
              <span className="ab-cta-eyebrow">Training &amp; workshops</span>
              <h2>Build these skills in your team</h2>
              <p>Ask Mr. Varma about a workshop or training programme on HR analytics, interviewing or leadership for your organization.</p>
            </div>
            <div className="ab-cta-actions">
              <Link to={`/contact?subject=${encodeURIComponent('Corporate training')}`} className="ab-btn-gold"><span>Ask about training</span><Arrow /></Link>
              <Link to="/quiz?topic=corporate" className="ab-cta-link">Try the leadership quiz <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

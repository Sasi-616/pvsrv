import { Link } from 'react-router-dom';
import { section, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { ItemCard, EmptyState } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow, Bulb, People, Shield } from '../components/Icons.jsx';
import '../styles/about.css';
import '../styles/blogs.css';
import '../styles/stories.css';

const SEC = section('stories');
// A photo for each collection (CC0, StockSnap)
const PICS = {
  children: ['/assets/img/stories/children.jpg', 'A father reading a book with his young son on a park bench', 'For young readers'],
  women: ['/assets/img/stories/women.jpg', 'A confident woman standing in a busy office', 'Strength & resilience'],
  corporate: ['/assets/img/stories/corporate.jpg', 'Colleagues at work in a bright office', 'Lessons from work'],
  teen: ['/assets/img/stories/teen.jpg', 'Friends sitting together in a park at sunset', 'Growing up']
};
const pic = id => PICS[id] || ['/assets/img/stories/storybook.jpg', '', ''];
const WHY = [
  [People, 'Values', 'Stories carry what matters (honesty, kindness, respect) in a way rules never can.'],
  [Shield, 'Courage', 'Characters who face fear and keep going give readers the nerve to do the same.'],
  [Bulb, 'Wisdom', 'A good story leaves a question behind, and the reader keeps thinking about it.']
];

export default function Stories() {
  usePageMeta(SEC.title, SEC.lead);
  const { data, error, loading, reload } = useApi('/api/content?section=stories');
  const items = data?.items || [];
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});
  const metrics = [
    [String(SEC.categories.length), 'Collections'],
    items.length ? [String(items.length), items.length === 1 ? 'Story' : 'Stories'] : ['New', 'Stories on the way'],
    ['All ages', 'Children to leaders'],
    ['Free', 'To read']
  ];

  return (
    <>
      <section className="ab-hero st-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className="content-wrapper ab-hero-grid st-hero-grid">
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Storytelling</p>
            <h1 className="ab-hero-title st-hero-title">Stories that teach, heal &amp; inspire.</h1>
            <p className="ab-hero-lead">
              Narratives for children, women, teens and professionals: values, courage and wisdom, told the way people remember them best.
            </p>
            <div className="ab-hero-actions">
              <a href="#collections" className="ab-btn-gold"><span>Choose a collection</span><Arrow /></a>
              <a href="#stories" className="ab-btn-outline">See every story</a>
            </div>
          </div>
          <ul className="st-shelf" aria-label="Story collections">
            {SEC.categories.map(c => {
              const [src, alt] = pic(c.id);
              return (
                <li key={c.id}>
                  <Link to={urls.category(SEC.id, c.id)} className="st-shelf-tile">
                    <img src={src} alt={alt} />
                    <span className="st-shelf-label">{c.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <div className="content-wrapper ab-metrics-wrap">
        <ul className={`ab-metrics n-${metrics.length}`}>
          {metrics.map(([v, l]) => <li key={l}><span className="ab-metric-val">{v}</span><span className="ab-metric-lbl">{l}</span></li>)}
        </ul>
      </div>

      <section className="st-why">
        <div className="content-wrapper st-why-grid">
          <figure className="st-why-photo">
            <img src="/assets/img/stories/storybook.jpg" width="960" height="640" loading="lazy" alt="An old book tied with string, with dried flowers" />
          </figure>
          <div className="st-why-text">
            <span className="section-label-gold">Why stories</span>
            <h2 className="bl-section-title">The oldest way to pass on what matters</h2>
            <p>
              Long before handbooks and training decks, people learned through stories. Each collection here uses that same idea: a short, honest tale with something to carry away, for a child at bedtime, a teenager finding their way or a leader facing a hard call.
            </p>
            <ul className="st-why-list">
              {WHY.map(([Icon, t, d]) => (
                <li key={t}>
                  <span className="st-why-ico" aria-hidden="true"><Icon size={20} sw={1.8} /></span>
                  <span><strong>{t}</strong>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="st-collections" id="collections">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">The collections</span>
            <h2 className="bl-section-title">Four shelves, one for every reader</h2>
            <p>Pick a collection to see its stories.</p>
          </div>
          <div className="st-col-grid">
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
                      {n != null && <span className="st-col-count">{n ? `${n} ${n === 1 ? 'story' : 'stories'}` : 'Coming soon'}</span>}
                      <span className="st-col-go">Open <Arrow size={13} /></span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="blogs-archive-section bl-archive st-all" id="stories">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Every story</span>
            <h2 className="bl-section-title">The complete collection</h2>
            <p>Search across all four collections.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} defaultSort={SEC.sort || 'new'} placeholder="Search stories…"
              filters={SEC.categories.filter(c => counts[c.id]).map(c => ({ id: c.id, label: c.title }))}
              render={it => <ItemCard key={it.id} item={it} showCategory />}
              empty={<EmptyState title="The first stories are being written" text="New stories for children, women, teens and professionals will appear here soon." />} />
          )}
        </div>
      </section>

      <section className="ab-cta st-cta">
        <div className="content-wrapper">
          <div className="ab-cta-card">
            <span className="ab-cta-icon" aria-hidden="true"><People size={24} sw={1.8} /></span>
            <div className="ab-cta-text">
              <span className="ab-cta-eyebrow">Storytelling sessions</span>
              <h2>Bring a story to your school or team</h2>
              <p>Looking for a story-led session for students, parents or a leadership team? Write to Mr. Varma to plan one.</p>
            </div>
            <div className="ab-cta-actions">
              <Link to={`/contact?subject=${encodeURIComponent('Storytelling session')}`} className="ab-btn-gold"><span>Plan a session</span><Arrow /></Link>
              <Link to="/blogs" className="ab-cta-link">Read the blogs <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

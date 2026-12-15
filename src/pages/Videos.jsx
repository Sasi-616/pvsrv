import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { section } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { VideoCard, EmptyState } from '../components/Cards.jsx';
import { useVideo } from '../components/VideoPlayer.jsx';
import Listing from '../components/Listing.jsx';
import { Play, Arrow, Check } from '../components/Icons.jsx';
import { VideoThumb } from '../components/Covers.jsx';
import '../styles/about.css';
import '../styles/videos.css';

const SEC = section('videos');
const TOPICS = ['People-first leadership in turbulent markets', 'The future of work & human-centric AI', 'Building high-performance cultures', 'Talent, succession & leadership pipelines'];

// "18:40" or "1:02:10" -> minutes
const minutes = t => {
  const p = String(t || '').split(':').map(Number);
  if (p.some(isNaN) || p.length < 2) return 0;
  return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60;
};

export default function Videos() {
  usePageMeta('Videos', SEC.lead);
  const play = useVideo();
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useApi('/api/content?section=videos');
  const items = data?.items || [];
  const featured = items.find(v => v.featured) || items[0];
  const featuredCat = featured && SEC.categories.find(c => c.id === featured.category);

  // ?c=keynotes (menu links) becomes the listing filter; ?play=<slug> (search results) opens the player
  useEffect(() => {
    const c = params.get('c');
    if (c) { const n = new URLSearchParams(params); n.delete('c'); n.set('f', c); setParams(n, { replace: true }); }
  }, [params, setParams]);
  useEffect(() => {
    const slug = params.get('play');
    const v = slug && items.find(i => i.slug === slug);
    if (v) { play(v); const n = new URLSearchParams(params); n.delete('play'); setParams(n, { replace: true }); }
  }, [params, items, play, setParams]);

  const totalMin = Math.round(items.reduce((s, v) => s + minutes(v.readTime), 0));
  const formats = new Set(items.map(v => v.category)).size;
  const metrics = [
    [String(items.length), items.length === 1 ? 'Talk' : 'Talks'],
    totalMin >= 60 ? [`${Math.floor(totalMin / 60)}h ${totalMin % 60}m`, 'Of recordings'] : totalMin ? [`${totalMin} min`, 'Of recordings'] : null,
    formats ? [String(formats), formats === 1 ? 'Format' : 'Formats'] : null
  ].filter(Boolean);

  return (
    <>
      <section className="ab-hero vd-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className={`content-wrapper ab-hero-grid vd-hero-grid${featured ? '' : ' is-plain'}`}>
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Keynotes &amp; broadcast media</p>
            <h1 className="ab-hero-title vd-hero-title">Talks, panels &amp; masterclasses.</h1>
            <p className="ab-hero-lead">
              Watch Mr. PVS Ravindra Varma at leadership summits, industry conclaves, TV broadcasts and executive masterclasses.
            </p>
            <div className="ab-hero-actions">
              {featured
                ? <button type="button" className="ab-btn-gold" onClick={() => play(featured)}><Play size={14} /><span>Watch the featured talk</span></button>
                : <a href="#archive" className="ab-btn-gold"><span>See the talks</span><Arrow /></a>}
              <Link to={`/contact?subject=${encodeURIComponent('Speaking request')}`} className="ab-btn-outline">Invite him to speak</Link>
            </div>
          </div>
          {featured && (
            <div className="vd-feature">
              <button type="button" className="vd-feature-media" onClick={() => play(featured)} aria-label={`Play: ${featured.title}`}>
                <VideoThumb item={featured} className="vd-feature-thumb" />
                <span className="vd-feature-tint" aria-hidden="true" />
                <span className="vd-play" aria-hidden="true"><Play size={26} /></span>
                {featured.readTime && <span className="vd-duration">{featured.readTime}</span>}
              </button>
              <div className="vd-feature-cap">
                <span className="vd-feature-cat">Featured{featuredCat ? ` · ${featuredCat.title}` : ''}</span>
                <p className="vd-feature-title">{featured.title}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {data && items.length > 0 && (
        <div className="content-wrapper ab-metrics-wrap">
          <ul className={`ab-metrics n-${metrics.length}`}>
            {metrics.map(([v, l]) => <li key={l}><span className="ab-metric-val">{v}</span><span className="ab-metric-lbl">{l}</span></li>)}
          </ul>
        </div>
      )}

      <section className="videos-archive-section vd-archive" id="archive">
        <div className="content-wrapper">
          <div className="vd-archive-head">
            <span className="section-label-gold">The archive</span>
            <h2 className="vd-section-title">Every talk, in one place</h2>
            <p>Filter by format or search by topic. Each recording opens right here in the player.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} gridClass="videos-archive-grid" placeholder="Search videos…"
              filters={SEC.categories.map(c => ({ id: c.id, label: c.title }))}
              render={v => <VideoCard key={v.id} item={v} />}
              empty={<EmptyState title="Videos coming soon" text="Recordings of recent talks are being prepared." />} />
          )}
        </div>
      </section>

      <section className="vd-invite">
        <div className="content-wrapper">
          <div className="vd-invite-card">
            <figure className="vd-invite-photo">
              <img src="/assets/img/varma/rotary-honour.jpg" width="640" height="468" loading="lazy"
                alt="Mr. Varma, wearing the Rotary president’s collar, honours a guest with a shawl and flowers" />
            </figure>
            <div className="vd-invite-text">
              <span className="ab-cta-eyebrow">Invite Mr. Varma</span>
              <h2>Bring him to your next event</h2>
              <p>From industry conferences to closed-door CXO retreats, Mr. Varma delivers keynotes and sessions shaped by more than two decades of HR and leadership work.</p>
              <ul className="vd-topics">
                {TOPICS.map(t => <li key={t}><Check size={14} /><span>{t}</span></li>)}
              </ul>
              <div className="vd-invite-actions">
                <Link to={`/contact?subject=${encodeURIComponent('Speaking request')}`} className="ab-btn-gold"><span>Send a speaking request</span><Arrow /></Link>
                <Link to="/about" className="vd-invite-link">About Mr. Varma <Arrow /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

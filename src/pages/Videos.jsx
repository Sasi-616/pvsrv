import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { section } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { PageHero, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { VideoCard, EmptyState } from '../components/Cards.jsx';
import { useVideo } from '../components/VideoPlayer.jsx';
import Listing from '../components/Listing.jsx';
import { Play, Arrow } from '../components/Icons.jsx';
import { VideoThumb } from '../components/Covers.jsx';

const SEC = section('videos');

export default function Videos() {
  usePageMeta('Videos', SEC.lead);
  const play = useVideo();
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useApi('/api/content?section=videos');
  const items = data?.items || [];
  const featured = items.find(v => v.featured) || items[0];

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

  return (
    <>
      <PageHero label={SEC.label} title={SEC.heading} lead="Watch Mr. PVS Ravindra Varma address national leadership summits, CII industry conclaves, TV broadcasts, and executive masterclasses." />
      {featured && (
        <section className="video-featured-section">
          <div className="content-wrapper">
            <div className="video-featured-hero-card">
              <div className="vfh-media-wrapper" onClick={() => play(featured)}>
                <VideoThumb item={featured} className="vfh-thumb" />
                <div className="vfh-overlay-tint" />
                <button className="play-pulse-btn" aria-label="Play featured video"><Play size={28} /></button>
                {featured.readTime && <span className="vfh-duration-badge">{featured.readTime}</span>}
              </div>
              <div className="vfh-details">
                <span className="section-label-gold">FEATURED {(SEC.categories.find(c => c.id === featured.category)?.title || 'VIDEO').toUpperCase()}</span>
                <h2 className="vfh-title">{featured.title}</h2>
                <p className="vfh-desc">{featured.excerpt}</p>
                <div className="vfh-actions">
                  <button className="btn btn-gold-solid" onClick={() => play(featured)}><Play size={14} /><span>Watch Now</span></button>
                  <Link to="/contact" className="btn btn-outline-dark"><span>Book Mr. Varma for Your Event</span></Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
      <section className="videos-archive-section">
        <div className="content-wrapper">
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
      <section className="speaker-kit-section">
        <div className="content-wrapper">
          <div className="speaker-kit-box">
            <div className="sk-text">
              <span className="section-label-gold">INVITE MR. VARMA</span>
              <h2 className="sk-title">Invite Mr. PVS Ravindra Varma to Speak at Your Next Event</h2>
              <p className="sk-desc">From global industry conferences to closed-door CXO retreats, Mr. Varma delivers high-impact, transformative keynotes backed by decades of executive leadership experience.</p>
              <div className="sk-topics-list">
                <span>✓ People-First Leadership in Turbulent Markets</span>
                <span>✓ The Future of Work &amp; Human-Centric AI</span>
                <span>✓ Building High-Performance Corporate Cultures</span>
              </div>
            </div>
            <div className="sk-action"><Link to="/contact" className="btn btn-gold-solid"><span>Send a Speaking Request</span><Arrow /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}

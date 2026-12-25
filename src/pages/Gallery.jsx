import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { section } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { EmptyState, itemHref } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow, Expand, Instagram, UpRight } from '../components/Icons.jsx';
import '../styles/about.css';
import '../styles/gallery.css';

const SEC = section('gallery');
const INSTAGRAM = 'https://www.instagram.com/ravindravarmapvs/';
const catTitle = id => SEC.categories.find(c => c.id === id)?.title || '';
const tagsOf = it => { try { const t = typeof it.tags === 'string' ? JSON.parse(it.tags) : it.tags; return Array.isArray(t) ? t : []; } catch { return []; } };
const fmtDate = d => {
  if (!d) return '';
  const [y, m] = d.split('-');
  return m ? new Date(+y, +m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : y;
};

function Lightbox({ list, index, onClose, onMove }) {
  const ref = useRef(null);
  const it = list[index];
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onMove]);
  if (!it) return null;
  return (
    <dialog ref={ref} className="gl-lightbox" aria-label={it.title} onClose={onClose}
      onClick={e => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="gl-lb-inner">
        <button type="button" className="gl-lb-close" aria-label="Close" onClick={() => ref.current.close()}>×</button>
        <figure className="gl-lb-figure">
          <img src={it.image} alt={it.title} />
        </figure>
        <div className="gl-lb-info">
          <span className="gl-lb-cat">{catTitle(it.category)}{it.date ? ` · ${fmtDate(it.date)}` : ''}</span>
          <h2 id="glLbTitle">{it.title}</h2>
          {it.excerpt && <p>{it.excerpt}</p>}
          <div className="gl-lb-nav">
            <button type="button" onClick={() => onMove(-1)} disabled={list.length < 2} aria-label="Previous photo">←</button>
            <span aria-live="polite">{index + 1} / {list.length}</span>
            <button type="button" onClick={() => onMove(1)} disabled={list.length < 2} aria-label="Next photo">→</button>
            <Link to={itemHref(it)} className="gl-lb-link">Open page <Arrow /></Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function Gallery() {
  usePageMeta('Gallery', SEC.lead);
  const { data, error, loading, reload } = useApi('/api/content?section=gallery');
  const items = (data?.items || []).filter(i => i.image);
  const [open, setOpen] = useState(null);   // { list, index }
  // Hero collage: event photos first, newest first
  const collage = [...items].sort((a, b) => (b.category === 'events') - (a.category === 'events') || String(b.date).localeCompare(String(a.date))).slice(0, 3);

  const move = useCallback(step => setOpen(o => o && ({ ...o, index: (o.index + step + o.list.length) % o.list.length })), []);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <section className="ab-hero gl-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className={`content-wrapper ab-hero-grid gl-hero-grid${collage.length ? '' : ' is-plain'}`}>
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Gallery</p>
            <h1 className="ab-hero-title gl-hero-title">Moments &amp; visual stories.</h1>
            <p className="ab-hero-lead">
              Rotary meetings, community gatherings and campus ceremonies, along with the quotes and creatives Mr. Varma shares along the way.
            </p>
            <div className="ab-hero-actions">
              <a href="#photos" className="ab-btn-gold"><span>Browse the gallery</span><Arrow /></a>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="ab-btn-outline"><Instagram /><span>Follow on Instagram</span></a>
            </div>
          </div>
          {collage.length > 0 && (
            <div className={`gl-collage n-${collage.length}`} aria-hidden="true">
              {collage.map(it => <img key={it.id} src={it.image} alt="" />)}
            </div>
          )}
        </div>
      </section>

      <section className="gl-photos" id="photos">
        <div className="content-wrapper">
          <div className="gl-head">
            <span className="section-label-gold">The collection</span>
            <h2 className="gl-section-title">In the community and online</h2>
            <p>Tap any picture to see it full size.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} gridClass="gl-masonry" placeholder="Search the gallery…"
              filters={SEC.categories.filter(c => items.some(i => i.category === c.id)).map(c => ({ id: c.id, label: c.title }))}
              render={(it, i, shown) => (
                <button type="button" className={`gl-card is-${it.category}`} key={it.id}
                  onClick={() => setOpen({ list: shown, index: i })} aria-label={`View photo: ${it.title}`}>
                  <img className="gl-card-img" src={it.image} alt={it.title} loading="lazy" />
                  <span className="gl-card-shade" aria-hidden="true" />
                  <span className="gl-glass">
                    <span className="gl-glass-head">
                      <span className="gl-glass-text">
                        <span className="gl-card-title">{it.title}</span>
                        <span className="gl-card-sub">{[catTitle(it.category), fmtDate(it.date)].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="gl-glass-go" aria-hidden="true"><UpRight /></span>
                    </span>
                    {it.excerpt && <span className="gl-card-text">{it.excerpt}</span>}
                    <span className="gl-glass-foot">
                      <span className="gl-round" aria-hidden="true"><Expand size={14} /></span>
                      {tagsOf(it).slice(0, 2).map(t => <span className="gl-chip" key={t}>{t}</span>)}
                    </span>
                  </span>
                </button>
              )}
              empty={<EmptyState title="Photos coming soon" text="Pictures from recent events are on the way." />} />
          )}
        </div>
      </section>

      <section className="ab-cta gl-cta">
        <div className="content-wrapper">
          <div className="ab-cta-card">
            <span className="ab-cta-icon" aria-hidden="true"><Instagram /></span>
            <div className="ab-cta-text">
              <span className="ab-cta-eyebrow">Follow along</span>
              <h2>See the latest on Instagram</h2>
              <p>New photos from Rotary, talks and community work are posted first on @ravindravarmapvs.</p>
            </div>
            <div className="ab-cta-actions">
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="ab-btn-gold"><span>Open Instagram</span><Arrow /></a>
              <Link to="/contact" className="ab-cta-link">Invite him to your event <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>

      {open && <Lightbox list={open.list} index={open.index} onClose={close} onMove={move} />}
    </>
  );
}

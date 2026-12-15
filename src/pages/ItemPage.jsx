import { Link, useParams } from 'react-router-dom';
import { section, category, typeOf, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { fmtDate } from '../lib/format.js';
import { PageHero, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { useVideo } from '../components/VideoPlayer.jsx';
import { useToast } from '../components/Toast.jsx';
import { Play } from '../components/Icons.jsx';
import { VideoThumb } from '../components/Covers.jsx';
import NotFound from './NotFound.jsx';

function ShareButton({ title }) {
  const toast = useToast();
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied to clipboard.'); }
    } catch (e) { /* cancelled */ }
  };
  return <button type="button" className="btn btn-brown-pill btn-sm" onClick={share}>Share</button>;
}

export default function ItemPage() {
  const { section: sId, category: cId, slug } = useParams();
  const sec = section(sId);
  const cat = category(sec, cId);
  const valid = cat && sId !== 'books' && sId !== 'quiz';
  const one = useApi(valid ? `/api/content?section=${sId}&category=${cId}&slug=${encodeURIComponent(slug)}` : null);
  const siblings = useApi(valid ? `/api/content?section=${sId}&category=${cId}` : null);
  const play = useVideo();
  const it = one.data?.items[0];
  usePageMeta(it?.title, it?.excerpt);

  if (!valid || one.error?.status === 404) return <NotFound what={valid ? sec.noun[0].toLowerCase() : 'page'} />;
  if (one.loading) return <Spinner />;
  if (one.error) return <ErrorNote error={one.error} onRetry={one.reload} />;

  const type = typeOf(sec, cat);
  const list = siblings.data?.items || [];
  const idx = list.findIndex(x => x.slug === it.slug);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  const others = list.filter(x => x.slug !== it.slug).slice(0, 4);
  const crumbs = [{ label: 'Home', to: '/' }, { label: sec.title, to: urls.hub(sec.id) }, { label: cat.title, to: urls.category(sec.id, cat.id) }, { label: it.title }];
  const meta = [type === 'event' ? fmtDate(it.date, true) : fmtDate(it.date), it.readTime, it.ageGroup, it.author && `By ${it.author}`].filter(Boolean);
  const body = it.body || `<p>${it.excerpt.replace(/[<>&]/g, '')}</p>`;

  return (
    <>
      <PageHero crumbs={crumbs} label={cat.title} title={it.title} lead={type === 'profile' ? it.authorRole || it.subtitle : it.subtitle} />
      {meta.length > 0 && type !== 'profile' && (
        <div className="content-wrapper"><div className="ia-hero-meta">{meta.map((m, i) => <span key={i}>{i > 0 && <span className="bf-dot">•</span>}{m}</span>)}</div></div>
      )}
      <section className="ia-section">
        <div className="content-wrapper">
          <div className={type === 'profile' ? 'about-detailed-grid' : 'ia-article-grid'}>
            {type === 'profile' && (
              <div className="about-portrait-card">
                {it.image && <div className="portrait-stage-about"><img src={it.image} alt={it.title} className="about-portrait-img" /></div>}
                <div className="about-quote-box-aside">
                  <p className="about-quote-aside-text">{it.title}</p>
                  <span className="about-quote-aside-author">{(it.authorRole || it.subtitle || cat.title).toUpperCase()}</span>
                </div>
              </div>
            )}
            <article className="about-narrative-col article-full-body ia-prose">
              {type === 'video' && (
                <button type="button" className="ia-video-hero" onClick={() => play(it)} aria-label={`Play: ${it.title}`}>
                  <VideoThumb item={it} /><span className="circle-play-overlay"><Play /></span>
                </button>
              )}
              {type !== 'video' && type !== 'profile' && it.image && (
                <figure className={`ia-article-figure${type === 'gallery' ? ' is-gallery' : ''}`}><img src={it.image} alt={it.title} /></figure>
              )}
              <div dangerouslySetInnerHTML={{ __html: body }} />
              {it.tags.length > 0 && <div className="ia-tags">{it.tags.map(t => <span className="tag-badge" key={t}>{t}</span>)}</div>}
              <div className="about-cta-row">
                <ShareButton title={it.title} />
                <Link className="btn-link-detail" to={urls.category(sec.id, cat.id)}>← Back to {cat.title}</Link>
              </div>
              {(prev || next) && (
                <nav className="ia-prevnext" aria-label={`More ${sec.noun[1].toLowerCase()}`}>
                  {prev ? <Link to={urls.item(sec.id, cat.id, prev.slug)} className="ia-prev"><small>← Previous</small><span>{prev.title}</span></Link> : <span />}
                  {next && <Link to={urls.item(sec.id, cat.id, next.slug)} className="ia-next"><small>Next →</small><span>{next.title}</span></Link>}
                </nav>
              )}
            </article>
            {type !== 'profile' && (
              <aside className="ia-aside">
                {it.author && (
                  <div className="ia-aside-card">
                    <span className="section-label-gold">WRITTEN BY</span>
                    <div className="about-quote-box-aside">
                      <p className="about-quote-aside-text">{it.author}</p>
                      <span className="about-quote-aside-author">{(it.authorRole || 'AUTHOR').toUpperCase()}</span>
                    </div>
                  </div>
                )}
                <div className="ia-aside-card">
                  <span className="section-label-gold">MORE IN {cat.title.toUpperCase()}</span>
                  {others.length
                    ? <ul className="ia-aside-links">{others.map(o => <li key={o.id}><Link to={urls.item(sec.id, cat.id, o.slug)}>{o.title}</Link></li>)}</ul>
                    : <p className="ia-aside-note">More coming soon.</p>}
                  <Link className="btn-link-detail" to={urls.category(sec.id, cat.id)}>View all {cat.title} →</Link>
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

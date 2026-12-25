import { Link } from 'react-router-dom';
import { section, category, typeOf, urls } from '../../shared/registry.js';
import { fmtDate } from '../lib/format.js';
import { useVideo } from './VideoPlayer.jsx';
import { BookOpen, Play, UpRight, Youtube } from './Icons.jsx';
import { BookCover, VideoThumb, ArticleThumb } from './Covers.jsx';

const VERB = { article: 'Read Article', story: 'Read Story', event: 'View Details', profile: 'View Profile', gallery: 'View', video: 'Watch Video' };

export const itemHref = it => urls.item(it.section, it.category, it.slug);

export function EmptyState({ title, text, children, label = 'COMING SOON' }) {
  return (
    <div className="ia-empty">
      <span className="section-label-gold">{label}</span>
      <h3 className="ia-empty-title">{title}</h3>
      <p className="ia-empty-text">{text}</p>
      {children}
    </div>
  );
}

function metaBits(it, type) {
  if (type === 'profile') return [it.authorRole || it.subtitle];
  if (type === 'event') return [fmtDate(it.date, true)];
  return [fmtDate(it.date), it.readTime, it.ageGroup];
}

/** Archive card for an article, story, event, profile or video. */
export function ItemCard({ item, showCategory }) {
  const sec = section(item.section);
  const cat = category(sec, item.category);
  const type = typeOf(sec, cat);
  const href = itemHref(item);
  const tag = showCategory && cat ? cat.title : item.tags[0] || cat?.title;
  const bits = metaBits(item, type).filter(Boolean);
  if (type === 'gallery') {
    return (
      <Link className="ia-gallery-tile" to={href}>
        {item.image ? <img src={item.image} alt={item.title} loading="lazy" /> : <span className="ia-thumb-initial">{item.title.charAt(0)}</span>}
        <span className="ia-gallery-cap">{item.title}</span>
      </Link>
    );
  }
  return (
    <article className={`blog-archive-card${type === 'profile' ? ' ia-card-profile' : ''}`} data-item-id={item.id}>
      <div className={`bac-thumb-wrap${type === 'profile' && item.image ? ' ia-thumb-portrait' : ''}`}>
        {type === 'video'
          ? <VideoThumb item={item} className="bac-img" />
          : <ArticleThumb item={item} imgClassName="bac-img" />}
        {tag && <span className="bac-tag">{tag.toUpperCase()}</span>}
      </div>
      <div className="bac-content">
        <div className="bac-meta">{bits.map((b, i) => <span key={i}>{i > 0 && <span>•</span>}{b}</span>)}</div>
        <h3 className="bac-title"><Link to={href}>{item.title}</Link></h3>
        <p className="bac-summary">{item.excerpt || item.subtitle}</p>
        <div className="bac-footer"><Link className="btn-read-article" to={href}>{VERB[type] || 'View'} →</Link></div>
      </div>
    </article>
  );
}

/** Home-page style blog card. */
export function BlogCard({ item }) {
  return (
    <div className="blog-card" data-blog-id={item.slug}>
      <Link to={itemHref(item)} className="blog-img-box" tabIndex={-1} aria-hidden="true">
        <ArticleThumb item={item} imgClassName="blog-cover-img" />
      </Link>
      <div className="blog-details">
        <span className="blog-publish-date">{fmtDate(item.date).toUpperCase()}</span>
        <h3 className="blog-article-title"><Link to={itemHref(item)}>{item.title}</Link></h3>
        <p className="blog-brief-summary">{item.excerpt}</p>
        <Link className="link-read-more" to={itemHref(item)}><span>Read More</span></Link>
      </div>
    </div>
  );
}

/** Home-page style video tile. */
export function VideoTile({ item }) {
  const play = useVideo();
  return (
    <div className="video-item" data-video-id={item.slug}>
      <div className="video-preview-stage">
        <VideoThumb item={item} className="video-thumb-pic" />
        <button className="circle-play-overlay" aria-label={`Play: ${item.title}`} onClick={() => play(item)}><Play /></button>
        {item.readTime && <span className="video-time-tag">{item.readTime}</span>}
      </div>
      <h3 className="video-headline">{item.title}</h3>
    </div>
  );
}

/** Videos-page archive card. */
export function VideoCard({ item }) {
  const play = useVideo();
  const cat = category(section('videos'), item.category);
  const sub = [cat?.title, item.readTime].filter(Boolean).join(' · ');
  return (
    <article className="video-archive-card vg-card" data-video-id={item.slug}>
      <VideoThumb item={item} className="vg-img" />
      <span className="vg-shade" aria-hidden="true" />
      <button type="button" className="vg-play" aria-label={`Play: ${item.title}`} onClick={() => play(item)}><Play size={20} /></button>
      <div className="vg-glass">
        <div className="vg-head">
          <div className="vg-head-text">
            <h3 className="vg-title">{item.title}</h3>
            {sub && <span className="vg-sub">{sub}</span>}
          </div>
          <button type="button" className="vg-go" aria-label={`Open: ${item.title}`} onClick={() => play(item)}><UpRight /></button>
        </div>
        {item.excerpt && <p className="vg-desc">{item.excerpt}</p>}
        <div className="vg-foot">
          <button type="button" className="vac-watch-btn vg-watch" onClick={() => play(item)}><Play size={12} /><span>Watch now</span></button>
          {item.videoUrl && /youtu/.test(item.videoUrl) && (
            <a className="vg-round" href={item.videoUrl} target="_blank" rel="noopener noreferrer" aria-label="Watch on YouTube" title="Watch on YouTube"><Youtube /></a>
          )}
        </div>
      </div>
    </article>
  );
}

/** Small book tile for the home carousel. */
export function BookTile({ book }) {
  return (
    <div className="book-item" data-book-key={book.slug}>
      <Link to={urls.reader(book.slug)} className="book-cover-wrap" title={`Read ${book.title} in 3D Flipbook`}>
        <BookCover book={book} className="book-img" />
        <span className="book-flipbook-badge"><BookOpen size={11} /><span>3D Flipbook</span></span>
      </Link>
      <h3 className="book-title-heading"><Link to={urls.reader(book.slug)}>{book.title}</Link></h3>
      <p className="book-caption-sub">{book.subtitle}</p>
      <div className="book-tile-actions">
        <Link to={urls.reader(book.slug)} className="btn btn-sm btn-read3d"><span>Read 3D</span></Link>
        <Link to={urls.book(book.slug)} className="btn btn-sm btn-book-details">Details</Link>
      </div>
    </div>
  );
}

/** Full catalogue card for the books page. */
export function BookCard({ book }) {
  const published = book.status === 'published';
  return (
    <article className="book-full-card" data-book-key={book.slug}>
      <div className="book-full-cover-stage">
        <BookCover book={book} className="book-full-cover-img" />
      </div>
      <div className="book-full-info">
        <div className="book-meta-tags">
          <span className="tag-badge">{book.category || (published ? 'Published' : 'Upcoming')}</span>
          {book.pages && <span className="tag-pages">{/^\d+$/.test(String(book.pages).trim()) ? `${book.pages} Pages` : book.pages}</span>}
          {!published && <span className="tag-pages">Coming soon</span>}
        </div>
        <h3 className="book-full-title">{book.title}</h3>
        <p className="book-full-desc">{book.synopsis || book.subtitle}</p>
        {book.points.length > 0 && <div className="book-full-points">{book.points.slice(0, 3).map(p => <div className="bf-point" key={p}>✓ {p}</div>)}</div>}
        <div className="book-card-actions">
          <Link to={urls.reader(book.slug)} className="btn btn-gold-solid btn-sm"><BookOpen /> <span>Read in 3D</span></Link>
          {book.buyUrl && published
            ? <a href={book.buyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-brown-pill btn-sm">Buy Copy</a>
            : <Link to={`/contact?subject=${encodeURIComponent((published ? 'Order: ' : 'Notify me: ') + book.title)}`} className="btn btn-brown-pill btn-sm">{published ? 'Order Copy' : 'Notify Me'}</Link>}
          <Link className="btn-link-detail" to={urls.book(book.slug)}>View Details →</Link>
        </div>
      </div>
    </article>
  );
}

/** Category tile on a section hub. */
export function CategoryCard({ sec, cat, count }) {
  const href = urls.category(sec.id, cat.id);
  return (
    <article className="blog-archive-card ia-cat-card">
      <div className="bac-content">
        <div className="bac-meta">
          <span>{sec.title}</span>
          {count != null && <><span>•</span><span>{count ? `${count} ${count === 1 ? sec.noun[0] : sec.noun[1]}` : 'Coming soon'}</span></>}
        </div>
        <h3 className="bac-title"><Link to={href}>{cat.title}</Link></h3>
        <p className="bac-summary">{cat.desc}</p>
        <div className="bac-footer"><Link className="btn-read-article" to={href}>Explore →</Link></div>
      </div>
    </article>
  );
}

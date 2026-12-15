import { Link } from 'react-router-dom';
import { section, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { BookTile, ItemCard, EmptyState } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow, Doc, Check } from '../components/Icons.jsx';
import '../styles/about.css';
import '../styles/blogs.css';
import '../styles/stories.css';
import '../styles/publications.css';

const SEC = section('publications');
// A photo for each category (CC0, StockSnap)
const PICS = {
  'book-reviews': ['An open book with reading glasses resting on it', 'Read & reviewed'],
  'research-articles': ['A laptop showing charts and graphs', 'Evidence & data'],
  'opinion-pieces': ['A man reading the business pages of a newspaper', 'Commentary'],
  'thought-leadership': ['A microphone on a stand, lit from behind', 'Ideas & frameworks']
};
const pic = id => [`/assets/img/publications/${id}.jpg`, ...(PICS[id] || ['', ''])];
// What visitors can ask for (the request goes to the contact form)
const REQUESTS = ['A review of a book', 'A guest article or column', 'A research collaboration on HR', 'A comment for a story or report'];

export default function Publications() {
  usePageMeta(SEC.title, SEC.lead);
  const { data, error, loading, reload } = useApi('/api/content?section=publications');
  const booksApi = useApi('/api/books');
  const books = (booksApi.data?.books || []).filter(b => b.status === 'published' || b.status === 'scheduled');
  const items = data?.items || [];
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});
  const metrics = [
    [String(SEC.categories.length), 'Categories'],
    items.length ? [String(items.length), items.length === 1 ? 'Publication' : 'Publications'] : ['New', 'Pieces on the way'],
    books.length ? [String(books.length), books.length === 1 ? 'Book published' : 'Books published'] : null,
    ['Free', 'To read']
  ].filter(Boolean);

  return (
    <>
      <section className="ab-hero st-hero pb-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className="content-wrapper ab-hero-grid st-hero-grid">
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Reviews &amp; publications</p>
            <h1 className="ab-hero-title st-hero-title">Reviews, research &amp; big ideas.</h1>
            <p className="ab-hero-lead">
              Book reviews, research articles, opinion pieces and long-form thought leadership on people, organizations and the future of work.
            </p>
            <div className="ab-hero-actions">
              <a href="#categories" className="ab-btn-gold"><span>Browse the categories</span><Arrow /></a>
              <Link to="/books" className="ab-btn-outline">See his books</Link>
            </div>
          </div>
          <ul className="st-shelf" aria-label="Publication categories">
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

      <section className="st-collections" id="categories">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">The categories</span>
            <h2 className="bl-section-title">Four ways into his writing</h2>
            <p>Pick a category to see its pieces.</p>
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
                      {n != null && <span className="st-col-count">{n ? `${n} ${n === 1 ? 'piece' : 'pieces'}` : 'Coming soon'}</span>}
                      <span className="st-col-go">Open <Arrow size={13} /></span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {books.length > 0 && (
        <section className="pb-books">
          <div className="content-wrapper">
            <div className="pb-books-card">
              <div className="pb-books-head">
                <div>
                  <span className="section-label-gold">Published books</span>
                  <h2 className="bl-section-title">His books, in full</h2>
                  <p>Read each one as a 3D flipbook, right in the browser.</p>
                </div>
                <Link to="/books" className="link-view-all"><span>All books</span><Arrow size={14} /></Link>
              </div>
              <div className="pb-books-grid">
                {books.slice(0, 4).map(b => <BookTile key={b.id} book={b} />)}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="blogs-archive-section bl-archive st-all" id="all">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Every piece</span>
            <h2 className="bl-section-title">The complete list</h2>
            <p>Search across reviews, research, opinion and thought leadership.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} defaultSort={SEC.sort || 'new'} placeholder="Search publications…"
              filters={SEC.categories.filter(c => counts[c.id]).map(c => ({ id: c.id, label: c.title }))}
              render={it => <ItemCard key={it.id} item={it} showCategory />}
              empty={<EmptyState title="The first pieces are on the way" text="Reviews, research and opinion pieces will appear here soon." />} />
          )}
        </div>
      </section>

      <section className="pb-desk">
        <div className="content-wrapper">
          <div className="pb-desk-card">
            <figure className="pb-desk-photo">
              <img src="/assets/img/publications/desk.jpg" width="960" height="628" loading="lazy" alt="A fountain pen on an open notebook beside a cup of coffee" />
            </figure>
            <div className="pb-desk-text">
              <span className="ab-cta-eyebrow">From the writing desk</span>
              <h2>Want a review, an article or a column?</h2>
              <p>Publishers, editors and organizers can ask Mr. Varma to review a book, write a guest article or contribute to a journal.</p>
              <ul className="bl-writes">
                {REQUESTS.map(t => <li key={t}><Check size={14} /><span>{t}</span></li>)}
              </ul>
              <div className="bl-author-actions">
                <Link to={`/contact?subject=${encodeURIComponent('Publication request')}`} className="ab-btn-gold"><Doc size={16} sw={2} /><span>Send a request</span></Link>
                <Link to="/blogs" className="ab-cta-link">Read the blogs <Arrow /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

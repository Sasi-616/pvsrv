import { Link, useSearchParams } from 'react-router-dom';
import { section, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { BookCard, EmptyState } from '../components/Cards.jsx';
import { Arrow, BookOpen, Check, People } from '../components/Icons.jsx';
import { BookCover } from '../components/Covers.jsx';
import '../styles/about.css';
import '../styles/books.css';

const SEC = section('books');
// Registry categories -> which books they show
const FILTERS = {
  published: b => b.status === 'published',
  upcoming: b => b.status === 'scheduled',
  series: b => /series/i.test(b.category),
  drafts: () => false
};

const pageCount = b => parseInt(String(b.pages || '').replace(/[^\d]/g, ''), 10) || 0;
const fmt = n => n.toLocaleString('en-IN');

export default function Books() {
  const [params, setParams] = useSearchParams();
  const c = params.get('c') || 'all';
  const cat = SEC.categories.find(x => x.id === c);
  usePageMeta(cat ? cat.title : 'Books', 'Books by Mr. PVS Ravindra Varma — read them in the 3D page-flip reader.');
  const { data, error, loading, reload } = useApi('/api/books');
  const books = data?.books || [];
  const flagship = books.find(b => b.status === 'published') || books[0];
  const shown = cat ? books.filter(FILTERS[cat.id] || (() => true)) : books;
  const tabs = [{ id: 'all', title: 'All Books' }, ...SEC.categories.filter(x => x.id !== 'drafts')];
  const pickTab = id => setParams(id === 'all' ? {} : { c: id }, { replace: true });

  const totalPages = books.reduce((s, b) => s + pageCount(b), 0);
  const totalChapters = books.reduce((s, b) => s + (b.chapters?.length || 0), 0);
  const metrics = [
    [String(books.length), books.length === 1 ? 'Title' : 'Titles'],
    totalPages ? [fmt(totalPages), 'Pages written'] : null,
    totalChapters ? [String(totalChapters), 'Chapters'] : null,
    ['3D', 'Page-flip reader']
  ].filter(Boolean);
  const showFeature = !cat && flagship;

  return (
    <>
      <section className="ab-hero bk-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className={`content-wrapper ab-hero-grid bk-hero-grid${showFeature ? '' : ' is-plain'}`}>
          <div className="ab-hero-text">
            {cat && (
              <nav className="bk-crumbs" aria-label="Breadcrumb">
                <Link to="/">Home</Link><span aria-hidden="true">/</span>
                <Link to="/books">Books</Link><span aria-hidden="true">/</span>
                <span aria-current="page">{cat.title}</span>
              </nav>
            )}
            <p className="ab-eyebrow"><span aria-hidden="true" />{cat ? 'Books by PVS Ravindra Varma' : 'Author & thought leader'}</p>
            <h1 className="ab-hero-title bk-hero-title">{cat ? cat.title : 'Books that put people first.'}</h1>
            <p className="ab-hero-lead">
              {cat ? cat.desc : 'Field-tested frameworks on HR, leadership and culture from 25+ years of advising organizations. Open any title in the 3D page-flip reader.'}
            </p>
            <div className="ab-hero-actions">
              {showFeature
                ? <Link to={urls.reader(flagship.slug)} className="ab-btn-gold"><BookOpen /><span>Read {flagship.title}</span></Link>
                : <a href="#catalog" className="ab-btn-gold"><span>See the titles</span><Arrow /></a>}
              {showFeature
                ? <a href="#catalog" className="ab-btn-outline">Browse the collection</a>
                : <Link to="/books" className="ab-btn-outline">All books</Link>}
            </div>
          </div>
          {showFeature && (
            <Link to={urls.book(flagship.slug)} className="bk-hero-book" aria-label={`${flagship.title}: view the book`}>
              <span className="bk-hero-glow" aria-hidden="true" />
              <span className="bk-hero-cover"><BookCover book={flagship} className="bk-hero-cover-img" eager /></span>
              <span className="bk-hero-tag">Flagship title</span>
            </Link>
          )}
        </div>
      </section>

      {data && books.length > 0 && (
        <div className="content-wrapper ab-metrics-wrap">
          <ul className={`ab-metrics bk-metrics n-${metrics.length}`}>
            {metrics.map(([v, l]) => <li key={l}><span className="ab-metric-val">{v}</span><span className="ab-metric-lbl">{l}</span></li>)}
          </ul>
        </div>
      )}

      {showFeature && (
        <section className="bk-feature">
          <div className="content-wrapper bk-feature-grid">
            <div className="bk-feature-main">
              <span className="section-label-gold">Featured title</span>
              <h2 className="book-flagship-title">{flagship.title}</h2>
              {flagship.subtitle && <p className="bk-feature-sub">{flagship.subtitle}</p>}
              <div className="bk-feature-meta">
                {flagship.category && <span>{flagship.category}</span>}
                {pageCount(flagship) > 0 && <span>{pageCount(flagship)} pages</span>}
                {flagship.chapters?.length > 0 && <span>{flagship.chapters.length} chapters</span>}
              </div>
              <p className="bk-feature-synopsis">{flagship.synopsis}</p>
              <div className="bk-feature-actions">
                <Link to={urls.reader(flagship.slug)} className="ab-btn-gold"><BookOpen /><span>Read with 3D page flip</span></Link>
                {flagship.buyUrl
                  ? <a href={flagship.buyUrl} target="_blank" rel="noopener noreferrer" className="bk-btn-line">Buy a copy</a>
                  : <Link to={`/contact?subject=${encodeURIComponent('Order: ' + flagship.title)}`} className="bk-btn-line">Order a copy</Link>}
                <Link to={urls.book(flagship.slug)} className="bk-link">View outline <Arrow /></Link>
              </div>
            </div>
            <div className="bk-feature-side">
              {flagship.points?.length > 0 && (
                <div className="bk-insights">
                  <h3 className="bk-side-title">Key insights</h3>
                  <ol>
                    {flagship.points.map((p, i) => (
                      <li key={p}><span className="bk-insight-num">{String(i + 1).padStart(2, '0')}</span><span>{p}</span></li>
                    ))}
                  </ol>
                </div>
              )}
              {flagship.chapters?.length > 0 && (
                <div className="bk-chapters">
                  <h3 className="bk-side-title">Inside the book</h3>
                  <ul>
                    {flagship.chapters.slice(0, 5).map(ch => <li key={ch}><Check /><span>{ch.replace(/^\s*\d+[.)]\s*/, '')}</span></li>)}
                  </ul>
                  {flagship.chapters.length > 5 && (
                    <Link to={urls.book(flagship.slug)} className="bk-link">and {flagship.chapters.length - 5} more chapters <Arrow /></Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="books-catalog-section bk-catalog" id="catalog">
        <div className="content-wrapper">
          <div className="bk-catalog-head">
            <div>
              <span className="section-label-gold">The complete collection</span>
              <h2 className="bk-section-title">Guides for every stage of leadership</h2>
              <p>Handbooks for founders, HR practitioners, department heads and aspiring executives.</p>
            </div>
            <div className="category-filter-bar bk-filters" role="tablist" aria-label="Filter books">
              {tabs.map(t => (
                <button key={t.id} type="button" role="tab" aria-selected={c === t.id} className={`filter-tag${c === t.id ? ' active' : ''}`}
                  onClick={() => pickTab(t.id)}>{t.title}</button>
              ))}
            </div>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (shown.length
            ? <div className="books-detailed-grid bk-shelf">{shown.map(b => <BookCard key={b.id} book={b} />)}</div>
            : <EmptyState title={`No ${cat ? cat.title.toLowerCase() : 'books'} yet`} text="New titles are on the way — check back soon." />)}
        </div>
      </section>

      <section className="bk-author">
        <div className="content-wrapper">
          <div className="bk-author-card">
            <div className="bk-author-photo">
              <img src="/assets/ravindravarma.jpeg" alt="PVS Ravindra Varma" loading="lazy" />
            </div>
            <div className="bk-author-text">
              <span className="section-label-gold">About the author</span>
              <h2 className="bk-section-title">PVS Ravindra Varma</h2>
              <p>
                An HR strategist, management consultant and keynote speaker from Hyderabad. For more than two decades he has
                helped organizations build people-first cultures, and his books turn that work into frameworks any leader can use.
              </p>
              <ul className="bk-author-chips">
                <li>25+ years in HR &amp; OD</li>
                <li>Executive search &amp; coaching</li>
                <li>Rotarian, District 3150</li>
              </ul>
              <Link to="/about" className="bk-link">Read his story <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="ab-cta bk-cta">
        <div className="content-wrapper">
          <div className="ab-cta-card">
            <span className="ab-cta-icon" aria-hidden="true"><People size={28} /></span>
            <div className="ab-cta-text">
              <span className="ab-cta-eyebrow">For your organization</span>
              <h2>Bring these ideas to your team</h2>
              <p>Ask about bulk copies for your leaders, or invite Mr. Varma to speak or run a session built around a book.</p>
            </div>
            <div className="ab-cta-actions">
              <Link to={`/contact?subject=${encodeURIComponent('Books for our team')}`} className="ab-btn-gold"><span>Talk to us</span><Arrow /></Link>
              <Link to="/contact" className="ab-cta-link">Ask a question <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

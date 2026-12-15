import { Link } from 'react-router-dom';
import { section, category, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { fmtDate } from '../lib/format.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { ItemCard, EmptyState, itemHref } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow, Check } from '../components/Icons.jsx';
import { ArticleThumb } from '../components/Covers.jsx';
import '../styles/about.css';
import '../styles/blogs.css';

const SEC = section('blogs');
// A photo for each category (CC0, StockSnap)
const catPic = id => `/assets/img/blogs/category-${id}.jpg`;
const mins = t => parseInt(String(t || ''), 10) || 0;
const WRITES_ON = ['Parenting and raising resilient children', 'Careers, students and early professionals', 'Leadership, culture and change', 'HR practice: talent, retention and succession'];

export default function Blogs() {
  usePageMeta('Blogs', 'Essays and counselling insights on people, culture, parenting, careers and leadership.');
  const { data, error, loading, reload } = useApi('/api/content?section=blogs');
  const items = data?.items || [];
  const featured = items.find(i => i.featured) || items[0];
  const featuredCat = featured && category(SEC, featured.category);
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});
  const topics = Object.keys(counts).length;
  const totalMin = items.reduce((s, i) => s + mins(i.readTime), 0);
  const metrics = [
    [String(items.length), items.length === 1 ? 'Article' : 'Articles'],
    topics ? [String(topics), topics === 1 ? 'Topic so far' : 'Topics so far'] : null,
    totalMin ? [`${totalMin} min`, 'Of reading'] : null,
    ['Free', 'To read']
  ].filter(Boolean);
  // Categories with articles first, then the ones still to come
  const cats = [...SEC.categories].sort((a, b) => (counts[b.id] ? 1 : 0) - (counts[a.id] ? 1 : 0));

  return (
    <>
      <section className="ab-hero bl-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className={`content-wrapper ab-hero-grid bl-hero-grid${featured ? '' : ' is-plain'}`}>
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Thought leadership &amp; essays</p>
            <h1 className="ab-hero-title bl-hero-title">Ideas for people, work &amp; family.</h1>
            <p className="ab-hero-lead">
              Essays, frameworks and field notes from more than 25 years of advising organizations, mentoring leaders and counselling parents and students.
            </p>
            <div className="ab-hero-actions">
              <a href="#archive" className="ab-btn-gold"><span>Read the articles</span><Arrow /></a>
              <a href="#topics" className="ab-btn-outline">Browse by topic</a>
            </div>
          </div>
          {featured && (
            <Link to={itemHref(featured)} className="bl-feature">
              <span className="bl-feature-media">
                <ArticleThumb item={featured} imgClassName="bl-feature-img" className="bl-feature-img" />
                <span className="bl-feature-badge">Featured</span>
              </span>
              <span className="bl-feature-body">
                <span className="bl-feature-cat">{featuredCat?.title || 'Essay'}</span>
                <span className="bl-feature-title">{featured.title}</span>
                {featured.excerpt && <span className="bl-feature-text">{featured.excerpt}</span>}
                <span className="bl-feature-meta">
                  <span>{fmtDate(featured.date)}</span>
                  {featured.readTime && <span>{featured.readTime}</span>}
                  <span className="bl-feature-go">Read <Arrow size={13} /></span>
                </span>
              </span>
            </Link>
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

      <section className="bl-topics" id="topics">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Browse by topic</span>
            <h2 className="bl-section-title">Guidance for every stage of life and work</h2>
            <p>From parenting and teen counselling to corporate and HR counsel. Pick a topic to see its articles.</p>
          </div>
          <div className="bl-cat-grid" id="blogCategories">
            {cats.map(c => {
              const n = data ? counts[c.id] || 0 : null;
              return (
                <article className={`ia-cat-card bl-cat${n === 0 ? ' is-soon' : ''}`} key={c.id}>
                  <Link to={urls.category(SEC.id, c.id)} className="bl-cat-link">
                    <span className="bl-cat-media">
                      <img src={catPic(c.id)} alt="" loading="lazy" />
                      {n != null && <span className="bl-cat-count">{n ? `${n} ${n === 1 ? 'article' : 'articles'}` : 'Coming soon'}</span>}
                    </span>
                    <span className="bl-cat-body">
                      <span className="bl-cat-title">{c.title}</span>
                      <span className="bl-cat-desc">{c.desc}</span>
                      <span className="bl-cat-go">{n ? 'Read the articles' : 'See the topic'} <Arrow size={13} /></span>
                    </span>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="blogs-archive-section bl-archive" id="archive">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">All articles</span>
            <h2 className="bl-section-title">The complete archive</h2>
            <p>Filter by topic or search every article.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} placeholder="Search articles…" filters={SEC.categories.filter(c => counts[c.id]).map(c => ({ id: c.id, label: c.title }))}
              render={it => <ItemCard key={it.id} item={it} showCategory />}
              empty={<EmptyState title="New articles coming soon" text="Fresh perspectives are being written." />} />
          )}
        </div>
      </section>

      <section className="bl-author">
        <div className="content-wrapper">
          <div className="bl-author-card">
            <figure className="bl-author-photo">
              <img src="/assets/ravindravarma.jpeg" width="1080" height="1347" loading="lazy" alt="Mr. PVS Ravindra Varma" />
            </figure>
            <div className="bl-author-text">
              <span className="ab-cta-eyebrow">About the writer</span>
              <h2>PVS Ravindra Varma</h2>
              <p>
                HR strategist, executive coach and author. He writes from decades of work with leadership teams, and from counselling parents, teenagers and young professionals.
              </p>
              <ul className="bl-writes">
                {WRITES_ON.map(t => <li key={t}><Check size={14} /><span>{t}</span></li>)}
              </ul>
              <div className="bl-author-actions">
                <Link to="/about" className="ab-btn-gold"><span>Read his story</span><Arrow /></Link>
                <Link to={`/contact?subject=${encodeURIComponent('Counselling or advisory')}`} className="ab-cta-link">Ask for counselling or advice <Arrow /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

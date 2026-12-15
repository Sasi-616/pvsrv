import { Link } from 'react-router-dom';
import { section, category } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { fmtDate } from '../lib/format.js';
import { PageHero, SectionTitle, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { CategoryCard, ItemCard, EmptyState, itemHref } from '../components/Cards.jsx';
import { NewsletterForm } from '../components/Forms.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow } from '../components/Icons.jsx';
import { ArticleThumb } from '../components/Covers.jsx';

const SEC = section('blogs');

export default function Blogs() {
  usePageMeta('Blogs', 'Essays and counselling insights on people, culture, parenting, careers and leadership.');
  const { data, error, loading, reload } = useApi('/api/content?section=blogs');
  const items = data?.items || [];
  const featured = items.find(i => i.featured) || items[0];
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});

  return (
    <>
      <PageHero label="THOUGHT LEADERSHIP & ESSAYS" title="Insights on People, Culture & Leadership"
        lead="Strategic essays, workforce frameworks, and field notes from 25+ years of advising high-growth organizations and mentoring leaders." />

      {featured && (
        <section className="blog-featured-section">
          <div className="content-wrapper">
            <article className="blog-featured-banner-card">
              <div className="bf-image-col">
                <ArticleThumb item={featured} imgClassName="bf-img" className="bf-img" />
                <span className="bf-category-badge">{(category(SEC, featured.category)?.title || 'Featured').toUpperCase()}</span>
              </div>
              <div className="bf-text-col">
                <div className="bf-meta">
                  <span className="bf-date">{fmtDate(featured.date)}</span>
                  {featured.readTime && <><span className="bf-dot">•</span><span className="bf-read-time">{featured.readTime}</span></>}
                  <span className="bf-dot">•</span><span className="bf-author">By {featured.author || 'PVS Ravindra Varma'}</span>
                </div>
                <h2 className="bf-title">{featured.title}</h2>
                <p className="bf-excerpt">{featured.excerpt}</p>
                <div className="bf-action-row">
                  <Link to={itemHref(featured)} className="btn btn-gold-solid"><span>Read Full Essay</span><Arrow /></Link>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      <section className="blogs-archive-section">
        <div className="content-wrapper">
          <div className="ia-subsection is-first">
            <SectionTitle label="BROWSE BY CATEGORY" title="Explore the Blog Categories"
              lead="From parenting and teen counselling to corporate and HR counsel — find guidance for every stage of life and work." />
            <div className="blogs-archive-grid" id="blogCategories">
              {SEC.categories.map(c => <CategoryCard key={c.id} sec={SEC} cat={c} count={data ? counts[c.id] || 0 : null} />)}
            </div>
          </div>
          <div className="ia-subsection" id="archive">
            <SectionTitle label="ALL PERSPECTIVES" title="The Complete Archive" lead="Search every article across all categories." />
            {loading && <Spinner />}
            {error && <ErrorNote error={error} onRetry={reload} />}
            {data && (
              <Listing items={items} placeholder="Search articles…" filters={SEC.categories.filter(c => counts[c.id]).map(c => ({ id: c.id, label: c.title }))}
                render={it => <ItemCard key={it.id} item={it} showCategory />}
                empty={<EmptyState title="New articles coming soon" text="Fresh perspectives are being written." />} />
            )}
          </div>
        </div>
      </section>

      <section className="newsletter-section">
        <div className="content-wrapper">
          <div className="newsletter-box">
            <div className="nl-text">
              <span className="section-label-gold">EXECUTIVE DISPATCH</span>
              <h2 className="nl-title">Subscribe to "The People-First Memo"</h2>
              <p className="nl-desc">A monthly strategic brief curated by Mr. PVS Ravindra Varma on workforce dynamics, organizational culture, and leadership wisdom.</p>
            </div>
            <NewsletterForm />
          </div>
        </div>
      </section>
    </>
  );
}

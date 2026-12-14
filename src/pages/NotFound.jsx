import { Link } from 'react-router-dom';
import { PageHero } from '../components/Blocks.jsx';
import { EmptyState } from '../components/Cards.jsx';
import { Arrow } from '../components/Icons.jsx';
import { usePageMeta } from '../lib/hooks.js';

export default function NotFound({ what = 'page' }) {
  usePageMeta('Not Found');
  return (
    <>
      <PageHero label="NOT FOUND" title={`We couldn’t find that ${what}`} lead="The content may have moved or is still being prepared." />
      <section className="ia-section" data-testid="not-found">
        <div className="content-wrapper">
          <EmptyState label="404" title="Let’s get you back on track" text="Browse everything on the site or head back to the homepage.">
            <div className="about-cta-row ia-center">
              <Link className="btn btn-gold-solid" to="/explore"><span>Explore the Site</span><Arrow /></Link>
              <Link className="btn btn-brown-pill" to="/">Go Home</Link>
            </div>
          </EmptyState>
        </div>
      </section>
    </>
  );
}

import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { PILLARS, QuoteBanner, SectionTitle } from '../components/Blocks.jsx';
import { BlogCard, BookTile, VideoTile, EmptyState } from '../components/Cards.jsx';
import { QuickContactForm } from '../components/Forms.jsx';
import { useVideo } from '../components/VideoPlayer.jsx';
import Dialog from '../components/Dialog.jsx';
import { Arrow, Play, Mail, Pin, People, Target, Globe, Cap, Instagram } from '../components/Icons.jsx';
import '../styles/home.css';

const METRICS = [['25', '+', <>Years of<br />Experience</>], ['100', '+', 'Teams Built'], ['5000', '+', 'Lives Touched'], ['40', '+', 'Authored Books']];
const COMPETENCIES = [
  [People, 'Strategy & People', 'HR strategy that ties people to business results.'],
  [Target, 'Talent & Leadership', 'Hiring, growing and coaching the next leaders.'],
  [Globe, 'Culture & Inclusion', 'Workplaces where everyone can belong and speak up.'],
  [Cap, 'Learning & Development', 'Programmes that build real, lasting capability.']
];
const QUIZ_TOPICS = [
  ['corporate', 'Leadership & HR'], ['telugu-literature', 'Telugu literature'], ['science', 'Science'],
  ['hindu-mythology', 'Mythology'], ['sports', 'Sports'], ['film', 'Film']
];
const QUIZ_PICS = [
  ['hindu-mythology', 'Goddess Lakshmi, painting by Raja Ravi Varma'], ['science', 'A scientist at a microscope'],
  ['sports', 'A cricket stadium under floodlights'], ['film', 'A reel of film']
];
const INSTAGRAM = 'https://www.instagram.com/ravindravarmapvs/';

const ViewAll = ({ to, children }) => <Link to={to} className="link-view-all"><span>{children}</span><Arrow size={14} /></Link>;

function BooksCarousel() {
  const { data, loading } = useApi('/api/books');
  const scroller = useRef(null);
  const books = (data?.books || []).filter(b => b.status === 'published' || b.status === 'scheduled');
  const scroll = dir => {
    const el = scroller.current;
    const item = el?.querySelector('.book-item');
    if (el && item) el.scrollBy({ left: dir * (item.offsetWidth + 32), behavior: 'smooth' });
  };
  if (!loading && !books.length) return <EmptyState title="Books are on the way" text="New titles will appear here soon." />;
  return (
    <div className="books-carousel-wrapper">
      <button className="carousel-nav-btn prev-btn" aria-label="Previous Book" onClick={() => scroll(-1)}>&larr;</button>
      <div className="books-viewport" id="booksScroller" ref={scroller}>
        <div className="books-flex-row">{books.map(b => <BookTile key={b.id} book={b} />)}</div>
      </div>
      <button className="carousel-nav-btn next-btn" aria-label="Next Book" onClick={() => scroll(1)}>&rarr;</button>
    </div>
  );
}

export default function Home() {
  usePageMeta(null, 'Senior HR Leader, Author & Keynote Speaker. Thoughts on people, leadership and organizational growth.');
  const play = useVideo();
  const [bioOpen, setBioOpen] = useState(false);
  const blogs = useApi('/api/content?section=blogs&limit=3');
  const videos = useApi('/api/content?section=videos&limit=3');
  const story = videos.data?.items.find(v => v.featured) || videos.data?.items[0];
  const gallery = useApi('/api/content?section=gallery');
  const quiz = useApi('/api/quiz');
  const quizCount = (quiz.data?.questions || []).filter(q => q.q).length;
  // Event photos first, then the newest creatives
  const photos = (gallery.data?.items || []).filter(i => i.image)
    .sort((a, b) => (b.category === 'events') - (a.category === 'events') || String(b.date).localeCompare(String(a.date)))
    .slice(0, 4);

  return (
    <>
      <section className="hero-section" id="hero">
        <div className="hero-bg-dark" />
        <div className="hero-grid-container">
          <div className="hero-left-col">
            <div className="hero-tagline-strip">
              {['PEOPLE', 'CULTURE', 'PURPOSE', 'PROGRESS'].map((w, i) => <span key={w}>{i > 0 && <span className="dot">• </span>}{w}</span>)}
            </div>
            <h1 className="hero-main-title">Building People for a<br />Brighter Tomorrow</h1>
            <p className="hero-subtext">Thoughts, experiences and ideas on people, leadership, organizational growth and a more inclusive tomorrow.</p>
            <div className="hero-button-row">
              <a href="#about" className="btn btn-gold-solid"><span>Explore My Work</span><Arrow /></a>
              <button className="btn btn-glass-dark" id="watchStoryBtn"
                onClick={() => play(story || { title: 'My Story', subtitle: 'PVS Ravindra Varma' })}>
                <span className="play-circle"><Play size={12} /></span><span>Watch My Story</span>
              </button>
            </div>
            <div className="hero-metrics-bar">
              {METRICS.map(([v, s, l]) => (
                <div className="metric-item" key={v}>
                  <div className="metric-val"><span className="counter">{v}</span><span className="plus-sign">{s}</span></div>
                  <div className="metric-desc">{l}</div>
                </div>
              ))}
            </div>
            <div className="hero-quote-box">
              <p className="hero-handwritten-quote">“People are not resources.<br />&nbsp;&nbsp;They are possibilities.”</p>
              <p className="hero-quote-by">— PVS RAVINDRA VARMA</p>
            </div>
          </div>
          <div className="hero-portrait-col">
            <div className="portrait-stage">
              <img src="/assets/ravindravarma.jpeg" alt="Mr. PVS Ravindra Varma - Senior HR Leader" className="portrait-photo" width="1080" height="1347" fetchPriority="high" />
              <div className="portrait-nameplate"><strong>PVS Ravindra Varma</strong><span>Senior HR Leader · Author</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="floating-pillars-section" id="pillars">
        <div className="pillars-card-bar">
          {PILLARS.map((p, i) => {
            const [a, ...rest] = p.name.split(' ');
            return (
              <Link key={p.name} to={`/about#pillar-${i + 1}`} className="pillar-tab" aria-label={`Pillar ${i + 1}: ${p.name}`}>
                <div className="pillar-ico"><p.Icon size={24} /></div>
                <span className="pillar-name">{a}<br />{rest.join(' ')}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="about-section hm-about" id="about">
        <div className="content-wrapper hm-about-grid">
          <div className="hm-about-media">
            <figure className="hm-about-photo is-main">
              <img src="/assets/img/varma/rotary-honour.jpg" width="640" height="468" loading="lazy"
                alt="Mr. Varma, wearing the Rotary president’s collar, honours a guest with a shawl and flowers" />
            </figure>
            <figure className="hm-about-photo is-side">
              <img src="/assets/img/varma/community-event.jpg" width="480" height="640" loading="lazy"
                alt="Mr. Varma greeting a guest at a community gathering" />
            </figure>
            <div className="hm-about-badge">
              <span className="hm-about-badge-ico" aria-hidden="true"><Globe size={18} sw={1.8} /></span>
              <span><strong>President, 2025–26</strong>Rotary Club of Greater Hyderabad</span>
            </div>
          </div>
          <div className="hm-about-text">
            <span className="section-label-gold">ABOUT</span>
            <h2 className="section-title-serif">A people-first leader</h2>
            <p className="about-paragraph">PVS Ravindra Varma is a senior HR and organizational development professional with extensive experience in talent acquisition, leadership development, organizational effectiveness and people strategy.</p>
            <p className="about-paragraph">With a passion for building human-centric organizations, he works towards creating workplaces where people thrive and businesses grow, and gives his time to Rotary and community service in Hyderabad.</p>
            <blockquote className="hm-about-quote">“Great organizations are built by great people.”</blockquote>
            <ul className="hm-competencies">
              {COMPETENCIES.map(([Icon, t, d]) => (
                <li key={t}>
                  <span className="hm-comp-ico" aria-hidden="true"><Icon size={20} sw={1.8} /></span>
                  <span><strong>{t}</strong>{d}</span>
                </li>
              ))}
            </ul>
            <div className="about-actions">
              <Link to="/about" className="btn btn-brown-pill"><span>Know More About Me</span><Arrow /></Link>
              <button type="button" className="btn btn-glass-dark btn-quick-bio" id="quickBioBtn" onClick={() => setBioOpen(true)}><span>Quick Bio</span></button>
            </div>
          </div>
        </div>
      </section>

      <section className="books-section" id="books">
        <div className="content-wrapper">
          <SectionTitle label="BOOKS" title="Thoughts Captured in Pages" lead="Books that inspire, guide and transform thinking."
            action={<ViewAll to="/books">View All Books</ViewAll>} />
          <BooksCarousel />
        </div>
      </section>

      <section className="blogs-section" id="blogs">
        <div className="content-wrapper">
          <SectionTitle label="BLOGS" title="Thoughts for a Better Tomorrow" lead="Insights on leadership, people, workplace trends and more."
            action={<ViewAll to="/blogs">View All Blogs</ViewAll>} />
          <div className="blogs-grid-triad">
            {(blogs.data?.items || []).map(it => <BlogCard key={it.id} item={it} />)}
          </div>
          {blogs.data && !blogs.data.items.length && <EmptyState title="New articles coming soon" text="Check back shortly for fresh perspectives." />}
        </div>
      </section>

      <section className="videos-section" id="videos">
        <div className="content-wrapper">
          <SectionTitle label="VIDEOS" title="Watch. Learn. Grow." lead="Talks, interviews and insights on people, leadership and organizational growth."
            action={<ViewAll to="/videos">View All Videos</ViewAll>} />
          <div className="videos-grid-triad">
            {(videos.data?.items || []).map(it => <VideoTile key={it.id} item={it} />)}
          </div>
        </div>
      </section>

      <section className="hm-play" id="explore">
        <div className="content-wrapper">
          <SectionTitle label="PLAY & EXPLORE" title="Beyond the Books" lead="Test what you know with a free quiz, or look through moments from Rotary and community work." />
          <div className="hm-play-grid">
            <article className="hm-quiz-card">
              <Link to="/quiz" className="hm-quiz-mosaic" tabIndex={-1} aria-hidden="true">
                {QUIZ_PICS.map(([t, alt]) => <img key={t} src={`/assets/img/quiz/${t}.jpg`} alt={alt} loading="lazy" />)}
                <span className="hm-quiz-count"><strong>{quizCount || '50+'}</strong>questions</span>
              </Link>
              <div className="hm-quiz-body">
                <span className="hm-eyebrow">Quiz · Free, no sign-up</span>
                <h3>Test what you know</h3>
                <p>Multiple-choice and question-and-answer rounds on leadership, Telugu literature, science, mythology, sports and film.</p>
                <ul className="hm-chips">
                  {QUIZ_TOPICS.map(([id, l]) => <li key={id}><Link to={`/quiz?topic=${id}`}>{l}</Link></li>)}
                </ul>
                <Link to="/quiz" className="btn btn-gold-solid hm-quiz-btn"><span>Start the quiz</span><Arrow /></Link>
              </div>
            </article>

            <article className="hm-gallery-card">
              <div className="hm-gallery-head">
                <div>
                  <span className="hm-eyebrow">Gallery</span>
                  <h3>Moments from the community</h3>
                </div>
                <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="hm-insta" aria-label="Instagram: @ravindravarmapvs"><Instagram /></a>
              </div>
              <div className={`hm-gallery-grid n-${photos.length}`}>
                {photos.map(it => (
                  <Link key={it.id} to="/gallery" className="hm-gallery-tile">
                    <img src={it.image} alt={it.title} loading="lazy" />
                    <span className="hm-gallery-cap">{it.title}</span>
                  </Link>
                ))}
              </div>
              <Link to="/gallery" className="link-view-all hm-gallery-link"><span>Open the gallery</span><Arrow size={14} /></Link>
            </article>
          </div>
        </div>
      </section>

      <QuoteBanner />

      <section className="contact-section" id="contact">
        <div className="content-wrapper">
          <div className="contact-dual-grid">
            <div className="contact-details-side">
              <span className="section-label-gold">CONTACT</span>
              <h2 className="section-title-serif">Let's Connect</h2>
              <p className="contact-lead-desc">For collaborations, speaking engagements, feedback or strategic advisory — I'd love to hear from you.</p>
              <ul className="contact-links-list">
                <li className="contact-row"><div className="contact-icon-frame"><Mail /></div><a href="mailto:contact@ravindravarma.com" className="contact-anchor">contact@ravindravarma.com</a></li>
                <li className="contact-row"><div className="contact-icon-frame"><Pin /></div><span className="contact-plain-text">Hyderabad, India</span></li>
              </ul>
            </div>
            <div className="contact-form-side"><QuickContactForm /></div>
          </div>
        </div>
      </section>

      <Dialog open={bioOpen} onClose={() => setBioOpen(false)} title="PVS Ravindra Varma — Executive Biography" className="about-modal" cardClass="about-modal-card" id="aboutModal">
        <div className="dialog-body">
          <p>With over two and a half decades in strategic human resources, executive coaching, and organizational design, Mr. PVS Ravindra Varma has advised leading corporations, high-growth startups, and social impact institutions across India and globally.</p>
          <p>His published works focus on human-centric workplaces, empathetic governance, and systemic resilience.</p>
          <p><Link to="/about" onClick={() => setBioOpen(false)}>Read the full profile →</Link></p>
        </div>
      </Dialog>
    </>
  );
}

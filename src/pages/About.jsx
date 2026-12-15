import { Link } from 'react-router-dom';
import { QuoteBanner, PILLARS } from '../components/Blocks.jsx';
import { Arrow, Briefcase, Pin, People, Globe, Bulb, Instagram } from '../components/Icons.jsx';
import { usePageMeta } from '../lib/hooks.js';
import '../styles/about.css';

const METRICS = [['25+', 'Years of experience'], ['100+', 'Teams built'], ['5,000+', 'Lives touched'], ['40+', 'Authored books']];

const FACTS = [
  [Pin, 'Based in', 'Hyderabad, India'],
  [Briefcase, 'Formerly', 'CEO, Formula HR Consulting'],
  [Bulb, 'Works as', 'HR strategist, management consultant, executive coach and keynote speaker'],
  [Globe, 'Community', 'President, Rotary Club of Greater Hyderabad (2025–26); Regional Chairman, Rotary International District 3150']
];

const MOMENTS = [
  ['/assets/img/varma/rotary-honour.jpg', 640, 468, 'Mr. Varma, wearing the Rotary president\u2019s collar, honours a guest with a shawl and flowers', 'Honouring a guest at a Rotary meeting in Hyderabad'],
  ['/assets/img/varma/community-event.jpg', 480, 640, 'Mr. Varma greeting a guest at a large community gathering', 'Meeting members at a community gathering']
];

const FORUMS = ['Confederation of Indian Industry (CII)', 'National HRD Network (NHRDN)', 'Rotary International', 'Management institutes', 'Television & national media'];

export default function About() {
  usePageMeta('About', 'Mr. PVS Ravindra Varma — HR strategist, management consultant, executive coach and keynote speaker based in Hyderabad.');
  return (
    <>
      <section className="ab-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className="content-wrapper ab-hero-grid">
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Executive profile · Hyderabad, India</p>
            <h1 className="ab-hero-title">A people-first leader &amp; strategic advisor.</h1>
            <p className="ab-hero-lead">
              Over 25 years of empowering organizations, developing transformative leaders,
              and building workplace cultures that last.
            </p>
            <div className="ab-hero-actions">
              <Link to="/contact" className="ab-btn-gold">Engage for advisory or keynotes <Arrow size={15} /></Link>
              <Link to="/books" className="ab-btn-outline">Explore the books</Link>
            </div>
          </div>
          <figure className="ab-portrait">
            <div className="ab-portrait-frame">
              <img src="/assets/ravindravarma.jpeg" alt="Mr. PVS Ravindra Varma" width="1080" height="1347" />
            </div>
            <figcaption>
              <strong>PVS Ravindra Varma</strong>
              <span>HR Strategist · Executive Coach · Author</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="content-wrapper ab-metrics-wrap">
        <ul className="ab-metrics" aria-label="At a glance">
          {METRICS.map(([v, l]) => (
            <li key={l}><span className="ab-metric-val">{v}</span><span className="ab-metric-lbl">{l}</span></li>
          ))}
        </ul>
      </div>

      <section className="ab-story">
        <div className="content-wrapper ab-story-grid">
          <aside className="ab-facts">
            <span className="section-label-gold">At a glance</span>
            <ul>
              {FACTS.map(([Icon, label, value]) => (
                <li key={label}>
                  <span className="ab-fact-icon"><Icon size={17} /></span>
                  <span><span className="ab-fact-label">{label}</span><span className="ab-fact-value">{value}</span></span>
                </li>
              ))}
            </ul>
            <blockquote className="ab-facts-quote">
              “People are not resources. They are possibilities.”
              <cite>PVS Ravindra Varma</cite>
            </blockquote>
          </aside>

          <div className="ab-narrative">
            <span className="section-label-gold">His story</span>
            <h2 className="ab-story-title">Transforming human potential into organizational growth</h2>
            <p className="ab-lead-p">
              <strong>Mr. PVS Ravindra Varma</strong> is a seasoned Human Resources strategist, management consultant,
              executive coach, and keynote speaker based in Hyderabad, India. Throughout a career spanning over two and
              a half decades, he has pioneered human-centric organizational design, executive talent development, and
              high-performance workplace transformation.
            </p>
            <p>
              As the former <strong>CEO of Formula HR Consulting</strong>, Mr. Varma spearheaded innovative human
              capital interventions, organizational restructuring, and talent acquisition frameworks for emerging
              enterprises, SMEs, and Fortune-level conglomerates across India.
            </p>
            <p>
              His leadership philosophy centers on a fundamental conviction: <em>sustainable business success is an
              organic byproduct of empowered, valued, and purpose-driven individuals.</em> Rather than viewing
              employees through the transactional lens of "resources," he champions an ethos where human dignity,
              continuous learning, and shared vision drive organizational resilience.
            </p>
            <figure className="ab-pullquote"><p>“Great organizations are built by great people.”</p></figure>
            <h3 className="ab-sub-title">Industry leadership &amp; community engagement</h3>
            <p>
              Mr. Varma is an active voice in national industry forums, frequently serving as an invited panelist and
              keynote speaker at the <strong>Confederation of Indian Industry (CII)</strong>, <strong>National HRD
              Network (NHRDN)</strong>, and management institutes across the country. His expert commentary on talent
              mobility, future workplace dynamics, and SME leadership has been featured on television broadcasts and
              national media outlets.
            </p>
            <p>
              Beyond corporate advisory, he has dedicated substantial effort to youth empowerment and social
              development, having served as a Regional Chairman within <strong>Rotary International District
              3150</strong>, nurturing collegiate leadership programs and community service initiatives.
            </p>
          </div>
        </div>
      </section>

      <section className="ab-forums" aria-label="Forums and organizations">
        <div className="content-wrapper">
          <p className="ab-forums-title">Speaker, panelist and leader with</p>
          <ul>{FORUMS.map(f => <li key={f}>{f}</li>)}</ul>
        </div>
      </section>

      <section className="ab-moments" aria-labelledby="abMomentsTitle">
        <div className="content-wrapper ab-moments-grid">
          <div className="ab-moments-text">
            <span className="section-label-gold">In the community</span>
            <h2 className="ab-section-title" id="abMomentsTitle">Service above self</h2>
            <p>
              As President of the Rotary Club of Greater Hyderabad for 2025–26, Mr. Varma spends much of his time away from the
              boardroom: honouring changemakers, installing new youth clubs and bringing members together for service.
            </p>
            <a className="ab-moments-link" href="https://www.instagram.com/ravindravarmapvs/" target="_blank" rel="noopener noreferrer">
              <Instagram /><span>Follow @ravindravarmapvs</span><Arrow />
            </a>
          </div>
          {MOMENTS.map(([src, w, h, alt, cap]) => (
            <figure className="ab-moment" key={src}>
              <img src={src} width={w} height={h} alt={alt} loading="lazy" />
              <figcaption>{cap}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="pillars-detailed-section ab-pillars">
        <div className="content-wrapper">
          <div className="ab-pillars-head">
            <div>
              <span className="section-label-gold">Advisory matrix</span>
              <h2 className="ab-section-title">The 7 strategic pillars of impact</h2>
            </div>
            <p>A holistic framework to unlock peak human performance and sustainable organizational scale.</p>
          </div>
          <div className="pillars-grid-cards ab-pillar-grid">
            {PILLARS.map((p, i) => (
              <div className="pillar-card-box ab-pillar" id={`pillar-${i + 1}`} key={p.name}>
                <div className="ab-pillar-top">
                  <div className="p-card-ico"><p.Icon size={24} /></div>
                  <span className="ab-pillar-num">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="p-card-title">{p.name}</h3>
                <p className="p-card-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <QuoteBanner />

      <section className="ab-cta">
        <div className="content-wrapper">
          <div className="ab-cta-card">
            <div className="ab-cta-icon"><People size={26} /></div>
            <div className="ab-cta-text">
              <span className="ab-cta-eyebrow">Collaborate</span>
              <h2>Ready to elevate your organization?</h2>
              <p>Whether you are seeking strategic HR counsel, executive coaching, or an inspiring keynote address, let's start a conversation.</p>
            </div>
            <div className="ab-cta-actions">
              <Link to="/contact" className="ab-btn-gold">Schedule a consultation <Arrow size={15} /></Link>
              <Link to="/blogs" className="ab-cta-link">Read his articles <Arrow size={14} /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import { Link } from 'react-router-dom';
import { PageHero, QuoteBanner, SectionTitle, PILLARS } from '../components/Blocks.jsx';
import { Arrow } from '../components/Icons.jsx';
import { usePageMeta } from '../lib/hooks.js';

export default function About() {
  usePageMeta('About', 'Mr. PVS Ravindra Varma — HR strategist, management consultant, executive coach and keynote speaker based in Hyderabad.');
  return (
    <>
      <PageHero label="EXECUTIVE PROFILE" title="A People-First Leader & Strategic Advisor"
        lead="Over 25 years of empowering organizations, developing transformative leaders, and building sustainable workplace cultures." />

      <section className="about-detailed-section">
        <div className="content-wrapper">
          <div className="about-detailed-grid">
            <div className="about-portrait-card">
              <div className="portrait-stage-about">
                <img src="/assets/ravindravarma.jpeg" alt="Mr. PVS Ravindra Varma - Senior HR Leader" className="about-portrait-img" width="1080" height="1347" />
              </div>
              <div className="about-quick-metrics">
                {[['25+', 'Years Experience'], ['100+', 'Teams Built'], ['5,000+', 'Lives Touched'], ['40+', 'Authored Books']].map(([v, l]) => (
                  <div className="q-metric" key={l}><span className="q-val">{v}</span><span className="q-lbl">{l}</span></div>
                ))}
              </div>
              <div className="about-quote-box-aside">
                <p className="about-quote-aside-text">“People are not resources. They are possibilities.”</p>
                <span className="about-quote-aside-author">— PVS RAVINDRA VARMA</span>
              </div>
            </div>

            <div className="about-narrative-col">
              <h2 className="about-story-title">Transforming Human Potential into Organizational Growth</h2>
              <p className="about-body-p">
                <strong>Mr. PVS Ravindra Varma</strong> is a seasoned Human Resources strategist, management consultant,
                executive coach, and keynote speaker based in Hyderabad, India. Throughout his distinguished career
                spanning over two and a half decades, he has pioneered human-centric organizational design, executive
                talent development, and high-performance workplace transformation.
              </p>
              <p className="about-body-p">
                As the former <strong>CEO of Formula HR Consulting</strong>, Mr. Varma spearheaded innovative human
                capital interventions, organizational restructuring, and talent acquisition frameworks for emerging
                enterprises, SMEs, and Fortune-level conglomerates across India.
              </p>
              <p className="about-body-p">
                His leadership philosophy centers on a fundamental conviction: <em>sustainable business success is an
                organic byproduct of empowered, valued, and purpose-driven individuals.</em> Rather than viewing
                employees through the transactional lens of "resources," he champions an ethos where human dignity,
                continuous learning, and shared vision drive unprecedented organizational resilience.
              </p>
              <div className="about-callout-quote"><p className="callout-handwriting">“Great organizations are built by great people.”</p></div>
              <h3 className="about-sub-title">Industry Leadership & Community Engagement</h3>
              <p className="about-body-p">
                Mr. Varma is an active voice in national industry forums, frequently serving as an invited panelist and
                keynote speaker at the <strong>Confederation of Indian Industry (CII)</strong>, <strong>National HRD
                Network (NHRDN)</strong>, and management institutes across the country. His expert commentary on talent
                mobility, future workplace dynamics, and SME leadership has been featured on television broadcasts and
                national media outlets.
              </p>
              <p className="about-body-p">
                Beyond corporate advisory, he has dedicated substantial effort to youth empowerment and social
                development, having served as a Regional Chairman within <strong>Rotary International District
                3150</strong>, nurturing collegiate leadership programs and community service initiatives.
              </p>
              <div className="about-cta-row">
                <Link to="/contact" className="btn btn-gold-solid"><span>Engage for Advisory or Keynotes</span><Arrow /></Link>
                <Link to="/books" className="btn btn-brown-pill"><span>Explore Authored Books</span></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pillars-detailed-section">
        <div className="content-wrapper">
          <SectionTitle label="ADVISORY MATRIX" title="The 7 Strategic Pillars of Impact"
            lead="A holistic framework engineered to unlock peak human performance and sustainable organizational scale." />
          <div className="pillars-grid-cards">
            {PILLARS.map((p, i) => (
              <div className="pillar-card-box" id={`pillar-${i + 1}`} key={p.name}>
                <div className="p-card-ico"><p.Icon /></div>
                <h3 className="p-card-title">{i + 1}. {p.name}</h3>
                <p className="p-card-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <QuoteBanner />

      <section className="cta-bottom-section">
        <div className="content-wrapper text-center">
          <span className="section-label-gold">COLLABORATE</span>
          <h2 className="section-title-serif">Ready to Elevate Your Organization?</h2>
          <p className="section-lead-text mx-auto">Whether you are seeking strategic HR counsel, executive coaching, or an inspiring keynote address, let's start a conversation.</p>
          <div className="cta-buttons-centered">
            <Link to="/contact" className="btn btn-gold-solid"><span>Schedule a Consultation</span><Arrow /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

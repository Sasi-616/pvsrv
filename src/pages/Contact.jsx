import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ConsultationForm } from '../components/Forms.jsx';
import { Pin, Mail, Briefcase, Clock, Shield, Arrow, Linkedin } from '../components/Icons.jsx';
import { usePageMeta } from '../lib/hooks.js';
import '../styles/contact.css';

const EMAIL = 'contact@ravindravarma.com';

const FAQ = [
  ['What topics does Mr. Varma specialize in for keynote addresses?', "Mr. Varma specializes in People-First Leadership, Transforming Workplace Culture, SME Scaling Strategies, Future of Work in the AI Era, and Ethical Governance. Each keynote is tailored specifically to the host organization's strategic imperatives and audience demographics."],
  ['What is the recommended lead time for booking a speaking engagement?', 'We recommend reaching out at least 4 to 8 weeks in advance for domestic speaking engagements in India, and 8 to 12 weeks for international summits to allow for custom preparation and logistical coordination.'],
  ['How are corporate HR advisory engagements structured?', 'Engagements typically begin with a deep diagnostic phase analyzing organizational health, talent workflows, and culture metrics, followed by board-level strategy design, leadership competency workshops, and quarterly retainer governance.'],
  ['Does Mr. Varma offer 1-on-1 executive coaching for founders and CXOs?', 'Yes. Mr. Varma works directly with a select number of Founders, CEOs, and Senior Managing Directors annually in confidential, high-impact executive coaching engagements focused on personal leadership stamina and organizational scaling.'],
  ['Can we arrange customized signed book packs for conference attendees?', 'Absolutely. Institutional orders of 50+ copies can include customized corporate tip-in pages with executive forewords, author signatures, and discounted access to accompanying masterclass webinars.']
];

/** Quick topics: each one picks the matching "Purpose of Engagement" in the form. */
const TOPICS = [
  ['keynote', 'Keynote or guest talk'],
  ['advisory', 'HR & culture advisory'],
  ['coaching', 'Executive coaching'],
  ['bulk_books', 'Bulk book order'],
  ['media', 'Media or panel']
];

/** Photo cards for the main ways to work together; each one fills in the form. */
const WAYS = [
  ['keynote', 'Keynotes & talks', 'Conferences, leadership summits, campus and Rotary events.', '/assets/img/publications/thought-leadership.jpg'],
  ['advisory', 'HR & culture advisory', 'People strategy, culture and organisation design for growing companies.', '/assets/img/quiz/corporate.jpg'],
  ['coaching', 'Executive coaching', 'One-to-one work with founders and senior leaders.', '/assets/img/knowledge/interview-skills.jpg'],
  ['media', 'Media, panels & workshops', 'Interviews, panel discussions and team workshops.', '/assets/img/knowledge/corporate-training.jpg']
];

const STEPS = [
  ['Your message arrives', "It goes straight to Mr. Varma's office, not a shared inbox."],
  ['We reply within 1 business day', 'With questions, availability, or a time to talk.'],
  ['We plan it together', 'A short call to shape the talk, workshop or engagement around your goals.']
];

/** Office hours are Mon–Fri, 09:30–18:30 in India (IST, UTC+5:30). */
function useOfficeOpen() {
  const check = () => {
    const ist = new Date(Date.now() + (5.5 * 60 + new Date().getTimezoneOffset()) * 60000);
    const day = ist.getDay();
    const mins = ist.getHours() * 60 + ist.getMinutes();
    return day >= 1 && day <= 5 && mins >= 570 && mins < 1110;
  };
  const [open, setOpen] = useState(check);
  useEffect(() => { const t = setInterval(() => setOpen(check()), 60000); return () => clearInterval(t); }, []);
  return open;
}

function CopyEmail() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* clipboard blocked: the mailto link still works */ }
  };
  return (
    <button type="button" className={`ct-copy${done ? ' is-done' : ''}`} onClick={copy} aria-label="Copy email address">
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function Contact() {
  usePageMeta('Contact', 'Book a keynote, engage executive advisory or request coaching with Mr. PVS Ravindra Varma.');
  const [open, setOpen] = useState(0);
  const [params] = useSearchParams();
  const [topic, setTopic] = useState('');
  const officeOpen = useOfficeOpen();

  const pickTopic = id => {
    setTopic(id);
    const sel = document.getElementById('contactPurpose');
    if (sel) { sel.value = id; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    document.getElementById('contactFullName')?.focus({ preventScroll: true });
    document.getElementById('ctFormCard')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      <section className="ct-banner">
        <img className="ct-banner-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ct-banner-shade" aria-hidden="true" />
        <div className="content-wrapper ct-banner-inner ct-banner-split">
          <div>
          <p className="ct-eyebrow"><span aria-hidden="true" />Contact · Hyderabad, India</p>
          <h1 className="ct-banner-title">Let's start a<br />conversation.</h1>
          <p className="ct-banner-lead">
            Book a keynote, bring in advisory for your organization, or explore coaching for senior leaders.
            Mr. Varma's office replies personally, within 1 business day.
          </p>
          <div className="ct-banner-actions">
            <a href="#ctFormCard" className="ct-btn-gold" onClick={e => { e.preventDefault(); document.getElementById('ctFormCard')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); document.getElementById('contactFullName')?.focus({ preventScroll: true }); }}>
              Send an enquiry <Arrow size={15} />
            </a>
            <a href={`mailto:${EMAIL}`} className="ct-btn-outline">Email the office</a>
          </div>
          </div>
          <figure className="ct-portrait">
            <img src="/assets/ravindravarma.jpeg" alt="Mr. PVS Ravindra Varma" width="1080" height="1347" />
            <figcaption>
              <strong>PVS Ravindra Varma</strong>
              <span>HR &amp; OD strategist · Speaker · Author</span>
            </figcaption>
            <span className={`ct-portrait-chip${officeOpen ? ' is-open' : ''}`}><span className="ct-open-dot" />{officeOpen ? 'Office open now' : 'Office closed now'}</span>
            <span className="ct-portrait-mail"><Mail size={15} /> Replies within 1 business day</span>
          </figure>
        </div>
      </section>

      <section className="ct-ways" aria-labelledby="ctWaysTitle">
        <div className="content-wrapper">
          <div className="ct-ways-head">
            <span className="section-label-gold">Ways to work together</span>
            <h2 id="ctWaysTitle" className="ct-ways-title">What would you like to plan?</h2>
            <p>Pick one and the enquiry form below is filled in for you.</p>
          </div>
          <ul className="ct-ways-grid">
            {WAYS.map(([id, title, text, img]) => (
              <li key={id}>
                <button type="button" className={`ct-way${topic === id ? ' is-on' : ''}`} onClick={() => pickTopic(id)} aria-pressed={topic === id}>
                  <img src={img} alt="" loading="lazy" />
                  <span className="ct-way-shade" aria-hidden="true" />
                  <span className="ct-way-body">
                    <strong>{title}</strong>
                    <span>{text}</span>
                    <span className="ct-way-go">{topic === id ? 'Selected' : 'Enquire'} <Arrow size={14} /></span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ct-hero">
        <div className="content-wrapper ct-hero-grid">
          <div className="ct-intro">
            <span className="section-label-gold">Reach the office</span>
            <h2 className="ct-intro-title">How can we help?</h2>
            <p className="ct-lead">Pick a topic to fill in the form for you, or reach the office directly.</p>

            <div className="ct-topics" role="group" aria-label="What would you like to discuss?">
              <span className="ct-topics-label">I'd like to talk about</span>
              <div>
                {TOPICS.map(([id, label]) => (
                  <button type="button" key={id} className={`ct-topic${topic === id ? ' is-on' : ''}`} aria-pressed={topic === id} onClick={() => pickTopic(id)}>{label}</button>
                ))}
              </div>
            </div>

            <ul className="ct-cards">
              <li className="ct-card">
                <span className="ct-card-icon"><Mail /></span>
                <span className="ct-card-text">
                  <span className="ct-card-label">Email</span>
                  <a href={`mailto:${EMAIL}`} className="ct-card-value">{EMAIL}</a>
                </span>
                <CopyEmail />
              </li>
              <li className="ct-card">
                <span className="ct-card-icon"><Pin /></span>
                <span className="ct-card-text">
                  <span className="ct-card-label">Advisory office</span>
                  <span className="ct-card-value">Banjara Hills / Jubilee Hills, Hyderabad, Telangana 500034, India</span>
                </span>
              </li>
              <li className="ct-card">
                <span className="ct-card-icon"><Clock /></span>
                <span className="ct-card-text">
                  <span className="ct-card-label">Office hours</span>
                  <span className="ct-card-value">Mon – Fri, 9:30 AM – 6:30 PM IST</span>
                </span>
                <span className={`ct-open${officeOpen ? ' is-open' : ''}`}><span className="ct-open-dot" />{officeOpen ? 'Open now' : 'Closed now'}</span>
              </li>
            </ul>

            <div className="ct-meta">
              <span><Briefcase size={15} /> Former CEO, Formula HR Consulting</span>
              <a href="https://linkedin.com/in/ravindravarma" target="_blank" rel="noopener noreferrer"><Linkedin /> LinkedIn</a>
            </div>
          </div>

          <div className="ct-form-card" id="ctFormCard">
            <div className="ct-form-head">
              <div>
                <h2>Send an enquiry</h2>
                <p>Fields marked * are required. It takes about two minutes.</p>
              </div>
              <span className="ct-promise"><Shield size={16} /> Reply within 1 business day</span>
            </div>
            <div className="ct-form">
              <ConsultationForm subject={(params.get('subject') || '').slice(0, 200)} />
            </div>
            <p className="ct-privacy">Your details are only used to reply to your enquiry. They are never shared or sold.</p>
          </div>
        </div>
      </section>

      <section className="ct-steps-section" aria-labelledby="ctStepsTitle">
        <div className="content-wrapper">
          <h2 id="ctStepsTitle" className="ct-steps-title">What happens next</h2>
          <ol className="ct-steps">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <span className="ct-step-num">{i + 1}</span>
                <strong>{title}</strong>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="faq-accordion-section ct-faq">
        <div className="content-wrapper ct-faq-grid">
          <div className="ct-faq-side">
            <span className="section-label-gold">Frequently asked questions</span>
            <h2 className="ct-faq-title">Engagement &amp; advisory guidelines</h2>
            <p>Answers to common questions about speaking engagements, corporate consulting and executive coaching.</p>
            <div className="ct-ask">
              <strong>Still have a question?</strong>
              <p>Write to the office and you'll hear back within 1 business day.</p>
              <a href={`mailto:${EMAIL}`} className="ct-ask-link">Email the office <Arrow size={14} /></a>
            </div>
          </div>
          <div className="faq-accordion-list ct-faq-list" id="faqAccordion">
            {FAQ.map(([q, a], i) => (
              <div className={`faq-item ct-faq-item${open === i ? ' active' : ''}`} key={q}>
                <button className="faq-question-btn" aria-expanded={open === i} aria-controls={`faq-a-${i}`} id={`faq-q-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span className="ct-faq-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="ct-faq-q">{q}</span>
                  <span className="faq-chevron" aria-hidden="true">{open === i ? '−' : '+'}</span>
                </button>
                <div className="faq-answer-pane" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`}><p>{a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ct-band">
        <div className="content-wrapper"><div className="ct-band-inner">
          <div className="ct-band-text">
            <strong>Prefer to read first?</strong>
            <span>Explore Mr. Varma's articles, talks and books before you get in touch.</span>
          </div>
          <div className="ct-band-links">
            <Link to="/about" className="btn btn-dark-pill"><span>About Mr. Varma</span></Link>
            <Link to="/books" className="ct-band-link">Browse the books <Arrow size={14} /></Link>
          </div>
        </div></div>
      </section>
    </>
  );
}

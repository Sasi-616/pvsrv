import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHero, SectionTitle } from '../components/Blocks.jsx';
import { ConsultationForm } from '../components/Forms.jsx';
import { Pin, Mail, Briefcase, Clock, Shield } from '../components/Icons.jsx';
import { usePageMeta } from '../lib/hooks.js';

const FAQ = [
  ['What topics does Mr. Varma specialize in for keynote addresses?', "Mr. Varma specializes in People-First Leadership, Transforming Workplace Culture, SME Scaling Strategies, Future of Work in the AI Era, and Ethical Governance. Each keynote is tailored specifically to the host organization's strategic imperatives and audience demographics."],
  ['What is the recommended lead time for booking a speaking engagement?', 'We recommend reaching out at least 4 to 8 weeks in advance for domestic speaking engagements in India, and 8 to 12 weeks for international summits to allow for custom preparation and logistical coordination.'],
  ['How are corporate HR advisory engagements structured?', 'Engagements typically begin with a deep diagnostic phase analyzing organizational health, talent workflows, and culture metrics, followed by board-level strategy design, leadership competency workshops, and quarterly retainer governance.'],
  ['Does Mr. Varma offer 1-on-1 executive coaching for founders and CXOs?', 'Yes. Mr. Varma works directly with a select number of Founders, CEOs, and Senior Managing Directors annually in confidential, high-impact executive coaching engagements focused on personal leadership stamina and organizational scaling.'],
  ['Can we arrange customized signed book packs for conference attendees?', 'Absolutely. Institutional orders of 50+ copies can include customized corporate tip-in pages with executive forewords, author signatures, and discounted access to accompanying masterclass webinars.']
];

const DETAILS = [
  [Pin, 'Advisory Office & HQ', 'Banjara Hills / Jubilee Hills, Hyderabad, Telangana 500034, India'],
  [Mail, 'Official Email Inquiries', <a href="mailto:contact@ravindravarma.com" className="cd-link">contact@ravindravarma.com</a>],
  [Briefcase, 'Executive Consulting Firm', 'Former CEO, Formula HR Consulting'],
  [Clock, 'Office Operating Hours', 'Mon – Fri: 09:30 AM – 06:30 PM IST (GMT+5:30)']
];

export default function Contact() {
  usePageMeta('Contact', 'Book a keynote, engage executive advisory or request coaching with Mr. PVS Ravindra Varma.');
  const [open, setOpen] = useState(0);
  const [params] = useSearchParams();
  return (
    <>
      <PageHero label="ADVISORY & INQUIRIES" title="Initiate a Strategic Dialogue"
        lead="Whether you are looking to book a keynote address, engage executive advisory for organizational transformation, or explore coaching for senior leaders, we welcome your inquiry." />
      <section className="contact-page-section">
        <div className="content-wrapper">
          <div className="contact-dual-grid">
            <div className="contact-info-col">
              <div className="contact-card-box">
                <span className="section-label-gold">EXECUTIVE OFFICE</span>
                <h2 className="contact-card-title">PVS Ravindra Varma Advisory</h2>
                <p className="contact-card-desc">Serving corporate enterprises, founders, academic institutions, and industry associations across India and globally.</p>
                <div className="contact-details-list">
                  {DETAILS.map(([Icon, title, text]) => (
                    <div className="cd-item" key={title}>
                      <div className="cd-icon"><Icon /></div>
                      <div className="cd-text"><strong>{title}</strong>{typeof text === 'string' ? <span>{text}</span> : text}</div>
                    </div>
                  ))}
                </div>
                <div className="advisory-commitment-box">
                  <div className="ac-icon"><Shield /></div>
                  <div className="ac-text">
                    <strong>24-Hour Executive Response</strong>
                    <p>All corporate inquiries are personally reviewed by Mr. Varma's executive staff within 1 business day.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="contact-form-col">
              <div className="form-container-card">
                <span className="section-label-gold">CONFIDENTIAL INQUIRY</span>
                <h2 className="form-card-title">Direct Consultation Request</h2>
                <p className="form-card-subtitle">Please share key details regarding your organization's requirements.</p>
                <ConsultationForm subject={(params.get('subject') || '').slice(0, 200)} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="faq-accordion-section">
        <div className="content-wrapper">
          <SectionTitle label="FREQUENTLY ASKED QUESTIONS" title="Engagement & Advisory Guidelines"
            lead="Answers to common questions regarding speaking engagements, corporate consulting, and executive coaching." />
          <div className="faq-accordion-list" id="faqAccordion">
            {FAQ.map(([q, a], i) => (
              <div className={`faq-item${open === i ? ' active' : ''}`} key={q}>
                <button className="faq-question-btn" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span>{q}</span><span className="faq-chevron">{open === i ? '−' : '+'}</span>
                </button>
                <div className="faq-answer-pane"><p>{a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

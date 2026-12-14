import { useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from './Toast.jsx';
import { Arrow } from './Icons.jsx';

/** Hidden from people; spam bots fill it in and the server drops the message. */
const Honeypot = () => (
  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
);

function useSubmit(form) {
  const toast = useToast();
  const [state, setState] = useState({ busy: false, done: null, error: null });
  const submit = async e => {
    e.preventDefault();
    const el = e.currentTarget;
    const data = Object.fromEntries(new FormData(el));
    const sel = el.querySelector('select[name="topic"]');
    if (sel && sel.value) data.topic = sel.options[sel.selectedIndex].text;
    setState({ busy: true, done: null, error: null });
    try {
      await api('/api/inquiries', { method: 'POST', body: data });
      setState({ busy: false, done: data.name, error: null });
      el.reset();
      toast('Thank you! Your message has been sent.');
    } catch (err) {
      setState({ busy: false, done: null, error: err.message });
    }
  };
  return [state, submit, form];
}

function Result({ done, error }) {
  if (done) return (
    <div id="contactFormSuccess" className="form-result ok" role="status">
      <strong>Inquiry Received!</strong><br />
      Thank you, {done}. Your message has reached Mr. PVS Ravindra Varma's office. You can expect a reply within 2 working days.
    </div>
  );
  if (error) return (
    <div id="contactFormError" className="form-result err" role="alert">
      Sorry, your message was not sent: {error} Please try again, or email the office directly.
    </div>
  );
  return null;
}

/** The short form on the home page. */
export function QuickContactForm() {
  const [{ busy, done, error }, submit] = useSubmit();
  return (
    <>
      <Result done={done} error={error} />
      <form className="clean-contact-form" id="contactForm" onSubmit={submit}>
        <div className="form-dual-inputs">
          <div className="input-block">
            <label htmlFor="userName" className="input-label">Your Name <span className="req">*</span></label>
            <input type="text" id="userName" name="name" className="clean-field" placeholder="e.g. Anand Sharma" required maxLength={120} autoComplete="name" />
          </div>
          <div className="input-block">
            <label htmlFor="userEmail" className="input-label">Your Email <span className="req">*</span></label>
            <input type="email" id="userEmail" name="email" className="clean-field" placeholder="name@organization.com" required autoComplete="email" />
          </div>
        </div>
        <div className="input-block">
          <label htmlFor="userInquiry" className="input-label">Inquiry Type</label>
          <select id="userInquiry" name="topic" className="clean-select" defaultValue="advisory">
            <option value="keynote">Keynote Address / Guest Speaker</option>
            <option value="advisory">Executive Advisory &amp; Organization Culture</option>
            <option value="coaching">Leadership Coaching / Mentorship</option>
            <option value="media">Media Interview / Panel Discussion</option>
            <option value="general">General Collaboration</option>
          </select>
        </div>
        <div className="input-block">
          <label htmlFor="userMessage" className="input-label">Your Message <span className="req">*</span></label>
          <textarea id="userMessage" name="message" className="clean-textarea" rows={4} required maxLength={5000}
            placeholder="Briefly outline your team's context, event, or consultation goals..." />
        </div>
        <Honeypot />
        <button type="submit" className="btn btn-dark-pill" id="submitBtn" disabled={busy}>
          <span>{busy ? 'Sending…' : 'Send Message'}</span>
        </button>
      </form>
    </>
  );
}

/** The detailed consultation request on /contact. */
export function ConsultationForm({ subject = "" }) {
  const [{ busy, done, error }, submit] = useSubmit();
  const field = (id, label, props) => (
    <div className="input-field-group">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="form-control" {...props} />
    </div>
  );
  return (
    <>
      <Result done={done} error={error} />
      <form className="strategic-contact-form contact-form" id="contactForm" onSubmit={submit}>
        <div className="form-row-dual">
          {field('contactFullName', 'Full Name *', { type: 'text', name: 'name', required: true, maxLength: 120, placeholder: 'e.g. Rajesh Sharma', autoComplete: 'name' })}
          {field('contactEmail', 'Corporate Email *', { type: 'email', name: 'email', required: true, placeholder: 'name@company.com', autoComplete: 'email' })}
        </div>
        <div className="form-row-dual">
          {field('contactPhone', 'Phone / WhatsApp *', { type: 'tel', name: 'phone', required: true, maxLength: 40, placeholder: '+91 98490 00000', autoComplete: 'tel' })}
          {field('contactOrg', 'Organization / Company *', { type: 'text', name: 'organization', required: true, maxLength: 160, placeholder: 'e.g. Acme Enterprises Ltd.', autoComplete: 'organization' })}
        </div>
        <div className="form-row-dual">
          {field('contactDesignation', 'Your Designation / Title *', { type: 'text', name: 'designation', required: true, maxLength: 160, placeholder: 'e.g. Managing Director / VP HR' })}
          <div className="input-field-group">
            <label htmlFor="contactPurpose">Purpose of Engagement *</label>
            <select id="contactPurpose" name="topic" required className="form-control form-select" defaultValue="">
              <option value="">Select Engagement Type</option>
              <option value="keynote">Keynote Address / Guest Speaker</option>
              <option value="advisory">Corporate HR &amp; Org Strategy Advisory</option>
              <option value="coaching">Executive Leadership Coaching (CXO/Founder)</option>
              <option value="bulk_books">Bulk Book Order &amp; Masterclass</option>
              <option value="media">Media Interview / Panelist Invitation</option>
              <option value="other">Other Strategic Consultation</option>
            </select>
          </div>
        </div>
        {field('contactTimeline', 'Target Timeline / Proposed Event Date', { type: 'text', name: 'timeline', maxLength: 160, placeholder: 'e.g. October 2026 or Immediate Advisory' })}
        <div className="input-field-group">
          <label htmlFor="contactMessage">Project Scope &amp; Key Objectives *</label>
          <textarea id="contactMessage" name="message" rows={5} required maxLength={5000} className="form-control" defaultValue={subject ? `${subject}\n\n` : ""}
            placeholder="Provide a brief overview of your organization's context, expected outcomes, or event theme..." />
        </div>
        <Honeypot />
        <button type="submit" className="btn btn-gold-solid btn-full-width" disabled={busy}>
          <span>{busy ? 'Sending…' : 'Submit Strategic Inquiry'}</span>{!busy && <Arrow />}
        </button>
      </form>
    </>
  );
}

export function NewsletterForm() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    const el = e.currentTarget;
    const email = new FormData(el).get('email').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('Please enter a valid email address.'); return; }
    setBusy(true);
    try {
      await api('/api/subscribers', { method: 'POST', body: { email, source: location.pathname } });
      el.reset();
      toast('Thank you for subscribing to "The People-First Memo"!');
    } catch (err) {
      toast('Sorry, that did not work: ' + err.message);
    } finally { setBusy(false); }
  };
  return (
    <form className="nl-form" onSubmit={submit}>
      <input type="email" name="email" className="nl-input" placeholder="Enter your email address" required aria-label="Email address" />
      <button type="submit" className="btn btn-gold-solid" disabled={busy}><span>{busy ? 'Subscribing…' : 'Subscribe'}</span></button>
    </form>
  );
}

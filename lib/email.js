/**
 * New-enquiry email alerts through Resend (https://resend.com).
 * Optional: does nothing unless these are set in Cloudflare:
 *   RESEND_API_KEY   API key (secret)
 *   NOTIFY_EMAIL     where alerts go, e.g. the office inbox
 *   MAIL_FROM        a sender on a domain verified in Resend, e.g. "PVSRV Website <alerts@yourdomain.com>"
 */
import { escapeHtml } from './sanitize.js';

export function emailConfigured(env) {
  return Boolean(env.RESEND_API_KEY && env.NOTIFY_EMAIL && env.MAIL_FROM);
}

export async function sendInquiryAlert(env, inquiry, siteUrl) {
  if (!emailConfigured(env)) return { sent: false, reason: 'not configured' };
  const rows = [
    ['Name', inquiry.name], ['Email', inquiry.email], ['Phone', inquiry.phone],
    ['Organisation', inquiry.organization], ['Designation', inquiry.designation],
    ['Topic', inquiry.topic], ['Timeline', inquiry.timeline]
  ].filter(([, v]) => v);
  const html = `
    <h2 style="font-family:Georgia,serif">New enquiry from the website</h2>
    <table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">
      ${rows.map(([k, v]) => `<tr><td style="color:#666">${k}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`).join('')}
    </table>
    <p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap;border-left:3px solid #caa05b;padding-left:12px">${escapeHtml(inquiry.message)}</p>
    <p style="font-family:Arial,sans-serif;font-size:13px"><a href="${escapeHtml(siteUrl)}/admin">Open the admin inbox</a></p>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: String(env.NOTIFY_EMAIL).split(',').map(s => s.trim()).filter(Boolean),
      reply_to: inquiry.email,
      subject: `New enquiry: ${inquiry.topic || 'Website'} — ${inquiry.name}`,
      html
    })
  });
  if (!res.ok) {
    console.error('[email] Resend error', res.status, await res.text().catch(() => ''));
    return { sent: false, reason: `Resend ${res.status}` };
  }
  return { sent: true };
}

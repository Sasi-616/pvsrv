/** GET /api/status — what is configured (no secrets are returned). */
import { json } from '../../lib/http.js';
import { authConfigured, getSession } from '../../lib/auth.js';
import { emailConfigured } from '../../lib/email.js';

export async function onRequestGet({ request, env }) {
  const status = { database: false, storage: Boolean(env.MEDIA), adminLogin: authConfigured(env), emailAlerts: emailConfigured(env) };
  if (env.DB) {
    try {
      await env.DB.prepare('SELECT 1 FROM books LIMIT 1').first();
      status.database = true;
    } catch (err) {
      status.databaseError = /no such table/i.test(String(err.message))
        ? 'Tables missing: run the D1 migrations.'
        : 'Database query failed.';
    }
  }
  // Counts are only for the signed-in admin
  if (status.database && (await getSession(env, request))) {
    const tables = ['books', 'content_items', 'quiz_questions', 'inquiries', 'subscribers', 'media'];
    const counts = await env.DB.batch(tables.map(t => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`)));
    status.counts = Object.fromEntries(tables.map((t, i) => [t, counts[i].results[0].n]));
    status.newInquiries = await env.DB.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE status = 'new'").first('n');
  }
  return json(status);
}

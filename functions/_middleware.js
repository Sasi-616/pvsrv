// Runs before every function route: makes sure the database tables exist.
import { ensureMigrated } from '../lib/migrate.js';

export async function onRequest(ctx) {
  if (ctx.env.DB) {
    try {
      await ensureMigrated(ctx.env.DB);
    } catch (err) {
      console.error('Database migration failed:', err);
      return new Response('The site is being set up. Please try again in a minute.', {
        status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '30' }
      });
    }
  }
  return ctx.next();
}

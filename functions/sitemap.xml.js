/** GET /sitemap.xml: main pages, sections, categories, and every published item and book. */
import { REGISTRY, SECTIONS, urls } from '../shared/registry.js';

const xmlEscape = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function onRequestGet({ request, env }) {
  const origin = env.SITE_URL || new URL(request.url).origin;
  const seen = new Set();
  const list = [];
  const add = (path, lastmod) => { if (!seen.has(path)) { seen.add(path); list.push({ loc: origin + path, lastmod }); } };

  REGISTRY.corePages.forEach(p => add(p.href));
  SECTIONS.forEach(s => {
    add(urls.hub(s.id));
    s.categories.filter(c => c.type !== 'bank').forEach(c => add(urls.category(s.id, c.id)));
  });

  if (env.DB) {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const [items, books] = await env.DB.batch([
        env.DB.prepare(`SELECT section, category, slug, updated_at FROM content_items
                        WHERE status = 'published' OR (status = 'scheduled' AND date <= ?1)`).bind(today),
        env.DB.prepare("SELECT slug, updated_at FROM books WHERE status != 'draft'")
      ]);
      items.results.forEach(r => add(urls.item(r.section, r.category, r.slug), r.updated_at.slice(0, 10)));
      books.results.forEach(b => add(urls.book(b.slug), b.updated_at.slice(0, 10)));
    } catch (e) {
      // the main pages are still listed if the database is not ready
    }
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list.map(u => `  <url><loc>${xmlEscape(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}

/**
 * Search-engine and link-preview tags for pages of the single-page app.
 * The app itself renders in the browser; these functions fill in <title>,
 * description, canonical link, Open Graph tags and JSON-LD on the server so
 * crawlers and chat previews see the real story, article or book.
 */
import { escapeHtml } from './sanitize.js';

export function absoluteUrl(origin, path) {
  if (!path) return `${origin}/assets/img/og-image.jpg`;
  return /^https?:\/\//.test(path) ? path : origin + '/' + String(path).replace(/^\/+/, '');
}

/** Returns the app shell (from ctx.next()) with the given tags; status lets missing items answer 404. */
export async function withMeta(ctx, meta, status) {
  const res = await ctx.next();
  if (!(res.headers.get('Content-Type') || '').includes('text/html')) return res;
  const out = status ? new Response(res.body, { status, headers: res.headers }) : res;
  if (!meta) return out;

  const title = `${meta.title} | Mr. PVS Ravindra Varma`;
  const desc = meta.description || meta.title;
  const head = `
    <link rel="canonical" href="${escapeHtml(meta.url)}">
    <meta property="og:type" content="${escapeHtml(meta.type || 'article')}">
    <meta property="og:title" content="${escapeHtml(meta.title)}">
    <meta property="og:description" content="${escapeHtml(desc)}">
    <meta property="og:url" content="${escapeHtml(meta.url)}">
    <meta property="og:image" content="${escapeHtml(meta.image)}">
    <meta name="twitter:card" content="summary_large_image">
    ${meta.ld ? `<script type="application/ld+json">${JSON.stringify(meta.ld).replace(/</g, '\\u003c')}</script>` : ''}`;

  return new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('head', { element(el) { el.append(head, { html: true }); } })
    .transform(out);
}

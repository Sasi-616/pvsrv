/**
 * /<section>/<category>/<slug>: a story, article, video, profile … page.
 * Serves the app with the item's own title, description and preview tags.
 */
import { CONTENT_SECTIONS, urls } from '../../../shared/registry.js';
import { withMeta, absoluteUrl } from '../../../lib/seo.js';

const SECTION_IDS = new Set(CONTENT_SECTIONS.map(s => s.id));

export async function onRequestGet(ctx) {
  const { section, category, slug } = ctx.params;
  if (!SECTION_IDS.has(section) || !ctx.env.DB) return ctx.next();

  let item = null;
  try {
    item = await ctx.env.DB.prepare(
      `SELECT title, excerpt, image, author, date, section, category, slug, updated_at FROM content_items
       WHERE section = ?1 AND category = ?2 AND slug = ?3
         AND (status = 'published' OR (status = 'scheduled' AND date <= ?4))`
    ).bind(section, category, decodeURIComponent(slug), new Date().toISOString().slice(0, 10)).first();
  } catch (e) {
    return ctx.next();
  }
  if (!item) return withMeta(ctx, null, 404);

  const origin = ctx.env.SITE_URL || new URL(ctx.request.url).origin;
  const url = origin + urls.item(item.section, item.category, item.slug);
  const description = item.excerpt || `${item.title}, by ${item.author || 'PVS Ravindra Varma'}.`;
  const image = absoluteUrl(origin, item.image);
  return withMeta(ctx, {
    title: item.title,
    description,
    url,
    image,
    type: section === 'videos' ? 'video.other' : 'article',
    ld: {
      '@context': 'https://schema.org',
      '@type': section === 'videos' ? 'VideoObject' : section === 'stories' ? 'CreativeWork' : 'Article',
      headline: item.title,
      name: item.title,
      description,
      author: { '@type': 'Person', name: item.author || 'PVS Ravindra Varma' },
      datePublished: item.date || undefined,
      dateModified: item.updated_at,
      image,
      mainEntityOfPage: url
    }
  });
}

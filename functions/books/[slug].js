/** /books/<slug>: a book's page, with its title, synopsis and cover as preview tags. */
import { urls } from '../../shared/registry.js';
import { withMeta, absoluteUrl } from '../../lib/seo.js';

export async function onRequestGet(ctx) {
  if (!ctx.env.DB) return ctx.next();
  let book = null;
  try {
    book = await ctx.env.DB.prepare(
      "SELECT slug, title, subtitle, synopsis, cover, author, updated_at FROM books WHERE slug = ?1 AND status != 'draft'"
    ).bind(decodeURIComponent(ctx.params.slug)).first();
  } catch (e) {
    return ctx.next();
  }
  if (!book) return withMeta(ctx, null, 404);
  const origin = ctx.env.SITE_URL || new URL(ctx.request.url).origin;
  const url = origin + urls.book(book.slug);
  const description = book.synopsis || book.subtitle || book.title;
  return withMeta(ctx, {
    title: book.title,
    description,
    url,
    image: absoluteUrl(origin, book.cover),
    type: 'book',
    ld: {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: book.title,
      description,
      author: { '@type': 'Person', name: book.author || 'PVS Ravindra Varma' },
      image: absoluteUrl(origin, book.cover),
      url
    }
  });
}

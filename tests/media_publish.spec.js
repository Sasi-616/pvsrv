import { test, expect } from '@playwright/test';
import { ADMIN_STATE, uid } from './helpers.js';

// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
// The smallest PDF the upload check accepts (the reader is covered by reader_pdf.spec.js)
const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'latin1');

test('Uploaded files show whether they are on the website, and go live with one click', async ({ browser }) => {
  const admin = await browser.newContext({ storageState: ADMIN_STATE });
  const page = await admin.newPage();
  const id = uid();
  const photo = 'IMG_' + id;
  const pdf = 'scan-' + id;
  for (const [name, mimeType, buffer, title] of [['p.png', 'image/png', PNG, photo], ['b.pdf', 'application/pdf', PDF, pdf]]) {
    const r = await admin.request.post('/api/media', { multipart: { file: { name, mimeType, buffer }, title } });
    expect(r.status()).toBe(201);
  }

  // Both start off the website, with a button to publish
  await page.goto('/admin/media?show=waiting');
  const photoCard = page.locator('.studio-media-card', { hasText: photo });
  const pdfCard = page.locator('.studio-media-card', { hasText: pdf });
  await expect(photoCard.locator('[data-publish-media]')).toHaveText(/Show on website/);
  await expect(pdfCard.locator('[data-publish-media]')).toBeVisible();
  await page.getByRole('tab', { name: /^All/ }).click();

  // A photo goes to the Gallery; a camera file name is not offered as the title
  await photoCard.locator('[data-publish-media]').click();
  await expect(page.locator('#pubTitle')).toHaveValue('');
  const caption = 'Rotary camp ' + id;
  await page.locator('#pubTitle').fill(caption);
  await page.locator('#pubCategory').selectOption('events');
  await page.locator('#pubSubmit').click();
  await expect(photoCard.locator('[data-media-state="live"]')).toContainText(caption);

  // A PDF becomes a book with the 3D reader
  await pdfCard.locator('[data-publish-media]').click();
  const bookTitle = 'Leading Well ' + id;
  await page.locator('#pubTitle').fill(bookTitle);
  await page.locator('#pubSubmit').click();
  await expect(pdfCard.locator('[data-media-state="live"]')).toContainText(bookTitle);
  await page.getByRole('tab', { name: /Not on the website/ }).click();
  await expect(page.locator('.studio-media-card', { hasText: id })).toHaveCount(0);

  // Publishing again updates the same items instead of adding copies
  const media = (await (await admin.request.get('/api/media')).json()).media.find(m => m.title === pdf);
  const again = await admin.request.put('/api/media?id=' + media.id, { data: { target: 'book', title: bookTitle + ' (2nd ed.)' } });
  expect(again.status()).toBe(200);
  const books = (await (await admin.request.get('/api/books?all=1')).json()).books.filter(b => b.pdfUrl === media.url);
  expect(books).toHaveLength(1);
  // A PDF cannot be sent to the Gallery
  expect((await admin.request.put('/api/media?id=' + media.id, { data: { target: 'gallery', title: 'x' } })).status()).toBe(400);
  await admin.close();

  // Visitors see both
  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto('/gallery');
  await expect(v.locator('.gl-card', { hasText: caption })).toBeVisible();
  await v.goto('/books');
  await expect(v.locator('body')).toContainText(bookTitle + ' (2nd ed.)');
  const book = books[0];
  expect((await v.request.get('/read/' + book.slug)).status()).toBe(200);
  await visitor.close();
});

test('Several uploads can be put on the website at once', async ({ browser }) => {
  const admin = await browser.newContext({ storageState: ADMIN_STATE });
  const page = await admin.newPage();
  const id = uid();
  const names = [['a.png', 'image/png', PNG, 'Camp one ' + id], ['b.png', 'image/png', PNG, 'Camp two ' + id], ['c.pdf', 'application/pdf', PDF, 'Handbook ' + id]];
  const ids = [];
  for (const [name, mimeType, buffer, title] of names) {
    const r = await admin.request.post('/api/media', { multipart: { file: { name, mimeType, buffer }, title } });
    expect(r.status()).toBe(201);
    ids.push((await r.json()).media.id);
  }

  await page.goto('/admin/media?show=waiting');
  await expect(page.locator('#mediaSelectAll')).toBeVisible();
  for (const mid of ids) await page.locator(`[data-select-media="${mid}"]`).check();
  await expect(page.locator('#bulkPublishBtn')).toHaveText(/Show 3 on website/);
  await page.locator('#bulkPublishBtn').click();
  await expect(page.locator(`[data-bulk-title="${ids[0]}"]`)).toHaveValue('Camp one ' + id);
  await page.locator(`[data-bulk-title="${ids[2]}"]`).fill('Team Handbook ' + id);
  await page.locator('#bulkCategory').selectOption('events');
  await page.locator('#bulkSubmit').click();
  await expect(page.locator('#bulkPublishDialog')).toBeHidden();
  await expect(page.locator('.studio-media-card', { hasText: id })).toHaveCount(0);
  await admin.close();

  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto('/gallery');
  await expect(v.locator('.gl-card', { hasText: 'Camp one ' + id })).toBeVisible();
  await expect(v.locator('.gl-card', { hasText: 'Camp two ' + id })).toBeVisible();
  await v.goto('/books');
  await expect(v.locator('body')).toContainText('Team Handbook ' + id);
  await visitor.close();
});

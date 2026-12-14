import { test, expect } from '@playwright/test';
import { ADMIN_STATE, uid } from './helpers.js';

/** A tiny two-page PDF (pdf.js rebuilds the cross-reference table itself). */
function tinyPdf() {
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R /Resources << /Font << /F1 6 0 R >> >> >>',
    '<< /Length 44 >>\nstream\nBT /F1 24 Tf 40 300 Td (Page one) Tj ET\nendstream',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 7 0 R /Resources << /Font << /F1 6 0 R >> >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length 44 >>\nstream\nBT /F1 24 Tf 40 300 Td (Page two) Tj ET\nendstream'
  ];
  let out = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

test('A book PDF uploaded in the studio opens in the page-flip reader', async ({ browser }) => {
  const admin = await browser.newContext({ storageState: ADMIN_STATE });
  const up = await admin.request.post('/api/media', {
    multipart: { file: { name: 'book.pdf', mimeType: 'application/pdf', buffer: tinyPdf() }, title: 'Reader test PDF' }
  });
  expect(up.status()).toBe(201);
  const { media } = await up.json();
  const slug = 'reader-test-' + uid();
  const save = await admin.request.post('/api/books', { data: { title: 'Reader Test ' + slug, slug, pdfUrl: media.url } });
  expect(save.status()).toBe(200);
  await admin.close();

  const visitor = await browser.newContext();
  const page = await visitor.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/read/' + slug);
  await expect(page.locator('#topBookTitle')).toContainText('Reader Test');
  // pdf.js turns the pages into images inside the flipbook
  await expect(page.locator('#flipbookStage img[src^="data:image/jpeg"]').first()).toBeVisible({ timeout: 20000 });
  expect(errors).toEqual([]);
  await visitor.close();
});

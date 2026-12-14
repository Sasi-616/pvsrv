import { test, expect } from '@playwright/test';
import { ADMIN_STATE, ADMIN_EMAIL, ADMIN_PASSWORD, uid } from './helpers.js';

/* ==========================================================================
   Sign-in and protection (no session)
   ========================================================================== */
test.describe('Admin sign-in and protection', () => {

  test('Studio is locked until sign-in, then returns to the requested page', async ({ page }) => {
    await page.goto('/admin/quiz');
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fquiz/);
    await expect(page.locator('#quickDemoBtn')).toHaveCount(0);
    await expect(page.locator('#adminEmail')).toHaveValue('');
    await expect(page.locator('body')).not.toContainText('pvsrv2026');

    await page.locator('#adminEmail').fill(ADMIN_EMAIL);
    await page.locator('#adminPassword').fill('wrong-password-123');
    await page.locator('#loginSubmitBtn').click();
    await expect(page.locator('#loginAlert')).toContainText(/incorrect|invalid/i);

    await page.locator('#adminPassword').fill(ADMIN_PASSWORD);
    await page.locator('#loginSubmitBtn').click();
    await page.waitForURL('**/admin/quiz');
    await expect(page.locator('#panel-quiz')).toBeVisible();
    await expect(page.locator('#adminEmailLabel')).toHaveText(ADMIN_EMAIL);

    // Sign out ends the session on the server
    await page.locator('#logoutBtn').click();
    await page.waitForURL('**/admin/login');
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('API refuses admin actions without a session, and cross-site writes', async ({ request, baseURL }) => {
    expect((await request.get('/api/inquiries')).status()).toBe(401);
    expect((await request.get('/api/quiz?all=1')).status()).toBe(401);
    expect((await request.get('/api/export')).status()).toBe(401);
    expect((await request.post('/api/quiz', { data: { q: 'x', format: 'qa', answer: 'y', category: 'film' } })).status()).toBe(401);
    expect((await request.post('/api/content', { data: { section: 'stories', category: 'children', title: 'x' } })).status()).toBe(401);
    expect((await request.delete('/api/books?id=anything')).status()).toBe(401);

    const cross = await request.post('/api/inquiries', {
      headers: { Origin: 'https://evil.example' },
      data: { name: 'A', email: 'a@example.com', message: 'hi' }
    });
    expect(cross.status()).toBe(403);
    expect(baseURL).toBeTruthy();
  });
});

/* ==========================================================================
   Studio (signed in)
   ========================================================================== */
test.describe('Admin studio', () => {
  test.use({ storageState: ADMIN_STATE });

  test('Dashboard shows live counts and service status', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/admin');
    await expect(page.locator('#dbStatusPill')).toHaveText('Database connected');
    await expect(page.locator('#dashStats .stat-card')).toHaveCount(6);
    await expect(page.locator('#dashServices')).toContainText('Cloudflare D1');
    await expect(page.locator('.nav-badge-count[data-count="quiz"]')).not.toHaveText('0');

    for (const tab of ['posts', 'books', 'quiz', 'import', 'media', 'inbox', 'subscribers', 'settings']) {
      await page.locator(`.nav-menu-link[data-tab="${tab}"]`).click();
      await expect(page.locator(`#panel-${tab}`)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('A story written in the studio is published on the site with unsafe code removed', async ({ page, browser }) => {
    const title = 'The Patient Lamp ' + uid();
    await page.goto('/admin/posts');
    await page.locator('#newPostBtn').click();
    await page.locator('#postCategory').selectOption('stories/children');
    await page.locator('#postTitle').fill(title);
    await page.locator('#postExcerpt').fill('A lamp learns to wait.');
    await page.locator('#postBody').fill('First paragraph of the story.\n\nSecond paragraph.<script>window.__xss=1</script><img src=x onerror="window.__xss=2">');
    await expect(page.locator('#postPreview')).toContainText('Second paragraph.');
    await page.locator('#editorSaveBtn').click();
    await expect(page.locator('#toastContainer')).toContainText('Published');
    await expect(page.locator('#postViewLink')).toBeVisible();
    const href = await page.locator('#postViewLink').getAttribute('href');

    // Another visitor, not signed in
    const visitor = await browser.newContext();
    const v = await visitor.newPage();
    await v.goto('/stories/children');
    await expect(v.getByRole('link', { name: title }).first()).toBeVisible();
    await v.goto(/** @type {string} */ (href));
    await expect(v.locator('h1')).toContainText(title);
    await expect(v.locator('.ia-prose')).toContainText('Second paragraph.');
    expect(await v.evaluate(() => /** @type {any} */ (window).__xss)).toBeUndefined();
    expect(await v.locator('.ia-prose script').count()).toBe(0);
    // The server-rendered page carries the story's own title for search engines
    const html = await (await v.request.get(/** @type {string} */ (href))).text();
    expect(html).toContain(`<title>${title}`);
    await visitor.close();

    // Edit, then delete
    await page.locator('#postTitle').fill(title + ' (edited)');
    await page.locator('#editorSaveBtn').click();
    await expect(page.locator('#editorHeading')).toContainText('(edited)');
    page.once('dialog', d => d.accept());
    await page.locator('#postDeleteBtn').click();
    await expect(page.locator('#panel-posts')).toBeVisible();
    await expect(page.locator('#postsTableBody')).not.toContainText(title);
    expect((await page.request.get(/** @type {string} */ (href))).status()).toBe(404);
  });

  test('Quiz questions in both formats are saved and shown to visitors', async ({ page, browser }) => {
    const topic = 'test-topic-' + uid();
    await page.goto('/admin/quiz');

    await page.locator('#newMcqBtn').click();
    await page.locator('#quizQuestion').fill('Which planet is known as the Red Planet?');
    const opts = page.locator('.quiz-option-input');
    await opts.nth(0).fill('Venus');
    await opts.nth(1).fill('Mars');
    await opts.nth(2).fill('Jupiter');
    await opts.nth(3).fill('Mercury');
    await page.locator('.quiz-option-row').nth(1).locator('input[type=radio]').check();
    await page.locator('#quizCategory').fill(topic);
    await page.locator('#quizSaveBtn').click();
    await expect(page.locator('#quizDialog')).not.toHaveAttribute('open', '');

    await page.locator('#newQaBtn').click();
    await expect(page.locator('#quizOptionsBlock')).toBeHidden();
    await page.locator('#quizQuestion').fill('Who wrote the play Kanyasulkam?');
    await page.locator('#quizAnswer').fill('Gurajada Apparao');
    await page.locator('#quizCategory').fill(topic);
    await page.locator('#quizSaveBtn').click();
    await expect(page.locator('#quizDialog')).not.toHaveAttribute('open', '');

    await page.locator('#quizCategoryFilter').selectOption(topic);
    await expect(page.locator('#quizTableBody tr')).toHaveCount(2);
    await expect(page.locator('#quizTableBody')).toContainText('Mars');

    // A different visitor sees both on the public quiz page
    const visitor = await browser.newContext();
    const v = await visitor.newPage();
    const api = await (await v.request.get('/api/quiz?category=' + topic)).json();
    expect(api.questions).toHaveLength(2);
    const mcq = api.questions.find(q => q.format === 'options');
    expect(mcq.options[mcq.answer]).toBe('Mars');
    await v.goto('/quiz');
    await v.locator(`#quizCatFilterBar .quiz-cat-pill[data-cat="${topic}"]`).click();
    await expect(v.locator('#cardQuestionText')).toContainText(/Red Planet|Kanyasulkam/);
    await visitor.close();

    // Delete both from the list
    await page.locator('#quizSelectAll').check();
    page.once('dialog', d => d.accept());
    await page.locator('#quizDeleteSelectedBtn').click();
    await expect(page.locator('#toastContainer')).toContainText('2 deleted');
    const after = await (await page.request.get('/api/quiz?category=' + topic)).json();
    expect(after.questions).toHaveLength(0);
  });

  test('Bulk upload: bad rows are flagged, a good sheet is added, a re-upload updates', async ({ page }) => {
    const topic = 'bulk-' + uid();
    await page.goto('/admin/import');
    await page.locator('#importType').selectOption('quiz');

    const header = 'format,category,question,option_a,option_b,option_c,correct,answer,explanation\n';
    const bad = header + `mcq,${topic},Only one option?,Yes,,,A,,\nqa,${topic},No answer given,,,,,,\n`;
    await page.locator('#importFile').setInputFiles({ name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from(bad) });
    await expect(page.locator('#importSummary')).toContainText('2 row(s) need fixing');
    await expect(page.locator('#importRunBtn')).toBeDisabled();

    const good = header +
      `mcq,${topic},"Capital of India, today?",Mumbai,New Delhi,Kolkata,B,,"Since 1931"\n` +
      `qa,${topic},What does HR stand for?,,,,,Human Resources,\n` +
      `,${topic},Largest ocean?,Atlantic,Pacific,Indian,Pacific,,\n`;
    await page.locator('#importFile').setInputFiles({ name: 'good.csv', mimeType: 'text/csv', buffer: Buffer.from(good) });
    await expect(page.locator('#importSummary')).toContainText('All rows look fine');
    await page.locator('#importRunBtn').click();
    await expect(page.locator('#importSummary')).toContainText('Done: 3 added, 0 updated');

    const list = (await (await page.request.get('/api/quiz?category=' + topic)).json()).questions;
    expect(list).toHaveLength(3);
    const cap = list.find(q => q.q.startsWith('Capital'));
    expect(cap.options[cap.answer]).toBe('New Delhi');
    const ocean = list.find(q => q.q.startsWith('Largest'));
    expect(ocean.options[ocean.answer]).toBe('Pacific');
    expect(list.find(q => q.format === 'qa').answer).toBe('Human Resources');

    // Same sheet again with a corrected answer: updated, not duplicated
    await page.locator('#importFile').setInputFiles({ name: 'good.csv', mimeType: 'text/csv', buffer: Buffer.from(good.replace('Mumbai,New Delhi,Kolkata,B', 'Mumbai,New Delhi,Kolkata,B').replace('Human Resources', 'Human Resources (People)')) });
    await page.locator('#importRunBtn').click();
    await expect(page.locator('#importSummary')).toContainText('Done: 0 added, 3 updated');

    // Stories from a sheet
    await page.locator('#importType').selectOption('content');
    const story = 'Bulk Story ' + uid();
    const csv = 'section,category,title,excerpt,body,tags,date,status\n' +
      `stories,teen,${story},Short summary,"Line one.\n\nLine two.","courage, teens",2026-10-01,published\n` +
      'stories,not-a-category,Broken,,,,,\n';
    await page.locator('#importFile').setInputFiles({ name: 'stories.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await expect(page.locator('#importPreview')).toContainText('is not in stories');
    await page.locator('#importFile').setInputFiles({ name: 'stories.csv', mimeType: 'text/csv', buffer: Buffer.from(csv.split('\n').slice(0, 4).join('\n')) });
    await page.locator('#importRunBtn').click();
    await expect(page.locator('#importSummary')).toContainText('Done: 1 added');
    const items = (await (await page.request.get('/api/content?section=stories&category=teen')).json()).items;
    expect(items.map(i => i.title)).toContain(story);
  });

  test('Contact form enquiry reaches the studio inbox', async ({ page, browser }) => {
    const name = 'Test Visitor ' + uid();
    const visitor = await browser.newContext();
    const v = await visitor.newPage();
    await v.goto('/contact');
    await v.locator('#contactFullName').fill(name);
    await v.locator('#contactEmail').fill('visitor@example.com');
    await v.locator('#contactPhone').fill('+91 90000 00000');
    await v.locator('#contactOrg').fill('Example Org');
    await v.locator('#contactDesignation').fill('HR Head');
    await v.locator('#contactPurpose').selectOption('coaching');
    await v.locator('#contactMessage').fill('Please call me about a <b>workshop</b>.');
    await v.locator('#contactForm button[type="submit"]').click();
    await expect(v.locator('#contactFormSuccess')).toContainText('Inquiry Received');
    await visitor.close();

    await page.goto('/admin/inbox');
    const row = page.locator('#inboxTableBody tr', { hasText: name });
    await expect(row).toBeVisible();
    await expect(row).toContainText('<b>workshop</b>'); // shown as text
    await row.locator('select').selectOption('responded');
    await expect(page.locator('#toastContainer')).toContainText('Status updated');
    const all = (await (await page.request.get('/api/inquiries')).json()).inquiries;
    expect(all.find(i => i.name === name).status).toBe('responded');
  });

  test('Newsletter sign-up appears under Subscribers', async ({ page, browser }) => {
    const email = `reader-${uid()}@example.com`;
    const visitor = await browser.newContext();
    const v = await visitor.newPage();
    await v.goto('/blogs');
    const form = v.locator('form.nl-form').first();
    await form.locator('input[type="email"]').fill(email);
    await form.locator('button').first().click();
    await expect(v.locator('body')).toContainText('Thank you for subscribing');
    await visitor.close();

    await page.goto('/admin/subscribers');
    await expect(page.locator('#subsTableBody')).toContainText(email);
  });

  test('Images upload to storage and are served; disguised files are refused', async ({ page }) => {
    // 1x1 PNG
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const title = 'Test pixel ' + uid();
    await page.goto('/admin/media');
    await page.locator('#mediaFile').setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: png });
    await page.locator('#mediaTitle').fill(title);
    await page.locator('#mediaUploadBtn').click();
    await expect(page.locator('#toastContainer')).toContainText('File uploaded');
    const card = page.locator('.studio-media-card', { hasText: title });
    await expect(card).toBeVisible();

    const media = (await (await page.request.get('/api/media')).json()).media.find(m => m.title === title);
    const file = await page.request.get(media.url);
    expect(file.status()).toBe(200);
    expect(file.headers()['content-type']).toBe('image/png');

    // HTML pretending to be a PNG
    await page.locator('#mediaFile').setInputFiles({ name: 'evil.png', mimeType: 'image/png', buffer: Buffer.from('<html><script>alert(1)</script></html>') });
    await page.locator('#mediaUploadBtn').click();
    await expect(page.locator('#toastContainer')).toContainText(/not|only|type/i);

    page.once('dialog', d => d.accept());
    await card.locator('[data-delete-media]').click();
    await expect(page.locator('.studio-media-card', { hasText: title })).toHaveCount(0);
    expect((await page.request.get(media.url)).status()).toBe(404);
  });

  test('A book added in the studio appears in the catalogue and the reader list', async ({ page, browser }) => {
    const title = 'Test Strategy Book ' + uid();
    await page.goto('/admin/books');
    await page.locator('#newBookBtn').click();
    await expect(page.locator('#bookDialog')).toHaveAttribute('open', '');
    await page.locator('#bookTitle').fill(title);
    await page.locator('#bookSubtitle').fill('A playbook for modern organisations');
    await page.locator('#bookSynopsis').fill('Strategic leadership guide.');
    await page.locator('#bookChapters').fill('Chapter 1: Start\nChapter 2: Grow');
    await page.locator('#bookSort').fill('99');
    await page.locator('#bookSaveBtn').click();
    await expect(page.locator('#bookDialog')).not.toHaveAttribute('open', '');
    await expect(page.locator('#booksTableBody')).toContainText(title);

    const visitor = await browser.newContext();
    const v = await visitor.newPage();
    const books = (await (await v.request.get('/api/books')).json()).books;
    const book = books.find(b => b.title === title);
    expect(book.chapters).toEqual(['Chapter 1: Start', 'Chapter 2: Grow']);
    await v.goto('/read/' + book.slug);
    await expect(v.locator('#bookSelector')).toContainText(title);
    await expect(v.locator('#topBookTitle')).toHaveText(title);
    await v.goto('/books/' + book.slug);
    await expect(v.locator('h1')).toHaveText(title);
    await expect(v.locator('.ia-chapters li')).toHaveCount(2);
    await visitor.close();
  });

  test('Backup downloads everything as JSON', async ({ page }) => {
    const res = await page.request.get('/api/export');
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(data.format).toBe('pvsrv-backup-v2');
    expect(data.quiz.length).toBeGreaterThan(40);
    expect(Array.isArray(data.inquiries)).toBe(true);
  });
});

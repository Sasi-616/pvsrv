import { test, expect } from '@playwright/test';

test.describe('Site pages', () => {

  test('Home page renders with title, portrait and database content', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/');
    await expect(page).toHaveTitle(/PVS Ravindra Varma/i);
    await expect(page.locator('.brand-logo').first()).toBeVisible();
    await expect(page.locator('.hero-main-title')).toBeVisible();
    await expect(page.locator('.book-item').first()).toBeVisible();
    await expect(page.locator('.blogs-grid-triad .blog-card')).toHaveCount(3);
    await expect(page.locator('.videos-grid-triad .video-item')).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test('Navigation menu opens sections and moves between pages without reloading', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { /** @type {any} */ (window).__sameDocument = true; });
    await page.locator('.nav-item.has-mega .nav-trigger', { hasText: 'Read' }).click();
    await page.locator('.mega-panel a', { hasText: 'Children Stories' }).click();
    await expect(page).toHaveURL(/\/stories\/children$/);
    await expect(page.locator('h1')).toHaveText('Children Stories');
    expect(await page.evaluate(() => /** @type {any} */ (window).__sameDocument)).toBe(true);
  });

  test('3D reader shows the book, turns pages and jumps with the slider', async ({ page }) => {
    await page.goto('/read/people-before-process');
    await expect(page).toHaveTitle(/People Before Process/);
    await expect(page.locator('#topBookTitle')).toHaveText('People Before Process');
    await expect(page.locator('#fbPageIndicator')).toContainText('Cover');
    await page.locator('#dockBtnNext').click();
    await expect(page.locator('#fbPageIndicator')).toContainText('Spread: Pages 2');
    await expect(page.locator('#flipbookStage .fb-page-body h2').first()).not.toBeEmpty();
    await page.keyboard.press('End');
    await expect(page.locator('#fbPageIndicator')).toContainText('Back Cover');
    await page.locator('#bookSelector').selectOption('leadership-habit');
    await expect(page).toHaveURL(/\/read\/leadership-habit$/);
    await expect(page.locator('#topBookTitle')).toHaveText('The Leadership Habit');
  });

  test('Contact page submits an enquiry and shows the confirmation', async ({ page }) => {
    await page.goto('/contact');
    await expect(page).toHaveTitle(/Contact/i);
    await page.locator('#contactFullName').fill('Dr. Anita Desai');
    await page.locator('#contactEmail').fill('anita.desai@example.org');
    await page.locator('#contactPhone').fill('+91 98490 54321');
    await page.locator('#contactOrg').fill('Global Health Innovations');
    await page.locator('#contactDesignation').fill('VP Human Resources');
    await page.locator('#contactPurpose').selectOption('advisory');
    await page.locator('#contactMessage').fill('Requesting an advisory workshop on psychological safety.');
    await page.locator('#contactForm button[type="submit"]').click();
    await expect(page.locator('#contactFormSuccess')).toContainText('Inquiry Received');
  });

  test('Books page lists the catalogue and filters by category', async ({ page }) => {
    await page.goto('/books');
    await expect(page.locator('.book-flagship-title')).toBeVisible();
    expect(await page.locator('.books-detailed-grid .book-full-card').count()).toBeGreaterThanOrEqual(4);
    await page.goto('/books?c=upcoming');
    await expect(page.locator('h1')).toHaveText('Upcoming Books');
    await expect(page.locator('.ia-empty')).toBeVisible();
  });

  test('About page shows the profile and the seven pillars', async ({ page }) => {
    await page.goto('/about#pillar-3');
    await expect(page).toHaveTitle(/About/i);
    await expect(page.locator('.pillar-card-box')).toHaveCount(7);
    await expect(page.locator('#pillar-3')).toBeInViewport();
  });

  test('Blogs listing searches, filters and keeps its state in the address', async ({ page }) => {
    await page.goto('/blogs');
    await expect(page.locator('#blogCategories .ia-cat-card')).toHaveCount(8);
    const search = page.locator('#archive .ia-search-input');
    await search.fill('resilient');
    await expect(page).toHaveURL(/q=resilient/);
    await expect(page.locator('#archive .blog-archive-card')).toHaveCount(1);
    await search.fill('zzzz-no-match');
    await expect(page.locator('#archive .ia-empty')).toContainText('No matches');
  });

  test('Unknown pages show "not found", and missing items return 404 to search engines', async ({ page, request }) => {
    await page.goto('/no-such-section');
    await expect(page.locator('[data-testid="not-found"]')).toBeVisible();
    const res = await request.get('/stories/children/no-such-story');
    expect(res.status()).toBe(404);
  });

  test('Old page addresses forward to the new ones', async ({ page }) => {
    await page.goto('/pages/about.html');
    await expect(page).toHaveURL(/\/about$/);
    await page.goto('/admin/cms.html');
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('Sitemap lists the app addresses', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    expect(xml).toContain('/stories/children</loc>');
    expect(xml).toContain('/books/people-before-process</loc>');
    expect(xml).toContain('/blogs/parenting/parenting-resilience</loc>');
    expect(xml).not.toContain('.html');
  });
});

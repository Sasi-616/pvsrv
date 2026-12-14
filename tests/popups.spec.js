import { test, expect } from '@playwright/test';

test.describe('Dialogs and pop-ups', () => {

  test('Site search opens, finds database content and pages, and closes', async ({ page }) => {
    await page.goto('/');
    const searchModal = page.locator('#searchModal');
    await expect(searchModal).not.toHaveAttribute('open', '');

    await page.locator('#openSearchBtn').click();
    await expect(searchModal).toHaveAttribute('open', '');
    const input = page.locator('#siteSearchInput');
    await expect(input).toBeFocused();
    await input.fill('parenting');
    const results = page.locator('#searchResultsList .search-result-row');
    await expect(results.first()).toBeVisible();
    await expect(page.locator('#searchResultsList')).toContainText('Raising Resilient Children');

    // Choosing a result opens its page and closes the search
    await page.locator('#searchResultsList .search-result-row', { hasText: 'Raising Resilient Children' }).click();
    await expect(page).toHaveURL(/\/blogs\/parenting\/parenting-resilience$/);
    await expect(searchModal).not.toHaveAttribute('open', '');

    // Ctrl+K opens it, Escape closes it
    await page.keyboard.press('Control+k');
    await expect(searchModal).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(searchModal).not.toHaveAttribute('open', '');
  });

  test('Video player opens from the hero and the video cards, and closes', async ({ page }) => {
    await page.goto('/');
    const videoModal = page.locator('#videoModal');
    await expect(videoModal).not.toHaveAttribute('open', '');

    await page.locator('#watchStoryBtn').click();
    await expect(videoModal).toHaveAttribute('open', '');
    await expect(page.locator('#videoModalTitle')).toBeVisible();
    await videoModal.locator('.video-close-btn').click();
    await expect(videoModal).not.toHaveAttribute('open', '');

    const play = page.locator('.videos-grid-triad .circle-play-overlay').first();
    await play.scrollIntoViewIfNeeded();
    await play.click();
    await expect(videoModal).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(videoModal).not.toHaveAttribute('open', '');
  });

  test('A video with a YouTube link plays in an embedded player', async ({ page, browser }) => {
    const { ADMIN_STATE, uid } = await import('./helpers.js');
    const admin = await browser.newContext({ storageState: ADMIN_STATE });
    const slug = 'embed-test-' + uid();
    const res = await admin.request.post('/api/content', {
      data: { section: 'videos', category: 'panels', title: 'Embed Test ' + slug, slug, videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', status: 'published' }
    });
    expect(res.status()).toBe(200);
    await admin.close();

    await page.goto('/videos?c=panels');
    await expect(page.locator('.category-filter-bar .filter-tag.active')).toHaveText('Industry Panels');
    const card = page.locator(`.video-archive-card[data-video-id="${slug}"]`);
    await card.locator('.vac-watch-btn').click();
    await expect(page.locator('#videoModal iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  });

  test('Book "Details" opens the book page, and "Read 3D" opens the reader', async ({ page }) => {
    await page.goto('/');
    const item = page.locator('.book-item[data-book-key="people-before-process"]');
    await item.scrollIntoViewIfNeeded();
    await item.locator('.btn-book-details').click();
    await expect(page).toHaveURL(/\/books\/people-before-process$/);
    await expect(page.locator('h1')).toHaveText('People Before Process');
    await page.locator('.ia-aside-actions a', { hasText: 'Read in 3D' }).click();
    await expect(page).toHaveURL(/\/read\/people-before-process$/);
    await expect(page.locator('#flipbookStage')).toBeVisible();
  });

  test('Home blog cards link to their article pages', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.blogs-grid-triad .blog-card .link-read-more').first();
    await expect(link).toHaveAttribute('href', /^\/blogs\/[a-z0-9-]+\/[a-z0-9-]+$/);
    await link.click();
    await expect(page.locator('.ia-prose')).toBeVisible();
  });

  test('Quick Bio opens and closes', async ({ page }) => {
    await page.goto('/');
    const aboutModal = page.locator('#aboutModal');
    await expect(aboutModal).not.toHaveAttribute('open', '');
    await page.locator('#quickBioBtn').scrollIntoViewIfNeeded();
    await page.locator('#quickBioBtn').click();
    await expect(aboutModal).toHaveAttribute('open', '');
    await expect(aboutModal).toContainText('PVS Ravindra Varma');
    await aboutModal.locator('.dialog-close-btn').click();
    await expect(aboutModal).not.toHaveAttribute('open', '');
  });
});

import { test, expect } from '@playwright/test';
import { ADMIN_STATE, uid } from './helpers.js';

/**
 * Quiz platform: both formats (multiple choice and question & answer) stored
 * in D1 and shared between the admin and every visitor.
 */
test.describe('Quiz platform (MCQ + Q&A, database-backed)', () => {

  test('Starter questions are served from the database', async ({ request }) => {
    const res = await request.get('/api/quiz');
    expect(res.status()).toBe(200);
    const { questions } = await res.json();
    expect(questions.length).toBeGreaterThanOrEqual(51);
    expect(questions.some(q => q.format === 'qa')).toBe(true);
    const mcq = questions.find(q => q.format === 'options');
    expect(Array.isArray(mcq.options)).toBe(true);
    expect(typeof mcq.answer).toBe('number');
  });

  test('Public quiz page loads questions and plays both formats', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/quiz');

    await expect(page.locator('#cardQuestionText')).not.toHaveText(/Loading curated question/);
    await expect(page.locator('#activePoolCount')).not.toHaveText('0');

    const options = page.locator('#mcqOptionsList .quiz-opt-btn');
    await expect(options.first()).toBeVisible();
    await options.first().click();
    await expect(page.locator('#mcqFeedbackBox')).toBeVisible();
    await expect(page.locator('#activeScoreDisplay')).toHaveText(/\/ 1$/);

    await page.locator('#btnFmtQA').click();
    await expect(page.locator('#qaBoxWrap')).toBeVisible();
    await page.locator('#qaRevealBtn').click();
    await expect(page.locator('#qaRevealedCard')).toBeVisible();
    await expect(page.locator('#qaAnswerText')).not.toHaveText('');

    await expect(page.locator('#quizCatFilterBar .quiz-cat-pill', { hasText: 'Film' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Drafts stay hidden from visitors', async ({ browser }) => {
    const admin = await browser.newContext({ storageState: ADMIN_STATE });
    const topic = 'draft-' + uid();
    const save = await admin.request.post('/api/quiz', {
      data: { format: 'qa', q: 'Hidden draft question?', answer: 'Yes', category: topic, status: 'draft' }
    });
    expect(save.status()).toBe(200);
    const pub = await (await admin.request.get('/api/quiz?category=' + topic)).json();
    expect(pub.questions).toHaveLength(0);
    const all = await (await admin.request.get('/api/quiz?all=1')).json();
    expect(all.questions.some(q => q.category === topic)).toBe(true);
    await admin.close();
  });

  test('Spreadsheet answers: letters, 1-based numbers and option text all map to the right option', async ({ browser }) => {
    const admin = await browser.newContext({ storageState: ADMIN_STATE });
    const topic = 'map-' + uid();
    const rows = [
      { category: topic, question: 'Letter?', option_a: 'w', option_b: 'x', option_c: 'y', correct: 'C' },
      { category: topic, question: 'Number?', option_a: 'w', option_b: 'x', option_c: 'y', correct: '2' },
      { category: topic, question: 'Text?', option_a: 'w', option_b: 'x', option_c: 'y', correct: 'w' }
    ];
    const res = await admin.request.post('/api/quiz', { data: rows });
    expect(res.status()).toBe(200);
    const { questions } = await (await admin.request.get('/api/quiz?category=' + topic)).json();
    const by = Object.fromEntries(questions.map(q => [q.q, q.options[q.answer]]));
    expect(by).toEqual({ 'Letter?': 'y', 'Number?': 'x', 'Text?': 'w' });

    const badRes = await admin.request.post('/api/quiz', { data: [{ category: topic, question: 'Bad', option_a: 'a', option_b: 'b', correct: 'E' }] });
    expect(badRes.status()).toBe(400);
    expect((await badRes.json()).error).toMatch(/Row 1/);
    await admin.close();
  });

  test('Quiz text is shown as text, never run as HTML', async ({ page, browser }) => {
    const admin = await browser.newContext({ storageState: ADMIN_STATE });
    const topic = 'xss-' + uid();
    const payload = '<img src=x onerror="window.__xss=1">';
    await admin.request.post('/api/quiz', {
      data: { format: 'options', category: topic, q: 'Q ' + payload, options: [payload, 'Safe'], answer: 1, explain: payload }
    });
    await admin.close();

    await page.goto('/quiz');
    await page.locator(`#quizCatFilterBar .quiz-cat-pill[data-cat="${topic}"]`).click();
    await expect(page.locator('#mcqOptionsList')).toContainText('<img src=x');
    await page.locator('#mcqOptionsList .quiz-opt-btn').first().click();
    await expect(page.locator('#mcqFeedbackText')).toContainText('<img src=x');
    expect(await page.evaluate(() => /** @type {any} */ (window).__xss)).toBeUndefined();
  });

  test('Menu links open the quiz on one topic (/quiz?topic=)', async ({ page }) => {
    await page.goto('/quiz?topic=film');
    await expect(page.locator('#quizCatFilterBar .quiz-cat-pill.active')).toHaveAttribute('data-cat', 'film');
    await expect(page.locator('#cardCategoryIndicator')).toHaveText('Topic: Film');
    // The old category address forwards to the same view
    await page.goto('/quiz/film');
    await expect(page).toHaveURL(/\/quiz\?topic=film$/);
  });
});

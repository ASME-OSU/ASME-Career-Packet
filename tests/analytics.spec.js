const { test, expect } = require('@playwright/test');

// Replace gtag with a recorder; never contact Google from tests. The offline
// service worker is blocked so a reload cannot wipe the recorded events.
test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.route(/googletagmanager\.com|google-analytics\.com/, route => route.abort());
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('asme-career-mobile-view', 'all');
  });
  await page.reload();
  await page.evaluate(() => {
    window.__events = [];
    window.gtag = (...args) => window.__events.push(args);
  });
});

const events = page => page.evaluate(() => window.__events.filter(e => e[0] === 'event').map(e => [e[1], e[2]]));

test('labeled tools, downloads and hints send named events', async ({ page }) => {
  await page.goto('/#templates');
  await page.locator('#templates [data-track="copy_template"]').first().click();
  await page.locator('#technical .tq-reveal.tq-hint > summary').first().click();
  await page.locator('#technical .tq-reveal.tq-answer > summary').first().click();
  await page.locator('a[href$="ASME_Resume_Template.docx"]').first().evaluate(a => {
    a.addEventListener('click', e => e.preventDefault(), { once: true });
    a.click();
  });
  const sent = await events(page);
  expect(sent).toContainEqual(['copy_template', { label: 'Career Fair Intro', chapter_id: 'templates' }]);
  expect(sent.map(e => e[0])).toEqual(expect.arrayContaining(['reveal_hint', 'reveal_answer', 'download_resource']));
  expect(sent.find(e => e[0] === 'download_resource')[1].file_name).toBe('ASME_Resume_Template.docx');
  expect(sent.find(e => e[0] === 'reveal_hint')[1].problem_id).not.toBe('');
});

test('goal choice and Mark as read are recorded without personal text', async ({ page }) => {
  await page.locator('#your-path input[name="sit-goal"][value="internship"]').check({ force: true });
  // Click through the DOM so the test does not depend on scrolling a long page.
  await page.locator('#start .mark-read').evaluate(button => button.click());
  const sent = await events(page);
  expect(sent).toContainEqual(['select_goal', { goal: 'internship', year: '' }]);
  const read = sent.find(e => e[0] === 'chapter_read');
  expect(read[1].method).toBe('button');
  expect(read[1].chapter_id).toBeTruthy();
});

test('search sends the term and the chapter that was opened', async ({ page, isMobile }) => {
  test.skip(isMobile, 'search toggle is in the desktop top bar');
  await page.locator('#search-toggle').click();
  await page.locator('#search-input').fill('resume');
  await page.locator('.search-result').first().click();
  const search = (await events(page)).find(e => e[0] === 'search');
  expect(search[1].search_term).toBe('resume');
  expect(search[1].result_chapter).toBeTruthy();
});

test('the guide still works when analytics is missing', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluate(() => { delete window.gtag; });
  await page.locator('#templates [data-track="copy_template"]').first().click();
  expect(errors).toEqual([]);
});

const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('asme-career-mobile-view', 'all');
  });
  await page.reload();
});

test('choosing a situation builds an ordered path and saves it', async ({ page }) => {
  const picker = page.locator('#your-path');
  await picker.getByText('Junior', { exact: true }).click();
  await picker.getByText('Full-time job', { exact: true }).click();
  const items = picker.locator('.sit-list li');
  await expect(items.first()).toContainText('Resume');
  await expect(items).toHaveCount(8);
  await expect(picker.locator('.sit-controls')).toBeHidden();
  await expect(picker.locator('.sit-next')).toContainText('Resume');
  await expect(picker.locator('.sit-list a').first()).toHaveAttribute('href', '#resume-junior');
  await expect(picker.locator('.sit-tip')).toContainText('Junior example');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asme-career-packet-situation-v1')));
  expect(saved).toEqual({ year: 'junior', goal: 'fulltime' });
  await picker.locator('.sit-list a').first().click();
  await expect(page.locator('#resume-junior')).toHaveJSProperty('open', true);
});

test('marking a chapter read updates the footer, menu and saved progress', async ({ page }) => {
  const button = page.locator('#brand .mark-read');
  await button.scrollIntoViewIfNeeded();
  await expect(button).toHaveText('Mark as read');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.nav-menu a[href="#brand"]')).toHaveClass(/is-read/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asme-career-packet-progress-v1')));
  expect(Object.keys(saved.read)).toContain('brand');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('backup export includes reading progress and situation', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('asme-career-packet-progress-v1', JSON.stringify({ read: { resume: '2026-12-07' }, time: {} }));
    localStorage.setItem('asme-career-packet-situation-v1', JSON.stringify({ year: 'senior', goal: 'offer' }));
  });
  const data = await page.evaluate(() => collectAllData());
  expect(data.progress.read.resume).toBe('2026-12-07');
  expect(data.situation.goal).toBe('offer');
});

test('wide screens show the side chapter list with every chapter', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The side list is for wide screens.');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#linkedin');
  const rail = page.locator('#chapter-rail');
  await expect(rail).toBeVisible();
  await expect(rail.locator('.rail-item')).toHaveCount(21);
  await expect(rail.locator('.rail-item.is-current')).toContainText('LinkedIn');
  await expect(rail.locator('.rail-item.is-current .rail-sub a')).toContainText(['Example profile', 'Custom URL']);
  await rail.getByRole('button', { name: 'Hide the chapter list' }).click();
  await expect(page.locator('html')).toHaveClass(/rail-collapsed/);
  await rail.getByRole('button', { name: 'Show the chapter list' }).click();
  await expect(rail.locator('.rail-item')).toHaveCount(21);
});

test('phones keep the chapter menu and hide the side list', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phone layout only.');
  await expect(page.locator('#chapter-rail')).toBeHidden();
  await page.locator('.mobile-menu-toggle').click();
  await expect(page.locator('.mobile-menu-heading span')).toHaveText('0 of 21 read');
});

test('chapters read can be reset from the side list or the phone menu', async ({ page, isMobile }) => {
  await page.evaluate(() => localStorage.setItem('asme-career-packet-progress-v1', JSON.stringify({ read: { start: '2026-12-07', brand: '2026-12-07' }, time: {} })));
  await page.reload();
  page.on('dialog', dialog => dialog.accept());
  if (isMobile) {
    await page.locator('.mobile-menu-toggle').click();
    await expect(page.locator('.mobile-menu-heading span')).toHaveText('2 of 21 read');
    await page.locator('#menu-reset-progress').click();
    await expect(page.locator('.mobile-menu-heading span')).toHaveText('0 of 21 read');
    await expect(page.locator('#menu-reset-progress')).toBeHidden();
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.rail-meter-text')).toContainText('2 of 21');
    await page.getByRole('button', { name: 'Reset chapters read' }).click();
    await expect(page.locator('.rail-meter-text')).toContainText('0 of 21');
  }
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asme-career-packet-progress-v1')));
  expect(saved.read).toEqual({});
});

test('the situation picker can be changed and cleared', async ({ page }) => {
  const picker = page.locator('#your-path');
  await picker.getByText('Senior', { exact: true }).click();
  await picker.getByText('Deciding on an offer', { exact: true }).click();
  await expect(picker.locator('.sit-title')).toContainText('Senior · Deciding on an offer');
  await picker.getByRole('button', { name: 'Change' }).click();
  await expect(picker.locator('.sit-controls')).toBeVisible();
  await picker.getByText('Interview coming up', { exact: true }).click();
  await picker.getByRole('button', { name: 'Show my path →' }).click();
  await expect(picker.locator('.sit-title')).toContainText('Interview coming up');
  await picker.getByRole('button', { name: 'Change' }).click();
  await picker.getByRole('button', { name: 'Clear my choice' }).click();
  expect(await page.evaluate(() => localStorage.getItem('asme-career-packet-situation-v1'))).toBeNull();
  await expect(picker.locator('input:checked')).toHaveCount(0);
});

test('chapters on the student path point to the next unread chapter on that path', async ({ page }) => {
  const picker = page.locator('#your-path');
  await picker.getByText('Junior', { exact: true }).click();
  await picker.getByText('First internship or co-op', { exact: true }).click();
  const footer = page.locator('#opps > .chapter-next');
  await expect(footer.locator('.path-next a')).toHaveAttribute('href', '#resume-junior');
  await expect(footer.locator('.path-next')).toContainText('Resume');
  await page.locator('#resume > .chapter-next .mark-read').evaluate(button => button.click());
  await expect(footer.locator('.path-next a')).toHaveAttribute('href', '#linkedin');
  await expect(page.locator('#dress > .chapter-next .path-next')).toHaveCount(0);
});

test('phones stack comparison tables into labelled cards', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#opps');
  const table = page.locator('#opps .tbl');
  const box = await table.boundingBox();
  expect(box.width).toBeLessThanOrEqual(390);
  const cell = table.locator('tbody tr').first().locator('td').nth(1);
  await expect(cell).toHaveAttribute('data-label', 'Internship');
  const label = await cell.evaluate(td => getComputedStyle(td, '::before').content);
  expect(label).toBe('"Internship"');
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
});

test('on phones the chat button steps aside while scrolling down and returns on the way up', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Wheel scrolling is not available in the touch emulation.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#resume');
  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, 500);
  await expect(page.locator('html')).toHaveClass(/reading-down/);
  await expect(page.locator('.cg-launcher')).toHaveCSS('opacity', '0');
  await page.mouse.wheel(0, -300);
  await expect(page.locator('html')).not.toHaveClass(/reading-down/);
  await page.evaluate(() => window.scrollTo(0, 4000));
  await expect(page.locator('html')).not.toHaveClass(/reading-down/);
});

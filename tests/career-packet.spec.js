const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('asme-career-mobile-view', 'all');
  });
  await page.reload();
});

test('loads current edition without browser errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await expect(page.locator('.topbar-meta .title')).toContainText('2026–27');
  await expect(page.locator('main > section[id]')).toHaveCount(21);
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', 'assets/asme-career-logo.png');
  await expect(page.locator('.logo-wrap img')).toHaveJSProperty('naturalWidth', 1254);
  const manifest = await page.evaluate(() => fetch('manifest.webmanifest').then(response => response.json()));
  expect(manifest.icons[0].src).toBe('./assets/asme-career-logo.png');
  expect(errors).toEqual([]);
});

test('illustrated experience summary keeps the detailed comparison accessible', async ({ page }) => {
  await page.goto('/#opps');
  await expect(page.locator('.experience-card')).toHaveCount(3);
  await expect(page.locator('#opps table')).toBeVisible();
  await expect(page.locator('#opps table')).toContainText('Graduation impact');
  await page.getByText('Compare duration, pay, responsibilities, and fit', { exact: true }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('#opps table')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('#opps table')).toBeHidden();
});

test('switches theme and remembers the reader choice', async ({ page }) => {
  const toggle = page.locator('.theme-toggle');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('follows device appearance changes until the reader chooses a theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.theme-toggle')).toHaveAttribute('aria-label', 'Switch to light mode');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f7f6f2');
  await page.locator('.theme-toggle').click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('dark mode keeps key callouts, resource links, and badges readable', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('asme-career-theme', 'dark'));
  await page.reload();
  await page.locator('#prep-date').fill('2027-02-15');
  await page.getByRole('button', { name: 'Build My Plan' }).click();
  const ratios = await page.evaluate(() => {
    const luminance = color => {
      const channels = color.match(/\d+/g).slice(0, 3).map(value => {
        const normalized = Number(value) / 255;
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    return ['.tip strong', '.osu-resource-links a', '.ctag', '.prep-output', '.prep-output h4', '.prep-links a'].map(selector => {
      const element = document.querySelector(selector);
      const foreground = luminance(getComputedStyle(element).color);
      const background = luminance(getComputedStyle(['.tip strong', '.prep-output h4'].includes(selector) ? element.parentElement : element).backgroundColor);
      return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
    });
  });
  ratios.forEach(ratio => expect(ratio).toBeGreaterThanOrEqual(4.5));
});

test('dark chapter rows remain readable when hovered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const selector of ['#resume .crow:last-child', '#technical .crow:first-child', '#internship .crow:first-child']) {
    const row = page.locator(selector);
    await row.hover();
    const ratios = await row.evaluate(element => {
      const luminance = color => {
        const rgb = color.match(/\d+/g).slice(0, 3).map(Number).map(value => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      };
      const background = luminance(getComputedStyle(element).backgroundColor);
      return [...element.querySelectorAll('h3, p, li')].map(text => {
        const foreground = luminance(getComputedStyle(text).color);
        return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      });
    });
    expect(ratios.length).toBeGreaterThan(0);
    ratios.forEach(ratio => expect(ratio).toBeGreaterThanOrEqual(4.5));
  }
});

test('mobile readers can page through chapters or show the full guide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.removeItem('asme-career-mobile-view'));
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/mobile-chapter-mode/);
  await expect(page.locator('#start')).toBeVisible();
  await expect(page.locator('#paths')).toBeHidden();
  await page.getByRole('link', { name: /^Next chapter:/ }).click();
  await expect(page).toHaveURL(/#paths$/);
  await expect(page.locator('#paths')).toBeVisible();
  await expect(page.locator('#start')).toBeHidden();
  await page.goto('/#ai-interviewer');
  await expect(page.locator('#interviews')).toBeVisible();
  await expect(page.locator('#ai-interviewer')).toBeVisible();
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  await page.getByRole('button', { name: 'Full guide' }).click();
  await expect(page.locator('html')).not.toHaveClass(/mobile-chapter-mode/);
  await expect(page.locator('#start')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/mobile-chapter-mode/);
});

test('mobile chapter links clear the sticky navigation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => localStorage.removeItem('asme-career-mobile-view'));
  for (const hash of ['#start', '#ai-interviewer']) {
    await page.goto(`/${hash}`);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/mobile-chapter-mode/);
    const position = await page.evaluate(id => ({
      headingTop: document.querySelector(id === '#start' ? '#start .sh' : '#ai-interviewer h3').getBoundingClientRect().top,
      navBottom: document.querySelector('.nav').getBoundingClientRect().bottom
    }), hash);
    expect(position.headingTop).toBeGreaterThanOrEqual(position.navBottom + 10);
  }
});

test('mobile guide menu fills the screen and keeps chapter navigation usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.evaluate(() => localStorage.removeItem('asme-career-mobile-view'));
  await page.reload();
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  const menuBounds = await page.evaluate(() => {
    const menu = document.querySelector('.nav-sections').getBoundingClientRect();
    return { top: menu.top, bottom: menu.bottom, viewportHeight: innerHeight };
  });
  expect(menuBounds.top).toBeLessThanOrEqual(65);
  expect(menuBounds.bottom).toBeGreaterThanOrEqual(menuBounds.viewportHeight - 1);
  await page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Interviews$/ }) }).locator('summary').click();
  await page.locator('.nav-menu').getByRole('link', { name: 'AI Interview Practice' }).click();
  await expect(page).toHaveURL(/#ai-interviewer$/);
  await expect(page.locator('#interviews')).toBeVisible();
  await expect(page.locator('#start')).toBeHidden();
});

test('mobile chapter menu opens, navigates, and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole('button', { name: 'Chapters', exact: true });
  await expect(menu).toBeVisible();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('body')).toHaveClass(/mobile-menu-open/);
  await expect(page.locator('.mobile-menu-heading')).toBeVisible();
  await page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Interviews$/ }) }).locator('summary').click();
  await page.locator('.nav-menu').getByRole('link', { name: 'AI Interview Practice' }).click();
  await expect(page).toHaveURL(/#ai-interviewer$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('body')).not.toHaveClass(/mobile-menu-open/);
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('chapter controls show the current place without stray dividers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.removeItem('asme-career-mobile-view'));
  await page.goto('/#interviews');
  await page.reload();
  await expect(page.locator('#interviews')).toBeVisible();
  await expect(page.locator('main > .section-divider')).toHaveCount(0);
  await expect(page.locator('#interviews .chapter-next-link')).toHaveAttribute('href', '#technical');
  await expect(page.getByRole('link', { name: /^Previous chapter:/ })).toContainText('Previous');
  await expect(page.getByRole('link', { name: /^Next chapter:/ })).toContainText('Up next');
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Chapters', exact: true })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Interviews$/ }) })).toHaveAttribute('open', '');
  await page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Templates & Tools$/ }) }).locator('summary').click();
  await page.locator('.nav-menu a[href="#templates"]').click();
  await expect(page).toHaveURL(/#templates$/);
  await expect(page.locator('#templates')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chapters', exact: true })).toHaveAttribute('aria-expanded', 'false');
});

test('chapter menu follows the reading order', async ({ page }) => {
  const order = await page.evaluate(() => ({
    chapters: [...document.querySelectorAll('main > section[id]')].map(section => section.id),
    menu: [...document.querySelectorAll('.nav-menu a')]
      .map(link => link.hash.slice(1))
      .filter(id => document.querySelector(`main > section[id="${id}"]`))
  }));
  expect(order.menu).toEqual(order.chapters);
});

test('switching reading views keeps the chapter reached by scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#resume');
  await page.locator('#interviews').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('.nav-menu a[href="#interviews"]')).toHaveAttribute('aria-current', 'location');
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  await expect(page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Interviews$/ }) })).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'One chapter', exact: true }).click();
  await expect(page).toHaveURL(/#interviews$/);
  await expect(page.locator('#interviews')).toBeVisible();
  await expect(page.locator('#resume')).toBeHidden();
});

test('tablet menu exposes events without clipping and closes after navigation', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/#resume');
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  const events = page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Events & Networking$/ }) });
  await events.locator('summary').click();
  await expect(events.getByRole('link', { name: 'Career Fair', exact: true })).toBeInViewport();
  await events.getByRole('link', { name: 'Career Fair', exact: true }).click();
  await expect(page).toHaveURL(/#careerfair$/);
  await expect(page.getByRole('button', { name: 'Chapters', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#careerfair h2')).toBeInViewport();
});

test('introduction offers the situation picker and one prep-plan link', async ({ page }) => {
  await expect(page.locator('.hero #your-path')).toBeVisible();
  await expect(page.locator('.hero-links a')).toHaveCount(1);
  await page.getByRole('link', { name: /Build a prep plan/ }).click();
  await expect(page).toHaveURL(/#prep-planner$/);
});

test('builds and restores a personalized prep plan', async ({ page }) => {
  await page.locator('#prep-type').selectOption('interview');
  await page.locator('#prep-date').fill('2027-02-15');
  await page.getByRole('button', { name: 'Build My Plan' }).click();
  await expect(page.locator('#prep-output')).toContainText('Interview prep plan');
  const firstTask = page.locator('#prep-output input[type="checkbox"]').first();
  await firstTask.check();
  await page.reload();
  await expect(page.locator('#prep-output')).toHaveClass(/show/);
  await expect(page.locator('#prep-output input[type="checkbox"]').first()).toBeChecked();
});

// The planner counts days in local time, so build the date the same way.
function localDate(daysAhead) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

test('adjusts prep tasks for a near-term deadline', async ({ page }) => {
  await page.locator('#prep-type').selectOption('careerfair');
  await page.locator('#prep-date').fill(localDate(1));
  await page.getByRole('button', { name: 'Build My Plan' }).click();
  await expect(page.locator('#prep-output')).toContainText('It’s tomorrow: a 30-minute plan for tonight');
  await expect(page.locator('#prep-output')).toContainText('Pick three employers');
  await expect(page.locator('#prep-output')).not.toContainText('8–12');
  await expect(page.locator('#prep-output .prep-after-hd')).toHaveText('After the event');
  await expect(page.locator('#prep-output .prep-note a')).toHaveAttribute('href', 'assets/templates/ASME_Resume_Template.docx');
  await expect(page.locator('#prep-output .prep-links a[href="#checklist-fair"]')).toHaveText('Career Fair Day-Of checklist');
});

test('today and tomorrow use the same 30-minute steps as Student Paths', async ({ page }) => {
  const steps = await page.locator('#fair-quick-plan li').allTextContents();
  expect(steps).toHaveLength(4);
  expect(steps.join(' ')).toContain('Improve one relevant resume bullet');
  await expect(page.locator('#checklist-fair')).toContainText('With 30 minutes, focus on three employers');
  for (const days of [0, 1]) {
    await page.locator('#prep-date').fill(localDate(days));
    await page.getByRole('button', { name: 'Build My Plan' }).click();
    const tasks = await page.locator('#prep-output .prep-task span').allTextContents();
    expect(tasks.slice(0, 4)).toEqual(steps);
  }
  await page.locator('#prep-date').fill(localDate(7));
  await page.getByRole('button', { name: 'Build My Plan' }).click();
  await expect(page.locator('#prep-output')).toContainText('you can expand to 8–12');
});

test('two days out prioritizes three employers and logistics', async ({ page }) => {
  await page.locator('#prep-type').selectOption('careerfair');
  await page.locator('#prep-date').fill(localDate(2));
  await page.getByRole('button', { name: 'Build My Plan' }).click();
  await expect(page.locator('#prep-output')).toContainText('Two days out');
  await expect(page.locator('#prep-output')).toContainText('Pick three employers');
  await expect(page.locator('#prep-output')).toContainText('Lay out your outfit');
});

test('path shortcuts open the exact tool', async ({ page }) => {
  await expect(page.locator('#paths a', { hasText: 'Build STAR stories' })).toHaveAttribute('href', '#star-story-builder');
  await expect(page.locator('#paths a', { hasText: 'Improve bullets' })).toHaveAttribute('href', '#bullets');
  await expect(page.locator('#paths a', { hasText: 'Open thank-you template' })).toHaveAttribute('href', '#post-interview-thank-you');
  await expect(page.locator('#post-interview-thank-you')).toContainText('Post-Interview Thank You');
});

test('each checklist keeps its own count and reset', async ({ page }) => {
  const fair = page.locator('#checklist-fair');
  await fair.locator('.cli input').first().check();
  await expect(fair.locator('.cl-group-count')).toHaveText('1 of 9 done');
  await expect(page.locator('#checklist-resume .cl-group-count')).toHaveText('0 of 9 done');
  await expect(page.locator('#cl-count')).toHaveText('1 / 27');
  page.once('dialog', dialog => dialog.accept());
  await fair.locator('.cl-group-reset').click();
  await expect(fair.locator('.cl-group-count')).toHaveText('0 of 9 done');
  await expect(page.locator('#cl-count')).toHaveText('0 / 27');
});

test('reads and edits a saved STAR story', async ({ page }) => {
  await page.locator('#s-title').fill('Fixture redesign');
  await page.locator('#s-act').fill('Modeled and tested two mounting concepts.');
  await page.locator('#s-res').fill('Reduced setup time by 40%.');
  await page.getByRole('button', { name: '+ Add Story' }).click();
  await page.getByText('Read story').click();
  await expect(page.locator('.story-details')).toContainText('Reduced setup time by 40%.');
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.locator('#s-res').fill('Reduced setup time by 45%.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Read story').click();
  await expect(page.locator('.story-details')).toContainText('Reduced setup time by 45%.');
});

test('compares multiple offers by value and weighted fit', async ({ page }) => {
  const cards = page.locator('.offer-card');
  await expect(cards).toHaveCount(2);
  const firstInputs = cards.nth(0).locator('.offer-field input');
  await firstInputs.nth(0).fill('Columbus Engineering');
  await firstInputs.nth(1).fill('25');
  await firstInputs.nth(2).fill('40');
  await firstInputs.nth(3).fill('12');
  await firstInputs.nth(4).fill('1000');
  await firstInputs.nth(5).fill('900');
  await expect(page.locator('.offer-ranking')).toContainText('Columbus Engineering');
  await expect(page.locator('.offer-ranking')).toContainText('$10,506');
  await page.locator('#add-offer').click();
  await expect(cards).toHaveCount(3);
  await page.reload();
  await expect(page.locator('.offer-card')).toHaveCount(3);
});

test('supports keyboard search and remembers searches', async ({ page }) => {
  await page.keyboard.press('/');
  await page.locator('#search-input').fill('landing gear');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#resume$/);
  await page.keyboard.press('/');
  await expect(page.locator('#search-results')).toContainText('landing gear');
});

test('one top toolbar opens search without losing the reading position', async ({ page }) => {
  await expect(page.locator('button[onclick="toggleSearch()"]')).toHaveCount(1);
  if (page.viewportSize().width <= 600) {
    // Phones keep Chapters, Search and dark mode in the bar; Backup and Print live in the Chapters menu.
    await expect(page.getByRole('button', { name: 'Data & Backup', exact: true })).toBeHidden();
    await page.getByRole('button', { name: /Chapters/ }).click();
    await expect(page.getByRole('button', { name: 'Backup & restore', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Print / PDF', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Chapters/ }).click();
  } else {
    await expect(page.getByRole('button', { name: 'Data & Backup', exact: true })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Print / PDF', exact: true })).toHaveCount(1);
  }
  await page.goto('/#interviews');
  await page.locator('#interviews').evaluate(element => element.scrollIntoView({ behavior: 'instant' }));
  const readingPosition = await page.evaluate(() => scrollY);
  await page.getByRole('button', { name: 'Search the guide', exact: true }).click();
  await expect(page.locator('#search-input')).toBeFocused();
  const bounds = await page.locator('#search-bar').boundingBox();
  expect(bounds.y).toBeGreaterThanOrEqual(60);
  expect(bounds.y).toBeLessThanOrEqual(65);
  expect(Math.abs(await page.evaluate(() => scrollY) - readingPosition)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-bar')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Search the guide', exact: true })).toBeFocused();
});

test('exports a complete backup and supports focused print mode', async ({ page }) => {
  await page.locator('#p-name').fill('Taylor');
  const mobile = page.viewportSize().width <= 700;
  const phone = page.viewportSize().width <= 600;
  const downloadPromise = page.waitForEvent('download');
  if (phone) {
    await page.getByRole('button', { name: /Chapters/ }).click();
    await page.getByRole('button', { name: 'Backup & restore' }).click();
  } else await page.getByRole('button', { name: 'Data & Backup' }).click();
  await page.getByRole('button', { name: 'Export All Data' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^ASME_Career_Packet_Backup_/);

  await page.evaluate(() => { window.print = () => {}; });
  await page.locator('#data-dialog .dialog-close').click();
  if (phone) await page.getByRole('button', { name: /Chapters/ }).click();
  await page.getByRole('button', { name: 'Print / PDF' }).click();
  await page.getByRole('button', { name: /Current section/ }).click();
  await expect(page.locator('body')).toHaveClass(/print-current/);
  await expect(page.locator('main > section.print-target')).toHaveCount(1);
});

test('navigates the field guide with direct routes and keyboard menus', async ({ page }) => {
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  await page.locator('.nav-group').filter({ has: page.locator('summary').filter({ hasText: /^Materials$/ }) }).locator('summary').click();
  await page.locator('.nav-menu a[href="#resume"]').click();
  await expect(page).toHaveURL(/#resume$/);
  await page.locator('#resume .chapter-next-link').click();
  await expect(page).toHaveURL(/#linkedin$/);
  const mobile = page.viewportSize().width <= 700;
  await page.getByRole('button', { name: 'Chapters', exact: true }).click();
  const menu = page.locator('.nav-group').first();
  await menu.locator('summary').click();
  await expect(menu).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
  await expect(page.getByRole('button', { name: 'Chapters', exact: true })).toBeFocused();
});

test('keeps chapter navigation and tables within a narrow viewport', async ({ page }) => {
  for (const width of [360, 700, 1024]) {
    await page.setViewportSize({ width, height: 850 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test('configures an AI interviewer and copies the selected session', async ({ page }) => {
  await page.locator('#ai-mode').selectOption('technical');
  await page.locator('#ai-style').selectOption('realistic');
  await page.locator('#ai-count').selectOption('8');
  await page.locator('#ai-resume').fill('Built a sensor fixture in SolidWorks.');
  await page.locator('#ai-jd').fill('Test engineering intern');
  await page.locator('#ai-company').fill('Example Aerospace');
  const prompt = await page.locator('#ai-out').textContent();
  expect(prompt).toContain('Ask 8 main questions, ONE question at a time');
  expect(prompt).toContain('REALISTIC MODE');
  expect(prompt).toContain('Built a sensor fixture in SolidWorks.');
  expect(prompt).toContain('Test engineering intern');
  expect(prompt).toContain('COMPANY CONTEXT\nExample Aerospace');
  expect(prompt).toContain('Never invent company facts');
  expect(prompt).toContain('Supply enough data for any numerical exercise.');
  await page.evaluate(() => { window.copyText = async text => { window.copiedPrompt = text; return true; }; });
  await page.locator('#ai-copy-btn').click();
  expect(await page.evaluate(() => window.copiedPrompt)).toBe(prompt);
  await expect(page.locator('#ai-ready')).toContainText('Copied.');
});

test('offers a usable default AI session and a manual copy fallback', async ({ page }) => {
  await expect(page.locator('#ai-out')).toContainText('COACHING MODE');
  await expect(page.locator('#ai-out')).toContainText('No company supplied. Keep the session role-focused');
  await page.locator('#ai-company').fill('Example Motors');
  await expect(page.locator('#ai-out')).toContainText('COMPANY CONTEXT\nExample Motors');
  await page.locator('#ai-company').fill('');
  await expect(page.locator('#ai-out')).not.toContainText('Example Motors');
  await expect(page.locator('#ai-out')).toContainText('ask which role I am targeting');
  await page.evaluate(() => { window.copyText = async () => false; });
  await page.locator('#ai-copy-btn').click();
  await expect(page.locator('.ai-preview')).toHaveAttribute('open', '');
  await expect(page.locator('#ai-ready')).toContainText('Select and copy');
});

test('shows realistic resume examples in the requested section order', async ({ page }) => {
  await expect(page.locator('#resume-examples')).toContainText('fictional teaching examples');
  for (const year of ['freshman', 'sophomore', 'junior', 'senior']) {
    const example = page.locator(`#resume-${year}`);
    if (!(await example.getAttribute('open') !== null)) await example.locator('summary').click();
    await expect(example.locator('.sample-resume')).toBeVisible();
    expect(await example.locator('.sample-resume h4').allTextContents()).toEqual([
      'EDUCATION', 'SKILLS AND QUALIFICATIONS', 'EXPERIENCE', 'PROJECTS', 'ORGANIZATIONS AND LEADERSHIP'
    ]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});


test('attire headers and copy actions stay legible in both themes', async ({ page }) => {
  await page.addStyleTag({ content: '* { transition: none !important; }' });
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const results = await page.evaluate(() => {
      const lum = value => {
        const c = value.match(/[\d.]+/g).slice(0, 3).map(Number).map(n => {
          n /= 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
        });
        return c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
      };
      return [...document.querySelectorAll('.dress-name, .dress-name small, .copy-action')].map(el => {
        const style = getComputedStyle(el);
        const bg = getComputedStyle(el.closest('.dress-hd') || el).backgroundColor;
        const a = lum(style.color), b = lum(bg);
        return { text: el.textContent, ratio: (Math.max(a,b)+.05)/(Math.min(a,b)+.05) };
      });
    });
    for (const result of results) expect(result.ratio, theme + ': ' + result.text).toBeGreaterThanOrEqual(4.5);
    const styles = await page.locator('.copy-action').evaluateAll(elements => elements.map(el => {
      const s = getComputedStyle(el);
      return [s.minHeight, s.borderRadius, s.fontSize, s.padding, s.backgroundColor, s.color].join('|');
    }));
    expect(new Set(styles).size).toBe(1);
  }
});

test('visual formulas preserve their steps without overflowing', async ({ page }) => {
  await expect(page.locator('.pitch-path li')).toHaveCount(5);
  await expect(page.locator('.bullet-blueprint li')).toHaveCount(4);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const selector of ['.pitch-path', '.bullet-blueprint', '.resume-progression', '.fair-journey', '.offer-scorecard', '.letter-diagram', '.research-pathways', '#portfolio-example', '#linkedin-example', '.brand-example', '#annotated-bullet', '#star-example', '.search-diagnosis', '.product-process', '.dress-grid']) {
      const fits = await page.locator(selector).evaluate(el => el.scrollWidth <= el.clientWidth + 1);
      expect(fits, selector + ' at ' + width).toBe(true);
    }
  }
});

test('dark icon plates distinguish pale and dark illustration details', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const ratios = await page.locator('.experience-card .guide-icon').first().evaluate(el => {
    const s = getComputedStyle(el);
    const rgb = value => {
      if (value.trim().startsWith('#')) return value.trim().slice(1).match(/../g).map(n => parseInt(n, 16));
      return value.match(/[\d.]+/g).slice(0, 3).map(Number);
    };
    const lum = value => {
      const c = rgb(value).map(n => { n /= 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; });
      return c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
    };
    const bg = lum(s.backgroundColor);
    return ['#eeede7', s.getPropertyValue('--icon-soft'), s.getPropertyValue('--icon-ink'), s.getPropertyValue('--scarlet')].map(color => {
      const fg = lum(color);
      return (Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05);
    });
  });
  ratios.forEach(ratio => expect(ratio).toBeGreaterThanOrEqual(3));
});

test('networking and internship timelines read across on wide screens and down on phones', async ({ page }) => {
  for (const [id, steps] of [['follow-up-timeline', 5], ['summer-at-a-glance', 6]]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/#${id}`);
    const items = page.locator(`#${id} .gtl > li`);
    await expect(items).toHaveCount(steps);
    // Positions are polled so a resize or reveal animation can settle first.
    await expect.poll(async () => {
      const first = await items.first().boundingBox(), last = await items.last().boundingBox();
      return Math.abs(first.y - last.y);
    }).toBeLessThan(2);
    await page.setViewportSize({ width: 360, height: 800 });
    await expect.poll(async () => {
      const a = await items.first().boundingBox(), z = await items.last().boundingBox();
      return z.y - a.y;
    }).toBeGreaterThan(100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});

test('on phones, drawings with small labels open full screen at a readable size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#technical');
  const figure = page.locator('#technical .tq-figure:has(.drawing-enlarge)').first();
  await expect(figure).toBeVisible();
  await figure.locator('.drawing-enlarge').click();
  const viewer = page.locator('dialog.drawing-viewer');
  await expect(viewer).toBeVisible();
  const label = await viewer.locator('svg text').evaluateAll(texts => Math.min(...texts.map(t => t.getBoundingClientRect().height).filter(Boolean)));
  expect(label).toBeGreaterThanOrEqual(11);
  await viewer.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(viewer).toBeHidden();
});

test('on laptops the landing area fills the first screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Laptop layout only.');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const fill = await page.evaluate(() => {
    const hero = document.querySelector('.hero');
    return hero.offsetTop + hero.offsetHeight - innerHeight;
  });
  expect(fill).toBeGreaterThanOrEqual(-1);
  await expect(page.locator('#start > .chapter-next .chapter-count')).toHaveText('Chapter 1 of 21');
});

test('offer chapter covers negotiating, declining and reneging', async ({ page }) => {
  await expect(page.locator('#negotiate-offer')).toContainText('Have another offer in hand');
  await expect(page.locator('#negotiate-offer .offer-criteria > div')).toHaveCount(4);
  await expect(page.locator('#decline-offer a[href="#offer-decline"]')).toBeAttached();
  await expect(page.locator('#renege-offer .renege-costs > div')).toHaveCount(4);
  await expect(page.locator('#renege-offer')).toContainText('Meet with ECS first');
  await expect(page.locator('#renege-offer .renege-gut-check')).toContainText('next 10 years');
  await expect(page.locator('#renege-offer .renege-reasons li')).toHaveCount(7);
  await expect(page.locator('#renege-offer .renege-payoff')).toContainText('Your first job shapes your next one');
  await expect(page.locator('#renege-offer a[href="#withdraw-acceptance"]')).toBeAttached();
  await expect(page.locator('#withdraw-acceptance .tmpl-body')).toContainText('withdraw my acceptance');
});

test('resume examples show GPA guidance, year-to-year changes and certifications', async ({ page }) => {
  await expect(page.locator('#resume-examples .gpa-rule')).toContainText('3.3 or higher');
  await expect(page.locator('#resume-examples .sample-changed')).toHaveCount(5);
  await expect(page.locator('#resume-senior')).toContainText('FE exam (Mechanical) scheduled');
  await expect(page.locator('#resume-senior')).toContainText('Student Design Team | Mechanical Lead');
  await expect(page.locator('#resume-junior')).toContainText('MATLAB Onramp');
  await expect(page.locator('#resume-senior')).toContainText('Lean Six Sigma Green Belt');
  for (const year of ['freshman', 'sophomore', 'junior', 'senior']) {
    await expect(page.locator(`#resume-${year} .sample-contact`)).toContainText('linkedin.com/in/');
  }
  await expect(page.locator('#resume-examples .header-rule')).toContainText('LinkedIn URL');
});

test('opportunities chapter explains the club trifecta', async ({ page }) => {
  await expect(page.locator('#opps #club-trifecta .screen-type')).toHaveCount(3);
  await expect(page.locator('#nointernship .trifecta-pointer a')).toHaveAttribute('href', '#club-trifecta');
  await expect(page.locator('#club-trifecta')).toContainText('SHPE');
});

test('offer chapter explains full-time pay and benefits', async ({ page }) => {
  await expect(page.locator('#pay-explained .screen-type')).toHaveCount(6);
  await expect(page.locator('#pay-explained')).toContainText('It is not company stock');
  await expect(page.locator('#pay-explained .pay-table')).toContainText('$281,890');
});


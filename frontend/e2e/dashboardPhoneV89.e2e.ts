import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createDashboardSeed, measureDashboard, openDashboard } from './dashboardSeed';
import { api, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V89 (FR-89-27, AC-89-01 to AC-89-15): the Dashboard on phones and tablets with the
 * sample plan of the BRD: the work on the first screen, 44 px controls, numbers on one
 * line, a page that ends, two columns on a tablet, and nothing changed with a mouse.
 */
const PHONES = [320, 360, 390];

let seed: Seed;

test.beforeAll(async () => {
  seed = await createDashboardSeed();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function open(page: Page, language: 'en' | 'km' = 'en', search = '') {
  await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
  await signIn(page, seed.email);
  await openDashboard(page, search);
  await expect(page.locator('.next-tick').first()).toBeVisible();
}

/** Every folded card open, so its controls are measured too. */
async function openEveryCard(page: Page) {
  for (;;) {
    const folded = page.locator('main button[aria-expanded=false][aria-controls]');
    if (await folded.count() === 0) break;
    await folded.first().click();
  }
  await settle(page);
}

for (const language of ['en', 'km'] as const) {
  for (const width of PHONES) {
    test.describe(`Dashboard at ${width}px (${language})`, () => {
      test.use({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });

      test('the work first, 44 px controls and a short page (AC-89-01, AC-89-04, AC-89-10, AC-89-14)', async ({ page }) => {
        await open(page, language);
        const measures = await measureDashboard(page);
        // Khmer lines are taller: NFR-89-01 allows 40 px more.
        expect(measures.nextUp, 'top of Next up').toBeLessThanOrEqual(language === 'km' ? 260 : 220);
        expect(measures.header, 'header').toBeLessThanOrEqual(130);
        expect(measures.small).toEqual([]);
        expect(measures.tinyText).toEqual([]);
        if (width === 360) {
          expect(measures.rowsAboveBar, 'Next up rows above the bottom bar').toBeGreaterThanOrEqual(3);
          expect(measures.height, 'page height').toBeLessThan(3000);
        }
        // Each label on one line, inside its cell, and all three on one row.
        const labels = await page.locator('[data-testid^=summary-label-]').evaluateAll((all) => all.map((label) => ({
          lines: Math.round(label.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(label).lineHeight)),
          cut: label.scrollWidth > label.clientWidth, top: Math.round(label.getBoundingClientRect().top),
        })));
        expect(labels).toHaveLength(3);
        expect(labels.every((label) => label.lines === 1 && !label.cut && label.top === labels[0].top)).toBe(true);
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test('every card opened keeps 44 px controls and does not widen the page (AC-89-07, AC-89-08)', async ({ page }) => {
        await open(page, language);
        await openEveryCard(page);
        // A pressed button leaves the list, so the first one is always the next.
        const asTable = page.locator('main button[aria-pressed=false]').filter({ has: page.locator('.lucide-table-2') });
        while (await asTable.count() > 0) await asTable.first().click();
        await page.waitForTimeout(300);
        const measures = await measureDashboard(page);
        expect(measures.small).toEqual([]);
        expect(measures.tinyText).toEqual([]);
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

test.describe('Dashboard on a 360 px phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('the ticks are round, and rows are at most 88 px (FR-89-05, FR-89-07)', async ({ page }) => {
    await open(page);
    const sizes = await page.locator('.next-row').evaluateAll((rows) => rows.map((row) => {
      const tick = row.querySelector('.next-tick')!.getBoundingClientRect();
      const circle = row.querySelector('.next-tick-circle')!.getBoundingClientRect();
      return { tick: [tick.width, tick.height], circle: [circle.width, circle.height], row: row.getBoundingClientRect().height };
    }));
    expect(sizes).toHaveLength(5);
    for (const size of sizes) {
      expect(size.tick).toEqual([44, 44]);
      expect(size.circle).toEqual([24, 24]);
      expect(size.row).toBeLessThanOrEqual(88);
    }
  });

  test('Filters opens a sheet, counts, and a chip says what is shown (AC-89-03, NFR-89-02)', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Filters' }).tap();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await sheet.getByRole('combobox', { name: 'Vision Area' }).tap();
    await page.getByRole('option', { name: 'Career' }).tap();
    await sheet.getByRole('combobox', { name: 'Period' }).tap();
    await page.getByRole('option', { name: 'This quarter' }).tap();
    // Focus stays in the sheet, whichever way Tab goes.
    for (let press = 0; press < 8; press += 1) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog], .MuiModal-root')))).toBe(true);
    }
    await sheet.getByRole('button', { name: 'Close' }).tap();
    const button = page.getByRole('button', { name: 'Filters, 2 on' });
    await expect(button).toBeFocused();
    await expect(page.getByRole('button', { name: 'Career · This quarter' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Due this quarter, \d+$/ })).toBeVisible();
    expect(new URL(page.url()).search).toMatch(/^\?visionAreaId=\d+&period=quarter$/);
    expect((await measureDashboard(page)).small).toEqual([]);
    await expectNoAccessibilityViolations(page);
  });

  test('a title opens the task, and closing goes back to its row (FR-89-07)', async ({ page }) => {
    await open(page);
    const title = page.getByRole('button', { name: /^Practise five sample papers/ });
    await title.tap();
    await expect(page.getByRole('dialog')).toContainText('Practise five sample papers before the exam next week');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(title).toBeFocused();
  });

  test('Late opens the overdue tasks (AC-89-04)', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: 'Overdue Tasks, 1 (Late)' }).tap();
    await expect(page).toHaveURL(/\/tasks\?overdue=true/);
    await expect(page.getByText('Collect the last three payslips').first()).toBeVisible();
  });

  test('the cards for later ask for their data when their topic is opened (NFR-89-03, V102)', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (request) => asked.push(new URL(request.url()).pathname));
    await open(page);
    expect(asked.filter((path) => /progress-metrics|streamline.*candidates/.test(path))).toEqual([]);
    await page.getByRole('button', { name: /^Progress/ }).tap();
    await expect(page.getByText('Your objectives')).toBeVisible();
    await expect.poll(() => asked.some((path) => path.includes('progress-metrics'))).toBe(true);
  });

  test('the reminders line opens the reminders on Account settings (AC-89-06)', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: /^Habits and growth/ }).tap();
    await page.getByRole('link', { name: /^Reminders: off · Change$/ }).tap();
    await expect(page).toHaveURL(/\/settings\/account#reminders$/);
    await settle(page);
    await expect(page.getByText('Reminders', { exact: true }).first()).toBeInViewport();
  });
});

for (const [width, language] of [[600, 'en'], [768, 'en'], [768, 'km'], [1024, 'en']] as const) {
  test.describe(`Dashboard on a ${width}px touch screen (${language})`, () => {
    test.use({ viewport: { width, height: 900 }, hasTouch: true, isMobile: true });

    test('two columns on a tablet, and 44 px controls (AC-89-11, AC-89-12)', async ({ page }) => {
      await open(page, language);
      const measures = await measureDashboard(page);
      expect(measures.small).toEqual([]);
      expect(measures.tinyText).toEqual([]);
      if (width < 900) {
        // V102: Needs attention and the Summary share a row, and so do the header's menus and buttons.
        const [needs, summary] = await Promise.all([page.locator('main section[aria-labelledby=needs-attention]').boundingBox(), page.locator('main section:has(> ul .summary-figure)').boundingBox()]);
        expect(Math.abs(needs!.y - summary!.y)).toBeLessThan(2);
        expect(summary!.x).toBeGreaterThan(needs!.x + needs!.width);
        const bottoms = await page.locator('.page-heading-actions > .MuiButton-root, .page-heading-actions label .MuiInputBase-root').evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().bottom)));
        expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThanOrEqual(2);
      }
      // BO-89-5: at least 30% lower than the 5,652 px measured before V89.
      // V105 (NFR-105-05): Khmer lines are now 1.7 everywhere, which made this page 36 px longer (3,992 px).
      if (width === 768) expect(measures.height).toBeLessThanOrEqual(language === 'km' ? 4020 : 3956);
      await expectNoSidewaysScroll(page);
      // From 900 px the sidebar shows; V89 answers for the page itself.
      const { violations } = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });
}

for (const width of [1024, 1280]) {
  test(`with a mouse at ${width}px the desktop layout stays (AC-89-12, AC-89-13)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await expect(page.getByTestId('ring-fill')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Task pressure' })).toBeVisible();
    await expect(page.locator('.glass-hero')).toBeVisible();
    const tick = await page.locator('.next-tick').first().boundingBox();
    expect([tick!.width, tick!.height]).toEqual([20, 20]);
    expect((await page.getByRole('link', { name: 'View all tasks' }).boundingBox())!.height).toBeLessThan(24);
    await page.getByRole('button', { name: /^Habits and growth/ }).click();
    await expect(page.getByRole('link', { name: /^Reminders: .* · Change$/ })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
}

for (const interfaceStyle of ['MODERN', 'CLASSIC', 'LIQUID_GLASS', 'TRACKER']) {
  test(`${interfaceStyle}: light and dark, comfortable and compact, on a phone and a tablet (NFR-89-01)`, async ({ browser }) => {
    test.setTimeout(180_000);
    for (const themeMode of ['LIGHT', 'DARK']) {
      for (const [width, uiDensity] of [[360, 'COMFORTABLE'], [360, 'COMPACT'], [768, 'COMFORTABLE']] as const) {
        await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle, themeMode, uiDensity, reduceMotion: true });
        const context = await browser.newContext({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });
        const page = await context.newPage();
        await open(page);
        const measures = await measureDashboard(page);
        const where = `${interfaceStyle} ${themeMode} ${uiDensity} ${width}`;
        expect.soft(measures.small, where).toEqual([]);
        expect.soft(measures.tinyText, where).toEqual([]);
        if (width === 360) {
          expect.soft(measures.nextUp, where).toBeLessThanOrEqual(220);
          expect.soft(measures.rowsAboveBar, where).toBeGreaterThanOrEqual(3);
          expect.soft(measures.height, where).toBeLessThan(3000);
        }
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
        await context.close();
      }
    }
  });
}

test('every link reads with the violet and teal accents, on a phone and with a mouse (NFR-89-02)', async ({ browser }) => {
  for (const themeAccent of ['VIOLET', 'TEAL']) {
    await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle: 'MODERN', themeMode: 'LIGHT', themeAccent, reduceMotion: true });
    for (const width of [360, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: width < 600, isMobile: width < 600 });
      const page = await context.newPage();
      await open(page);
      await expectNoAccessibilityViolations(page);
      await context.close();
    }
  }
});

// Last, because it changes the sample plan the tests above measure.
test.describe('the tick', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('ticking a task with a thumb completes it (AC-89-02)', async ({ page }) => {
    await open(page);
    await page.getByRole('checkbox', { name: /^Mark Compare the interest/ }).tap();
    await expect(page.getByText(/^Task completed: /)).toBeVisible();
  });
});

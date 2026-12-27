import { expect, test, type Page } from '@playwright/test';
import { createDashboardSeed, openDashboard } from './dashboardSeed';
import { api, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V102 phase 4 (FR-102-16 to -21, AC-102-08, -10, -11): what to do, what is wrong and how far, then three folded topics. */
const topics = ['Progress', 'Habits and growth', 'Plan quality'];
const topic = (page: Page, name: string) => page.locator('.dash-topic h2 > button').filter({ hasText: name });

let seed: Seed;

test.beforeAll(async () => {
  seed = await createDashboardSeed();
  await api(seed.token, '/obstacles', 'POST', { title: 'No money for the deposit', obstacleType: 'MONEY', severity: 'CRITICAL', status: 'OPEN', relatedStepId: seed.stepId });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function open(page: Page, language: 'en' | 'km' = 'en') {
  await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
  await signIn(page, seed.email);
  await openDashboard(page);
  await expect(page.locator('.attention-line').first()).toBeVisible();
}

const height = (page: Page) => page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.querySelector('main')!.scrollHeight));

test('the first screen says what is wrong, and the page opens short (FR-102-16, AC-102-08)', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const line = page.getByRole('link', { name: /^1 open critical obstacle No money for the deposit/ });
  await expect(line).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.attention-line')).toHaveCount(3);
  await expect(page.getByText('All clear')).toHaveCount(0);
  for (const name of topics) await expect(topic(page, name)).toHaveAttribute('aria-expanded', 'false');
  const opening = await height(page);
  testInfo.annotations.push({ type: 'height', description: `${opening} px at 1280 x 800` });
  console.log(`height ${opening}`);
  expect(opening).toBeLessThanOrEqual(1600);
  await expectNoAccessibilityViolations(page);
});

test('an opened topic is still open next time, and with all three open no heading stands twice (AC-102-10, FR-102-21)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await topic(page, 'Habits and growth').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Energy budget')).toBeVisible();
  await page.reload();
  await settle(page);
  await expect(topic(page, 'Habits and growth')).toHaveAttribute('aria-expanded', 'true');
  await expect(topic(page, 'Progress')).toHaveAttribute('aria-expanded', 'false');
  await topic(page, 'Progress').click();
  await topic(page, 'Plan quality').click();
  await expect(page.getByRole('heading', { name: 'Everything to fix in the plan' })).toBeVisible();
  await settle(page);
  const headings = (await page.locator('main').getByRole('heading').allTextContents()).map((text) => text.trim());
  expect(headings.filter((text, index) => headings.indexOf(text) !== index)).toEqual([]);
  await expect(page.getByText('Progress trend')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
});

for (const interfaceStyle of ['MODERN', 'CLASSIC', 'LIQUID_GLASS']) {
  test(`${interfaceStyle}: light and dark, on a computer and in Khmer at 390 px (NFR-102-05, NFR-102-06)`, async ({ browser }) => {
    test.setTimeout(120_000);
    for (const themeMode of ['LIGHT', 'DARK']) {
      await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle, themeMode, reduceMotion: true });
      for (const [width, language] of [[1280, 'en'], [390, 'km']] as const) {
        const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: width < 600, isMobile: width < 600 });
        const page = await context.newPage();
        await open(page, language);
        const folded = page.locator('.dash-topic h2 > button[aria-expanded=false]');
        while (await folded.count() > 0) await folded.first().click();
        await settle(page);
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${interfaceStyle}-${themeMode}-${width}.png`, fullPage: true });
        await context.close();
      }
    }
  });
}

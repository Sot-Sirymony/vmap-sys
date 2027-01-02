import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V101 (BRD 101, WP2): the Daily Log opens at the next step and goes on by itself. */
let seed: Seed;

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  await api(seed.token, '/daily-log/time-zone', 'PUT', { timeZone: 'UTC' });
  await setClock(page, 'morning');
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

/**
 * Reflect opens by itself from 17:00 (D-101-4); only the hour counts. The clock stands behind the real one, never
 * ahead: with a clock ahead the sign-in looks expired. So the morning is today and the evening is yesterday's.
 */
async function setClock(page: Page, part: 'morning' | 'evening') {
  const time = new Date();
  if (part === 'morning') {
    time.setUTCHours(0, 0, 0, 0);
  } else {
    time.setUTCDate(time.getUTCDate() - 1);
    time.setUTCHours(17, 30, 0, 0);
  }
  await page.clock.setFixedTime(time);
}

const step = (page: Page, number: number) => page.getByRole('button', { name: new RegExp(`^${number}\\. `) });
const openSteps = (page: Page) => page.locator('.daily-step__toggle[aria-expanded="true"]').evaluateAll((all) => all.map((one) => Number(one.textContent![0])));
const blueButtons = (page: Page) => page.locator('main .MuiButton-contained.MuiButton-colorPrimary:visible').allTextContents();
const height = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

test('one step is open, and its button is in view (AC-101-08, FR-101-13)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
  await page.goto('/daily-log');
  await settle(page);
  expect(await openSteps(page)).toEqual([1]);
  expect(await blueButtons(page)).toEqual(['I have read it']);
  await expect(page.getByRole('button', { name: 'I have read it' })).toBeInViewport();
  // The chapter has no scroll box of its own.
  const boxes = await page.locator('.daily-step__body').evaluateAll((all) => all.flatMap((body) => [body, ...body.querySelectorAll('*')])
    .filter((one) => one.scrollHeight > one.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(one).overflowY)).length);
  expect(boxes).toBe(0);
  console.log(`measured: Daily Log at Read, ${await height(page)} px high at 1,280 px`);
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page);
  const button = await page.getByRole('button', { name: 'I have read it' }).boundingBox();
  const nav = await page.locator('nav.bottom-nav').boundingBox();
  expect(button!.y + button!.height, 'above the bottom menu').toBeLessThanOrEqual(nav!.y);
  console.log(`measured: Daily Log at Read, ${await height(page)} px high at 390 px`);
});

test('the whole day, without looking for the next step (AC-101-09, AC-101-10)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
  await page.goto('/daily-log');
  await settle(page);

  await page.locator('.daily-step__body .field-full button[aria-pressed]').nth(2).click();
  await page.getByRole('button', { name: 'I have read it' }).click();
  await expect(step(page, 2).locator('..')).toBeFocused();
  await expect(step(page, 2)).toBeInViewport();
  await expect(page.getByRole('textbox', { name: 'Reference' })).toHaveValue(/^Proverbs \d+:3$/);
  console.log(`measured: Daily Log at Capture, ${await height(page)} px high`);
  await page.getByRole('textbox', { name: 'In my own words' }).fill('Choose friends well');
  await page.getByRole('button', { name: 'Save verse' }).click();

  await expect(step(page, 3).locator('..')).toBeFocused();
  expect(await openSteps(page)).toEqual([3]);
  expect(await blueButtons(page)).toEqual(['Save action']);
  await page.getByRole('textbox', { name: 'One action for today from the verse' }).fill('Call my brother');
  await page.getByRole('button', { name: 'Save action' }).click();

  await expect(step(page, 3)).toHaveAttribute('aria-expanded', 'false');
  await expect(step(page, 4)).toContainText('Nothing to score: no top 3 today');
  await expect(step(page, 5)).toHaveAttribute('aria-expanded', 'false');
  console.log(`measured: Daily Log in the morning when all is done, ${await height(page)} px high`);

  await setClock(page, 'evening');
  await page.reload();
  await settle(page);
  expect(await openSteps(page)).toEqual([5]);
  await page.getByRole('button', { name: 'Partly' }).click();
  await page.getByRole('button', { name: 'Save reflection' }).click();
  await expect(page.getByText('This day is complete. Well done.')).toBeVisible();
  await expect(page.getByText('4 of 4 done · 1 day in a row')).toBeVisible();
  // FR-101-16: grey, as the line below the title; blue is for actions.
  const grey = await page.locator('.page-heading p').evaluate((line) => getComputedStyle(line).color);
  await expect(page.getByText('4 of 4 done · 1 day in a row')).toHaveCSS('color', grey);
});

for (const width of [360, 768, 1280]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`all steps open at ${width} px, ${colorScheme}: nothing scrolls sideways, no accessibility problem`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 800 });
      await signIn(page, seed.email);
      await page.evaluate((mode) => localStorage.setItem('mui-mode', mode), colorScheme);
      await page.goto('/daily-log');
      await settle(page);
      for (const number of [2, 3, 4, 5]) await step(page, number).click();
      expect(await openSteps(page)).toEqual([1, 2, 3, 4, 5]);
      expect(await blueButtons(page)).toEqual(['I have read it']);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
      await page.screenshot({ path: test.info().outputPath(`daily-${width}-${colorScheme}.png`), fullPage: true });
    });
  }
}

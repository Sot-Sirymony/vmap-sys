import { expect, test, type Page } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, type Seed,
} from './support';

/** V125 (BRD 125): the Management Report as an executive dashboard, on every screen, in every style and by keyboard. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  // Something urgent, so what needs attention has a row.
  await api(seed.token, '/obstacles', 'POST', { relatedStepId: seed.stepId, title: 'No permit', obstacleType: 'DECISION', severity: 'CRITICAL', status: 'OPEN' });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto(`/vision-map/report?dreamId=${seed.dreamId}`);
  await expect(page.getByRole('region', { name: 'Goal details' })).toBeVisible();
  await settle(page);
}

const top = async (page: Page, name: string) => (await page.getByRole('region', { name }).boundingBox())!.y;

test('the answer is on the first screen of a laptop and of a phone (AC-125-01)', async ({ page }) => {
  await signIn(page, seed.email);
  await open(page, 1440, 900);
  expect(await top(page, 'Executive summary')).toBeLessThanOrEqual(300);
  // One more line than the plain card: the seed's goal has no target date.
  expect(await top(page, 'Key metrics')).toBeLessThanOrEqual(460);
  await expect(page.getByRole('main').getByRole('button', { name: 'Prepare a report' }).first()).toBeInViewport();
  await open(page, 390, 844);
  expect(await top(page, 'Executive summary')).toBeLessThanOrEqual(460);
  // FR-125-34: what needs attention is read before the numbers.
  expect(await top(page, 'Needs attention')).toBeLessThan(await top(page, 'Key metrics'));
});

test('every width from 320 px fits, and phone controls are 44 px (AC-125-14)', async ({ page }) => {
  await signIn(page, seed.email);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await open(page, width, 844);
    await expectNoSidewaysScroll(page);
  }
  await open(page, 390, 844);
  expect(await smallControls(page)).toEqual([]);
});

test('Summary, Details and the health definitions work by keyboard', async ({ page }) => {
  await signIn(page, seed.email);
  await open(page, 1280, 800);
  await page.getByRole('tab', { name: 'Summary' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const details = page.getByRole('tab', { name: 'Details' });
  await expect(details).toHaveAttribute('aria-selected', 'true');
  await expect(details).toBeFocused();
  await expect(page).toHaveURL(/tab=details/);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  const definitions = page.getByRole('button', { name: 'Health definitions' });
  await definitions.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Health definitions' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(definitions).toBeFocused();
});

test('charts open in place and are remembered', async ({ page }) => {
  await signIn(page, seed.email);
  await open(page, 1280, 800);
  await page.getByRole('button', { name: 'Charts' }).click();
  await expect(page.getByRole('region', { name: 'Charts' })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Charts' })).toBeVisible();
});

for (const interfaceStyle of ['MODERN', 'CLASSIC', 'LIQUID_GLASS', 'LIQUID_GLASS_PREMIUM', 'TRACKER', 'ORBIT']) {
  test(`accessible in light and dark: ${interfaceStyle} (AC-125-16)`, async ({ page }) => {
    await signIn(page, seed.email);
    for (const themeMode of ['LIGHT', 'DARK']) {
      await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle, themeMode, reduceMotion: true });
      await open(page, 1280, 800);
      await expect(page.locator('html')).toHaveAttribute('data-theme', themeMode.toLowerCase());
      await expectNoAccessibilityViolations(page);
    }
    await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle: 'MODERN', themeMode: 'LIGHT' });
  });
}

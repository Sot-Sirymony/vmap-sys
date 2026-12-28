import { readFile } from 'node:fs/promises';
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

/** How many sheets of paper a PDF has. */
const sheets = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;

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

test('the review window saves nothing, prints on one sheet, and offers the report in progress (AC-125-06, -07)', async ({ page }) => {
  const reports = async () => (await api<{ totalElements: number }>(seed.token, '/reports/saved?includeArchived=true')).totalElements;
  const before = await reports();
  await signIn(page, seed.email);
  await open(page, 1280, 800);
  const prepare = page.getByRole('main').getByRole('button', { name: 'Prepare a report' }).first();
  await prepare.click();
  const review = page.getByRole('dialog', { name: 'Review before sharing' });
  await expect(review.getByRole('button', { name: 'Continue' })).toBeFocused();
  await expectNoAccessibilityViolations(page);
  expect(sheets(await page.pdf({ preferCSSPageSize: true }))).toBe(1);
  await page.keyboard.press('Escape');
  await expect(prepare).toBeFocused();
  expect(await reports()).toBe(before);

  await prepare.click();
  await review.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/reports\/\d+\?prepare=1/);
  expect(await reports()).toBe(before + 1);

  await open(page, 1280, 800);
  await prepare.click();
  await review.getByRole('button', { name: /^Continue the one from/ }).click();
  await expect(page).toHaveURL(/reports\/\d+\?prepare=1/);
  expect(await reports()).toBe(before + 1);
});

test('paper shows the report on white, without anything to press (AC-125-07)', async ({ page }) => {
  await signIn(page, seed.email);
  await open(page, 1280, 800);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('region', { name: 'Goal details' })).toBeVisible();
  for (const name of ['Prepare a report', 'Change', 'Charts', 'Health definitions']) {
    await expect(page.getByRole('main').getByRole('button', { name, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('a final report downloads as one web page that opens without a connection (AC-125-08)', async ({ page, context }) => {
  const saved = await api<{ id: number; code: string }>(seed.token, '/reports/saved', 'POST', { dreamId: seed.dreamId, name: 'Year <b>end</b>' });
  await api(seed.token, `/reports/saved/${saved.id}/finalize`, 'POST', {});
  await signIn(page, seed.email);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/vision-map/reports/${saved.id}?tab=sharing`);
  const download = page.waitForEvent('download');
  await page.getByRole('region', { name: 'Files' }).getByRole('button', { name: 'Export to HTML' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.html$/);
  await expect(page.getByText(/^HTML · English/)).toBeVisible();

  const asked: string[] = [];
  const html = await readFile(await file.path(), 'utf8');
  await context.setOffline(true);
  const reader = await context.newPage();
  reader.on('request', (request) => asked.push(request.url()));
  await reader.setContent(html);
  await expect(reader.getByRole('heading', { level: 1, name: 'Year <b>end</b>' })).toBeVisible();
  await expect(reader.getByRole('heading', { level: 2, name: /^The goal is/ })).toBeVisible();
  await expectNoSidewaysScroll(reader);
  await expectNoAccessibilityViolations(reader);
  await reader.setViewportSize({ width: 360, height: 740 });
  await expectNoSidewaysScroll(reader);
  expect(asked).toEqual([]);
  await context.setOffline(false);
});

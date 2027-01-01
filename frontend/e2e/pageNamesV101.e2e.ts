import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, settle, signIn, type Seed } from './support';

/** V101 (BRD 101, WP1): a name for every page, the skip link, and the focus after a change of page. */
const PAGES: ((seed: Seed) => string)[] = [
  () => '/', () => '/today', () => '/journal', () => '/assessment', () => '/strengths', () => '/my-situation', () => '/modules', () => '/plan',
  () => '/vision-areas', () => '/dreams', (seed) => `/dreams/${seed.dreamId}`, () => '/vision-map', () => '/vision-map/timeline',
  () => '/vision-map/report', () => '/goals', (seed) => `/goals/${seed.goalId}`, () => '/steps', () => '/steps/undated',
  () => '/tasks', () => '/obstacles', () => '/partners', () => '/helpers', (seed) => `/partners/${seed.partnerId}`,
  () => '/work-style', () => '/communication', () => '/reviews?type=WEEKLY', () => '/reviews/history', () => '/insights',
  () => '/daily-log', () => '/verses', () => '/import-export', () => '/settings/appearance', () => '/settings/account',
];

const START = 'Skip to the page';

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const focused = (page: Page) => page.evaluate(() => {
  const active = document.activeElement as HTMLElement | null;
  return { tag: active?.tagName ?? '', text: active?.textContent ?? '', inMain: Boolean(active?.closest('main')) };
});

test('each of the 33 pages has its own name, and no private one (AC-101-01, AC-101-03)', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
  const names: string[] = [];
  for (const route of PAGES) {
    await page.goto(route(seed));
    await settle(page);
    names.push(await page.title());
  }
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  expect(names).toHaveLength(33);
  for (const name of names) expect(name).toMatch(/Vision Map$/);
  expect(names).toContain('Own a home | Vision Map');
  expect(names).toContain('Save a deposit | Vision Map');
  expect(names.join(' ')).not.toMatch(/Mentor|E2E Tester|A fair day|A helpful friend/);
});

test('the keyboard reaches every page in at most 2 presses (BO-101-2, AC-101-04)', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
  for (const route of PAGES) {
    await page.goto(route(seed));
    await settle(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: START }), route(seed)).toBeFocused();
    const box = await page.getByRole('button', { name: START }).boundingBox();
    expect(box!.height, 'the skip link can be seen').toBeGreaterThanOrEqual(44);
    await page.keyboard.press('Enter');
    expect((await focused(page)).tag, route(seed)).toBe('MAIN');
    // A page may have nothing to press, such as Items with no date when every item has one.
    if (await page.locator('main').locator('a[href], button, input, select, textarea').count() === 0) continue;
    await page.keyboard.press('Tab');
    expect((await focused(page)).inMain, route(seed)).toBe(true);
  }
});

test('choosing Goals in the menu moves the focus to its heading (AC-101-05)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  await page.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: 'Goals' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Goals' })).toBeFocused();
  await settle(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Goals' })).toBeFocused();
  expect(await page.locator('h1').evaluate((h1) => getComputedStyle(h1).outlineStyle)).toBe('none');
  await page.keyboard.press('Tab');
  await expect(page.locator('main button').first()).toBeFocused();
});

test('typing and filtering never move the focus (AC-101-06)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  const search = page.locator('main input[type="text"], main input[type="search"], main input:not([type])').first();
  await search.click();
  await page.keyboard.type('deposit', { delay: 30 });
  await settle(page);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('deposit');
});

test('going back returns to the same place on the page (FR-101-07)', async ({ page }) => {
  for (let index = 0; index < 25; index += 1) {
    await api(seed.token, '/goals', 'POST', {
      dreamId: seed.dreamId, title: `Goal number ${index}`, priority: 'LOW', status: 'NOT_STARTED', moonshot: false, scheduleMode: 'BOTTOM_UP',
    });
  }
  await page.setViewportSize({ width: 1280, height: 600 });
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  // Over the title: the table has a place of its own, and over it the wheel moves the table.
  await page.getByRole('heading', { level: 1, name: 'Goals' }).hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await page.waitForTimeout(300);
  const place = await page.evaluate(() => window.scrollY);
  // The table scrolls by itself, and returns to its own place.
  const table = page.locator('.MuiTableContainer-root');
  await table.evaluate((element) => { element.scrollTop = 120; });
  await page.waitForTimeout(100);
  await page.evaluate(() => (document.querySelector('nav a[href="/today"]') as HTMLElement).click());
  await page.waitForURL('**/today');
  await settle(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await settle(page);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - place)).toBeLessThanOrEqual(2);
  await expect.poll(() => table.evaluate((element) => element.scrollTop)).toBe(120);
});

test('the names are Khmer in Khmer, before sign-in too (AC-101-02, FR-101-03)', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveTitle('Sign in | Vision Map');
  await page.goto('/shared/no-such-link');
  await expect(page).toHaveTitle('Shared plan | Vision Map');
  await page.addInitScript(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
  await page.goto('/login');
  await expect(page).toHaveTitle('ចូល | Vision Map');
  await signIn(page, seed.email);
  await page.goto('/goals');
  await expect(page).toHaveTitle('គោលដៅ | Vision Map');
});

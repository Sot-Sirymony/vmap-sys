import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, settle, signIn, type Seed } from './support';

/**
 * V100 phase 2 (AC-100-01 to AC-100-05): section 2.1 of the BRD again. A page
 * whose file cannot be loaded never turns the app white, and a new release
 * reaches an open tab without losing text and without reloading in a circle.
 */
let seed: Seed;

test.use({ viewport: { width: 1280, height: 800 } });

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const menu = (page: Page) => page.getByRole('navigation', { name: 'Sidebar' });
const problem = (page: Page) => page.getByRole('heading', { name: 'This page could not be opened' });

/** Changes the page as the menu does, also for pages whose group is folded. */
async function goInside(page: Page, path: string) {
  await page.evaluate((to) => {
    window.history.pushState({ key: to, idx: 1 }, '', to);
    window.dispatchEvent(new PopStateEvent('popstate', { state: { key: to } }));
  }, path);
}

/** The page's files are gone, as after a release: the host answers with index.html. */
async function removeFile(page: Page, name: string) {
  await page.route(new RegExp(`/assets/${name}-[^/]+\\.js`), (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' }));
}

/** Marks the open document, so a reload can be told from a change of page. */
async function mark(page: Page) {
  await page.evaluate(() => { (window as unknown as { marked?: boolean }).marked = true; });
}
const stillMarked = (page: Page) => page.evaluate(() => (window as unknown as { marked?: boolean }).marked === true);

test('offline: a message and the menu, Back works, and the page opens by itself (AC-100-01 to AC-100-03)', async ({ page, context }) => {
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  await context.setOffline(true);
  await menu(page).getByRole('link', { name: 'Steps', exact: true }).click();
  await expect(problem(page)).toBeFocused();
  await expect(page.getByText('You are offline. This page opens when the connection is back.')).toBeVisible();
  await expect(menu(page)).toBeVisible();
  await expectNoAccessibilityViolations(page);

  await page.goBack();
  await expect(page.getByText('Save a deposit').first()).toBeVisible();
  await menu(page).getByRole('link', { name: 'Steps', exact: true }).click();
  await expect(problem(page)).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText('Compare loans').first()).toBeVisible({ timeout: 15_000 });
  await expect(problem(page)).toHaveCount(0);
});

test('offline: no page of the menu is ever blank (BO-100-1)', async ({ page, context }) => {
  await signIn(page, seed.email);
  await page.goto('/settings/account');
  await settle(page);
  await context.setOffline(true);
  const paths = ['/', '/today', '/daily-log', '/verses', '/profile-assessment', '/chain-plans', '/passion-check', '/setbacks', '/criticism-log',
    '/character-log', '/relationship-log', '/build-my-plan', '/journal', '/assessment', '/strengths', '/my-situation', '/modules', '/plan', '/vision-areas', '/dreams',
    '/vision-map', '/vision-map/timeline', '/vision-map/report', '/vision-map/reports', '/goals', '/steps', '/tasks', '/who-can-help', '/partners',
    '/work-style', '/obstacles', '/helpers', '/communication', '/reviews', '/reviews/history', '/streamline', '/insights', '/issue-reports',
    '/import-export', '/settings/appearance', '/settings/security', '/dream-coach', '/connect/claude'];
  // Phase 3 (FR-100-16) fetches these files in advance, so the page itself may open, with its own error; the rest cannot.
  const fetchedAhead = new Set(['/', '/today', '/tasks', '/vision-map']);
  for (const path of paths) {
    await goInside(page, path);
    await expect(fetchedAhead.has(path) ? page.locator('main h1').first() : problem(page), path).toBeVisible();
    await expect(menu(page), path).toBeVisible();
  }
});

test('a page whose file is gone after a release opens in the new version (AC-100-04)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  await removeFile(page, 'StepsPage');
  await mark(page);
  // The reload brings the new version, whose files are there.
  page.on('request', (request) => {
    if (request.isNavigationRequest()) void page.unrouteAll({ behavior: 'ignoreErrors' });
  });
  await menu(page).getByRole('link', { name: 'Steps', exact: true }).click();
  await expect(page.getByText('Compare loans').first()).toBeVisible({ timeout: 15_000 });
  expect(await stillMarked(page)).toBe(false);
  expect(new URL(page.url()).pathname).toBe('/steps');
});

test('a file that stays missing: one reload, then the message (FR-100-11)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  await removeFile(page, 'StepsPage');
  let loads = 0;
  page.on('request', (request) => {
    if (request.isNavigationRequest()) loads += 1;
  });
  await menu(page).getByRole('link', { name: 'Steps', exact: true }).click();
  await expect(page.getByText('Its file could not be loaded. Your saved work is safe.')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(3000);
  expect(loads).toBe(1);
  await expect(menu(page)).toBeVisible();
});

test('a newer version: a form keeps its text and only offers Update; without one the next page loads it (AC-100-05)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  await page.route('**/version.json', (route) => route.fulfill({ json: { version: '99.0.0', build: 'next' } }));
  await mark(page);
  await page.getByRole('button', { name: 'Create goal' }).first().click();
  const title = page.getByRole('dialog').getByRole('textbox').first();
  await title.fill('Half a goal');
  // The tab is used again after a while.
  await page.evaluate(() => {
    const now = Date.now();
    Date.now = () => now + 10 * 60_000;
    window.dispatchEvent(new Event('focus'));
  });
  await expect(page.getByText('A new version is ready')).toBeVisible();
  await expect(title).toHaveValue('Half a goal');
  expect(await stillMarked(page)).toBe(true);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await menu(page).getByRole('link', { name: 'Steps', exact: true }).click();
  await expect(page.getByText('Compare loans').first()).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => stillMarked(page)).toBe(false);
  // The site still names another build: no second reload at the next change of page.
  await mark(page);
  await menu(page).getByRole('link', { name: 'Goals', exact: true }).click();
  await expect(page.getByText('Save a deposit').first()).toBeVisible();
  expect(await stillMarked(page)).toBe(true);
});

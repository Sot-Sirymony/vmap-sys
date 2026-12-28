import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, settle, signIn, type Seed } from './support';

/**
 * V100 phase 3 (AC-100-06 to AC-100-08, FR-100-12 to FR-100-17): what is
 * downloaded, and that Khmer never starts in English. The size limit itself is
 * checked by scripts/check-sign-in-size.mjs in CI.
 */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const KHMER = /\/assets\/km-[^/]+\.js/;
const LATIN_WORD = /[A-Za-z]{3,}/;

function filesOf(page: Page) {
  const names: string[] = [];
  page.on('request', (request) => names.push(new URL(request.url()).pathname));
  return names;
}

const chooseKhmer = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('vms.language')) localStorage.setItem('vms.language', 'km');
});

/** Everything a person can read now, without the help that only shows after 15 seconds. */
const visibleText = (page: Page) => page.evaluate(() => (document.querySelector('.start-help') ? '' : document.body.innerText));

test('in English the sign-in page loads no Khmer texts, no charts and no menu', async ({ page }) => {
  const files = filesOf(page);
  await page.goto('/login');
  await settle(page);
  expect(files.filter((name) => /\/(km|charts|AppLayout|DashboardPage)-/.test(name))).toEqual([]);
});

test('in Khmer the first words are Khmer, also when its texts arrive late (AC-100-07)', async ({ page }) => {
  await chooseKhmer(page);
  await page.route(KHMER, async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 2500); });
    await route.continue();
  });
  await page.goto('/login', { waitUntil: 'commit' });
  const seen = new Set<string>();
  const until = Date.now() + 2000;
  while (Date.now() < until) {
    seen.add(await visibleText(page));
    await page.waitForTimeout(50);
  }
  expect([...seen].filter((text) => LATIN_WORD.test(text))).toEqual([]);
  await expect(page.locator('.start-sign')).toBeVisible();
  await expect(page.locator('.auth-subtitle')).toHaveText(/[\u1780-\u17FF]/);
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('km');
});

test('without the Khmer texts it opens in English, says so, and Try again brings Khmer (FR-100-14)', async ({ page }) => {
  await chooseKhmer(page);
  await page.route(KHMER, (route) => route.abort());
  await page.goto('/login');
  await expect(page.locator('.auth-subtitle')).toHaveText('Sign in to continue');
  const again = page.getByRole('button', { name: 'ព្យាយាមម្តងទៀត' });
  await expect(again).toBeVisible();
  await page.unroute(KHMER);
  await again.click();
  await expect(page.locator('.auth-subtitle')).toHaveText(/[\u1780-\u17FF]/, { timeout: 15_000 });
});

test('changing the language to Khmer and back changes the page (AC-100-08)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/goals');
  await settle(page);
  const heading = page.getByRole('heading', { level: 1 }).first();
  const english = await heading.innerText();
  for (const [choice, text] of [['ខ្មែរ', /[\u1780-\u17FF]/], ['English', english]] as const) {
    await page.goto('/settings/account');
    await settle(page);
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: choice, exact: true }).click()]);
    await page.goto('/goals');
    await expect(heading).toHaveText(text);
  }
});

test('opened by its address: the menu shows while the session is still renewed (FR-100-17)', async ({ page }) => {
  await signIn(page, seed.email);
  await settle(page);
  await page.route('**/auth/refresh', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 3000); });
    await route.continue();
  });
  await page.goto('/tasks', { waitUntil: 'commit' });
  await expect(page.getByRole('navigation', { name: 'Sidebar' })).toBeVisible({ timeout: 2500 });
  await expect(page.locator('header').getByText('Tasks')).toBeVisible();
  await expect(page.getByText('Call the bank').first()).toBeVisible({ timeout: 15_000 });
});

test('Today, Tasks and Vision Map are fetched in advance, unless the device saves data (FR-100-16)', async ({ page }) => {
  // The browser records only the first 250 files unless asked for more, and the app now loads more than that.
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000));
  await signIn(page, seed.email);
  await page.goto('/partners');
  await settle(page);
  const wanted = ['TodayPage', 'TasksBoardPage', 'DreamDetailPage'];
  const fetched = () => page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name));
  await expect.poll(async () => {
    const names = await fetched();
    return wanted.filter((name) => names.some((address) => address.includes(`/${name}-`)));
  }, { timeout: 20_000 }).toEqual(wanted);

  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
  await page.reload();
  await settle(page);
  await page.waitForTimeout(5000);
  expect((await fetched()).filter((address) => wanted.some((name) => address.includes(`/${name}-`)))).toEqual([]);
});

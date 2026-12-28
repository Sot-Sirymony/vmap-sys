import { expect, test } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, type Seed } from './support';

/**
 * V130 (FR-130-19, FR-130-21): how much the daily pages may ask for. A limit is raised only with the product
 * owner's approval, written in BRD V130. Measured on the small seeded plan: app files are counted before
 * compression, data is what the server answered to the page's reads.
 */
const LIMITS = {
  '/today': { requests: 20, dataKB: 12, appKB: 370 },
  '/vision-map': { requests: 16, dataKB: 7, appKB: 620 },
  '/tasks': { requests: 20, dataKB: 7, appKB: 435 },
};

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

for (const [path, limit] of Object.entries(LIMITS)) {
  test(`${path} stays within its limits`, async ({ browser }) => {
    // A new context each time: nothing is cached from another page.
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto('/login');
    await page.locator('input[type=email]').first().fill(seed.email);
    await page.locator('input[type=password]').first().fill('Steady-Harbor-Lamp-42');
    await page.keyboard.press('Enter');
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
    await page.waitForLoadState('networkidle');

    const reads: Promise<number>[] = [];
    const files: Promise<number>[] = [];
    page.on('response', (response) => {
      const { pathname } = new URL(response.url());
      const size = () => response.body().then((body) => body.length, () => 0);
      if (pathname.startsWith('/api/') && response.request().method() === 'GET') reads.push(size());
      if (pathname.startsWith('/assets/') && /\.(js|css)$/.test(pathname)) files.push(size());
    });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    const kilobytes = async (sizes: Promise<number>[]) => Math.round((await Promise.all(sizes)).reduce((a, b) => a + b, 0) / 1024);
    const found = { requests: reads.length, dataKB: await kilobytes(reads), appKB: await kilobytes(files) };
    console.log(path, JSON.stringify(found));
    await context.close();

    expect(found.requests, 'requests').toBeLessThanOrEqual(limit.requests);
    expect(found.dataKB, 'data KB').toBeLessThanOrEqual(limit.dataKB);
    expect(found.appKB, 'app files KB').toBeLessThanOrEqual(limit.appKB);
  });
}

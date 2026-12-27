import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V126.1: the sidebar shrinks to icons, never away, and the account remembers it. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Sidebar' });
const saved = (page: Page) => page.waitForResponse((response) => response.url().includes('/nav/visibility') && response.ok());

async function contentLeft(page: Page) {
  return (await page.locator('main').boundingBox())!.x;
}

test('shrinks the sidebar to icons, keeps it so after a reload and on another browser, and expands it again', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, seed.email);
  await settle(page);
  await expect(sidebar(page)).toBeVisible();
  expect(await contentLeft(page)).toBeGreaterThan(200);

  let save = saved(page);
  await page.getByRole('button', { name: 'Collapse to icons' }).click();
  await save;
  await expect(sidebar(page)).toBeVisible();
  await expect.poll(() => contentLeft(page)).toBe(64);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);

  await page.reload();
  await settle(page);
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await expect.poll(() => contentLeft(page)).toBe(64);

  // A browser with no copy of its own learns it from the sign-in answer.
  const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const second = await other.newPage();
  await signIn(second, seed.email);
  await settle(second);
  await expect(second.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await expect.poll(() => contentLeft(second)).toBe(64);
  await other.close();

  // With the keyboard: [ brings it back.
  save = saved(page);
  await page.keyboard.press('[');
  await save;
  await expect(sidebar(page)).toBeVisible();
  await page.reload();
  await settle(page);
  await expect(sidebar(page)).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('opens the drawer as always and saves nothing (FR-126-18)', async ({ page }) => {
    let saves = 0;
    page.on('request', (request) => {
      if (request.url().includes('/nav/visibility')) saves += 1;
    });
    await signIn(page, seed.email);
    await settle(page);
    await page.getByRole('button', { name: 'More navigation' }).click();
    await expect(sidebar(page)).toBeVisible();
    expect(saves).toBe(0);
  });
});

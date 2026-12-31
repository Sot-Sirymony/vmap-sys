import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V143 (AC-143-01 to -03 and -05 to -08): the filter buttons above the lists. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/vision-areas', 'POST', { name: 'Family', priority: 'LOW', status: 'ACTIVE' });
  await api(seed.token, '/vision-areas', 'POST', { name: 'Travel', priority: 'LOW', status: 'PAUSED' });
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const strip = (page: Page) => page.getByRole('group', { name: 'Quick filters' });
const tag = (page: Page, name: string) => strip(page).getByRole('button', { name, exact: true });
const names = (page: Page) => page.locator('main .area-dot-label');

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('two filters are on together, follow the filter panel and stay in the address (AC-143-02, -03, -08)', async ({ page }) => {
    await page.goto('/vision-areas');
    await settle(page);
    await expect(strip(page).locator('.summary-tag')).toHaveText(['Vision areas 3', 'Without dreams 2', 'Active 2']);
    // Side by side, 10px apart, each as wide as its words.
    const boxes = await Promise.all((await strip(page).locator('.summary-tag').all()).map((one) => one.boundingBox()));
    expect(new Set(boxes.map((box) => box!.y)).size).toBe(1);
    expect(Math.round(boxes[1]!.x - boxes[0]!.x - boxes[0]!.width)).toBe(10);
    await tag(page, 'Without dreams 2').click();
    await expect(names(page)).toHaveText(['Family', 'Travel']);
    await tag(page, 'Active 2').click();
    await expect(names(page)).toHaveText(['Family']);
    await page.reload();
    await expect(tag(page, 'Without dreams 2')).toHaveAttribute('aria-pressed', 'true');
    await expect(tag(page, 'Active 2')).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(page.getByRole('checkbox', { name: 'Without dreams' })).toBeChecked();
    await page.keyboard.press('Escape');
    await tag(page, 'Without dreams 2').click();
    await tag(page, 'Active 2').click();
    await expect(names(page)).toHaveCount(3);
    await expect(page).toHaveURL(/\/vision-areas$/);
    await page.goto('/vision-areas?empty=true');
    await expect(tag(page, 'Without dreams 2')).toHaveAttribute('aria-pressed', 'true');
  });

  test('the keyboard reaches each button, shows a ring and presses it (AC-143-05)', async ({ page }) => {
    await page.goto('/vision-areas');
    await settle(page);
    const first = tag(page, 'Without dreams 2');
    // Tab, so that the browser knows the keyboard is used.
    for (let press = 0; press < 60 && !(await first.evaluate((element) => element === document.activeElement)); press += 1) await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    expect(await first.evaluate((element) => { const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element); return [outlineStyle, outlineWidth, outlineOffset]; }))
      .toEqual(['solid', '3px', '3px']);
    await page.keyboard.press('Space');
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Tab');
    await expect(tag(page, 'Active 2')).toBeFocused();
  });

  test('they are readable in light and dark, at rest and selected (AC-143-01, -07)', async ({ page }) => {
    await page.goto('/vision-areas?empty=true');
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await settle(page);
      expect((await tag(page, 'Without dreams 2').boundingBox())!.height).toBeGreaterThanOrEqual(41);
      await expectNoAccessibilityViolations(page);
    }
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  for (const path of ['/vision-areas', '/tasks']) {
    test(`the buttons of ${path} stand on one line that scrolls, 44px high (AC-143-06)`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      const all = strip(page).locator('.summary-tag');
      await expect(all.first()).toBeVisible();
      const boxes = await Promise.all((await all.all()).map(async (one) => (await one.boundingBox())!));
      expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBe(1);
      for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(44);
      // The last one can be brought wholly into view.
      await all.last().scrollIntoViewIfNeeded();
      const last = (await all.last().boundingBox())!;
      expect(last.x + last.width).toBeLessThanOrEqual(360);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
    });
  }
});

test('in Khmer at 320px nothing is cut and the page does not scroll sideways (AC-143-07)', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/vision-areas?empty=true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  await settle(page);
  const all = page.locator('.summary-tag');
  await expect(all).toHaveCount(3);
  for (const one of await all.all()) expect(await one.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await expectNoSidewaysScroll(page);
});

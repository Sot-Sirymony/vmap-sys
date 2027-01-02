import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V141 (AC-141-01 to -06, -08 and -10), V142 (AC-142-01 to -05): a title on Dreams and on Vision Areas opens its window on the same page. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const { visionAreaId } = await api<{ visionAreaId: number }>(seed.token, `/dreams/${seed.dreamId}`);
  // Enough rows for the page to scroll.
  for (let number = 1; number <= 18; number += 1) {
    await api(seed.token, '/dreams', 'POST', {
      visionAreaId, title: `Dream number ${String(number).padStart(2, '0')}`, whyImportant: 'It matters', successDefinition: 'It is done', dreamType: 'LONG_TERM',
      priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
    });
  }
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const title = (page: Page, name: string) => page.locator('main').getByRole('link', { name, exact: true });

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a dream is changed from its title, and the list stays as it was (AC-141-01, -04, -05)', async ({ page }) => {
    await page.goto('/dreams?priority=HIGH');
    await settle(page);
    await page.getByRole('columnheader', { name: 'Dream', exact: true }).getByRole('button').click();
    const address = page.url();
    await title(page, 'Dream number 09').scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(300);
    const scrolled = await page.evaluate(() => window.scrollY);
    expect(scrolled).toBeGreaterThan(0);

    await title(page, 'Dream number 09').click();
    const dialog = page.getByRole('dialog', { name: 'Dream', exact: true });
    await expect(dialog.locator('h1')).toHaveText('Dream number 09');
    await expect(dialog.getByRole('link', { name: 'Open the map' })).toHaveAttribute('href', /^\/dreams\/\d+$/);
    expect(new URL(page.url()).pathname).toBe('/dreams');
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(title(page, 'Dream number 09')).toBeFocused();
    expect(page.url()).toBe(address);

    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: /^Edit Title/ }).click();
    await dialog.getByRole('textbox', { name: 'Title' }).fill('Dream number 09 changed');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(title(page, 'Dream number 09 changed')).toBeFocused();
    expect(page.url()).toBe(address);
    expect(Math.abs(await page.evaluate(() => window.scrollY) - scrolled)).toBeLessThanOrEqual(2);
  });

  test('Ctrl+click opens the map in a new tab (AC-141-10)', async ({ page, context }) => {
    await page.goto('/dreams');
    const opened = context.waitForEvent('page');
    await title(page, 'Own a home').click({ modifiers: ['ControlOrMeta'] });
    await expect(await opened).toHaveURL(new RegExp(`/dreams/${seed.dreamId}$`));
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('on the board a press opens the window and a drag moves the card (AC-141-03, -08)', async ({ page }) => {
    await page.goto('/vision-areas');
    await page.getByRole('button', { name: 'Board' }).click();
    await title(page, 'Career').click();
    const dialog = page.getByRole('dialog', { name: 'Vision Area', exact: true });
    await expect(dialog.getByRole('link', { name: 'View dreams' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await title(page, 'Career').dragTo(page.locator('[data-column=PAUSED]'));
    await expect(page.locator('[data-column=PAUSED]')).toContainText('Career');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/vision-areas$/);

    await page.goto('/dreams');
    await page.getByRole('button', { name: 'Board' }).click();
    await title(page, 'Own a home').dragTo(page.locator('[data-column=PAUSED]'));
    await expect(page.locator('[data-column=PAUSED]')).toContainText('Own a home');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await title(page, 'Own a home').click();
    await expect(page.getByRole('dialog', { name: 'Dream', exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/dreams\?open=/);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  for (const [path, name, window] of [['/dreams', 'Own a home', 'Dream'], ['/vision-areas', 'Career', 'Vision Area']] as const) {
    test(`a tap on a title of ${path} opens the window (AC-141-03)`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      expect((await title(page, name).boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await title(page, name).tap();
      await expect(page.getByRole('dialog', { name: window, exact: true })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${path}\\?open=`));
      await expect(page.locator('.record-drawer h1')).toHaveText(name);
      await settle(page);
      expect((await page.locator('.record-drawer').boundingBox())!.width).toBe(360);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
    });
  }
});

test('an area leads to its dream and back, in light and dark (AC-142-02, -04)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/vision-areas');
  await title(page, 'Career').click();
  const drawer = page.locator('.record-drawer');
  await drawer.getByRole('textbox', { name: 'Vision Statement' }).fill('Work that helps people');
  await drawer.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await drawer.getByRole('link', { name: 'Own a home' }).click();
    await expect(drawer.locator('h1')).toHaveText('Own a home');
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await drawer.getByRole('button', { name: /^Back to VA-/ }).click();
    await expect(drawer.locator('h1')).toHaveText('Career');
  }
  await page.reload();
  await expect(drawer.getByRole('textbox', { name: 'Vision Statement' })).toHaveValue('Work that helps people');
});

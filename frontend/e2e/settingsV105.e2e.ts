import { expect, test } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** BRD 105 WP3: the settings pages show their topics, one open at a time (AC-105-10 to AC-105-16). */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

for (const [width, height] of [[1366, 768], [390, 844]]) {
  test(`every topic and its present choice show without scrolling (AC-105-10, ${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signIn(page, seed.email);
    for (const [path, count] of [['/settings/appearance', 6], ['/settings/account', 8]] as const) {
      await page.goto(path);
      await settle(page);
      const topics = page.locator('.settings-topic');
      await expect(topics).toHaveCount(count);
      const last = (await topics.last().boundingBox())!;
      expect(last.y + last.height, `${path}: the last topic is in view`).toBeLessThanOrEqual(height);
      expect(await page.evaluate(() => document.documentElement.scrollHeight), `${path}: not a long page`).toBeLessThanOrEqual(1200);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
    }
  });
}

for (const language of ['en', 'km']) {
  for (const width of [360, 1366]) {
    test(`each topic fits and passes the checks (${language}, ${width} px)`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.addInitScript((chosen) => { localStorage.setItem('vms.language', chosen); localStorage.setItem('vms.languagePending', '1'); }, language);
      await page.setViewportSize({ width, height: 800 });
      await signIn(page, seed.email);
      const paths = [
        ...['reading', 'theme', 'colours', 'font', 'style', 'menu'].map((id) => `/settings/appearance#${id}`),
        ...['language', 'reminders', 'time', 'role', 'assistant', 'signin', 'data', 'delete'].map((id) => `/settings/account#${id}`),
      ];
      for (const path of paths) {
        await page.goto(path);
        await settle(page);
        await expect(page.locator('main section section').first(), path).toBeVisible();
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
      }
    });
  }
}

test('one press changes Text size, and a phone keeps the preview in view (AC-105-11, AC-105-12)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/settings/appearance');
  await page.getByRole('button', { name: 'Large', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-fontsize', 'large');
  // The preview has a Medium priority chip too, so this names the Text size button.
  await page.locator('.MuiToggleButton-root', { hasText: 'Medium' }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings/appearance');
  await page.getByRole('link', { name: /^Colours/ }).click();
  await page.getByRole('button', { name: 'Show all' }).first().click();
  await page.mouse.wheel(0, 500);
  await expect(page.getByRole('group', { name: 'Preview' })).toBeInViewport();
  await page.goBack();
  await expect(page.locator('.settings-topic')).toHaveCount(6);
});

test('Search leads to the topic (AC-105-14)', async ({ page }) => {
  await signIn(page, seed.email);
  await settle(page);
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Command palette search' }).fill('dark mode');
  await page.getByRole('option', { name: /Theme and mode/ }).click();
  await expect(page).toHaveURL(/\/settings\/appearance#theme$/);
  await expect(page.getByRole('region', { name: 'Theme and mode' })).toBeVisible();
});

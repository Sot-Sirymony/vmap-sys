import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls } from './support';

/**
 * V119: AI settings, Security access, Interface text and Module content for an admin, on a phone and on a computer.
 * Making an admin needs the database, so it runs only when PGPASSWORD is set.
 */
const psql = (sql: string) => execFileSync('psql', ['-h', 'localhost', '-U', 'postgres', '-d', 'vision_mapping', '-tAqc', sql]).toString().trim();
const PAGES = ['/settings/ai', '/settings/ai?tab=reports', '/settings/security-access', '/settings/interface-text?lang=km', '/settings/module-content'];

async function open(page: Page, path: string) {
  await page.goto(path);
  await settle(page);
  await expect(page.locator('main h1'), path).toBeVisible();
}

async function admin(page: Page) {
  const account = await createSeedAccount();
  psql(`update app_users set role = 'ADMIN' where email = '${account.email}'`);
  await signIn(page, account.email);
  await page.goto('/settings/ai');
  await settle(page);
  const later = page.getByRole('button', { name: /^Skip for now/ });
  if (await later.isVisible()) await later.click();
  return account;
}

test.beforeEach(() => {
  test.skip(!process.env.PGPASSWORD, 'Needs PGPASSWORD for the local database to create an admin.');
  test.setTimeout(150_000);
});

test('AC-119-18: no page in scope moves sideways, and every control can be pressed on a phone, in both languages', async ({ page }) => {
  const account = await admin(page);
  try {
    for (const [language, width, dark] of [['en', 360, false], ['km', 390, true], ['km', 1280, false]] as const) {
      await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
      for (const path of PAGES) {
        await open(page, path);
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
        if (width < 600) expect(await smallControls(page), `${language} ${path}`).toEqual([]);
        await page.screenshot({ path: `test-results/v119/${language}-${width}${path.replaceAll(/[/?=]/g, '-')}.png` });
      }
    }
  } finally {
    await deleteSeedAccount(account);
  }
});

test('AC-119-01, 02, 16, 17, 21: the state of AI is seen at once; the menu and Back ask; the order is a draft', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const account = await admin(page);
  try {
    // AC-119-16: the state and the main switch are seen without scrolling.
    const main = page.getByRole('switch', { name: 'Turn on AI features' });
    const place = await main.evaluate((element) => element.getBoundingClientRect().bottom);
    expect(place).toBeLessThan(600);
    await expect(page.getByText(/^AI is (on|off)\./)).toBeInViewport();

    // Typing brings the bar; Back and a link ask, and Stay keeps the typing.
    await open(page, '/settings/interface-text');
    await open(page, '/settings/ai');
    const limit = page.getByRole('spinbutton', { name: 'AI requests per person per day' });
    const before = await limit.inputValue();
    await limit.fill('77');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeInViewport();
    const question = page.getByRole('dialog', { name: 'The AI settings are not saved.' });
    await page.getByRole('link', { name: 'Tasks', exact: true }).first().click();
    await expect(question).toBeVisible();
    await question.getByRole('button', { name: 'Stay on this page' }).click();
    await expect(question).toBeHidden();
    await expect(limit).toHaveValue('77');
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(limit).toHaveValue(before);

    // Reports have their own address, and Back returns to the settings.
    await page.getByRole('tab', { name: 'Reports' }).click();
    await expect(page).toHaveURL(/tab=reports/);
    await page.goBack();
    await expect(page.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true');

    // AC-119-02: opened inside the app, Back asks too. Stay keeps the typing, Leave goes back.
    await page.getByRole('link', { name: 'Tasks', exact: true }).first().click();
    await settle(page);
    await page.keyboard.press('Control+k');
    await page.keyboard.type('AI settings');
    await page.getByRole('option', { name: /AI settings/ }).first().click();
    await settle(page);
    await limit.fill('77');
    await page.goBack();
    await expect(question).toBeVisible();
    await expect(page).toHaveURL(/settings\/ai/);
    await question.getByRole('button', { name: 'Stay on this page' }).click();
    await expect(question).toBeHidden();
    await expect(limit).toHaveValue('77');
    await page.goBack();
    await question.getByRole('button', { name: 'Leave without saving' }).click();
    await expect(page).toHaveURL(/\/tasks/);

    // The order of the modules is a draft until Save order.
    await open(page, '/settings/module-content');
    const first = page.locator('[data-row-id]').first();
    const title = await first.locator('button[id^="module-"]').first().innerText();
    await first.getByRole('button', { name: /down$/ }).click();
    await expect(page.locator('[data-row-id]').first()).not.toContainText(title.replace(/^1\. /, ''));
    await expect(page.getByRole('region', { name: 'Order changed, not saved' })).toBeVisible();
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(page.locator('[data-row-id]').first()).toContainText(title.replace(/^1\. /, ''));
  } finally {
    await deleteSeedAccount(account);
  }
});

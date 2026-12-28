import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed } from './support';

/** V118 (staying informed) in a real browser and against the real server: a save whose answer is lost, VMS away, and the reminder card. */
const AWAY = 'VMS cannot be reached. Changes are not saved until it is back.';

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

/** The server gets the request and saves, but its answer never comes back. */
async function loseFirstAnswer(page: Page, path: string) {
  const keys: (string | undefined)[] = [];
  await page.route(`**/api/**${path}`, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    keys.push(route.request().headers()['idempotency-key']);
    if (keys.length > 1) return route.fallback();
    await route.fetch();
    return route.abort('connectionreset');
  });
  return keys;
}

type Page50<T> = { content: T[] };
const tasksCalled = async (title: string) => (await api<Page50<{ title: string }>>(seed.token, '/tasks?page=0&size=200')).content
  .filter((task) => task.title === title).length;

test('a task whose answer was lost is saved once, and a changed title is told (AC-118-01, AC-118-05)', async ({ page }) => {
  const keys = await loseFirstAnswer(page, '/tasks');
  await signIn(page, seed.email);
  await page.goto('/tasks?new=true');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/^Title/).fill('Ask for the papers');
  await dialog.getByRole('combobox', { name: /^Step/ }).click();
  await page.getByRole('option', { name: /Compare loans/ }).first().click();
  await dialog.getByLabel(/^Due Date/).fill(today);
  const save = dialog.locator('button[type=submit]').first();
  await save.click();
  await expect(dialog.getByText(/VMS could not be reached/)).toBeVisible();
  await dialog.getByLabel(/^Title/).fill('Ask for the papers today');
  await save.click();
  await expect(page.getByText(/^This was already saved at \d\d:\d\d\. Your later changes are not in it\.$/)).toBeVisible();
  expect(new Set(keys).size).toBe(1);
  expect(await tasksCalled('Ask for the papers')).toBe(1);
  expect(await tasksCalled('Ask for the papers today')).toBe(0);
  await page.getByRole('button', { name: 'Open it' }).click();
  await expect(page).toHaveURL(/\/tasks\/\d+/);
});

test('VMS away: words of VMS, one line at the top, and it is said when it is back (AC-118-08, AC-118-14)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  let away = true;
  await page.route('**/api/**', (route) => (away ? route.abort('connectionrefused') : route.fallback()));
  await page.locator('a[href="/goals"], a[href="/tasks"]').first().click();
  await expect(page.getByText(AWAY)).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Failed to fetch');
  away = false;
  await expect(page.getByText('You are connected again.')).toBeVisible({ timeout: 25_000 });
  await expect(page.getByText('You are connected again.')).toHaveCount(0, { timeout: 10_000 });
});

for (const { width, language } of [{ width: 360, language: 'en' }, { width: 390, language: 'km' }] as const) {
  test(`the reminder card at ${width}px in ${language}: 44 px rows, and every switch confirms (AC-118-18, AC-118-25)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await api(seed.token, '/account/reminders', 'PUT', { enabled: true });
    await signIn(page, seed.email);
    if (language === 'km') await page.evaluate(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
    await page.goto('/settings/account#reminders');
    await settle(page);
    const card = page.locator('#reminders, .MuiCard-root', { has: page.locator('input[type=checkbox]') }).last();
    await expect(card.locator('input[type=checkbox]').first()).toBeAttached();
    if (language === 'km') await expect(card).toContainText('សារពេលព្រឹក');
    const low = await card.locator('label.MuiFormControlLabel-root').evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height).filter((height) => height < 43.5));
    expect(low).toEqual([]);
    expect(await smallControls(page)).toEqual([]);
    await expectNoSidewaysScroll(page);
    const last = card.locator('input[type=checkbox]').nth(3);
    const before = await last.isChecked();
    await last.click();
    await expect(card.locator('[data-testid=save-state][data-status=saved]')).toBeVisible();
    expect(await last.isChecked()).toBe(!before);
    await expectNoAccessibilityViolations(page);
  });
}

test('the old address of the report reminder opens the reports (AC-118-20)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/reports');
  await expect(page).toHaveURL(/\/vision-map\/reports$/);
});

import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed } from './support';

/**
 * BRD 102.2: the Orbit theme. Choosing and leaving it (AC-1 to AC-4), Today's
 * banner and cards (AC-5, AC-6), the phone in both languages (AC-7), High
 * contrast (AC-8), and no change for anyone who never chose it (AC-9).
 */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: 'Wait for the valuation', owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today,
    status: 'WAITING', progressPercent: 0,
  });
  // A step with no date gives Today one reminder to show.
  await api(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Meet the broker', owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'LOW', status: 'NOT_STARTED',
  });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const styleOf = (page: Page) => page.evaluate(() => document.documentElement.dataset.style);
const primaryOf = (page: Page) => page.evaluate(() => document.documentElement.style.getPropertyValue('--primary'));
const saved = () => api<{ themePreset: string; interfaceStyle: string }>(seed.token, '/preferences/appearance');

/** Each test after the first sets the theme itself, so it can run alone. */
const useOrbit = (extra: object = {}) => api(seed.token, '/preferences/appearance', 'PUT',
  { themePreset: 'ORBIT', interfaceStyle: 'ORBIT', themeMode: 'LIGHT', highContrast: false, ...extra });

async function openThemes(page: Page) {
  await page.goto('/settings/appearance#theme');
  await settle(page);
}

test('chooses, keeps and leaves Orbit', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  // AC-9: nothing of Orbit before it is chosen. BRD 131 (D-131-2) gives Modern the banner too.
  expect(await styleOf(page)).toBe('modern');
  await expect(page.getByTestId('today-hero')).toHaveCount(1);

  await openThemes(page);
  const orbit = page.getByRole('button', { name: /Orbit/ });
  await orbit.click();
  await expect(orbit).toHaveAttribute('aria-pressed', 'true');
  expect(await styleOf(page)).toBe('orbit');
  expect(await primaryOf(page)).toBe('#2754F7');
  await expect.poll(async () => (await saved()).interfaceStyle).toBe('ORBIT');
  expect((await saved()).themePreset).toBe('ORBIT');

  // AC-2: still Orbit with nothing kept in the browser.
  await page.evaluate(() => localStorage.clear());
  await signIn(page, seed.email);
  await expect.poll(() => styleOf(page)).toBe('orbit');

  // AC-3: another theme takes it off, and Undo brings it back.
  await openThemes(page);
  await page.getByRole('button', { name: /Ocean/ }).click();
  expect(await styleOf(page)).toBe('modern');
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await styleOf(page)).toBe('orbit');

  // AC-4: dark keeps the style; the theme then reads Custom.
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  expect(await styleOf(page)).toBe('orbit');
  await expect(page.getByRole('button', { name: /Orbit/ })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect.poll(async () => (await saved()).themePreset).toBe('ORBIT');
});

test('heads Today with the banner, reminders and Daily Log beside the day', async ({ page }) => {
  await useOrbit();
  await signIn(page, seed.email);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/today');
  await settle(page);
  const hero = page.getByTestId('today-hero');
  await expect(hero.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await expect(page.locator('h1')).toHaveCount(1);

  // BRD 131 replaces FR-102.2-16: Daily Log, then reminders, in the practice column beside Your day.
  const notices = await page.getByTestId('today-notices').boundingBox();
  const log = await page.getByTestId('daily-log-today').boundingBox();
  const work = await page.getByRole('region', { name: 'Your day' }).boundingBox();
  expect(log!.x).toBeGreaterThan(work!.x + work!.width);
  expect(notices!.y).toBeGreaterThan(log!.y + log!.height);
  await expectNoAccessibilityViolations(page);
  await page.screenshot({ path: 'test-results/orbit-desktop.png', fullPage: true });

  // AC-5: finishing the waiting task moves one from waiting to done today.
  const count = (label: string) => hero.getByRole('button', { name: new RegExp(`^\\d+ ${label}$`) });
  await expect(count('waiting')).toHaveText(/^1/);
  await expect(count('done today')).toHaveText(/^0/);
  const waiting = await api<{ content?: { id: number; title: string }[] } | { id: number; title: string }[]>(seed.token, '/tasks?size=50');
  const task = (Array.isArray(waiting) ? waiting : waiting.content!).find((row) => row.title === 'Wait for the valuation')!;
  await api(seed.token, `/tasks/${task.id}/status`, 'PATCH', { status: 'COMPLETED' });
  await page.reload();
  await settle(page);
  await expect(count('waiting')).toHaveText(/^0/);
  await expect(count('done today')).toHaveText(/^1/);

  // AC-6, as BRD 131 has it: with the reminders hidden, Daily Log stays at the top of the practice column.
  const hide = page.getByTestId('today-notices').getByRole('button', { name: /Hide for today|Not now/ });
  while (await hide.count()) await hide.first().click();
  await expect(page.getByTestId('today-notices')).toHaveCount(0);
  await expect(page.getByTestId('daily-log-today')).toBeVisible();
});

for (const language of ['en', 'km']) {
  test(`fits a phone in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
    await useOrbit();
    await signIn(page, seed.email);
    await page.goto('/today');
    await settle(page);
    await expect(page.getByTestId('today-hero')).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(await smallControls(page)).toEqual([]);
    await expectNoAccessibilityViolations(page);
    await page.screenshot({ path: `test-results/orbit-phone-${language}.png`, fullPage: true });
  });
}

test('keeps contrast in dark and drops the waves in High contrast', async ({ page }) => {
  await useOrbit({ themeMode: 'DARK' });
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  await expectNoAccessibilityViolations(page);
  await page.screenshot({ path: 'test-results/orbit-dark.png', fullPage: true });

  await useOrbit({ highContrast: true });
  await page.evaluate(() => localStorage.clear());
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  await expect.poll(() => page.getByTestId('today-hero').evaluate((element) => getComputedStyle(element).backgroundImage)).toBe('none');
  await expectNoAccessibilityViolations(page);
});

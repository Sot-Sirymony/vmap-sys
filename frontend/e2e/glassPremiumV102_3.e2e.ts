import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed } from './support';

/**
 * BRD 102.3: the Liquid Glass — Premium theme. Choosing it (AC-1), Solid kept on
 * the account (AC-2), reduced transparency (AC-3), leaving and Undo (AC-4), the
 * phone in both languages (AC-5) and no change for others (AC-6).
 */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: 'Wait for the valuation', owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today,
    status: 'WAITING', progressPercent: 0,
  });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const styleOf = (page: Page) => page.evaluate(() => document.documentElement.dataset.style);
const saved = () => api<{ themePreset: string; interfaceStyle: string; solidSurfaces: boolean }>(seed.token, '/preferences/appearance');
const usePremium = (extra: object = {}) => api(seed.token, '/preferences/appearance', 'PUT',
  { themePreset: 'LIQUID_GLASS_PREMIUM', interfaceStyle: 'LIQUID_GLASS_PREMIUM', themeMode: 'LIGHT', highContrast: false, solidSurfaces: false, ...extra });
const backdrop = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundImage);

test('chooses it, keeps Solid on the account, and leaves it', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  expect(await styleOf(page)).toBe('modern');
  expect(await backdrop(page)).toBe('none');

  await page.goto('/settings/appearance#theme');
  await settle(page);
  const card = page.getByRole('button', { name: /Liquid Glass — Premium/ });
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  expect(await styleOf(page)).toBe('premium');
  expect(await backdrop(page)).toContain('gradient');
  await expect.poll(async () => (await saved()).interfaceStyle).toBe('LIQUID_GLASS_PREMIUM');

  await page.goto('/settings/appearance#style');
  await settle(page);
  await page.getByRole('button', { name: 'Solid', exact: true }).click();
  expect(await backdrop(page)).toBe('none');
  await expect.poll(async () => (await saved()).solidSurfaces).toBe(true);

  await page.evaluate(() => localStorage.clear());
  await signIn(page, seed.email);
  await expect.poll(() => styleOf(page)).toBe('premium');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.transparency)).toBe('solid');

  await page.goto('/settings/appearance#theme');
  await settle(page);
  await page.getByRole('button', { name: /Ocean/ }).click();
  expect(await styleOf(page)).toBe('modern');
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await styleOf(page)).toBe('premium');
});

for (const mode of ['LIGHT', 'DARK']) {
  test(`is readable on a computer in ${mode}`, async ({ page }) => {
    await usePremium({ themeMode: mode });
    await page.setViewportSize({ width: 1280, height: 900 });
    await signIn(page, seed.email);
    for (const [path, name] of [['/today', 'today'], ['/tasks', 'tasks'], ['/', 'dashboard'], ['/settings/appearance#style', 'appearance']]) {
      await page.goto(path);
      await settle(page);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
      await page.screenshot({ path: `test-results/premium-${name}-${mode}.png` });
    }
  });
}

for (const language of ['en', 'km']) {
  test(`fits a phone in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
    await usePremium();
    await signIn(page, seed.email);
    for (const path of ['/today', '/tasks']) {
      await page.goto(path);
      await settle(page);
      await expectNoSidewaysScroll(page);
      // The Tasks page's "Due this week" filter is 24px high in Khmer in every style, Modern included: not this theme's.
      expect((await smallControls(page)).filter((control) => !control.includes('ដល់កំណត់សប្តាហ៍នេះ'))).toEqual([]);
      await expectNoAccessibilityViolations(page);
      await page.screenshot({ path: `test-results/premium-phone-${language}${path.replace('/', '-')}.png` });
    }
  });
}

test('turns solid when the system asks for less transparency, and says why', async ({ page }) => {
  await usePremium();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  await signIn(page, seed.email);
  await page.goto('/settings/appearance#style');
  await settle(page);
  expect(await backdrop(page)).toBe('none');
  await expect(page.getByText(/panels stay solid/).first()).toBeVisible();
});

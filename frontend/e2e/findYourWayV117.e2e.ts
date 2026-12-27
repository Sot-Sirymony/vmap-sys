import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, settle, signIn, type Seed } from './support';

/** V117 (BRD 117): the Dashboard link, the menu and its numbers, Search, the top bar and the shortcuts. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/today-preferences', 'PUT', { hiddenBlocks: [], startOnToday: true });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const box = (page: Page) => page.getByRole('combobox', { name: 'Command palette search' });
const menu = (page: Page) => page.getByRole('navigation', { name: 'Sidebar' });

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Today opens first after signing in; Dashboard opens at the first press, also after a reload (AC-117-01, AC-117-02)', async ({ page }) => {
    await signIn(page, seed.email);
    await expect(page).toHaveURL(/\/today$/);
    await page.goto('/tasks');
    await settle(page);
    await menu(page).getByRole('link', { name: 'Dashboard' }).click();
    await settle(page);
    expect(new URL(page.url()).pathname).toBe('/');
    // A reload renews the token; it is still the same sign-in.
    await page.reload();
    await settle(page);
    expect(new URL(page.url()).pathname).toBe('/');
    await page.goto('/goals');
    await settle(page);
    await page.keyboard.press('g');
    await page.keyboard.press('d');
    await settle(page);
    expect(new URL(page.url()).pathname).toBe('/');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the menu closes when Search opens from it, and nothing covers the page found (AC-117-03)', async ({ page }) => {
    await signIn(page, seed.email);
    await page.goto('/tasks');
    await settle(page);
    await page.getByRole('button', { name: 'More navigation' }).click();
    await menu(page).getByRole('button', { name: /^Search/ }).click();
    await expect(box(page)).toBeFocused();
    await expect(menu(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(box(page)).toHaveCount(0);
    await expect(menu(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More navigation' })).toBeFocused();

    await page.getByRole('button', { name: 'More navigation' }).click();
    await menu(page).getByRole('button', { name: /^Search/ }).click();
    await box(page).fill('obst');
    await page.getByRole('option', { name: 'Obstacles', exact: true }).click();
    await expect(page).toHaveURL(/\/obstacles$/);
    await expect(page.locator('.MuiBackdrop-root')).toHaveCount(0);
    await expect(menu(page)).toHaveCount(0);
  });
});

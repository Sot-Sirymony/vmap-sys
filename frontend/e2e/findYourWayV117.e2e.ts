import { expect, test, type Page } from '@playwright/test';
import { animationsDone, api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/** V117 (BRD 117): the Dashboard link, the menu and its numbers, Search, the top bar and the shortcuts. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/today-preferences', 'PUT', { hiddenBlocks: [], startOnToday: true });
  // AC-117-11: one obstacle on a blocked task.
  const task = await api<{ id: number }>(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: 'Sign the contract', owner: 'E2E Tester', priority: 'HIGH', dueDate: today,
    status: 'BLOCKED', blockerReason: 'No answer yet', progressPercent: 0,
  });
  await api(seed.token, '/obstacles', 'POST', { relatedTaskId: task.id, title: 'No answer', obstacleType: 'PARTNER', severity: 'HIGH', status: 'OPEN' });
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

  test('a folded group shows what waits in it (AC-117-11)', async ({ page }) => {
    await signIn(page, seed.email);
    await page.goto('/tasks');
    await settle(page);
    await expect(menu(page).getByRole('button', { name: /^Get unstuck, folded, \d+ blocking$/ })).toBeVisible();
    await expect(menu(page).getByRole('link', { name: /^Obstacles/ })).toBeVisible();
    await expect(menu(page).getByRole('link', { name: 'Who can help' })).toHaveCount(0);
    await expectNoAccessibilityViolations(page);
  });

  test('Search finds a page by another word, and says when nothing fits (AC-117-05, AC-117-08)', async ({ page }) => {
    await signIn(page, seed.email);
    await page.goto('/tasks');
    await settle(page);
    await page.goto('/goals');
    await settle(page);
    // AC-117-15: the narrow menu has no Search of its own on the page; the top bar does.
    await page.getByRole('button', { name: 'Collapse to icons' }).click();
    await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
    await expect(page.getByRole('group', { name: 'Last opened' })).toBeVisible();
    await box(page).fill('calendar');
    await expect(page.getByRole('option', { name: /Timeline.*calendar/ })).toBeVisible();
    await box(page).fill('zzqx');
    await expect(page.getByText('Nothing found for "zzqx".')).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.getByRole('option', { name: /^Show all pages/ }).click();
    await expect(page.getByRole('option', { name: 'Obstacles', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
  });

  test('Customise sidebar opens without scrolling, and moves a pin (AC-117-13)', async ({ page }) => {
    await api(seed.token, '/nav/preferences', 'PUT', { hiddenGroups: [], hiddenLinks: [], pinned: ['/goals', '/journal'], signalsOff: [] });
    await signIn(page, seed.email);
    await page.goto('/tasks');
    await settle(page);
    await menu(page).getByRole('button', { name: /Customise/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Customise sidebar' });
    await animationsDone(page);
    expect(await dialog.locator('.MuiDialogContent-root').evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1);
    await dialog.getByRole('button', { name: /^Pinned/ }).click();
    await dialog.getByRole('button', { name: 'Move Journal up' }).click();
    await expect(dialog.getByText('Saved', { exact: true })).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await dialog.getByRole('button', { name: /^Groups and links/ }).click();
    await dialog.getByRole('button', { name: 'Links of Get unstuck' }).click();
    await expect(dialog.getByRole('switch', { name: 'Requests' })).toBeChecked();
    await expectNoAccessibilityViolations(page);
    await dialog.getByRole('button', { name: 'Done' }).click();
    await page.reload();
    await settle(page);
    await expect(menu(page).getByRole('link').first()).toHaveAccessibleName('Journal');
  });

  test('in Khmer the top bar has no English word (AC-117-04)', async ({ page }) => {
    await signIn(page, seed.email);
    await page.evaluate(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
    await page.goto('/goals');
    await settle(page);
    const words = await page.getByRole('banner').evaluate((bar) => [(bar as HTMLElement).innerText,
      ...[...bar.querySelectorAll('[aria-label]')].map((element) => element.getAttribute('aria-label') ?? '')].join(' '));
    expect(words).toMatch(/[\u1780-\u17ff]/);
    expect(words).not.toMatch(/[A-Za-z]{2,}/);
    await page.evaluate(() => { localStorage.setItem('vms.language', 'en'); localStorage.setItem('vms.languagePending', '1'); });
    await page.reload();
    await settle(page);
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

  test('one press opens Search on any page; the buttons of the top bar are 44 px (AC-117-14, NFR-117-06)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await signIn(page, seed.email);
    for (const path of ['/tasks', '/reviews/history', '/settings/appearance']) {
      await page.goto(path);
      await settle(page);
      for (const button of await page.getByRole('banner').getByRole('button').all()) {
        const size = (await button.boundingBox())!;
        expect(Math.min(size.width, size.height), `${path}: ${await button.getAttribute('aria-label')}`).toBeGreaterThanOrEqual(43.5);
      }
      await expectNoSidewaysScroll(page);
      await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
      await expect(box(page)).toBeFocused();
      await page.keyboard.press('Escape');
    }
  });

  for (const style of ['MODERN', 'CLASSIC']) {
    test(`the assistant's button lies beside the title and the three buttons of the top bar (${style})`, async ({ page }) => {
      await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle: style });
      await page.setViewportSize({ width: 360, height: 740 });
      // AI is off in a test account; the button shows only when it is on.
      // The shared answer would come before this one.
      await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
      await page.route('**/ai/status', async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...(await response.json()), available: true, reason: 'OK', consentGiven: true } });
      });
      await signIn(page, seed.email);
      await page.goto('/reviews?type=MONTHLY');
      await settle(page);
      const assistant = (await page.locator('.dream-coach-fab').first().boundingBox())!;
      const bar = page.getByRole('banner');
      for (const part of [...await bar.getByRole('button').all(), bar.getByText('Monthly Review')]) {
        const at = (await part.boundingBox())!;
        expect(at.x + at.width <= assistant.x + 0.5 || at.x >= assistant.x + assistant.width - 0.5, await part.innerText()).toBe(true);
      }
      await expectNoSidewaysScroll(page);
    });
  }
});

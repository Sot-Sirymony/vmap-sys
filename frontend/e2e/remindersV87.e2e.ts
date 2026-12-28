import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V87 (NFR-87-08): the page behind a reminder's link and the reminder card, on a small phone and a computer.
 * A link's token is only ever in an email, so here the server's answers about one link are stand-ins; the real
 * links are tested in the backend (ReminderLinkV87FlowTests). The card talks to the real server.
 */
const SIZES = [{ width: 320, height: 640 }, { width: 360, height: 740 }, { width: 1280, height: 800 }];
const TOKEN = 'e2e-reminder-link-token-0123456789-abcdefghi';

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

/** The server's part of one Done link: ready, done after one press, undone after Undo. */
async function answerLink(page: Page, language: 'en' | 'km' = 'en') {
  const calls: string[] = [];
  const base = { action: 'DONE', title: 'Call the bank', reason: null, openPath: '/tasks', pastStepDate: false, canUndo: false, language };
  await page.route('**/public/reminder-links/**', async (route) => {
    const request = route.request();
    calls.push(request.method());
    const state = request.method() === 'GET' ? 'READY' : request.url().endsWith('/undo') ? 'UNDONE' : 'DONE';
    await route.fulfill({ json: { ...base, state, canUndo: state === 'DONE' } });
  });
  return calls;
}

async function smallControls(page: Page, root: string) {
  return page.locator(root).evaluate((area) => [...area.querySelectorAll<HTMLElement>('button, a[href], [role=combobox], input[type=email]')]
    .map((element) => ({ box: element.getBoundingClientRect(), name: element.getAttribute('aria-label') ?? element.textContent }))
    .filter(({ box }) => box.height > 0 && box.height < 43.5)
    .map(({ box, name }) => `${Math.round(box.width)}x${Math.round(box.height)} ${name}`));
}

for (const viewport of SIZES) {
  test.describe(`reminders at ${viewport.width}px`, () => {
    test.use({ viewport });

    test('a Done link: open, press once, undo, without signing in (AC-87-05, AC-87-06)', async ({ page }) => {
      const calls = await answerLink(page);
      await page.goto(`/reminder#${TOKEN}`);
      const main = page.locator('main');
      await expect(main.getByText('Call the bank')).toBeVisible();
      expect(calls.filter((method) => method !== 'GET')).toEqual([]);
      expect(await smallControls(page, 'main')).toEqual([]);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);

      // From the keyboard: the first control after the language switch (V114) is the one to press.
      await main.locator('button:not(.language-switch button)').first().focus();
      await page.keyboard.press('Enter');
      await expect(main.getByText('Done: Call the bank')).toBeVisible();
      expect(calls.filter((method) => method === 'POST')).toHaveLength(1);
      expect(await smallControls(page, 'main')).toEqual([]);
      await expectNoAccessibilityViolations(page);
      await main.getByRole('button', { name: 'Undo' }).click();
      await expect(main.getByText('Done: Call the bank')).toHaveCount(0);
    });

    test('the page speaks the language of the reminder (FR-87-01)', async ({ page }) => {
      await answerLink(page, 'km');
      await page.goto(`/reminder#${TOKEN}`);
      await expect(page.locator('main').getByText('Call the bank')).toBeVisible();
      await expect(page.locator('main').locator('button:not(.language-switch button)').first()).toHaveText(/[\u1780-\u17FF]/);
      await expectNoSidewaysScroll(page);
    });

    test('the reminder card: groups, example, 44 px controls (FR-87-30, FR-87-31)', async ({ page }) => {
      await api(seed.token, '/account/reminders', 'PUT', { enabled: true, timeZone: 'UTC' });
      await signIn(page, seed.email);
      await page.goto('/settings/account#reminders');
      await settle(page);
      const card = page.locator('.MuiCard-root', { has: page.getByRole('button', { name: 'See an example' }) }).last();
      await expect(card.getByRole('heading', { name: 'Morning message' })).toBeVisible();
      await expect(card.getByRole('heading', { name: 'Evening message' })).toBeVisible();
      await expect(card.getByText('Where', { exact: true })).toBeVisible();
      await expectNoSidewaysScroll(page);
      if (viewport.width < 600) {
        await card.evaluate((element) => element.setAttribute('data-e2e', 'card'));
        expect(await smallControls(page, '[data-e2e=card]')).toEqual([]);
      }
      await card.getByRole('button', { name: 'See an example' }).click();
      const dialog = page.getByRole('dialog', { name: "Tomorrow's morning message" });
      await expect(dialog.getByText(/Call the bank/).first()).toBeVisible();
      if (viewport.width < 600) expect(await smallControls(page, '[role=dialog]')).toEqual([]);
      await expectNoAccessibilityViolations(page);
      await expectNoSidewaysScroll(page);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
    });
  });
}

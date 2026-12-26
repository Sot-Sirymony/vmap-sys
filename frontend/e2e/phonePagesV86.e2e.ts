import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed } from './support';

/**
 * V86 (AC-86-01 to AC-86-06): Today, Tasks, Steps, Goals, Obstacles and Build my plan on a phone
 * at 320, 360 and 390 px wide: every control at least 44 px, the work on the first screen,
 * short cards and Focus rows, nothing covered and no sideways scroll.
 */
const WIDTHS = [320, 360, 390];
/** A nine-word title, as in the BRD's checks. */
const NINE_WORDS = 'Practise five sample papers before the exam next week';
const LIST_PAGES = ['/tasks', '/steps', '/goals', '/obstacles'];
const FIRST_SCREEN = 610;

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const task = await api<{ id: number }>(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: NINE_WORDS, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
  });
  await api(seed.token, `/daily-plan/${today}/focus`, 'PUT', { items: [{ kind: 'TASK', id: task.id }] });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

/** The assistant button sits in the header, so it covers nothing in the page (FR-86-19). */
async function expectAssistantInHeader(page: Page) {
  const fab = page.locator('.dream-coach-fab');
  if (await fab.count() === 0) return;
  const box = await fab.first().boundingBox();
  expect(box!.y + box!.height, 'assistant button bottom').toBeLessThanOrEqual(65);
}

for (const width of WIDTHS) {
  test.describe(`phone pages at ${width}px`, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });

    test.beforeEach(async ({ page }) => {
      await signIn(page, seed.email);
    });

    for (const path of LIST_PAGES) {
      test(`${path}: 44 px controls, the first card on the first screen, short cards (AC-86-01 to AC-86-04)`, async ({ page }) => {
        await page.goto(path);
        await settle(page);
        const first = page.locator('.table-card').first();
        await expect(first).toBeVisible();
        expect(await smallControls(page)).toEqual([]);
        if (width === 360) {
          const box = await first.boundingBox();
          expect(box!.y, 'first card top').toBeLessThan(FIRST_SCREEN);
        }
        if (path === '/tasks' && width === 360) {
          const card = await page.locator('.table-card', { hasText: NINE_WORDS }).boundingBox();
          // AC-86-03 asked 140 px. Since then the card gained the eye beside the title (V102.1) and 44 px buttons
          // for date and priority (FR-103-24), so the title takes three lines and the card about 187 px.
          expect(card!.height, 'card with a nine-word title').toBeLessThanOrEqual(190);
        }
        await expectAssistantInHeader(page);
        await expectNoSidewaysScroll(page);
      });
    }

    test('Today: Focus first, short rows, reminders folded (AC-86-05)', async ({ page }) => {
      await page.goto('/today');
      await settle(page);
      const row = page.locator('#today-focus li', { hasText: NINE_WORDS });
      await expect(row).toBeVisible();
      expect(await smallControls(page)).toEqual([]);
      if (width === 360) {
        const box = await row.boundingBox();
        expect(box!.y, 'first Focus item top').toBeLessThan(FIRST_SCREEN);
        expect(box!.height, 'Focus row with a nine-word title').toBeLessThanOrEqual(140);
      }
      // The row's buttons are in its sheet, not under it (FR-86-15).
      await expect(row.getByRole('button', { name: 'Get help' })).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    });

    test('Build my plan: 44 px stage dots and controls, the breadcrumb folded (AC-86-06)', async ({ page }) => {
      await page.goto(`/dreams/${seed.dreamId}/build`);
      await settle(page);
      await expect(page.getByRole('navigation', { name: 'Stages' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'All dreams' })).toBeVisible();
      expect(await smallControls(page)).toEqual([]);
      await expectAssistantInHeader(page);
      await expectNoSidewaysScroll(page);
    });
  });
}

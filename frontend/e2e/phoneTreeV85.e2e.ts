import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V85 (AC-85-01 to AC-85-05, AC-85-09, AC-85-10): the Vision Map tree on a phone at 320, 360
 * and 390 px wide: readable titles, short task rows, every control at least 44 px,
 * the tree on the first screen, small pinned parts and a record drawer whose
 * parts never draw over each other.
 */
const WIDTHS = [320, 360, 390];
const LONG_TASK = 'Watch module 1 and 2 of the course and take notes';

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: LONG_TASK, owner: 'E2E Tester', priority: 'HIGH', dueDate: today, status: 'IN_PROGRESS', progressPercent: 40,
  });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

for (const width of WIDTHS) {
  test.describe(`the tree at ${width}px`, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });

    test.beforeEach(async ({ page }) => {
      await signIn(page, seed.email);
      await page.goto(`/dreams/${seed.dreamId}`);
      await settle(page);
      await expect(page.locator('.map-tree')).toBeVisible();
    });

    test('titles are readable and task rows short (AC-85-01, AC-85-02)', async ({ page }) => {
      const row = page.locator('.map-node--task', { hasText: LONG_TASK }).locator('.map-row').first();
      const rowBox = await row.boundingBox();
      const titleBox = await row.locator('.map-title').first().boundingBox();
      expect(rowBox && titleBox).toBeTruthy();
      expect(titleBox!.width / rowBox!.width, 'title share of the row').toBeGreaterThanOrEqual(0.5);
      if (width === 360) expect(rowBox!.height, 'task row height').toBeLessThanOrEqual(120);
      await expectNoSidewaysScroll(page);
    });

    test('every control in the tree is at least 44 x 44 px (AC-85-04)', async ({ page }) => {
      const small = await page.locator('.map-tree-area').evaluate((area) => [...area.querySelectorAll<HTMLElement>(
        'button, a[href], input:not([type=hidden]), [role=button], [role=combobox], [role=checkbox]',
      )].filter((element) => {
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0 || getComputedStyle(element).visibility === 'hidden') return false;
        // A tick box or radio input inside a 44 px control is measured by its control.
        if (element.matches('input[type=checkbox], input[type=radio]')) return false;
        return box.height < 43.5 || box.width < 43.5;
      }).map((element) => `${Math.round(element.getBoundingClientRect().width)}x${Math.round(element.getBoundingClientRect().height)} ${element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 30)}`));
      expect(small).toEqual([]);
    });

    test('the first goal is on the first screen and the pinned parts are small (AC-85-03, AC-85-09)', async ({ page }) => {
      const goal = await page.locator('.map-node--goal .map-row').first().boundingBox();
      expect(goal!.y, 'first goal row top').toBeLessThan(740);
      const pinned = await page.evaluate(() => {
        const isPinned = (element: Element) => ['sticky', 'fixed'].includes(getComputedStyle(element).position);
        return [...document.querySelectorAll<HTMLElement>('body *')]
          .filter((element) => isPinned(element) && !element.closest('[role=dialog], .MuiPopover-root, .MuiSnackbar-root'))
          // Only the outermost pinned parts count.
          .filter((element) => { let up = element.parentElement; while (up) { if (isPinned(up)) return false; up = up.parentElement; } return true; })
          .reduce((sum, element) => {
            const box = element.getBoundingClientRect();
            return sum + Math.max(0, Math.min(window.innerHeight, box.bottom) - Math.max(0, box.top));
          }, 0);
      });
      expect(pinned / 740, 'share of the screen that stays pinned').toBeLessThanOrEqual(0.4);
    });

    test('status changes in two taps, and the record drawer parts do not overlap (AC-85-05, AC-85-10)', async ({ page }) => {
      await page.getByRole('button', { name: /^Status of Call the bank/ }).tap();
      await page.getByRole('dialog').getByRole('button', { name: /^In Progress/ }).tap();
      await expect(page.getByRole('button', { name: /^Status of Call the bank: In Progress/ })).toBeVisible();

      await page.getByRole('button', { name: 'Call the bank', exact: true }).tap();
      const drawer = page.locator('.record-detail--drawer');
      await expect(drawer).toBeVisible();
      await settle(page);
      const overlaps = await drawer.evaluate((root) => {
        const parts = [...root.querySelectorAll<HTMLElement>('.record-columns > *')];
        const boxes = parts.map((part) => part.getBoundingClientRect());
        return boxes.some((box, at) => boxes.slice(at + 1).some((other) => box.top < other.bottom - 1 && other.top < box.bottom - 1));
      });
      expect(overlaps, 'record drawer parts drawn over each other').toBe(false);
    });
  });
}

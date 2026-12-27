import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V122: the Vision Map tree in columns. The dream card and nine rows on a
 * laptop, one column for each kind of value, a tick that completes a task, and
 * the priority and the date changed in the row (AC-122-01 to 05, 09, 10, 12).
 */
let seed: Seed;
const TASKS = ['Ask for the room', 'Read the course notes', 'Book half a day for reading', 'Write to the mentor', 'Show the first draft', 'Print the reading list',
  'Return the books', 'Plan the next chapter'];

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await Promise.all(TASKS.map((title) => api(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
  })));
});
test.afterAll(async () => deleteSeedAccount(seed));

async function openTree(page: Page) {
  await signIn(page, seed.email);
  await page.goto(`/dreams/${seed.dreamId}`);
  await page.getByRole('treeitem').filter({ hasText: TASKS[7] }).last().waitFor();
  await settle(page);
}

const row = (page: Page, title: string) => page.locator('.map-row').filter({ has: page.locator('.map-title', { hasText: title }) });

test('shows nine whole rows on a laptop, with each kind of value in one column (AC-122-01, AC-122-02)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openTree(page);
  const measures = await page.evaluate(() => {
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
    const lefts = (selector: string) => [...new Set(all(selector).map((element) => Math.round(element.getBoundingClientRect().left)))].length;
    return {
      firstGoal: all('.map-node--goal')[0].getBoundingClientRect().top,
      wholeRows: all('.map-row').filter((element) => element.getBoundingClientRect().bottom <= window.innerHeight).length,
      tallestTask: Math.max(...all('.map-node--task > .map-row').map((element) => element.offsetHeight)),
      columns: ['.map-goals .map-cell--priority', '.map-goals .map-cell--date', '.map-goals .map-status', '.map-goals .map-rail'].map(lefts),
      smallControls: all('.map-tree-area button, .map-tree-area a').filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && (box.height < 23.5 || box.width < 23.5);
      }).map((element) => element.textContent || element.getAttribute('aria-label')),
    };
  });
  expect(measures.firstGoal).toBeLessThanOrEqual(420);
  expect(measures.wholeRows).toBeGreaterThanOrEqual(9);
  expect(measures.tallestTask).toBeLessThanOrEqual(54);
  expect(measures.columns).toEqual([1, 1, 1, 1]);
  expect(measures.smallControls).toEqual([]);
  await expectNoAccessibilityViolations(page);
});

test('ticks a task done, undoes it, and takes a tick away (AC-122-03, AC-122-04)', async ({ page }) => {
  await openTree(page);
  const task = row(page, TASKS[0]);
  const box = task.getByRole('checkbox');
  await box.click();
  await expect(task.getByRole('combobox')).toHaveText(/Completed/);
  await expect(task.getByRole('spinbutton')).toHaveValue('100');
  await expect(box).toBeFocused();
  await page.getByRole('button', { name: 'Undo' }).first().click();
  await expect(box).not.toBeChecked();
  await expect(task.getByRole('spinbutton')).toHaveValue('0');

  await box.click();
  await expect(task.getByText('Saved', { exact: true })).toBeVisible();
  await expect(box).toBeChecked();
  await box.click();
  await expect(task.getByRole('combobox')).toHaveText(/Not started/);
  await expect(task.getByRole('spinbutton')).toHaveValue('0');
});

test('changes a priority and a date in the row, and keeps them (AC-122-05)', async ({ page }) => {
  await openTree(page);
  const task = row(page, TASKS[1]);
  await task.getByRole('button', { name: /^Priority/ }).click();
  await page.getByRole('menuitem', { name: 'Critical' }).click();
  await expect(task.getByRole('button', { name: /Critical/ })).toBeVisible();
  await task.getByRole('button', { name: /^Due date/ }).click();
  await page.getByRole('button', { name: /Tomorrow/ }).click();
  await expect(task.getByRole('button', { name: /^Due date/ })).toHaveText(/Tomorrow/);
  await page.reload();
  await expect(row(page, TASKS[1]).getByRole('button', { name: /^Priority/ })).toHaveText(/Critical/);
  await expect(row(page, TASKS[1]).getByRole('button', { name: /^Due date/ })).toHaveText(/Tomorrow/);
});

test('is worked with the keyboard only, and never hides the row in focus (AC-122-09, FR-122-11)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await openTree(page);
  await row(page, 'Own a home').first().focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await expect(row(page, 'Own a home').first()).toBeFocused();
  for (let step = 0; step < 9; step += 1) await page.keyboard.press('ArrowDown');
  for (let step = 0; step < 5; step += 1) {
    await page.keyboard.press('ArrowUp');
    const covered = await page.evaluate(() => {
      const rowTop = document.activeElement?.getBoundingClientRect().top ?? 0;
      return rowTop < (document.querySelector('.map-toolbar-wrap')?.getBoundingClientRect().bottom ?? 0) - 1;
    });
    expect(covered).toBe(false);
  }
  const focused = page.locator('.map-row:focus');
  const box = focused.getByRole('checkbox');
  await expect(box).not.toBeChecked();
  await page.keyboard.press('Space');
  await expect(focused.getByText('Saved', { exact: true })).toBeVisible();
  await expect(box).toBeChecked();
  await page.keyboard.press('Space');
  await expect(box).not.toBeChecked();
});

test('ticks and changes a task on a phone without moving sideways (AC-122-10, FR-122-27 to FR-122-29)', async ({ browser }) => {
  for (const language of ['en', 'km']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
    await openTree(page);
    await expectNoSidewaysScroll(page);
    const task = row(page, TASKS[2]);
    const tick = (await task.locator('.map-tick').boundingBox())!;
    expect(Math.min(tick.width, tick.height)).toBeGreaterThanOrEqual(43.5);
    if (language === 'en') {
      expect((await task.boundingBox())!.height).toBeLessThanOrEqual(110);
      expect((await page.locator('.map-card').boundingBox())!.height).toBeLessThanOrEqual(200);
      await task.getByRole('button', { name: /^Priority/ }).tap();
      await page.getByRole('dialog').getByRole('button', { name: 'High', exact: true }).tap();
      await expect(task.getByRole('button', { name: /^Priority/ })).toHaveText(/High/);
      await task.getByRole('checkbox').tap();
      await expect(task.getByRole('checkbox')).toBeChecked();
    }
    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 740 });
      await expectNoSidewaysScroll(page);
    }
    await context.close();
  }
});

for (const interfaceStyle of ['MODERN', 'CLASSIC', 'LIQUID_GLASS', 'TRACKER', 'ORBIT', 'LIQUID_GLASS_PREMIUM']) {
  test(`${interfaceStyle}: reads well in light, dark and high contrast (AC-122-12)`, async ({ browser }) => {
    test.setTimeout(120_000);
    for (const [themeMode, highContrast, language] of [['LIGHT', false, 'en'], ['DARK', false, 'km'], ['LIGHT', true, 'en'], ['DARK', true, 'en']] as const) {
      await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle, themeMode, highContrast, reduceMotion: true });
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
      await openTree(page);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
      await context.close();
    }
  });
}

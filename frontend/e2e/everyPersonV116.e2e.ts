import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed } from './support';

/**
 * V116: VMS for every person and device, against the real server. With the
 * keyboard alone (FR-116-28), on an enlarged page (WP3), and with a finger.
 */
type Saved = { id: number; title: string; status: string };
let seed: Seed;

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  for (const title of ['Compare three offers', 'Ask about fees', 'Sign the papers']) {
    await api(seed.token, '/tasks', 'POST', {
      stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
    });
  }
  await signIn(page, seed.email);
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

const tasks = async () => {
  const answer = await api<{ content: Saved[] } | Saved[]>(seed.token, '/tasks?includeArchived=false');
  return 'content' in answer ? answer.content : answer;
};
const statusOf = async (title: string) => (await tasks()).find((task) => task.title === title)?.status;
/** The row of the Tasks list with this title. */
const row = (page: Page, title: string) => page.locator('main tr[data-keep-row]').filter({ hasText: title });

async function openTasks(page: Page) {
  await page.goto('/tasks');
  await settle(page);
}

test.describe('with the keyboard alone', () => {
  test('a status changed in the drawer has Undo, and the drawer stays open (AC-116-01)', async ({ page }) => {
    await openTasks(page);
    await page.getByRole('button', { name: 'Call the bank', exact: true }).focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog');
    const status = drawer.getByRole('button', { name: /^Status/ }).first();
    await status.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(() => statusOf('Call the bank')).not.toBe('NOT_STARTED');
    // A message is not hidden by the open drawer, so it is found by its role.
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
    await expect(page.locator('.toast-stack')).not.toHaveAttribute('aria-hidden', 'true');
    await page.keyboard.press('u');
    await expect.poll(() => statusOf('Call the bank')).toBe('NOT_STARTED');
    await expect(drawer).toBeVisible();
    await expect(status).toContainText('Not started');
  });

  test('archive goes to the next row, and Undo back to the one that returned (AC-116-03)', async ({ page }) => {
    await openTasks(page);
    await row(page, 'Compare three offers').getByRole('button', { name: 'Task actions' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Archive' }).focus();
    await page.keyboard.press('Enter');
    await expect(row(page, 'Compare three offers')).toHaveCount(0);
    await expect(row(page, 'Ask about fees')).toBeFocused();
    await page.keyboard.press('u');
    await expect(row(page, 'Compare three offers')).toBeFocused();
  });

  test('the same after the question of an archive, on the last row and on the only one (FR-116-07, FR-116-10)', async ({ page }) => {
    await page.goto('/goals');
    await settle(page);
    await row(page, 'Save a deposit').getByRole('button', { name: 'Goal actions' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Archive' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await page.keyboard.press('u');
    await expect(row(page, 'Save a deposit')).toBeFocused();
  });

  test('ticking a task on Today goes to the next one, and Undo back (AC-116-04)', async ({ page }) => {
    await page.goto('/today');
    await settle(page);
    const tick = (title: string) => page.getByRole('checkbox', { name: `Complete ${title}` });
    const names = await page.locator('[data-keep-list="today"] input[type=checkbox]').evaluateAll((boxes) => boxes.map((box) => box.getAttribute('aria-label')!.replace('Complete ', '')));
    await tick(names[0]).focus();
    await page.keyboard.press('Space');
    await expect(tick(names[1])).toBeFocused();
    await expect(page.locator('.toast')).toContainText(`Done: ${names[0]}`);
    await expect(page.locator('.toast')).toContainText('Press u to undo.');
    await page.keyboard.press('u');
    await expect(tick(names[0])).toBeFocused();
  });

  test('u is only a letter while typing, and does nothing when single keys are off (AC-116-05, AC-116-14)', async ({ page }) => {
    await openTasks(page);
    await row(page, 'Ask about fees').getByRole('button', { name: 'Task actions' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    await expect(undo).toBeVisible();
    await page.keyboard.press('/');
    await page.keyboard.type('fun');
    await expect(undo).toBeVisible();
    await page.locator('main h1').first().click();
    await page.keyboard.press('?');
    await page.getByRole('switch', { name: 'Single-letter keys' }).uncheck();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.keyboard.press('u');
    await page.keyboard.press('n');
    await expect(undo).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});

test.describe('order without dragging (WP4)', () => {
  /** The rows of the list, from top to bottom. */
  const listed = (page: Page) => page.locator('main tr[data-keep-row]').allTextContents();
  const place = async (page: Page, title: string) => (await listed(page)).findIndex((text) => text.includes(title));

  test('a task moves with Alt and an arrow and from the menu, says its place, and has Undo (AC-116-08)', async ({ page }) => {
    await openTasks(page);
    const before = await place(page, 'Ask about fees');
    await row(page, 'Ask about fees').focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(page.locator('.toast')).toContainText(`Moved up. Now ${before} of 4.`);
    await expect.poll(() => place(page, 'Ask about fees')).toBe(before - 1);
    await expect(row(page, 'Ask about fees')).toBeFocused();
    await page.keyboard.press('u');
    await expect.poll(() => place(page, 'Ask about fees')).toBe(before);

    await row(page, 'Ask about fees').getByRole('button', { name: 'Task actions' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Move down' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.toast')).toContainText(`Moved down. Now ${before + 2} of 4.`);
    await expect.poll(() => place(page, 'Ask about fees')).toBe(before + 1);
    await expect(row(page, 'Ask about fees').getByRole('button', { name: 'Task actions' })).toBeFocused();
  });

  test('sorted by another column, the menu offers the sorting first (FR-116-19)', async ({ page }) => {
    await openTasks(page);
    await page.getByRole('columnheader', { name: 'Task', exact: true }).getByRole('button').click();
    await row(page, 'Ask about fees').getByRole('button', { name: 'Task actions' }).click();
    await expect(page.getByRole('menuitem', { name: 'Move up' })).toHaveCount(0);
    await page.getByRole('menuitem', { name: 'Sort by Order to change the order' }).click();
    await row(page, 'Ask about fees').getByRole('button', { name: 'Task actions' }).click();
    await expect(page.getByRole('menuitem', { name: 'Move up' })).toBeVisible();
  });

  test('a card moves within its column of the board (AC-116-09)', async ({ page }) => {
    await page.goto('/tasks?view=board');
    await settle(page);
    const board = page.getByRole('button', { name: 'Board', exact: true });
    if (await board.getAttribute('aria-pressed') !== 'true') await board.click();
    const cards = page.locator('[data-column="NOT_STARTED"] [data-keep-row]');
    await expect(cards).toHaveCount(4);
    const title = 'Ask about fees';
    const at = (await cards.allTextContents()).findIndex((text) => text.includes(title));
    await cards.nth(at).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(page.locator('.toast')).toContainText(`Moved up. Now ${at} of 4.`);
    await expect(cards.nth(at - 1)).toContainText(title);
    await expect(cards.nth(at - 1)).toBeFocused();
  });

  test('a row of the map moves with the same keys (FR-116-17, FR-116-20)', async ({ page }) => {
    await page.goto(`/dreams/${seed.dreamId}`);
    await settle(page);
    const rows = page.locator('[data-keep-list="map"] [data-row-key^="t"]');
    const goal = page.locator('[data-keep-list="map"] [data-row-key^="g"]').first();
    await goal.focus();
    if (await rows.count() === 0) await page.keyboard.press('*');
    await expect(rows).toHaveCount(4);
    const title = await rows.nth(1).getByRole('button').first().textContent();
    await rows.nth(1).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(page.locator('.toast')).toContainText('Moved up. Now 1 of 4.');
    await expect(rows.first()).toContainText(title!.trim());
    await expect(rows.first()).toBeFocused();
  });
});

test('with the keyboard alone, a task is created and its status changed in the list (FR-116-28)', async ({ page }) => {
  await openTasks(page);
  await page.getByRole('button', { name: 'Create task' }).first().focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Title/).focus();
  await page.keyboard.type('Read the offer');
  await dialog.getByLabel(/^Due Date/).fill(today);
  await dialog.getByRole('button', { name: 'Create task' }).focus();
  await page.keyboard.press('Enter');
  await expect(row(page, 'Read the offer')).toBeVisible();
  const status = row(page, 'Read the offer').getByRole('button', { name: /^Status/ }).first();
  await status.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => statusOf('Read the offer')).toBe('IN_PROGRESS');
  await expect(status).toBeFocused();
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const [width, height] of [[820, 1180], [1180, 820], [390, 844]]) {
    test(`every control takes a press of 44 x 44 px at ${width} x ${height} (AC-116-10, AC-116-11)`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      for (const path of ['/today', '/tasks', '/goals', '/steps', '/dreams', '/vision-areas', '/obstacles', '/vision-map', `/dreams/${seed.dreamId}`]) {
        await page.goto(path);
        await settle(page);
        expect(await smallControls(page), path).toEqual([]);
        await expectNoSidewaysScroll(page);
      }
      await openTasks(page);
      if (width > 600) await expect(page.locator('main table')).toBeVisible();
      await page.locator('main').getByText('Call the bank').first().click();
      await settle(page);
      const small = await page.getByRole('dialog').first().evaluate((drawer) => [...drawer.querySelectorAll(
        'button, a[href], input:not([type=hidden], [type=checkbox], .MuiSelect-nativeInput), select, textarea, [role=combobox]',
      )].map((element) => ({ box: element.getBoundingClientRect(), name: element.getAttribute('aria-label') ?? element.textContent }))
        .filter(({ box }) => box.width > 0 && (box.width < 43.5 || box.height < 43.5)).map(({ box, name }) => `${box.width}x${box.height} ${name}`));
      expect(small).toEqual([]);
    });
  }
});

test.describe('on an enlarged page', () => {
  /** How much of the window no bar covers, in px. */
  const free = (page: Page) => page.evaluate(() => {
    let covered = 0;
    for (let y = 0; y < innerHeight; y += 1) {
      const fixed = document.elementsFromPoint(innerWidth / 2, y).some((element) => {
        for (let at: Element | null = element; at && at !== document.body; at = at.parentElement) {
          if (['fixed', 'sticky'].includes(getComputedStyle(at).position)) return true;
        }
        return false;
      });
      if (fixed) covered += 1;
    }
    return innerHeight - covered;
  });

  for (const [width, height] of [[320, 200], [320, 256], [640, 400]]) {
    test(`the bars scroll with the page at ${width} x ${height} (FR-116-12)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const path of ['/today', '/tasks', '/goals', '/steps', '/obstacles', '/vision-map', `/dreams/${seed.dreamId}`]) {
        await page.goto(path);
        await settle(page);
        await page.evaluate(() => window.scrollTo(0, 300));
        expect(await free(page), path).toBeGreaterThanOrEqual(height - 20);
        await expectNoSidewaysScroll(page);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expect(page.locator('nav.bottom-nav'), path).toBeInViewport();
      }
    });
  }

  test('a task is created at 400%, each field whole while it is filled in (AC-116-06)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 200 });
    await page.goto('/tasks?create=task');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    for (const [field, value] of [[dialog.getByLabel(/^Title/), 'Read the offer'], [dialog.getByLabel(/^Due Date/), today]] as const) {
      await field.focus();
      await field.fill(value);
      await expect(field).toBeInViewport({ ratio: 1 });
    }
    const save = dialog.getByRole('button', { name: 'Create task' });
    await save.focus();
    await expect(save).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScroll(page);
  });

  test('at 100% the bars and the buttons of a form stay in view (AC-116-07)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/tasks?create=task');
    const save = page.getByRole('dialog').getByRole('button', { name: 'Create task' });
    await expect(save).toBeInViewport({ ratio: 1 });
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(page.locator('.app-header')).toBeInViewport({ ratio: 1 });
  });
});

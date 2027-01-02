import { expect, test, type Locator, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, settle, signIn, today, type Seed } from './support';

/**
 * V88 (AC-88-01 to AC-88-16): the board from 600 px up. Columns at least 260 px, titles in full,
 * one-line card actions, shorter blocked cards, columns that fold, the edge button, and a short
 * Completed column.
 */
const WIDTHS = [1024, 1280, 1440, 1920];
const LONG = 'Practise five sample papers before the exam next week and write down the three topics I got wrong';
const TITLE_200 = 'Read the chapter on photosynthesis, summarise it on one page, compare the summary with the model answer and correct every mistake '.padEnd(200, 'before the study group on Friday ').trim();
/** One word with no place to break, like a pasted link. */
const LINK = `https://example.invalid/${'papers'.repeat(12)}`;
const STEP = 'Work through every past paper and note the weak topics';
/** The same card before V88: Modern, 1,280 px, short step name (BRD V88, phase 1). */
const BLOCKED_BEFORE = 580;

let seed: Seed;
const ids: Record<string, number> = {};

async function addTask(title: string, status: string, extra: Record<string, unknown> = {}) {
  const task = await api<{ id: number }>(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'HIGH', dueDate: today, status, progressPercent: status === 'COMPLETED' ? 100 : 20, ...extra,
  });
  ids[title] = task.id;
}

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const step = await api<{ id: number }>(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: STEP, owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'HIGH', targetDate: today, status: 'NOT_STARTED',
  });
  seed.stepId = step.id;
  await api(seed.token, '/ideal-partner-profiles', 'POST', { stepId: step.id, requiredExperience: 'Teacher' });
  await addTask(LONG, 'NOT_STARTED');
  await addTask(TITLE_200, 'NOT_STARTED');
  await addTask(LINK, 'IN_PROGRESS');
  await addTask('Ask for feedback', 'IN_PROGRESS');
  await addTask('Practise five sample papers before the exam next week', 'BLOCKED', {
    blockerReason: 'The school has not sent the sample papers yet, and the office is closed until Monday.',
  });
  await addTask('Learn French', 'PAUSED');
  await addTask('Learn Khmer script', 'PAUSED');
  for (let index = 1; index <= 35; index += 1) {
    await addTask(`Finished paper ${index}`, 'COMPLETED');
  }
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function openBoard(page: Page, address = '/tasks', view = 'vms-view-tasks') {
  await signIn(page, seed.email);
  await page.evaluate((key) => localStorage.setItem(key, '"board"'), view);
  await page.goto(address);
  await settle(page);
}

const column = (page: Page, status: string) => page.locator(`[data-column="${status}"]`);
const card = (page: Page, title: string) => page.locator(`[data-row-id="${ids[title]}"]`);
const widthOf = async (locator: Locator) => Math.round((await locator.boundingBox())!.width);
const board = (page: Page) => page.locator('.kanban');
const openAll = (page: Page) => page.evaluate(() => localStorage.setItem('vms-board-folded-tasks', '[]'));

/** Whether an element lies fully inside the board's own frame, so nothing of it is off to the side. */
const inView = (locator: Locator) => locator.evaluate((element) => {
  const frame = element.closest('.kanban')!.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  return box.left >= frame.left - 1 && box.right <= frame.right + 1;
});

/** Titles with a hidden part: taller than their box, or running past the edge of the card. */
const cutTitles = (page: Page) => page.locator('.board-card-title').evaluateAll((titles) => titles.filter((title) => {
  const box = title.closest('.list-card')!.getBoundingClientRect();
  const text = title.querySelector('button')!.getBoundingClientRect();
  return title.scrollHeight > title.clientHeight + 1 || title.scrollWidth > title.clientWidth + 1 || text.right > box.right;
}).map((title) => title.textContent));

for (const width of WIDTHS) {
  test.describe(`board at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('wide columns, full titles, one line of actions (AC-88-01 to AC-88-05)', async ({ page }) => {
      await openBoard(page);
      await openAll(page);
      await page.reload();
      await settle(page);
      for (const section of await page.locator('.kanban-column').all()) {
        expect(await widthOf(section), 'column width').toBeGreaterThanOrEqual(260);
      }
      expect(await cutTitles(page)).toEqual([]);
      const overflow = await board(page).evaluate((element) => element.scrollWidth - element.clientWidth);
      if (width === 1920) {
        expect(overflow, 'sideways scroll at 1,920 px').toBeLessThanOrEqual(0);
      }
      // V144 (FR-144-12): ⋮ stands at the top of the card; the status menu and View task share the foot.
      for (const one of await page.locator('.list-card').all()) {
        const status = (await one.getByRole('combobox').boundingBox())!;
        const view = (await one.getByRole('button', { name: 'View task' }).boundingBox())!;
        const menu = (await one.getByRole('button', { name: 'Task actions' }).boundingBox())!;
        expect(Math.abs(status.y - view.y), 'status and view on one line').toBeLessThan(6);
        expect(Math.min(status.height, view.height, menu.height, menu.width)).toBeGreaterThanOrEqual(43.5);
      }
      await expect(card(page, LONG).locator('.board-card-tag')).toHaveAttribute('title', `Save a deposit › ${STEP}`);
      const due = await card(page, LONG).locator('.board-card-due').boundingBox();
      expect(due!.height, 'the due date is on one line').toBeLessThan(24);
    });
  });
}

test.describe('board at 1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('a blocked card: two buttons side by side, at least 30% shorter (AC-88-06)', async ({ page }) => {
    await openBoard(page);
    const blocked = card(page, 'Practise five sample papers before the exam next week');
    const help = (await blocked.getByRole('button', { name: 'Get help' }).boundingBox())!;
    const split = (await blocked.getByRole('button', { name: 'Break it down' }).boundingBox())!;
    expect(help.y).toBe(split.y);
    expect(Math.min(help.height, split.height)).toBeGreaterThanOrEqual(43.5);
    expect((await blocked.boundingBox())!.height).toBeLessThanOrEqual(BLOCKED_BEFORE * 0.7);
  });

  test('Completed and Paused start folded, and an opened column stays open (AC-88-07, AC-88-12)', async ({ page }) => {
    await openBoard(page);
    expect(await widthOf(column(page, 'COMPLETED'))).toBe(44);
    expect(await widthOf(column(page, 'PAUSED'))).toBe(44);
    await expect(column(page, 'COMPLETED')).toContainText('35');
    await page.getByRole('button', { name: 'Open Completed column' }).click();
    await page.reload();
    await settle(page);
    expect(await widthOf(column(page, 'COMPLETED'))).toBeGreaterThanOrEqual(260);
    expect(await widthOf(column(page, 'PAUSED'))).toBe(44);
    await expect(column(page, 'COMPLETED').getByRole('heading', { level: 2 })).toContainText('35');
    await expect(column(page, 'COMPLETED').locator('.list-card')).toHaveCount(20);
    await expect(column(page, 'COMPLETED').locator('.list-card').first()).toContainText('Finished paper 35');
    await column(page, 'COMPLETED').getByRole('button', { name: 'Show all (35)' }).click();
    await expect(column(page, 'COMPLETED').locator('.list-card')).toHaveCount(35);
    // FR-88-20: the heading stays while the cards scroll.
    const before = await column(page, 'COMPLETED').getByRole('heading').boundingBox();
    await column(page, 'COMPLETED').locator('.stack-list').evaluate((list) => { list.scrollTop = 2000; });
    expect(await column(page, 'COMPLETED').getByRole('heading').boundingBox()).toEqual(before);
  });

  test('a card dropped on a folded strip moves there, and the strip stays folded (AC-88-08)', async ({ page }) => {
    await openBoard(page);
    const strip = column(page, 'PAUSED');
    await board(page).evaluate((element) => { element.scrollLeft = 2000; });
    await expect(strip).toContainText('2');
    await card(page, LINK).dragTo(strip);
    await expect(strip).toContainText('3');
    expect(await widthOf(strip)).toBe(44);
    const task = await api<{ status: string }>(seed.token, `/tasks/${ids[LINK]}`);
    expect(task.status).toBe('PAUSED');
    await api(seed.token, `/tasks/${ids[LINK]}/status`, 'PATCH', { status: 'IN_PROGRESS' });
  });

  test('the blocked chip shows one open column and keeps the folded ones as they were (AC-88-09)', async ({ page }) => {
    await openBoard(page);
    await page.getByRole('button', { name: 'Fold Blocked column' }).click();
    await expect(page.getByRole('button', { name: 'Open Blocked column' })).toBeFocused();
    const chip = page.locator('.summary-strip').getByRole('button', { name: /^Blocked/ });
    await chip.click();
    await expect(page.locator('.kanban-column')).toHaveCount(1);
    expect(await widthOf(column(page, 'BLOCKED'))).toBeGreaterThanOrEqual(260);
    await chip.click();
    await expect(page.locator('.kanban-column--folded')).toHaveCount(3);
  });

  test('the edge button shows the next column, then goes away at the end (AC-88-10)', async ({ page }) => {
    await openBoard(page);
    await openAll(page);
    await page.reload();
    await settle(page);
    await board(page).scrollIntoViewIfNeeded();
    const more = page.getByRole('button', { name: 'Show more columns' });
    await expect(page.getByRole('button', { name: 'Show earlier columns' })).toHaveCount(0);
    expect(await inView(column(page, 'BLOCKED'))).toBe(false);
    await more.click();
    await expect.poll(() => inView(column(page, 'BLOCKED'))).toBe(true);
    await expect(page.getByRole('button', { name: 'Show earlier columns' })).toBeVisible();
    await more.click();
    await expect.poll(() => inView(column(page, 'COMPLETED'))).toBe(true);
    await more.press('Enter');
    await expect.poll(() => inView(column(page, 'PAUSED'))).toBe(true);
    await expect(more).toHaveCount(0);
    // Pressed from the keyboard, focus moves to the button that is left.
    await expect(page.getByRole('button', { name: 'Show earlier columns' })).toBeFocused();
  });

  test('a move from the status menu scrolls to the new column, the card on top (AC-88-11)', async ({ page }) => {
    await openBoard(page);
    await page.getByRole('button', { name: 'Open Completed column' }).click();
    await board(page).evaluate((element) => { element.scrollLeft = 0; });
    await expect.poll(() => board(page).evaluate((element) => element.scrollLeft)).toBe(0);
    await card(page, 'Ask for feedback').getByRole('combobox', { name: 'Move to status' }).click();
    await page.getByRole('option', { name: 'Completed' }).click();
    await expect(column(page, 'COMPLETED').locator('.list-card').first()).toContainText('Ask for feedback');
    await expect(card(page, 'Ask for feedback')).toHaveClass(/list-card--moved/);
    await expect.poll(() => inView(column(page, 'COMPLETED'))).toBe(true);
    await expect(card(page, 'Ask for feedback')).not.toHaveClass(/list-card--moved/);
    await api(seed.token, `/tasks/${ids['Ask for feedback']}/status`, 'PATCH', { status: 'IN_PROGRESS' });
  });

  test('works with the keyboard, reads well, and has no accessibility problem (AC-88-13, NFR-88-02)', async ({ page }) => {
    await openBoard(page);
    await expect(page.getByRole('heading', { name: 'Paused, 2 tasks, folded' })).toBeAttached();
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Open Paused column' }).press('Enter');
    const fold = page.getByRole('button', { name: 'Fold Paused column' });
    await expect(fold).toBeFocused();
    await expect(fold).toHaveAttribute('aria-expanded', 'true');
    await expectNoAccessibilityViolations(page);
    await fold.press('Enter');
    await expect(page.getByRole('button', { name: 'Open Paused column' })).toBeFocused();
    await card(page, 'Ask for feedback').getByRole('combobox', { name: 'Move to status' }).press('Enter');
    await page.getByRole('option', { name: 'Waiting' }).press('Enter');
    await expect(column(page, 'WAITING')).toContainText('Ask for feedback');
    await api(seed.token, `/tasks/${ids['Ask for feedback']}/status`, 'PATCH', { status: 'IN_PROGRESS' });
  });

  test('the Goals board: nothing folded at first, columns at least 260 px (AC-88-15)', async ({ page }) => {
    await openBoard(page, '/goals', 'vms-view-goals');
    await expect(page.locator('.kanban-column')).toHaveCount(6);
    for (const section of await page.locator('.kanban-column').all()) {
      expect(await widthOf(section)).toBeGreaterThanOrEqual(260);
    }
  });

  test('in Khmer: titles in full and Khmer names on the buttons (AC-88-16)', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
    await openBoard(page);
    expect(await cutTitles(page)).toEqual([]);
    await expect(page.getByRole('button', { name: /^បត់ជួរឈរ/ })).toHaveCount(4);
    await expect(page.getByRole('button', { name: /^បើកជួរឈរ/ })).toHaveCount(2);
  });
});

test.describe('laptop with the sidebar as a rail', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the four working columns are all in view (BO-88-3)', async ({ page }) => {
    await openBoard(page);
    await page.getByRole('button', { name: /collapse|hide|fold.*sidebar|toggle sidebar/i }).first().click();
    for (const status of ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'BLOCKED']) {
      await expect.poll(() => inView(column(page, status))).toBe(true);
    }
  });
});

test.describe('phone board (AC-88-14)', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('one column by tab, nothing folds, every completed task is listed', async ({ page }) => {
    await openBoard(page);
    await expect(page.locator('.kanban-column')).toHaveCount(1);
    await expect(page.locator('.kanban-strip, .kanban-fold, .kanban-edge')).toHaveCount(0);
    await page.getByRole('tab', { name: /Completed/ }).click();
    await expect(page.locator('.list-card')).toHaveCount(35);
  });

  test('a long step name or a pasted link never pushes a card past its edge', async ({ page }) => {
    await openBoard(page);
    for (const tab of [/Not started/, /In progress/, /Blocked/]) {
      await page.getByRole('tab', { name: tab }).click();
      await expect(page.locator('.list-card').first()).toBeVisible();
      const outside = await page.locator('.list-card').evaluateAll((cards) => cards.flatMap((item) => {
        const style = getComputedStyle(item);
        const edge = item.getBoundingClientRect().right - parseFloat(style.paddingRight) + 1;
        return [...item.children].filter((part) => part.getBoundingClientRect().right > edge).map((part) => part.className);
      }));
      expect(outside, `parts past the card's edge, ${tab}`).toEqual([]);
      const cutSideways = await page.locator('.board-card-title').evaluateAll((titles) => titles
        .filter((title) => title.scrollWidth > title.clientWidth + 1).map((title) => title.textContent));
      expect(cutSideways, `titles cut at the side, ${tab}`).toEqual([]);
    }
  });
});

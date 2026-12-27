import { expect, test, type Page } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed,
} from './support';

/**
 * V124: the Timeline as a modern calendar. Nine rows on a laptop, two weeks in
 * view, dates that are never cut, a tick that completes a task, the Table with
 * its cells, whole moves with one Undo, and the list of a phone
 * (AC-124-01, 02, 04, 07, 08, 09, 11 and 13).
 */
let seed: Seed;
const TASKS = ['Ask for the room', 'Read the course notes', 'Book half a day for reading', 'Write to the mentor', 'Show the first draft', 'Print the reading list',
  'Return the books', 'Plan the next chapter'];

/** A day from today, as the forms store it. */
const day = (offset: number) => {
  const date = new Date(`${today}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, `/goals/${seed.goalId}`, 'PUT', {
    dreamId: seed.dreamId, title: 'Save a deposit', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
    startDate: today, targetDate: day(6),
  });
  // The step ends with its goal, so a task given a later date in one test still lies inside it when another moves them all.
  await api(seed.token, `/steps/${seed.stepId}`, 'PUT', {
    goalId: seed.goalId, title: 'Compare loans', owner: 'E2E Tester', sequenceNumber: 1, complex: false, priority: 'HIGH', targetDate: day(6), status: 'NOT_STARTED',
  });
  await Promise.all(TASKS.map((title, index) => api(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', startDate: index === 7 ? day(-3) : today, dueDate: index === 7 ? day(-2) : today,
    status: 'NOT_STARTED', progressPercent: 0,
  })));
});
test.afterAll(async () => deleteSeedAccount(seed));

async function openTimeline(page: Page, address = `/dreams/${seed.dreamId}?view=timeline`) {
  await signIn(page, seed.email);
  await page.goto(address);
  await page.locator('.vm-timeline').waitFor();
  await settle(page);
}

const calendar = (page: Page) => page.getByRole('region', { name: 'Timeline of Own a home' });
const bar = (page: Page, name: RegExp) => calendar(page).getByRole('button', { name });

for (const [name, address] of [['one dream', () => `/dreams/${seed.dreamId}?view=timeline`], ['all dreams', () => '/vision-map/timeline']] as const) {
  test(`${name}: nine whole rows on a laptop, eleven in Compact, 14 days in view (AC-124-01, AC-124-02)`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openTimeline(page, address());
    if (name === 'all dreams') {
      await page.getByRole('button', { name: 'Fold' }).click();
      await page.getByRole('menuitem', { name: 'Expand all' }).click();
    }
    const wholeRows = () => page.evaluate(() => {
      const end = Math.min(window.innerHeight, document.querySelector('.vm-timeline__scroll')!.getBoundingClientRect().bottom);
      return [...document.querySelectorAll('.vm-timeline__row, .vm-timeline__group')].filter((row) => row.getBoundingClientRect().bottom <= end).length;
    });
    await expect.poll(wholeRows).toBeGreaterThanOrEqual(9);
    await expect(page.getByRole('button', { name: 'Zoom: 2 weeks' })).toBeVisible();
    await expect(page.locator('.vm-timeline [aria-current="date"]')).toBeInViewport();
    await expectNoAccessibilityViolations(page);
    await expectNoSidewaysScroll(page);

    await page.getByRole('button', { name: 'View' }).click();
    await page.getByRole('menuitemradio', { name: 'Compact' }).click();
    await page.keyboard.press('Escape');
    await expect.poll(wholeRows).toBeGreaterThanOrEqual(11);
  });
}

for (const language of ['en', 'km']) {
  test(`no date in the header is cut or covered, in ${language} (AC-124-04)`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openTimeline(page);
    await page.evaluate((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
    for (const zoom of ['7d', '14d', '1m', '3m', '12m']) {
      await page.goto(`/vision-map/timeline?zoom=${zoom}`);
      await page.locator('.vm-timeline__scroll').waitFor();
      await settle(page);
      const cut = await page.evaluate(() => {
        const texts = [...document.querySelectorAll<HTMLElement>('.vm-timeline__header *')].filter((element) => !element.children.length && element.textContent?.trim());
        const boxes = texts.map((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return { element, box: range.getBoundingClientRect() };
        }).filter(({ box }) => box.width > 0);
        const clipped = boxes.filter(({ element }) => element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).display !== 'inline' && getComputedStyle(element).overflow !== 'visible');
        // The title of the first column lies over the days that are scrolled away.
        const corner = document.querySelector('.vm-timeline__corner')!;
        const from = corner.getBoundingClientRect().right;
        const days = boxes.filter(({ element, box }) => !corner.contains(element) && box.right > from + 1);
        const covered = days.filter(({ box }, index) => box.left < from - 1 || days.some((other, place) => place > index
          && box.left < other.box.right - 1 && other.box.left < box.right - 1 && box.top < other.box.bottom - 2 && other.box.top < box.bottom - 2));
        return { texts: texts.length, wrong: [...clipped, ...covered].map(({ element }) => element.textContent) };
      });
      expect(cut.texts, zoom).toBeGreaterThan(3);
      expect(cut.wrong, zoom).toEqual([]);
    }
  });
}

test('ticks a task: its bar shows 100%, and Undo brings everything back (AC-124-07)', async ({ page }) => {
  await openTimeline(page);
  await page.getByRole('checkbox', { name: `Mark ${TASKS[0]} as done` }).click();
  await expect(bar(page, new RegExp(`${TASKS[0]}.*100%`))).toBeVisible();
  await expect(bar(page, /^Step .*Compare loans.*11%/)).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).first().click();
  await expect(bar(page, new RegExp(`${TASKS[0]}.* 0%`))).toBeVisible();
  await expect(page.getByRole('checkbox', { name: `Mark ${TASKS[0]} as done` })).not.toBeChecked();
});

test('keys only: tick a task, find another with /, and move it a day (AC-124-16)', async ({ page }) => {
  await openTimeline(page);
  const circle = page.getByRole('checkbox', { name: `Mark ${TASKS[5]} as done` });
  await circle.focus();
  await page.keyboard.press('Space');
  await expect(bar(page, new RegExp(`${TASKS[5]}.*100%`))).toBeVisible();
  await expect(circle).toBeFocused();
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox', { name: /^Find in plan/ })).toBeFocused();
  await page.keyboard.type(TASKS[6]);
  await expect(bar(page, new RegExp(TASKS[5]))).toHaveCount(0);

  await page.getByRole('checkbox', { name: `Mark ${TASKS[6]} as done` }).focus();
  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Move dates', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const moved = bar(page, new RegExp(`^Task .*${TASKS[6]}`));
  const before = await moved.getAttribute('aria-label');
  await moved.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => moved.getAttribute('aria-label')).not.toBe(before);
});

test('changes a start date, a due date and a status in the Table, and refuses a start after the end (AC-124-08)', async ({ page }) => {
  await openTimeline(page);
  await page.getByRole('button', { name: 'Table' }).click();
  await expectNoAccessibilityViolations(page);
  const row = page.locator('.vm-table tr[data-row-key]').filter({ hasText: TASKS[1] });
  const setDate = async (field: string, value: string) => {
    await row.getByRole('button', { name: new RegExp(`^${field} of`) }).click();
    await page.locator('input[type=date]').fill(value);
    await page.getByRole('button', { name: 'Set', exact: true }).click();
  };
  await setDate('Start date', day(3));
  await expect(page.getByText('The start date must be on or before the due date.')).toBeVisible();
  await setDate('Due date', day(5));
  await expect(row.getByText('Saved', { exact: true }).first()).toBeVisible();
  await setDate('Start date', day(2));
  await expect(page.getByText('The start date must be on or before the due date.')).toHaveCount(0);
  await expect(row.getByText('Saved', { exact: true }).first()).toBeVisible();
  await row.getByRole('button', { name: /^Status of/ }).click();
  await page.getByRole('menuitem', { name: 'In progress' }).click();
  await expect(row.getByRole('button', { name: /^Status of/ })).toHaveText(/In progress/);
  await page.reload();
  await page.getByRole('button', { name: 'Table' }).click();
  await expect(row).toContainText('In progress');
});

test('drags a goal three days later with everything under it, and one Undo puts all back (AC-124-09)', async ({ page }) => {
  await openTimeline(page);
  const goal = bar(page, /^Goal .*Save a deposit/);
  const task = bar(page, new RegExp(`^Task .*${TASKS[2]}`));
  const names = async () => [await goal.getAttribute('aria-label'), await task.getAttribute('aria-label')];
  const before = await names();
  const widths = async () => [(await goal.boundingBox())!.width, (await task.boundingBox())!.width].map(Math.round);
  const length = await widths();
  await page.getByRole('button', { name: 'Move dates', exact: true }).click();
  const box = (await goal.boundingBox())!;
  const pxPerDay = box.width / 7;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 3 * pxPerDay, y, { steps: 6 });
  await page.mouse.up();
  await page.getByRole('dialog').getByRole('button', { name: 'Move all' }).click();
  await expect.poll(names).not.toEqual(before);
  await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();
  expect(await widths()).toEqual(length);
  await page.getByRole('button', { name: 'Undo' }).first().click();
  await expect.poll(names, { timeout: 15_000 }).toEqual(before);
});

test('sets a missing date in a window, and the bar appears (AC-124-11)', async ({ page }) => {
  await api(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Choose a street', owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'MEDIUM', status: 'NOT_STARTED',
  });
  await openTimeline(page);
  await page.getByRole('button', { name: 'Set dates' }).click();
  const list = page.getByRole('dialog', { name: 'Items with no date' });
  await expectNoAccessibilityViolations(page);
  await list.getByLabel('Target date for Choose a street').fill(day(4));
  await list.getByRole('listitem').filter({ hasText: 'Choose a street' }).getByRole('button', { name: 'Save date' }).click();
  await expect(list.getByText('Choose a street')).toHaveCount(0);
  await list.getByRole('button', { name: 'Close' }).click();
  await expect(bar(page, /^Step .*Choose a street/)).toBeVisible();
});

for (const width of [320, 390]) {
  test(`a phone of ${width} px: late first, a tick, and no sideways scroll (AC-124-13)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openTimeline(page, '/vision-map/timeline');
    const groups = page.locator('.vm-list__group');
    await expect(groups.first()).toHaveAccessibleName(/^Late/);
    await expect(groups.first()).toContainText(TASKS[7]);
    expect(await page.locator('.vm-list li').evaluateAll((cards) => Math.max(...cards.map((card) => (card as HTMLElement).offsetHeight)))).toBeLessThanOrEqual(200);
    await expectNoSidewaysScroll(page);
    expect(await smallControls(page)).toEqual([]);
    await expectNoAccessibilityViolations(page);

    await page.getByRole('checkbox', { name: `Mark ${TASKS[7]} as done` }).click();
    await expect(page.getByText(`"${TASKS[7]}" is now Completed.`)).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).first().click();
    await expect(groups.first()).toContainText(TASKS[7]);
    await page.getByRole('button', { name: new RegExp(TASKS[2]) }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
}

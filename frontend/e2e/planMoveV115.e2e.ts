import { expect, test, type Page } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed,
} from './support';

/** V115 phase 2: moving a goal, step or task on the map and on its record, and what dragging does (AC-115-01 to AC-115-05). */
let seed: Seed;
const made: { rent?: number; keys?: number; bookGoal?: number } = {};

type Id = { id: number };
const step = (goalId: number, title: string, more = {}) => api<Id>(seed.token, '/steps', 'POST', {
  goalId, title, owner: 'E2E Tester', sequenceNumber: 9, complex: false, priority: 'MEDIUM', targetDate: today, status: 'NOT_STARTED', ...more,
});
const task = (stepId: number, title: string) => api<Id>(seed.token, '/tasks', 'POST', {
  stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
});

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  made.rent = (await step(seed.goalId, 'Agree on the rent', { sequenceNumber: 2 })).id;
  await task(seed.stepId, 'Write to the bank');
  await task(made.rent, 'Ask for the price');
  await task(made.rent, 'Read the contract');
  const goal = await api<Id>(seed.token, '/goals', 'POST', {
    dreamId: seed.dreamId, title: 'Find a place', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  made.keys = (await step(goal.id, 'Get the keys', { sequenceNumber: 1 })).id;
  await api(seed.token, '/dreams', 'POST', {
    visionAreaId: (await api<{ content?: Id[] } & Id[]>(seed.token, '/vision-areas').then((areas) => (areas.content ?? areas)[0])).id,
    title: 'Write a book', whyImportant: 'To share', successDefinition: 'Printed',
    dreamType: 'LONG_TERM', priority: 'MEDIUM', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  await signIn(page, seed.email);
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

const row = (page: Page, title: string) => page.locator('.map-goals .map-row')
  .filter({ has: page.locator('.map-title', { hasText: new RegExp(`^${title}$`) }) });
/** The titles of the tasks of a step, in their order on the map. */
const tasksOf = (page: Page, title: string) => page.locator('.map-node--step')
  .filter({ has: page.locator('.map-title', { hasText: new RegExp(`^${title}$`) }) }).locator('.map-node--task .map-title');

async function moveTo(page: Page, title: string, target: string) {
  await row(page, title).getByRole('button', { name: /actions$/ }).click();
  await page.getByRole('menuitem', { name: 'Move to…' }).click();
  await page.getByRole('dialog', { name: 'Move to…' }).getByRole('button', { name: target }).click();
}

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('a task goes to the end of another step, and Undo brings it back (AC-115-01, AC-115-02)', async ({ page }) => {
    await page.goto(`/dreams/${seed.dreamId}`);
    await moveTo(page, 'Call the bank', 'Agree on the rent');
    await expect(page.getByText('Moved to "Agree on the rent", as task 3 of 3.')).toBeVisible();
    await expect(tasksOf(page, 'Agree on the rent')).toHaveText(['Ask for the price', 'Read the contract', 'Call the bank']);
    await page.getByRole('button', { name: 'Show', exact: true }).click();
    await expect(row(page, 'Call the bank')).toHaveClass(/map-row--shown/);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByText('It is back under "Compare loans".')).toBeVisible();
    await expect(tasksOf(page, 'Compare loans')).toHaveText(['Call the bank', 'Write to the bank']);
  });

  test('a step says which link it lost, and Undo brings the link back (AC-115-03)', async ({ page }) => {
    const { goalId } = seed;
    const rent = await api<Record<string, unknown>>(seed.token, `/steps/${made.rent}`);
    await api(seed.token, `/steps/${made.rent}`, 'PUT', { ...rent, goalId, startsAfterStepId: seed.stepId });
    await page.goto(`/dreams/${seed.dreamId}`);
    await moveTo(page, 'Agree on the rent', 'Find a place');
    await expect(page.getByText('"Agree on the rent" no longer starts after "Compare loans".')).toBeVisible();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByText('It is back under "Save a deposit".')).toBeVisible();
    expect(await api(seed.token, `/steps/${made.rent}`)).toMatchObject({ goalId, sequenceNumber: 2, startsAfterStepId: seed.stepId });
  });

  test('dragging changes only the order among brothers, with Undo (AC-115-04, FR-115-08 to FR-115-10)', async ({ page }) => {
    await page.goto(`/dreams/${seed.dreamId}`);
    await settle(page);
    /** With the steps of a hand: the browser starts a drag only when the mouse moves with the button down. */
    const drag = async (from: string, to: string) => {
      await row(page, from).hover();
      const grip = (await row(page, from).locator('.map-grip').boundingBox())!;
      const target = (await row(page, to).boundingBox())!;
      const place = { x: target.x + 60, y: target.y + target.height / 2 };
      await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
      await page.mouse.down();
      await page.mouse.move(place.x, place.y - 4, { steps: 8 });
      await page.mouse.move(place.x, place.y, { steps: 2 });
      await page.mouse.up();
    };
    await drag('Call the bank', 'Get the keys');
    const refused = page.getByText('Dragging changes the order. To put it under another step, use Move to….');
    await expect(refused).toBeVisible();
    await expect(tasksOf(page, 'Compare loans')).toHaveText(['Call the bank', 'Write to the bank']);
    await page.locator('.toast').getByRole('button', { name: 'Move to…' }).click();
    await expect(page.getByRole('dialog', { name: 'Move to…' })).toContainText('Now under the step "Compare loans"');
    await expectNoAccessibilityViolations(page);
    await page.getByRole('dialog', { name: 'Move to…' }).getByRole('button', { name: 'Close' }).click();

    await drag('Compare loans', 'Find a place');
    await expect(page.getByText('Dragging changes the order. To put it under another goal, use Move to….')).toBeVisible();

    await drag('Call the bank', 'Write to the bank');
    await expect(page.getByText('Moved to place 2 of 2.')).toBeVisible();
    await expect(tasksOf(page, 'Compare loans')).toHaveText(['Write to the bank', 'Call the bank']);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(tasksOf(page, 'Compare loans')).toHaveText(['Call the bank', 'Write to the bank']);

    await page.getByRole('searchbox', { name: /^Find in plan/ }).fill('bank');
    await expect(row(page, 'Get the keys')).toHaveCount(0);
    await drag('Call the bank', 'Write to the bank');
    await expect(page.getByText('Dragging is off while a filter or Find is on.')).toBeVisible();
    await page.locator('.toast').getByRole('button', { name: 'Clear filters' }).click();
    await expect(row(page, 'Get the keys')).toBeVisible();
  });

  test('a goal goes to another dream from its record, and Show opens it there (AC-115-05)', async ({ page }) => {
    await page.goto(`/goals/${seed.goalId}`);
    await expect(page.locator('.record-children tbody tr').first()).toContainText('Compare loans');
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Move to…' }).click();
    await page.getByRole('dialog', { name: 'Move to…' }).getByRole('button', { name: 'Write a book' }).click();
    await expect(page.getByText('Moved to "Write a book", as goal 1 of 1.')).toBeVisible();
    await page.getByRole('button', { name: 'Show', exact: true }).click();
    await expect(row(page, 'Save a deposit')).toHaveClass(/map-row--shown/);
    await expect(page).toHaveURL(/show=goal-\d+$/);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('Move to… is a sheet with a search field (AC-115-15)', async ({ page }) => {
    await page.goto(`/dreams/${seed.dreamId}`);
    await settle(page);
    await row(page, 'Call the bank').getByRole('button', { name: /actions$/ }).tap();
    await page.getByRole('menuitem', { name: 'Move to…' }).tap();
    const sheet = page.getByRole('dialog', { name: 'Move to…' });
    await sheet.getByRole('searchbox', { name: 'Find a step' }).fill('keys');
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await sheet.getByRole('button', { name: 'Get the keys' }).tap();
    await expect(page.getByText('Moved to "Get the keys", as task 1 of 1.')).toBeVisible();
  });
});

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V102 phase 2 (AC-102-01 to -07, -14 to -17): what one action archives, one action restores. The
 * numbers on the screen are compared with the server (BR-102-4).
 */
type WithId = { id: number };
type Row = WithId & { archived: boolean; title: string; status: string; progressPercent?: number };

let seed: Seed;
let plan: { dream: number; goal: number; steps: number[]; tasks: number[]; alone: number };

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const [area] = await api<WithId[]>(seed.token, '/vision-areas');
  const dream = await api<WithId>(seed.token, '/dreams', 'POST', {
    visionAreaId: area.id, title: 'Become a researcher', whyImportant: 'It helps people', successDefinition: 'A published paper',
    dreamType: 'LONG_TERM', priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  const goal = await api<WithId>(seed.token, '/goals', 'POST', {
    dreamId: dream.id, title: 'Learn two AI research tools', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  const steps: number[] = [];
  const tasks: number[] = [];
  for (const [index, title] of ['Choose the tools', 'Practise on one paper'].entries()) {
    const step = await api<WithId>(seed.token, '/steps', 'POST', {
      goalId: goal.id, title, owner: 'E2E Tester', sequenceNumber: index + 1, complex: true, priority: 'HIGH', status: 'IN_PROGRESS', targetDate: '2027-03-01',
    });
    steps.push(step.id);
    for (const part of ['one', 'two', 'three']) {
      const task = await api<WithId>(seed.token, '/tasks', 'POST', {
        stepId: step.id, title: `${title}: part ${part}`, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: '2027-02-01', status: 'IN_PROGRESS',
        progressPercent: 0,
      });
      tasks.push(task.id);
    }
  }
  const alone = await api<WithId>(seed.token, '/tasks', 'POST', {
    stepId: steps[0], title: 'An idea from last week', owner: 'E2E Tester', priority: 'LOW', dueDate: '2027-02-01', status: 'NOT_STARTED', progressPercent: 0,
  });
  await api(seed.token, `/tasks/${alone.id}/archive`, 'POST');
  plan = { dream: dream.id, goal: goal.id, steps, tasks, alone: alone.id };
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

/** The plan as the server has it: archived or not, status and progress. */
async function snapshot() {
  const one = (path: string) => api<Row>(seed.token, path);
  const rows = await Promise.all([one(`/dreams/${plan.dream}`), one(`/goals/${plan.goal}`), ...plan.steps.map((id) => one(`/steps/${id}`)),
    ...[...plan.tasks, plan.alone].map((id) => one(`/tasks/${id}`))]);
  return rows.map(({ archived, title, status, progressPercent }) => ({ archived, title, status, progressPercent }));
}

/** The part V102 adds. The list behind it has older findings of its own, such as the grey of archived rows. */
async function expectAccessible(page: Page, part: string) {
  await settle(page); // a message fades in, and is lighter until then
  const { violations } = await new AxeBuilder({ page }).include(part).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 130)}`)).toEqual([]);
}

/** V98 (FR-98-01): "Show archived" stands in the list's Filters panel. */
async function showArchived(page: Page) {
  const box = page.getByRole('checkbox', { name: 'Show archived' });
  if (!(await box.isVisible())) await page.getByRole('button', { name: /^Filters/ }).click();
  await box.check();
}

const rowOf = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name });

async function rowAction(page: Page, name: string, menu: string, action: string) {
  await rowOf(page, name).getByRole('button', { name: menu }).click();
  await page.getByRole('menuitem', { name: action, exact: true }).click();
}

async function press(page: Page, name: string) {
  const answered = page.waitForResponse((response) => response.request().method() === 'DELETE' || (response.request().method() === 'POST' && /archive|restore/.test(response.url())));
  await page.getByRole('button', { name, exact: true }).click();
  expect((await answered).ok()).toBe(true);
}

test('a goal comes back with its 2 steps and 6 tasks, and nothing else (AC-102-01, -03, -04, -17)', async ({ page }) => {
  const before = await snapshot();
  await page.goto('/goals');
  await settle(page);
  await rowAction(page, 'Learn two AI', 'Goal actions', 'Archive');
  await expect(page.getByText(/also archives 2 steps and 6 tasks/)).toBeVisible();
  await press(page, 'Archive');
  expect((await snapshot()).filter((row) => row.archived)).toHaveLength(10);
  // One press on Undo.
  await press(page, 'Undo');
  await expect(page.getByText('Restored: 1 goal, 2 steps, 6 tasks.')).toBeVisible();
  expect(await snapshot()).toEqual(before);

  // Undo of the restore archives exactly the same nine again; then Restore from the list.
  await press(page, 'Undo');
  expect((await snapshot()).filter((row) => row.archived)).toHaveLength(10);
  await showArchived(page);
  await expect(rowOf(page, 'Learn two AI')).toHaveClass(/row-archived/);
  await rowOf(page, 'Learn two AI').getByRole('button', { name: 'Goal actions' }).click();
  await expect(page.getByRole('menuitem', { name: 'Restore' })).toBeVisible();
  await expect(page.locator('.MuiMenu-list .MuiDivider-root')).toBeVisible();
  const restored = page.waitForResponse('**/archive/restore');
  await page.getByRole('menuitem', { name: 'Restore' }).click();
  expect((await restored).ok()).toBe(true);
  expect(await snapshot()).toEqual(before);
});

test('one task of a group comes back with what is above it, and Restore all brings the rest', async ({ page }) => {
  const before = await snapshot();
  await api(seed.token, `/goals/${plan.goal}/archive`, 'POST');
  await page.goto('/tasks');
  await settle(page);
  await showArchived(page);
  await expect(rowOf(page, 'Practise on one paper: part one')).toBeVisible();
  await rowAction(page, 'Practise on one paper: part one', 'Task actions', 'Restore');
  await expect(page.getByText('Restored: 1 goal, 1 step, 1 task. Archived with it and still archived: 1 step, 5 tasks.')).toBeVisible();
  await expectAccessible(page, '.toast-stack');
  await press(page, 'Restore all');
  await expect(page.getByText('Restored: 1 step, 5 tasks.')).toBeVisible();
  expect(await snapshot()).toEqual(before);
});

test('an active dream comes back active from the Vision Map overview, and from its own Undo (AC-102-02, -14, -15)', async ({ page }) => {
  const before = await snapshot();
  await page.goto('/vision-map');
  await settle(page);
  await page.getByRole('button', { name: 'Actions for Become a researcher' }).first().click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await expect(page.getByText(/also archives 1 goal, 2 steps and 6 tasks/)).toBeVisible();
  await press(page, 'Archive');
  await press(page, 'Undo');
  await expect(page.getByText('Restored: 1 dream, 1 goal, 2 steps, 6 tasks.')).toBeVisible();
  expect(await snapshot()).toEqual(before);
});

test('Delete permanently names the record and its numbers, archived ones included (AC-102-07)', async ({ page }) => {
  await api(seed.token, `/goals/${plan.goal}/archive`, 'POST');
  await page.goto('/goals');
  await settle(page);
  await showArchived(page);
  await rowAction(page, 'Learn two AI', 'Goal actions', 'Delete permanently');
  await expect(page.getByText('Delete "Learn two AI research tools" for good? 2 steps and 7 tasks under it are deleted too, archived ones included. This cannot be undone.')).toBeVisible();
  await expectAccessible(page, '[role=dialog]');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await api(seed.token, `/goals/${plan.goal}/restore`, 'POST');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a task goes with one press, and the message fits with both of its buttons', async ({ page }) => {
    await api(seed.token, `/goals/${plan.goal}/archive`, 'POST');
    await page.goto(`/tasks/${plan.tasks[0]}`);
    await settle(page);
    await press(page, 'Restore');
    await expect(page.getByRole('button', { name: 'Restore all' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page, '.toast-stack');
    await press(page, 'Restore all');
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(page.getByText('Archived.', { exact: true })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await api<Row>(seed.token, `/tasks/${plan.tasks[0]}`)).archived).toBe(true);
  });
});

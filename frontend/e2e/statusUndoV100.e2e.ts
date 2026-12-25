import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, settle, signIn, type Seed } from './support';

/**
 * V100 phase 4 (AC-100-09 to AC-100-13): the status in the lists on a
 * computer, and Undo in every place of section 2.3, against the real server.
 * "Call the bank" is the only task of its step and goal, so completing it also
 * completes those (rule 11); Undo must open them again.
 */
type Saved = { id: number; title: string; status: string; progressPercent: number; blockerReason?: string | null };
let seed: Seed;
let taskId: number;

const read = (path: string) => api<Saved>(seed.token, path);
const task = () => read(`/tasks/${taskId}`);

test.beforeAll(async () => {
  seed = await createSeedAccount();
  taskId = (await api<{ content: Saved[] } | Saved[]>(seed.token, '/tasks?includeArchived=false').then((answer) => ('content' in answer ? answer.content : answer)))[0].id;
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test.beforeEach(async ({ page }) => {
  await api(seed.token, `/tasks/${taskId}/status`, 'PATCH', { status: 'IN_PROGRESS', manualOverride: true });
  await api(seed.token, '/progress-logs', 'POST', { relatedTaskId: taskId, progressPercentBefore: 0, progressPercentAfter: 40 });
  await api(seed.token, `/steps/${seed.stepId}/status`, 'PATCH', { status: 'IN_PROGRESS', manualOverride: false });
  await api(seed.token, `/goals/${seed.goalId}/status`, 'PATCH', { status: 'IN_PROGRESS', manualOverride: true });
  await signIn(page, seed.email);
});

const undo = (page: Page) => page.getByRole('button', { name: 'Undo', exact: true });

/** After any "done": all three are completed on the server; after Undo all three are as they were. */
async function undoesCompletely(page: Page) {
  await expect(undo(page)).toBeVisible();
  await expect.poll(async () => (await task()).status).toBe('COMPLETED');
  expect((await task()).progressPercent).toBe(100);
  expect((await read(`/steps/${seed.stepId}`)).status).toBe('COMPLETED');
  await undo(page).click();
  await expect(page.getByText('Undone: Call the bank')).toBeVisible();
  expect(await task()).toMatchObject({ status: 'IN_PROGRESS', progressPercent: 40 });
  expect((await read(`/steps/${seed.stepId}`)).status).toBe('IN_PROGRESS');
  expect((await read(`/goals/${seed.goalId}`)).status).toBe('IN_PROGRESS');
}

test('Tasks list on a computer: two presses, the row stays, Undo (AC-100-09, AC-100-11, FR-100-24)', async ({ page }) => {
  await page.goto('/tasks?status=IN_PROGRESS');
  await settle(page);
  const status = page.getByRole('button', { name: /^Status of Call the bank:/ });
  await status.click();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('menuitem', { name: 'Completed' }).click();
  await expect(status).toHaveAccessibleName('Status of Call the bank: Completed. Change it');
  await undoesCompletely(page);
  await expect(status).toHaveAccessibleName('Status of Call the bank: In Progress. Change it');
});

test('with the keyboard alone (NFR-100-04)', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  const status = page.getByRole('button', { name: /^Status of Call the bank:/ });
  await status.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(status).toHaveAccessibleName(/: Waiting\./);
  await expect(status).toBeFocused();
  await undo(page).focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await task()).status).toBe('IN_PROGRESS');
});

test('Blocked asks for the reason, and Undo brings the old one back (AC-100-12)', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  await page.getByRole('button', { name: /^Status of Call the bank:/ }).click();
  await page.getByRole('menuitem', { name: 'Blocked' }).click();
  await page.getByRole('textbox', { name: 'Blocker reason' }).fill('No papers yet');
  await page.getByRole('button', { name: 'Mark blocked' }).click();
  await expect.poll(task).toMatchObject({ status: 'BLOCKED', blockerReason: 'No papers yet' });
  await undo(page).click();
  await expect.poll(async () => (await task()).status).toBe('IN_PROGRESS');
  expect((await task()).blockerReason ?? '').toBe('');
});

for (const [name, path, title, record] of [
  ['steps', '/steps', 'Compare loans', () => read(`/steps/${seed.stepId}`)], ['goals', '/goals', 'Save a deposit', () => read(`/goals/${seed.goalId}`)],
] as const) {
  test(`the list of ${name} on a computer (AC-100-09, AC-100-11)`, async ({ page }) => {
    await page.goto(path);
    await settle(page);
    await page.getByRole('button', { name: new RegExp(`^Status of ${title}:`) }).click();
    await page.getByRole('menuitem', { name: 'Waiting' }).click();
    await expect.poll(async () => (await record()).status).toBe('WAITING');
    await undo(page).click();
    await expect.poll(async () => (await record()).status).toBe('IN_PROGRESS');
  });
}

test('the circle on the Dashboard (AC-100-10)', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await page.getByRole('checkbox', { name: 'Mark Call the bank as done' }).click();
  await undoesCompletely(page);
  await expect(page.getByRole('checkbox', { name: 'Mark Call the bank as done' })).toBeVisible();
});

test('Today', async ({ page }) => {
  await page.goto('/today');
  await settle(page);
  await page.getByRole('checkbox', { name: 'Complete Call the bank' }).click();
  await undoesCompletely(page);
  await expect(page.getByRole('checkbox', { name: 'Complete Call the bank' })).not.toBeChecked();
});

test('the board', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  await page.getByRole('button', { name: 'Board' }).click();
  await page.locator('article').filter({ hasText: 'Call the bank' }).getByRole('combobox', { name: 'Move to status' }).click();
  await page.getByRole('option', { name: 'Completed' }).click();
  await undoesCompletely(page);
});

test('the page of a task; the message goes with the page, and the follow-up question leaves Undo alone (FR-100-23, D-100-5)', async ({ page }) => {
  await page.goto(`/tasks/${taskId}`);
  await settle(page);
  const complete = async () => {
    await page.getByRole('button', { name: /^Status: In Progress/ }).click();
    await page.getByRole('menuitem', { name: 'Completed' }).click();
  };
  await complete();
  await undoesCompletely(page);
  await expect(page.getByRole('button', { name: /^Status: In Progress/ })).toBeVisible();
  await complete();
  await expect(undo(page)).toBeVisible();
  await page.waitForTimeout(8000);
  await expect(undo(page)).toBeVisible();
  await page.getByRole('navigation', { name: 'Sidebar' }).getByRole('link', { name: 'Goals' }).click();
  await expect(undo(page)).toHaveCount(0);
});

test('the Vision Map tree', async ({ page }) => {
  await page.goto(`/dreams/${seed.dreamId}`);
  await settle(page);
  const expand = page.getByRole('button', { name: 'Expand all' });
  if (await expand.count()) await expand.first().click();
  const row = page.getByRole('treeitem').filter({ hasText: 'Call the bank' }).last();
  await row.getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Completed' }).click();
  await undoesCompletely(page);
});

test('changed elsewhere in the meantime: Undo changes nothing and says so (FR-100-22)', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  await page.getByRole('button', { name: /^Status of Call the bank:/ }).click();
  await page.getByRole('menuitem', { name: 'Completed' }).click();
  await expect(undo(page)).toBeVisible();
  await api(seed.token, `/tasks/${taskId}/status`, 'PATCH', { status: 'PAUSED', manualOverride: true });
  await undo(page).click();
  await expect(page.getByText('"Call the bank" was changed elsewhere, so nothing was undone.')).toBeVisible();
  expect((await task()).status).toBe('PAUSED');
  await expect(page.getByRole('button', { name: /^Status of Call the bank: Paused/ })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the status sheet of the list has Undo too (AC-100-11, AC-100-13)', async ({ page }) => {
    await page.goto('/tasks');
    await settle(page);
    await page.getByRole('button', { name: /^Status of Call the bank:/ }).click();
    await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: /Completed/ }).click();
    await undoesCompletely(page);
  });
});

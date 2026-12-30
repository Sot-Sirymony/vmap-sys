import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, signIn, type Seed } from './support';

/**
 * V121: what is done in the drawer or in a window stays on the page the person is on: linked records open in the same
 * drawer, and add, edit and write open in a window over it.
 */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, seed.email);
});

const drawer = (page: Page) => page.locator('.record-drawer');
const title = (page: Page) => drawer(page).locator('h1');
const windowNamed = (page: Page, name: string | RegExp) => page.getByRole('dialog', { name });
const address = (page: Page) => new URL(page.url()).pathname + new URL(page.url()).search;

async function openTask(page: Page) {
  await page.goto('/tasks');
  await page.getByRole('button', { name: 'Call the bank', exact: true }).or(page.getByRole('link', { name: 'Call the bank', exact: true })).first().click();
  await expect(title(page)).toHaveText('Call the bank');
}

test('linked records open in the same drawer, and Back and Close return (AC-121-01, AC-121-02)', async ({ page }) => {
  await openTask(page);
  await drawer(page).getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Save a deposit' }).click();
  await expect(title(page)).toHaveText('Save a deposit');
  expect(address(page)).toMatch(/^\/tasks\?open=\d+&openKind=goal$/);

  await drawer(page).getByRole('button', { name: /^Back to T-/ }).click();
  await expect(title(page)).toHaveText('Call the bank');

  await drawer(page).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(drawer(page)).toHaveCount(0);
  expect(address(page)).toBe('/tasks');
});

test('add from the drawer opens a window over it, and the drawer stays (AC-121-03)', async ({ page }) => {
  await page.goto(`/steps?open=${seed.stepId}&openKind=step`);
  const add = drawer(page).getByRole('group', { name: 'Add to this step' });

  await add.getByRole('link', { name: 'Task' }).click();
  const taskWindow = windowNamed(page, 'Create task');
  await expect(taskWindow).toBeVisible();
  await taskWindow.getByRole('textbox', { name: /^Title/ }).fill('Ask for the rate sheet');
  await page.screenshot({ path: 'test-results/v121-task-window.png' });
  await taskWindow.locator('input[type=date]').last().fill('2030-01-15');
  await taskWindow.getByRole('button', { name: 'Create task', exact: true }).click();
  await expect(taskWindow).toHaveCount(0);
  await expect(drawer(page).getByRole('link', { name: 'Ask for the rate sheet' })).toBeVisible();
  expect(address(page)).toBe(`/steps?open=${seed.stepId}&openKind=step`);

  await add.getByRole('link', { name: 'Obstacle' }).click();
  const obstacleWindow = windowNamed(page, 'Add obstacle');
  await expect(obstacleWindow).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(obstacleWindow).toHaveCount(0);
  await expect(drawer(page)).toBeVisible();

  await add.getByRole('link', { name: 'Partner' }).click();
  await expect(windowNamed(page, 'Add person')).toBeVisible();
  await page.screenshot({ path: 'test-results/v121-partner-over-drawer.png' });
  await windowNamed(page, 'Add person').getByRole('button', { name: 'Close' }).click();
  expect(address(page)).toBe(`/steps?open=${seed.stepId}&openKind=step`);
});

test('a linked blocker opens in the drawer, and Edit opens over it (AC-121-04)', async ({ page }) => {
  await openTask(page);
  await drawer(page).getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: /^S-/ }).click();
  await drawer(page).getByRole('button', { name: /^Obstacles/ }).click();
  await drawer(page).getByRole('link', { name: 'Need funding' }).first().click();
  await expect(drawer(page).getByRole('heading', { name: 'Need funding' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/tasks');

  await drawer(page).getByRole('button', { name: 'Edit', exact: true }).click();
  const edit = windowNamed(page, 'Edit obstacle');
  await expect(edit).toBeVisible();
  await page.screenshot({ path: 'test-results/v121-edit-over-drawer.png' });
  await expectNoAccessibilityViolations(page);
  await page.keyboard.press('Escape');
  await expect(edit).toHaveCount(0);
  await expect(drawer(page)).toBeVisible();
});

test('the dream and the area of a record open in the drawer, with a way to the map (AC-121-05, FR-142-09)', async ({ page }) => {
  await openTask(page);
  const path = drawer(page).getByRole('navigation', { name: 'Breadcrumb' });
  await path.getByRole('link', { name: 'Own a home' }).click();
  await expect(drawer(page).locator('h1')).toHaveText('Own a home');
  await expect(drawer(page).getByRole('link', { name: 'Open the map' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/tasks');

  await path.getByRole('link', { name: 'Career' }).click();
  await expect(drawer(page).locator('h1')).toHaveText('Career');
  await drawer(page).getByRole('button', { name: /^Back to D-/ }).click();
  await expect(drawer(page).locator('h1')).toHaveText('Own a home');
  await drawer(page).getByRole('button', { name: /^Back to T-/ }).click();
  await expect(path.getByRole('link', { name: 'Own a home' })).toBeVisible();
});

test('adding from a row menu keeps the list, and the message shows what was added (AC-121-10)', async ({ page }) => {
  await page.goto('/goals');
  await page.getByRole('button', { name: /^(Actions|Goal actions|More)/ }).first().click();
  await page.getByRole('menuitem', { name: 'Add step' }).click();
  const form = windowNamed(page, 'Create step');
  await form.getByRole('textbox', { name: /^Title/ }).fill('Open a savings account');
  await form.locator('input[type=date]').first().fill('2030-01-15');
  await form.getByRole('button', { name: 'Create step', exact: true }).click();
  await expect(form).toHaveCount(0);
  expect(address(page)).toBe('/goals');
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await expect(title(page)).toHaveText('Open a savings account');
  expect(new URL(page.url()).pathname).toBe('/goals');
});

test('a step added from the blocker form is chosen there, and what was typed stays (AC-121-08)', async ({ page }) => {
  const email = `e2e-v121-${Date.now()}@example.invalid`;
  const password = 'Steady-Harbor-Lamp-42';
  const { token } = await api<{ token: string }>(null, '/auth/register', 'POST', { fullName: 'E2E Tester', email, password });
  const area = await api<{ id: number }>(token, '/vision-areas', 'POST', { name: 'Health', priority: 'HIGH', status: 'ACTIVE' });
  const dream = await api<{ id: number }>(token, '/dreams', 'POST', {
    visionAreaId: area.id, title: 'Run a race', whyImportant: 'To be well', successDefinition: 'Finish line', letterRank: 'A',
    dreamType: 'LONG_TERM', priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  await api(token, '/goals', 'POST', {
    dreamId: dream.id, title: 'Run five kilometres', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  await page.context().clearCookies();
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await signIn(page, email);

  await page.goto('/obstacles');
  await page.getByRole('button', { name: /Add with details|Add your first|Add obstacle/ }).first().click();
  const outer = windowNamed(page, 'Add obstacle');
  const blocking = outer.getByRole('textbox', { name: /What is blocking you/ });
  await blocking.fill('No time in the evening');
  await outer.getByRole('link', { name: 'Add a step first' }).click();
  const inner = windowNamed(page, 'Create step');
  await inner.getByRole('textbox', { name: /^Title/ }).fill('Plan the week');
  await inner.locator('input[type=date]').first().fill('2030-01-15');
  await page.screenshot({ path: 'test-results/v121-window-over-window.png' });
  await inner.getByRole('button', { name: 'Create step', exact: true }).click();
  await expect(inner).toHaveCount(0);
  await expect(blocking).toHaveValue('No time in the evening');
  await expect(outer.getByText('Plan the week')).toBeVisible();
  expect(address(page)).toBe('/obstacles');
});

test('a message written from a task stays linked to it (AC-121-06)', async ({ page }) => {
  await openTask(page);
  await drawer(page).getByRole('group', { name: 'Add to this task' }).getByRole('link', { name: 'Message' }).click();
  const form = windowNamed(page, 'Write a message');
  await expect(form).toBeVisible();
  await form.getByRole('textbox', { name: /What you are asking for/ }).fill('A second look at the rates');
  await form.getByRole('button', { name: 'Save message', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(drawer(page)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/tasks');
  const saved = await api<{ content: { relatedTaskId: number | null; relatedGoalId: number | null }[] }>(seed.token, '/communication-messages?size=50', 'GET');
  expect(saved.content.some((message) => message.relatedTaskId !== null && message.relatedGoalId === seed.goalId)).toBe(true);
});

test('a blocked item opens over the Dashboard, and closing returns to the list (AC-121-09)', async ({ page }) => {
  const tasks = await api<{ id: number; title: string }[] | { content: { id: number; title: string }[] }>(seed.token, '/tasks', 'GET');
  const call = (Array.isArray(tasks) ? tasks : tasks.content).find((task) => task.title === 'Call the bank')!;
  const current = await api<object>(seed.token, `/tasks/${call.id}`, 'GET');
  await api(seed.token, `/tasks/${call.id}`, 'PUT', { ...current, status: 'BLOCKED', blockerReason: 'The bank is closed' });
  await page.goto('/?show=blocked');
  const list = windowNamed(page, 'Blocked');
  await list.getByRole('link', { name: /Call the bank/ }).click();
  await expect(title(page)).toHaveText('Call the bank');
  expect(new URL(page.url()).pathname).toBe('/');
  await page.screenshot({ path: 'test-results/v121-blocked-over-dashboard.png' });
  await drawer(page).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(drawer(page)).toHaveCount(0);
  await expect(list).toBeVisible();
});

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, today, type Seed,
} from './support';

/** V115 phase 3: from the map to a record, on to the next one, and back to the map (AC-115-06 to AC-115-11, AC-115-14). */
let seed: Seed;
let taskId: number;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const tasks = await api<{ content: { id: number; title: string }[] }>(seed.token, '/tasks');
  taskId = tasks.content.find((task) => task.title === 'Call the bank')!.id;
  for (const title of ['Write to the bank', 'Read the offer']) {
    await api(seed.token, '/tasks', 'POST', {
      stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
    });
  }
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const drawer = (page: Page) => page.locator('.record-drawer');
const title = (page: Page) => drawer(page).locator('h1');

/** The new row; the rest of the drawer has older findings that V115 did not touch. */
async function expectWayAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('.record-way')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
}

test('from a task to its step and goal, back twice, and the map never closed (AC-115-06)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto(`/dreams/${seed.dreamId}`);
  await page.locator('.map-title', { hasText: 'Call the bank' }).click();
  await expect(title(page)).toHaveText('Call the bank');
  const path = drawer(page).getByRole('navigation', { name: 'Breadcrumb' });
  await path.getByRole('link', { name: /^S-/ }).click();
  await expect(title(page)).toHaveText('Compare loans');
  await path.getByRole('link', { name: 'Save a deposit' }).click();
  await expect(title(page)).toHaveText('Save a deposit');
  await page.goBack();
  await page.goBack();
  await expect(title(page)).toHaveText('Call the bank');
  await expect(page.locator('.map-goals')).toBeAttached();
  expect(new URL(page.url()).pathname).toBe(`/dreams/${seed.dreamId}`);
});

test('Next goes through the tasks and keeps what is typed (AC-115-07, AC-115-14)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto(`/steps?open=${seed.stepId}&openKind=step`);
  await drawer(page).getByRole('link', { name: 'Call the bank' }).click();
  await expect(drawer(page).getByText('Task 1 of 3')).toBeVisible();
  await drawer(page).getByRole('button', { name: 'Edit Description' }).click();
  await drawer(page).getByRole('textbox', { name: 'Description' }).fill('Ask about the rate');
  await drawer(page).getByRole('button', { name: /^Next: / }).click();
  await expect(title(page)).toHaveText('Write to the bank');
  await expect(title(page)).toBeFocused();
  await drawer(page).getByRole('button', { name: /^Next: / }).click();
  await expect(drawer(page).getByText('Task 3 of 3')).toBeVisible();
  await expect(drawer(page).getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
  await expectWayAccessible(page);
  await drawer(page).getByRole('button', { name: /^Previous: / }).click();
  await expect(drawer(page).getByText('Task 2 of 3')).toBeVisible();
  await drawer(page).getByRole('button', { name: /^Previous: / }).click();
  await expect(drawer(page).getByText('Task 1 of 3')).toBeVisible();
  await drawer(page).getByRole('button', { name: 'Restore what you typed' }).click();
  await expect(drawer(page).getByRole('textbox', { name: 'Description' })).toHaveValue('Ask about the rate');
});

test('Show on the map marks the row, from the page of a task (AC-115-08)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto(`/tasks/${taskId}`);
  await page.getByRole('link', { name: 'Show on the map' }).click();
  await expect(page.locator('.map-row--shown')).toContainText('Call the bank');
  await expect(page).toHaveURL(new RegExp(`/dreams/${seed.dreamId}\\?show=task-${taskId}$`));
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('the way on fits, and leads to the map', async ({ page }) => {
    await signIn(page, seed.email);
    await page.goto(`/tasks?open=${taskId}&openKind=task`);
    await expect(drawer(page).getByText('Task 1 of 3')).toBeVisible();
    await settle(page);
    await expectNoSidewaysScroll(page);
    await expectWayAccessible(page);
    await drawer(page).getByRole('link', { name: 'Show on the map' }).tap();
    await expect(drawer(page)).toHaveCount(0);
    await expect(page.locator('.map-row--shown')).toContainText('Call the bank');
  });
});

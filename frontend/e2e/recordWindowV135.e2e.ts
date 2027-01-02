import { expect, test, type Page } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed,
} from './support';

/** BRD 135: one window for a dream, goal, step and task: its size, saving, asking before changes are lost, and a phone. */
let seed: Seed;
let taskId: number;

test.setTimeout(30000);
test.beforeAll(async () => {
  seed = await createSeedAccount();
  taskId = (await api<{ content: { id: number }[] }>(seed.token, '/tasks')).content[0].id;
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const drawer = (page: Page) => page.locator('.record-drawer');
const openTask = async (page: Page) => {
  await page.goto(`/tasks?open=${taskId}&openKind=task`);
  await expect(drawer(page).locator('h1')).toHaveText('Call the bank');
};
const save = (page: Page) => drawer(page).getByRole('button', { name: 'Save changes' });

test('has the size of the design, and Expand uses the whole screen (AC-135-01)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, seed.email);
  await openTask(page);
  await settle(page);
  const width = async (selector: string) => Math.round((await page.locator(selector).boundingBox())!.width);
  expect(await width('.record-drawer')).toBe(1170);
  expect(await width('.record-side')).toBe(365);
  await drawer(page).getByRole('button', { name: 'Expand' }).click();
  await expect.poll(() => width('.record-drawer')).toBe(1412);
  await drawer(page).getByRole('button', { name: 'Make smaller' }).click();
  await expect.poll(() => width('.record-drawer')).toBe(1170);
});

test('changes are saved together, and are there after a reload (AC-135-02)', async ({ page }) => {
  await signIn(page, seed.email);
  await openTask(page);
  await expect(save(page)).toBeDisabled();
  await drawer(page).getByRole('textbox', { name: 'Description' }).fill('Ask three banks');
  await drawer(page).getByRole('slider', { name: 'Progress %' }).fill('60');
  await expect(drawer(page).getByText('Unsaved changes')).toBeVisible();
  await save(page).click();
  await expect(drawer(page).getByText('All changes saved')).toBeVisible();
  await page.reload();
  await expect(drawer(page).getByRole('textbox', { name: 'Description' })).toHaveValue('Ask three banks');
  await expect(drawer(page).getByRole('slider', { name: 'Progress %' })).toHaveValue('60');
});

test('Escape asks before changes are lost (AC-135-03)', async ({ page }) => {
  await signIn(page, seed.email);
  await openTask(page);
  await drawer(page).getByRole('textbox', { name: 'Next action' }).fill('Bring the papers');
  await page.keyboard.press('Escape');
  const question = page.getByRole('dialog', { name: 'Discard your changes?' });
  await question.getByRole('button', { name: 'Keep editing' }).click();
  await expect(drawer(page).getByRole('textbox', { name: 'Next action' })).toHaveValue('Bring the papers');
  await page.keyboard.press('Escape');
  await question.getByRole('button', { name: 'Discard changes' }).click();
  await expect(drawer(page)).toHaveCount(0);
  await openTask(page);
  await expect(drawer(page).getByRole('textbox', { name: 'Next action' })).toHaveValue('');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`a step, a task, an obstacle and a dream have no accessibility problems in ${colorScheme} (AC-135-06)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await signIn(page, seed.email);
    await page.goto(`/steps?open=${seed.stepId}&openKind=step`);
    await expect(drawer(page).locator('h1')).toHaveText('Compare loans');
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await openTask(page);
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await page.goto('/obstacles');
    await page.getByText('Need funding').first().click();
    await expect(drawer(page).locator('h1')).toHaveText('Need funding');
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await page.goto(`/dreams/${seed.dreamId}?edit=dream-${seed.dreamId}`);
    await expect(page.locator('.record-form')).toBeVisible();
    await settle(page);
    await expectNoAccessibilityViolations(page);
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('the window fills the screen in one column (AC-135-07)', async ({ page }) => {
    await signIn(page, seed.email);
    await openTask(page);
    await settle(page);
    expect(await drawer(page).boundingBox()).toEqual({ x: 0, y: 0, width: 360, height: 740 });
    await expectNoSidewaysScroll(page);
    const [main, side] = await Promise.all(['.record-main', '.record-side'].map((part) => page.locator(part).boundingBox()));
    expect(side!.y).toBeGreaterThanOrEqual(main!.y + main!.height - 1);
    await drawer(page).getByRole('textbox', { name: 'Description' }).fill('From my phone');
    await save(page).tap();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    await page.goto(`/dreams/${seed.dreamId}?edit=dream-${seed.dreamId}`);
    await expect(page.locator('.record-form')).toBeVisible();
    await settle(page);
    expect((await page.locator('.record-form-window').boundingBox())!.width).toBe(360);
  });
});

test('a comment on a step stays after a reload, and Undo brings a removed one back (AC-138-01, AC-138-02)', async ({ page }) => {
  const stepId = (await api<{ id: number }[]>(seed.token, '/steps'))[0].id;
  await signIn(page, seed.email);
  await page.goto(`/steps?open=${stepId}&openKind=step`);
  await drawer(page).getByRole('textbox', { name: 'New comment' }).fill('The first bank was closed');
  await drawer(page).getByRole('button', { name: 'Add comment' }).click();
  const comment = drawer(page).locator('.record-activity-note', { hasText: 'The first bank was closed' });
  await expect(comment).toBeVisible();
  await page.reload();
  await expect(comment).toBeVisible();
  await page.setViewportSize({ width: 360, height: 780 });
  await settle(page);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await drawer(page).getByRole('button', { name: 'Remove comment' }).click();
  await expect(comment).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(comment).toBeVisible();
});

test('a comment on a dream is saved at once, and stays after a reload (AC-139-01, AC-139-02)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto(`/dreams/${seed.dreamId}?edit=dream-${seed.dreamId}`);
  const comments = page.getByRole('dialog').getByRole('region', { name: 'Comments' });
  await comments.getByRole('textbox', { name: 'New comment' }).fill('Start with the deposit');
  await comments.getByRole('button', { name: 'Add comment' }).click();
  const comment = comments.locator('.record-activity-note', { hasText: 'Start with the deposit' });
  await expect(comment).toBeVisible();
  await page.goto(`/dreams/${seed.dreamId}?edit=dream-${seed.dreamId}`);
  await expect(comment).toBeVisible();
  await page.setViewportSize({ width: 360, height: 780 });
  await settle(page);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await comments.getByRole('button', { name: 'Remove comment' }).click();
  await expect(comment).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(comment).toBeVisible();
});

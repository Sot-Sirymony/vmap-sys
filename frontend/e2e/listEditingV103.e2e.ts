import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, settle, signIn, type Seed } from './support';

/** V103: several records from the bar, and values changed where they stand, against the real server. */
type Task = { id: number; title: string; priority: string; dueDate: string; status: string };
let seed: Seed;
let taskId: number;

const task = () => api<Task>(seed.token, `/tasks/${taskId}`);
const plus = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  const listed = await api<{ content?: Task[] } | Task[]>(seed.token, '/tasks?includeArchived=false');
  taskId = (Array.isArray(listed) ? listed : listed.content!)[0].id;
  await signIn(page, seed.email);
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

test('priority and date in two presses, the row stays, Undo (AC-103-09)', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  const priority = page.getByRole('button', { name: /^Priority of Call the bank:/ });
  const row = page.getByRole('row', { name: /Call the bank/ });
  const height = (await row.boundingBox())!.height;
  await priority.click();
  await page.getByRole('menuitem', { name: 'Low' }).click();
  await expect.poll(async () => (await task()).priority).toBe('LOW');
  await expect(priority).toHaveAccessibleName(/^Priority of Call the bank: low/i);
  expect(Math.abs((await row.boundingBox())!.height - height)).toBeLessThan(2);

  await page.getByRole('button', { name: /^Due date of Call the bank:/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Tomorrow' }).click();
  await expect.poll(async () => (await task()).dueDate).toBe(plus(1));
  // A second change to the same row replaces the first message.
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(1);
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(async () => (await task()).dueDate).toBe(plus(0));
  expect((await task()).priority).toBe('LOW');
});

test('a step date before its task is refused under the row, with the earliest date (AC-103-10)', async ({ page }) => {
  await api(seed.token, `/tasks/${taskId}`, 'PUT', { ...(await task()), dueDate: plus(10) });
  await api(seed.token, `/steps/${seed.stepId}`, 'PUT', { ...(await api<object>(seed.token, `/steps/${seed.stepId}`)), targetDate: plus(20) });
  await page.goto('/steps');
  await settle(page);
  await page.getByRole('button', { name: /^Target date of Compare loans:/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Tomorrow' }).click();
  await expect(page.getByRole('alert')).toContainText('The earliest date is');
  await page.getByRole('button', { name: /^Use / }).click();
  await expect.poll(async () => (await api<{ targetDate: string }>(seed.token, `/steps/${seed.stepId}`)).targetDate).toBe(plus(10));
});

test('several records from the bar, with one Undo (AC-103-02)', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  await page.getByRole('checkbox', { name: 'Select Call the bank' }).check();
  await page.locator('.bulk-actions-bar').getByRole('button', { name: 'Status', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Completed' }).click();
  await expect.poll(async () => (await task()).status).toBe('COMPLETED');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(async () => (await task()).status).toBe('NOT_STARTED');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

  test('the date opens a sheet with the priority, and nothing scrolls sideways', async ({ page }) => {
    await page.goto('/tasks');
    await settle(page);
    await page.getByRole('button', { name: /^Due date of Call the bank:/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Due date: Call the bank' });
    await expectNoAccessibilityViolations(page);
    await sheet.getByRole('button', { name: 'Medium' }).click();
    await expect.poll(async () => (await task()).priority).toBe('MEDIUM');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'test-results/v103-phone.png' });
  });
});

test('with the keyboard alone: go to a row, set the priority, undo it (AC-103-12)', async ({ page }) => {
  await page.goto('/tasks');
  await settle(page);
  await page.keyboard.press('j');
  await page.keyboard.press('p');
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await task()).priority).toBe('HIGH');
  await expect(page.getByRole('row', { name: /Call the bank/ })).toBeFocused();
  // The server can have saved before the page shows the message that u presses.
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
  await page.keyboard.press('u');
  await expect.poll(async () => (await task()).priority).toBe('CRITICAL');
  await page.keyboard.press('d');
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Today' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await task()).dueDate).toBe(plus(1));
});

test('a hidden column stays hidden after a reload, and the titles are not narrower (AC-103-14)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/goals');
  await settle(page);
  const title = page.getByRole('columnheader', { name: 'Goal', exact: true });
  const width = (await title.boundingBox())!.width;
  await page.getByRole('button', { name: 'Columns' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Rank' }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await settle(page);
  await expect(page.getByRole('columnheader', { name: 'Rank' })).toHaveCount(0);
  expect((await title.boundingBox())!.width).toBeGreaterThanOrEqual(width - 1);
});

test.describe('selecting on a phone', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

  test('Select, three tasks, one priority; Back leaves (AC-103-13)', async ({ page }) => {
    for (const title of ['Visit the branch', 'Read the offer']) {
      await api(seed.token, '/tasks', 'POST', {
        stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'CRITICAL', dueDate: plus(0), status: 'NOT_STARTED', progressPercent: 0,
      });
    }
    await page.goto('/tasks');
    await settle(page);
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    for (const title of ['Call the bank', 'Visit the branch', 'Read the offer']) {
      await page.getByRole('checkbox', { name: `Select ${title}` }).check();
    }
    const bar = page.locator('.bulk-actions-bar--phone');
    const box = (await bar.boundingBox())!;
    const menu = (await page.locator('.bottom-nav').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(menu.y + 1);
    await expectNoAccessibilityViolations(page);
    await page.screenshot({ path: 'test-results/v103-select.png' });
    await bar.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Low' }).click();
    await expect.poll(async () => (await task()).priority).toBe('LOW');
    await page.goBack();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page).toHaveURL(/\/tasks$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

test('table width at 1280 px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of ['/tasks', '/goals', '/steps', '/dreams', '/obstacles', '/partners']) {
    await page.goto(path);
    await settle(page);
    const overflow = await page.getByRole('region', { name: 'Records' }).evaluate((node) => node.scrollWidth - node.clientWidth);
    console.log(path, 'table overflow', overflow);
    await page.screenshot({ path: `test-results/v103${path}.png` });
  }
});

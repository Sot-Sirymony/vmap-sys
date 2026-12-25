import { expect, test, type Page } from '@playwright/test';
import { api, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle as loaded, signIn, today, type Seed } from './support';

/** V99 (AC-99-06 to -10, -13; NFR-99-02, -05): from sign-in to the first task, with AI off. */
const SIZES = [{ name: 'laptop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }, { name: 'small phone', width: 360, height: 640 }];

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** A person who has just joined: an account and nothing else. */
async function newPerson(): Promise<Seed> {
  const email = `e2e-new-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.invalid`;
  const { token } = await api<{ token: string }>(null, '/auth/register', 'POST', { fullName: 'E2E Newcomer', email, password: 'Steady-Harbor-Lamp-42' });
  return { email, token, dreamId: 0, goalId: 0, stepId: 0, partnerId: 0 };
}

/** Loaded, and the short fade of a page is over. */
async function settle(page: Page) {
  await loaded(page);
  await page.waitForTimeout(500);
}

const blueButtons = (page: Page) => page.locator('main .MuiButton-contained.MuiButton-colorPrimary:visible');
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
/** What lies on top at the middle and the four corners of a button: the button itself, or something that covers it. */
async function expectNotCovered(page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true });
  await button.scrollIntoViewIfNeeded();
  const covered = await button.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const at = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]];
    return at.map(([x, y]) => document.elementFromPoint(box.left + box.width * x, box.top + box.height * y))
      .filter((top) => top !== element && !element.contains(top)).map((top) => top?.outerHTML.slice(0, 120));
  });
  expect(covered, `"${name}" is covered`).toEqual([]);
}

for (const size of SIZES) {
  test.describe(`${size.name}, ${size.width} × ${size.height}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('sign-in to the first task, one blue button at a time', async ({ page }) => {
      const person = await newPerson();
      await signIn(page, person.email);
      await page.goto('/today');
      await settle(page);
      await expect(page.getByRole('heading', { name: "Welcome. Let's turn one dream into a plan." })).toBeVisible();
      await expect(blueButtons(page)).toHaveText(['Start my first dream']);
      await expect(page.getByText(/\bdue\b|Daily Log|Close the day/).locator('visible=true').and(page.locator('main *'))).toHaveCount(0);
      await expectNoAccessibilityViolations(page);
      await expectNoSidewaysScroll(page);

      await press(page, 'Start my first dream');
      await page.getByRole('button', { name: 'Career', exact: true }).click();
      await expect(blueButtons(page)).toHaveText(['Next']);
      await press(page, 'Next');
      await expect(page.getByText('AI suggestions are off.')).toHaveCount(1);
      await expect(blueButtons(page)).toHaveText(['Save my dream and plan']);
      await page.getByRole('textbox', { name: 'Dream' }).fill('Become a researcher');
      await page.getByRole('textbox', { name: 'Why it matters' }).fill('Better care for my town');
      await page.getByRole('textbox', { name: 'What success looks like' }).fill('One published paper');
      await page.getByLabel('Target date').fill(inDays(300));
      // The button has just come on; its colour fades in.
      await page.waitForTimeout(500);
      await expectNoAccessibilityViolations(page);
      await expectNoSidewaysScroll(page);
      await press(page, 'Save my dream and plan');
      await page.waitForURL(/\/dreams\/\d+\/build/);
      await settle(page);

      // Today shows what comes next, and leads back to the right stage (AC-99-08).
      await page.goto('/today');
      await settle(page);
      await expect(page.getByRole('region', { name: 'Your first plan' })).toBeVisible();
      await expect(page.getByText('Create your first dream')).toHaveCount(0);
      await expect(blueButtons(page)).toHaveText(['Add goals']);
      await expectNoAccessibilityViolations(page);
      await expectNoSidewaysScroll(page);
      await press(page, 'Add goals');
      await expect(page.getByRole('heading', { name: '3. Goals' })).toBeVisible();

      await press(page, 'Add a goal');
      await page.getByRole('textbox', { name: /^Goal/ }).fill('Finish a statistics course');
      await page.getByRole('textbox', { name: /^How you'll know it's done/ }).fill('I pass the exam');
      await page.getByLabel('By when').fill(inDays(200));
      await expectNotCovered(page, 'Next');
      await press(page, 'Next');
      await press(page, 'Add a step');
      await page.getByRole('textbox', { name: /^Step/ }).fill('Choose a course');
      await expectNotCovered(page, 'Next');
      await press(page, 'Next');
      // A phone shows the steps as a list to choose from.
      const broken = page.getByRole('button', { name: 'Choose a course · Simple · Break into tasks' });
      if (await broken.isVisible()) {
        await broken.click();
      } else {
        await page.getByRole('combobox', { name: 'Step', exact: true }).click();
        await page.getByRole('option', { name: 'Choose a course · Simple · Break into tasks' }).click();
      }
      await page.getByRole('textbox', { name: 'One task per line' }).fill('Compare two courses');
      await press(page, 'Add');
      await expectNotCovered(page, 'Next');
      await press(page, 'Next');
      await settle(page);
      await page.getByRole('button', { name: 'Suggest dates' }).click();
      await page.getByRole('dialog', { name: 'Check these dates' }).getByRole('button', { name: 'Apply' }).click();
      await expectNotCovered(page, 'Next');
      await press(page, 'Next');
      const add = page.getByRole('button', { name: /^Add plan/ });
      await expect(add).toBeVisible();
      await settle(page);
      // The rule check answers after a moment; keep each Your call item it lists.
      await expect(async () => {
        const keep = page.getByRole('button', { name: /^Keep as is/ });
        while (await keep.count() > 0) await keep.first().click();
        await expect(add).toBeEnabled({ timeout: 500 });
      }).toPass({ timeout: 15_000 });
      await add.click();
      await expect(page.locator('#pb-added-title')).toBeVisible();

      // The first task exists, so the block is gone (AC-99-09).
      await page.goto('/today');
      await settle(page);
      await expect(page.getByText('Your first plan')).toHaveCount(0);
      await expect(page.getByText(/^Welcome/)).toHaveCount(0);
      const tasks = await api<{ content?: unknown[] }>(person.token, '/tasks?includeArchived=false');
      expect(tasks.content ?? tasks).toHaveLength(1);
    });

    test('Create task without a step says what is needed, and comes back to the task form (AC-99-10)', async ({ page }) => {
      const person = await newPerson();
      const area = await api<{ id: number }>(person.token, '/vision-areas', 'POST', { name: 'Career', priority: 'HIGH', status: 'ACTIVE' });
      const dream = await api<{ id: number }>(person.token, '/dreams', 'POST', {
        visionAreaId: area.id, title: 'Own a home', dreamType: 'LONG_TERM', priority: 'HIGH', status: 'IDEA', scheduleMode: 'BOTTOM_UP' });
      await api(person.token, '/goals', 'POST', {
        dreamId: dream.id, title: 'Save a deposit', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP' });
      await signIn(page, person.email);
      await page.goto('/tasks');
      await settle(page);
      await press(page, 'Create task');
      const dialog = page.getByRole('dialog', { name: 'One thing first' });
      await expect(dialog).toContainText('A task belongs to a step. Create a step first.');
      // The window fades in; its colours are right once it stands.
      await page.waitForTimeout(500);
      await expectNoAccessibilityViolations(page);
      await dialog.getByRole('button', { name: 'Create a step' }).click();

      const step = page.getByRole('dialog');
      await step.getByRole('textbox', { name: /^Title/ }).fill('Compare loans');
      await step.getByLabel(/^Target Date/).fill(today);
      await step.getByRole('button', { name: 'Create step', exact: true }).click();
      await page.waitForURL(/\/tasks/);
      const task = page.getByRole('dialog');
      await expect(task.getByRole('button', { name: 'Create task', exact: true })).toBeVisible();
      await task.getByRole('textbox', { name: /^Title/ }).fill('Call the bank');
      await task.getByLabel(/^Due Date/i).first().fill(today);
      await task.getByRole('button', { name: 'Create task', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    });
  });
}

test('Create task with nothing at all leads through the guide and back to the task form', async ({ page }) => {
  await signIn(page, (await newPerson()).email);
  await page.goto('/tasks');
  await settle(page);
  await press(page, 'Create task');
  await page.getByRole('dialog').getByRole('button', { name: 'Start my first dream' }).click();
  await page.getByRole('button', { name: 'Health', exact: true }).click();
  await press(page, 'Next');
  await page.getByRole('textbox', { name: 'Dream' }).fill('Run a half marathon');
  await press(page, 'Save my dream and plan');
  // The task still waits for a goal and a step.
  await expect(page.getByRole('dialog', { name: 'One thing first' })).toContainText('Create a goal first.');
});

test('empty lists start with the explanation, without filters (FR-99-23)', async ({ page }) => {
  await signIn(page, (await newPerson()).email);
  for (const address of ['/dreams', '/goals', '/steps', '/tasks', '/vision-areas', '/helpers', '/partners', '/obstacles', '/reviews/history']) {
    await page.goto(address);
    await settle(page);
    await expect(page.locator('main .filter-panel, main .view-toggle').locator('visible=true'), address).toHaveCount(0);
  }
});

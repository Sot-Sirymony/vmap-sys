import { expect, test, type Locator, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V94 (AC-94-01, -04, -06, -07, -08, -15): an action started in a dialog shows its
 * error in that dialog, on a computer and on a small phone.
 */
const SIZES = [{ width: 1280, height: 800 }, { width: 360, height: 740 }];
const UNREACHABLE = 'VMS could not be reached. Check your internet connection and try again.';

type Item = { id: number; code: string; title: string };
let seed: Seed;

const addTask = (title: string) => api<Item>(seed.token, '/tasks', 'POST', {
  stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'HIGH', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
});
const goalsNamed = async (title: string) => (await api<Item[] | { content: Item[] }>(seed.token, '/goals?page=0&size=200').then(
  (answer) => (Array.isArray(answer) ? answer : answer.content))).filter((goal) => goal.title === title);

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const dialog = (page: Page) => page.getByRole('dialog');
const titleBox = (page: Page) => dialog(page).getByRole('textbox', { name: /title/i }).first();
/** The general message, which sits above the buttons. */
const reason = (page: Page) => dialog(page).getByRole('alert');

/** Nothing of the failure shows on the page behind the dialog. */
async function expectOnlyInside(page: Page, text: string | RegExp) {
  await expect(reason(page).filter({ hasText: text })).toBeVisible();
  expect(await page.locator('[role=alert]').filter({ hasText: text }).evaluateAll(
    (alerts) => alerts.filter((alert) => !alert.closest('[role=dialog]')).length)).toBe(0);
}

/** AC-94-15: the message is on the screen as it is, without scrolling to it. */
async function expectInView(page: Page, message: Locator) {
  await expect(message).toBeInViewport({ ratio: 0.99 });
  await expectNoSidewaysScroll(page);
}

async function openForm(page: Page, path: string, title: string) {
  await page.goto(path);
  await settle(page);
  await expect(dialog(page)).toBeVisible();
  await titleBox(page).fill(title);
}

for (const size of SIZES) {
  test.describe(`${size.width} px`, () => {
    test.use({ viewport: size });
    test.beforeEach(async ({ page }) => {
      await signIn(page, seed.email);
    });

    test('AC-94-01, -02, -04: a title that is too long is marked in the form, and forgotten once it is closed', async ({ page }) => {
      const address = `/goals?create=goal&parent=${seed.dreamId}`;
      await openForm(page, address, 'g'.repeat(230));
      await dialog(page).getByRole('button', { name: 'Create goal' }).click();
      const title = titleBox(page);
      await expect(title).toHaveAttribute('aria-invalid', 'true');
      await expect(dialog(page).getByText('Use at most 220 characters.')).toBeVisible();
      await expect(title).toBeFocused();
      await expect(title).toHaveValue('g'.repeat(230));
      await expectOnlyInside(page, 'Check the marked fields.');
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);

      page.once('dialog', (question) => void question.accept());
      await dialog(page).getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog(page)).toBeHidden();
      await expect(page.getByText('Check the marked fields.')).toHaveCount(0);

      const name = `A short goal ${size.width}`;
      await openForm(page, address, name);
      await expect(page.getByText('Check the marked fields.')).toHaveCount(0);
      await dialog(page).getByRole('button', { name: 'Create goal' }).click();
      await expect(dialog(page)).toBeHidden();
      expect(await goalsNamed(name)).toHaveLength(1);
    });

    test('AC-94-06: without a network the form keeps the text, and saves it once when it is back', async ({ page, context }) => {
      const name = `An offline goal ${size.width}`;
      await openForm(page, `/goals?create=goal&parent=${seed.dreamId}`, name);
      await context.setOffline(true);
      await dialog(page).getByRole('button', { name: 'Create goal' }).click();
      await expectOnlyInside(page, UNREACHABLE);
      await expect(titleBox(page)).toHaveValue(name);
      await context.setOffline(false);
      await dialog(page).getByRole('button', { name: 'Create goal' }).click();
      await expect(dialog(page)).toBeHidden();
      expect(await goalsNamed(name)).toHaveLength(1);
    });

    test('AC-94-07: a refused archive is said in the question, which can be tried again', async ({ page }) => {
      await page.route('**/api/**/vision-areas/*', (route) => (route.request().method() === 'DELETE'
        ? route.fulfill({ status: 409, contentType: 'application/problem+json', body: JSON.stringify({ status: 409, detail: 'This area is being used.' }) })
        : route.fallback()));
      await page.goto('/vision-areas');
      await settle(page);
      await page.getByRole('button', { name: 'Vision area actions' }).first().click();
      await page.getByRole('menuitem', { name: 'Archive' }).click();
      const confirm = dialog(page).getByRole('button', { name: 'Archive', exact: true });
      await confirm.click();
      await expectOnlyInside(page, 'This area is being used.');
      await expect(confirm).toBeEnabled();
      await expectInView(page, reason(page));
      // The row menu fades out; half faded, its colours would fail the check.
      await expect(page.locator('[role=menu]')).toHaveCount(0);
      await expectNoAccessibilityViolations(page);
      await dialog(page).getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByText('This area is being used.')).toHaveCount(0);
    });

    test('AC-94-15: the message after a failed save is in view in the Dream and Task forms', async ({ page, context }) => {
      for (const [address, button] of [['/dreams?create=dream', 'Create dream'], [`/tasks?create=task&parent=${seed.stepId}`, 'Create task']]) {
        await openForm(page, address, 'Something to keep');
        // Every field the browser itself asks for, so the request is really sent.
        for (const field of await dialog(page).locator('input:invalid, textarea:invalid').all()) {
          await field.fill(await field.getAttribute('type') === 'date' ? today : 'Something to keep');
        }
        for (const field of await dialog(page).locator('select:invalid').all()) {
          await field.selectOption({ index: 1 });
        }
        await context.setOffline(true);
        await dialog(page).getByRole('button', { name: button }).click();
        await expectOnlyInside(page, UNREACHABLE);
        await expectInView(page, reason(page));
        await expect(titleBox(page)).toHaveValue('Something to keep');
        await context.setOffline(false);
        await expectNoAccessibilityViolations(page);
      }
    });
  });
}

// Only on a computer: the cards of a phone have no tick boxes, so nothing can be archived together there.
test('AC-94-08: five archived together, two refused: both are named, and Try again repeats only those', async ({ page }) => {
  const tasks = [];
  for (let index = 1; index <= 5; index += 1) tasks.push(await addTask(`Sort paper ${index}`));
  const refused = [tasks[1], tasks[3]];
  let refuse = true;
  const sent: number[] = [];
  await page.route(/\/api\/(v1\/)?tasks\/\d+$/, async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback();
    const id = Number(route.request().url().split('/').at(-1));
    sent.push(id);
    return refuse && refused.some((task) => task.id === id)
      ? route.fulfill({ status: 409, contentType: 'application/problem+json', body: JSON.stringify({ status: 409, detail: 'This task is being changed.' }) })
      : route.fallback();
  });
  await signIn(page, seed.email);
  await page.evaluate(() => localStorage.setItem('vms-view-tasks', '"list"'));
  await page.goto('/tasks');
  await settle(page);
  for (const task of tasks) await page.getByRole('row').filter({ hasText: task.title }).getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Archive selected (5)' }).click();
  await dialog(page).getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(dialog(page).getByText('3 of 5 archived.')).toBeVisible();
  for (const task of refused) await expect(dialog(page).getByText(new RegExp(`${task.code}.*${task.title}`))).toBeVisible();
  await expectNoAccessibilityViolations(page);

  refuse = false;
  sent.length = 0;
  await dialog(page).getByRole('button', { name: 'Try again' }).click();
  await expect(dialog(page)).toBeHidden();
  expect([...sent].sort((a, b) => a - b)).toEqual(refused.map((task) => task.id).sort((a, b) => a - b));
});

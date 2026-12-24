import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/** V99 (AC-99-01 to -05, NFR-99-01, -02, -05): Save in view, few fields first, and the rest behind More details. */
const SIZES = [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 360, height: 640 }];
/** The form, the address that opens it, its Save button, and the fields it starts with. */
const FORMS: [string, string, string, number][] = [
  ['Dream', '/dreams?create=dream', 'Create dream', 6],
  ['Goal', '/goals?create=goal', 'Create goal', 5],
  ['Step', '/steps?create=step', 'Create step', 5],
  ['Task', '/tasks?create=task', 'Create task', 5],
  ['Message', '/communication?create=message', 'Save message', 5],
  ['Obstacle', '/obstacles?create=obstacle', 'Add obstacle', 5],
];
let seed: Seed;
let detailedTaskId: number;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  detailedTaskId = (await api<{ id: number }>(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: 'With hours', owner: 'E2E Tester', priority: 'HIGH', dueDate: today, status: 'NOT_STARTED', progressPercent: 0, estimatedHours: 3,
  })).id;
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const dialog = (page: Page) => page.getByRole('dialog');
const save = (page: Page, name: string) => dialog(page).getByRole('button', { name, exact: true });
const fieldCount = (page: Page) => dialog(page).locator('form').evaluate(
  (form) => [...form.querySelectorAll('.MuiFormControl-root')].filter((field) => !field.closest('.disclosure') && !field.parentElement?.closest('.MuiFormControl-root')).length);

async function open(page: Page, address: string) {
  await page.goto(address);
  await settle(page);
  await expect(dialog(page)).toBeVisible();
}

/** WCAG 2.4.11: Tab through the whole form; the field with the focus is never under the buttons. */
async function expectFocusNeverCovered(page: Page, name: string) {
  const bar = await dialog(page).getByTestId('modal-footer').boundingBox();
  for (let press = 0; press < 40; press += 1) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => {
      const focused = document.activeElement as HTMLElement;
      const box = focused.getBoundingClientRect();
      return { inFields: Boolean(focused.closest('.MuiDialogContent-root')), top: box.top, height: box.height, name: focused.textContent };
    });
    if (at.inFields) {
      expect(at.top, `the top of "${at.name}" is above the buttons`).toBeLessThan(bar!.y);
    } else if (at.name === name) {
      return;
    }
  }
}

for (const size of SIZES) {
  test.describe(`${size.width} × ${size.height}`, () => {
    test.use({ viewport: size });
    test.beforeEach(async ({ page }) => {
      await signIn(page, seed.email);
    });

    test('AC-99-01, -02: every form opens with Save in view and few fields', async ({ page }) => {
      for (const [form, address, name, fields] of FORMS) {
        await open(page, address);
        await expect(save(page, name), form).toBeInViewport({ ratio: 1 });
        await expect(dialog(page).getByRole('button', { name: 'Save & add another' })).toBeInViewport({ ratio: 1 });
        await expect(dialog(page).getByRole('button', { name: 'Cancel', exact: true })).toBeInViewport({ ratio: 1 });
        const box = await save(page, name).boundingBox();
        const count = await fieldCount(page);
        test.info().annotations.push({ type: 'measured', description: `${form}: Save ${Math.round(box!.y + box!.height)} px from the top, ${count} fields` });
        expect(count, form).toBe(fields);
        await expectNoSidewaysScroll(page);
        const wider = await dialog(page).locator('.MuiDialogContent-root').evaluate((content) => content.scrollWidth - content.clientWidth);
        expect(wider, `${form}: pixels of sideways scroll in the window`).toBeLessThanOrEqual(0);
        await expectNoAccessibilityViolations(page);
        await expectFocusNeverCovered(page, name);
      }
    });

    test('NFR-99-01: Save stays in view with the text enlarged to 200%', async ({ page }) => {
      for (const [form, address, name] of FORMS) {
        await open(page, address);
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        await expect(save(page, name), form).toBeInViewport({ ratio: 1 });
        // There is still room to see the field that is typed in.
        const room = await dialog(page).locator('.MuiDialogContent-root').evaluate((content) => content.clientHeight);
        expect(room, `${form}: room for the fields`).toBeGreaterThan(120);
      }
    });

    test('AC-99-04, -05: a task with hours opens More details, and so does an error in there', async ({ page }) => {
      const details = dialog(page).getByRole('button', { name: /^More details/ });
      await page.goto('/tasks');
      await settle(page);
      const edit = async (title: string) => {
        const row = page.locator('tr, .phone-card').filter({ hasText: title });
        await row.getByRole('button', { name: /actions$/i }).first().click();
        await page.getByRole('menuitem', { name: 'Edit' }).click();
        await expect(dialog(page)).toBeVisible();
      };
      await edit('With hours');
      await expect(details).toHaveAttribute('aria-expanded', 'true');
      await expect(dialog(page).getByLabel(/^Estimated Hours/)).toHaveValue('3');
      await expect(dialog(page).getByLabel(/^Progress/)).toHaveValue('0');
      await expect(save(page, 'Save changes')).toBeInViewport({ ratio: 1 });
      await dialog(page).getByRole('button', { name: 'Cancel', exact: true }).click();

      await edit('Call the bank');
      await expect(details).toHaveAttribute('aria-expanded', 'false');
      await page.route('**/api/**/tasks/*', (route) => (route.request().method() === 'PUT'
        ? route.fulfill({
          status: 400, contentType: 'application/problem+json',
          body: JSON.stringify({ status: 400, detail: 'Validation failed', errors: [{ field: 'nextAction', message: 'size', rule: 'Size', max: 20 }] }),
        })
        : route.fallback()));
      await save(page, 'Save changes').click();
      await expect(details).toHaveAttribute('aria-expanded', 'true');
      await expect(dialog(page).getByRole('textbox', { name: /^Next Action/ })).toBeFocused();
      await expect(dialog(page).getByRole('alert')).toBeInViewport({ ratio: 0.99 });
      await expect(save(page, 'Save changes')).toBeInViewport({ ratio: 1 });
      expect(detailedTaskId).toBeGreaterThan(0);
    });
  });
}

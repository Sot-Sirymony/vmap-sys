import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V98 phase 3 (FR-98-13 to FR-98-17): text typed in a form is offered again, however the form was closed. */
type Close = 'Escape' | 'Cancel' | 'X' | 'outside' | 'reload';

/** Each form with the address of an empty one, its first text field, a row that can be edited and the ways to leave it. */
const FORMS: { path: string; create: string; field: string; row: string; saved: string; leave: [Close, Close] }[] = [
  { path: '/vision-areas', create: 'create=area', field: 'textbox', row: 'Career', saved: 'Career', leave: ['Escape', 'Cancel'] },
  { path: '/dreams', create: 'create=dream', field: 'textbox', row: 'Own a home', saved: 'Own a home', leave: ['X', 'reload'] },
  { path: '/goals', create: 'create=goal', field: 'textbox', row: 'Save a deposit', saved: 'Save a deposit', leave: ['outside', 'Escape'] },
  { path: '/steps', create: 'create=step', field: 'textbox', row: 'Compare loans', saved: 'Compare loans', leave: ['reload', 'X'] },
  { path: '/tasks', create: 'create=task', field: 'textbox', row: 'Call the bank', saved: 'Call the bank', leave: ['Cancel', 'outside'] },
  { path: '/obstacles', create: 'create=obstacle', field: 'textbox', row: 'Need funding', saved: 'Need funding', leave: ['Escape', 'Cancel'] },
  { path: '/partners', create: 'create=partner', field: 'textbox', row: 'A Mentor', saved: 'A Mentor', leave: ['X', 'reload'] },
  { path: '/helpers', create: 'create=helper', field: 'textbox', row: 'Loans explained', saved: 'Loans explained', leave: ['outside', 'Escape'] },
  { path: '/communication', create: 'create=message', field: 'request', row: 'Two talks', saved: 'Two talks', leave: ['reload', 'X'] },
];

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/helpers', 'POST', { category: 'MONEY', kind: 'BOOK', name: 'Loans explained' });
  const [message] = (await api<{ content: { id: number }[] }>(seed.token, '/communication-messages')).content;
  await api(seed.token, `/communication-messages/${message.id}`, 'PUT', { partnerId: seed.partnerId, subject: 'Two talks', request: 'Two talks', messageBody: 'Hello', status: 'DRAFT' });
});
test.afterAll(async () => deleteSeedAccount(seed));
test.beforeEach(async ({ page }) => signIn(page, seed.email));

const dialog = (page: Page) => page.getByRole('dialog');
const bar = (page: Page) => page.getByTestId('draft-restore');

const textField = (page: Page, name: string) => (name === 'request' ? page.locator('#message-request') : dialog(page).getByRole('textbox').first());

async function open(page: Page, address: string) {
  await page.goto(address);
  await settle(page);
  await expect(dialog(page)).toBeVisible();
}

async function openRow(page: Page, path: string, row: string) {
  await page.goto(path);
  await settle(page);
  if (path === '/helpers') await page.getByRole('button', { name: 'Table', exact: true }).click();
  await page.getByRole('row').filter({ hasText: row }).getByRole('button', { name: /^Actions for|actions$|^More/i }).last().click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  await expect(dialog(page)).toBeVisible();
}

async function leave(page: Page, how: Close) {
  if (how === 'reload') {
    await page.reload();
    // Two reloads in a row would cut off the sign-in renewal of the first one.
    await settle(page);
  }
  if (how === 'Escape') await page.keyboard.press('Escape');
  if (how === 'X') await dialog(page).getByRole('button', { name: 'Close' }).click();
  if (how === 'Cancel') await dialog(page).getByRole('button', { name: 'Cancel' }).click();
  if (how === 'outside') await page.mouse.click(5, 5);
  await expect(dialog(page)).toHaveCount(0);
}

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const form of FORMS) {
    test(`${form.path}: a new one keeps its text after ${form.leave[0]}, and opens empty (FR-98-13, FR-98-14)`, async ({ page }) => {
      const field = () => textField(page, form.field);
      await open(page, `${form.path}?${form.create}`);
      await expect(bar(page)).toHaveCount(0);
      await field().fill('Typed but not saved');
      await leave(page, form.leave[0]);

      await open(page, `${form.path}?${form.create}`);
      await expect(field()).toHaveValue('');
      await bar(page).getByRole('button', { name: 'Restore what you typed' }).click();
      await expect(field()).toHaveValue('Typed but not saved');
      await expect(bar(page)).toHaveCount(0);
      await expect(dialog(page).locator(':focus')).toHaveCount(1);
      await leave(page, 'Escape');

      await open(page, `${form.path}?${form.create}`);
      await bar(page).getByRole('button', { name: 'Discard' }).click();
      await expect(dialog(page).locator(':focus')).toHaveCount(1);
      await leave(page, 'Escape');
      await open(page, `${form.path}?${form.create}`);
      await expect(bar(page)).toHaveCount(0);
    });

    test(`${form.path}: a saved one keeps its text after ${form.leave[1]}, and opens as saved (FR-98-14, FR-98-15)`, async ({ page }) => {
      const field = () => textField(page, form.field);
      await openRow(page, form.path, form.row);
      await expect(bar(page)).toHaveCount(0);
      await field().fill(`${form.saved} and more`);
      await leave(page, form.leave[1]);

      // Not offered on another form.
      await open(page, `${form.path}?${form.create}`);
      await expect(bar(page)).toHaveCount(0);

      await openRow(page, form.path, form.row);
      await expect(field()).toHaveValue(form.saved);
      await bar(page).getByRole('button', { name: 'Restore what you typed' }).click();
      await expect(field()).toHaveValue(`${form.saved} and more`);
    });
  }

  test('a field behind More details comes back in view, and nothing is offered after a save (FR-98-16)', async ({ page }) => {
    await open(page, '/goals?create=goal');
    await dialog(page).getByRole('textbox', { name: /^Title/ }).fill('Learn the rules');
    await dialog(page).getByRole('button', { name: /More details/ }).click();
    await dialog(page).getByRole('textbox', { name: /^Description/ }).fill('Before the summer');
    await leave(page, 'Escape');
    await open(page, '/goals?create=goal');
    await expect(dialog(page).getByRole('textbox', { name: /^Description/ })).toBeHidden();
    await expectNoAccessibilityViolations(page);
    await bar(page).getByRole('button', { name: 'Restore what you typed' }).click();
    await expect(dialog(page).getByRole('textbox', { name: /^Description/ })).toHaveValue('Before the summer');
    await expect(dialog(page).getByRole('textbox', { name: /^Description/ })).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Create goal' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByRole('row').filter({ hasText: 'Learn the rules' })).toBeVisible();
    await open(page, '/goals?create=goal');
    await expect(bar(page)).toHaveCount(0);
  });

  test('the next person on this computer is offered nothing (FR-98-16, AC-98-09)', async ({ page }) => {
    await open(page, '/goals?create=goal');
    await dialog(page).getByRole('textbox', { name: /^Title/ }).fill('Private words');
    await leave(page, 'Escape');
    await page.getByRole('button', { name: /E2E Tester/ }).first().click();
    await page.getByRole('menuitem', { name: /(Sign|Log) out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await page.evaluate(() => Object.keys(sessionStorage).filter((key) => key.startsWith('vms-draft')))).toEqual([]);
  });
});

test.describe('at 360 px', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('the bar fits, and both answers can be pressed (NFR-98-06)', async ({ page }) => {
    await open(page, '/dreams?create=dream');
    await dialog(page).getByRole('textbox', { name: /^Title/ }).fill('Typed on a phone');
    await leave(page, 'X');
    await open(page, '/dreams?create=dream');
    await expectNoSidewaysScroll(page);
    await bar(page).getByRole('button', { name: 'Restore what you typed' }).click();
    await expect(dialog(page).getByRole('textbox', { name: /^Title/ })).toHaveValue('Typed on a phone');
  });
});

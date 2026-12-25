import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V98 phase 4 (FR-98-19 to FR-98-25): Ctrl K finds every kind of record, says where it belongs, opens it, and opens
 * the list with the same search.
 */
let seed: Seed;
let stranger: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  stranger = await createSeedAccount();
  await api(seed.token, '/helpers', 'POST', { category: 'MONEY', kind: 'BOOK', name: 'Loans explained' });
  await api(seed.token, '/communication-messages', 'POST', { partnerId: seed.partnerId, subject: 'Advice on a loan', purpose: 'Advice', status: 'DRAFT' });
  await api(stranger.token, '/helpers', 'POST', { category: 'MONEY', kind: 'BOOK', name: 'Stranger things' });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
  await deleteSeedAccount(stranger);
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
  await settle(page);
});

const box = (page: Page) => page.getByRole('combobox', { name: 'Command palette search' });

async function searchFor(page: Page, text: string) {
  await page.keyboard.press('Control+k');
  await box(page).fill(text);
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText(/^\d+ results?$/);
}

const RECORDS = [
  { group: 'Vision Areas', text: 'caree', title: 'Career', parent: '', list: /\/vision-areas\?q=caree$/, inRecord: 'Own a home' },
  { group: 'Dreams', text: 'own a h', title: 'Own a home', parent: 'Career', list: /\/dreams\?q=own\+a\+h$/, inRecord: 'Own a home' },
  { group: 'Goals', text: 'deposit', title: 'Save a deposit', parent: 'Own a home', list: /\/goals\?q=deposit$/, inRecord: 'Save a deposit' },
  { group: 'Steps', text: 'compare', title: 'Compare loans', parent: 'Save a deposit', list: /\/steps\?q=compare$/, inRecord: 'Compare loans' },
  { group: 'Tasks', text: 't-001', title: 'Call the bank', parent: 'Compare loans', list: /\/tasks\?q=t-001$/, inRecord: 'Call the bank' },
  { group: 'Obstacles', text: 'funding', title: 'Need funding', parent: 'Compare loans', list: /\/obstacles\?q=funding$/, inRecord: 'Need funding' },
  { group: 'People', text: 'a ment', title: 'A Mentor', parent: 'Own a home', list: /\/partners\?q=a\+ment$/, inRecord: 'A Mentor' },
  { group: 'Resources', text: 'explained', title: 'Loans explained', parent: '', list: /\/helpers\?q=explained$/, inRecord: 'Loans explained' },
  { group: 'Requests', text: 'advice on', title: 'Advice on a loan', parent: 'A Mentor', list: /\/communication\?q=advice\+on$/, inRecord: 'Advice on a loan' },
];

for (const record of RECORDS) {
  test(`${record.group}: found, opened, and shown in its list (FR-98-19 to FR-98-22, AC-98-10)`, async ({ page }) => {
    await searchFor(page, record.text);
    const option = page.getByRole('group', { name: record.group }).getByRole('option').filter({ hasText: record.title });
    await expect(option).toHaveCount(1);
    if (record.parent) await expect(option).toContainText(record.parent);
    await option.click();
    await settle(page);
    await expect(box(page)).toHaveCount(0);
    await expect(page.getByText(record.inRecord, { exact: true }).filter({ visible: true }).first()).toBeVisible();
    if (!['Vision Areas', 'Dreams'].includes(record.group)) {
      // The record itself is open, not only its list.
      await expect(page.getByRole('dialog').or(page.locator('.MuiDrawer-paper')).filter({ hasText: record.title }).last()).toBeVisible();
      await page.keyboard.press('Escape');
    }

    await searchFor(page, record.text);
    await page.getByRole('option', { name: `Show all in ${record.group}` }).click();
    await expect(page).toHaveURL(record.list);
    await expect(page.locator('main input[type=search]')).toHaveValue(record.text);
    await expect(page.locator('main tbody tr').filter({ hasText: record.title }).first()).toBeVisible();
  });
}

test('with the keyboard alone: pages first, then records; the open list of results has no accessibility faults (NFR-98-04)', async ({ page }) => {
  await searchFor(page, 'loan');
  await expect(page.getByRole('option', { name: /Compare loans/ })).toBeVisible();
  // Let the window finish opening before its colours are measured.
  await page.waitForTimeout(400);
  await expectNoAccessibilityViolations(page);
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/steps\?open=\d+&openKind=step$/);
});

test('never shows a journal entry, an archived record or another person’s record (FR-98-25, NFR-98-02, AC-98-11)', async ({ page }) => {
  for (const text of ['helpful friend', 'stranger things', 'fair day']) {
    await searchFor(page, text);
    await expect(page.getByText('No matches.')).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('says when the search failed and tries again; pages still work (FR-98-24)', async ({ page }) => {
  await page.route('**/search?q=*', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"down"}' }));
  await page.keyboard.press('Control+k');
  await box(page).fill('goals');
  await expect(page.getByRole('alert')).toContainText('Your records could not be searched.');
  await expect(page.getByRole('option', { name: 'Goals', exact: true })).toBeVisible();
  await page.unroute('**/search?q=*');
  await box(page).fill('deposit');
  await expect(page.getByRole('option', { name: /Save a deposit/ })).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('the results fit and open by touch (NFR-98-06)', async ({ page }) => {
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await page.getByRole('button', { name: /^Search/ }).click();
    await box(page).fill('compare');
    const option = page.getByRole('option', { name: /Compare loans/ });
    await expect(option).toBeVisible();
    expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
    await expectNoSidewaysScroll(page);
    await option.click();
    await expect(page).toHaveURL(/\/steps\?open=\d+&openKind=step$/);
  });
});

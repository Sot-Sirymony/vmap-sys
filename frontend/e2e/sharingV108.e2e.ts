import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** BRD 108 (6.3, 6.4): sharing a plan, the page of its reader, and Shared by me, against the real API. */

let seed: Seed;
const TITLE = 'Own a home';

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const share = async () => `/shared/${(await api<{ token: string }>(seed.token, '/plan-shares', 'POST',
  { dreamId: seed.dreamId, message: 'Could you check my first steps?', expiresInDays: 90 })).token}`;

test('the preview counts nothing, and a link stopped on Shared by me no longer opens (AC-108-10, AC-108-11)', async ({ page, browser }) => {
  await signIn(page, seed.email);
  await page.goto(`/dreams/${seed.dreamId}`);
  await settle(page);
  // The dream's cards are in the Dream panel, hidden until it is shown.
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Show dream panel' }).click();
  await page.getByRole('button', { name: 'Create a share link' }).click();
  await page.getByRole('button', { name: 'What they will see' }).click();
  const preview = page.getByRole('dialog', { name: 'What they will see' });
  await expect(preview.getByText('Preview: nothing is shared yet.')).toBeVisible();
  await expect(preview.getByRole('heading', { name: TITLE })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/share-preview.png` });
  await preview.getByRole('button', { name: 'Close' }).click();
  expect(await api<unknown[]>(seed.token, `/plan-shares?dreamId=${seed.dreamId}`)).toHaveLength(0);

  const path = await share();
  await page.goto('/shared-by-me');
  await settle(page);
  await expect(page.getByRole('list', { name: 'Shared now' })).toContainText(/Not opened yet/);
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/shared-by-me.png` });

  const reader = await (await browser.newContext()).newPage();
  await reader.goto(path);
  await expect(reader.getByRole('heading', { name: TITLE })).toBeVisible();
  await page.getByRole('button', { name: `Stop: ${TITLE}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Stop sharing' }).click();
  await expect(page.getByText('Nothing is shared by a link now.')).toBeVisible();
  await reader.reload();
  await expect(reader.getByText('This link has ended or was stopped.')).toBeVisible();
  await reader.context().close();
});

test('a reader with a phone in Khmer reads the plan, without a connection is told so, and prints it (AC-108-13 to AC-108-15)', async ({ browser }) => {
  const path = await share();
  const context = await browser.newContext({ locale: 'km-KH', viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  // The server cannot be reached the first time.
  await page.route('**/shared-plans/**', (route) => route.abort(), { times: 1 });
  await page.goto(path);
  await expect(page.getByText('គ្មានការតភ្ជាប់ទេ។ មិនអាចផ្ទុកផែនការបានទេ។')).toBeVisible();
  await page.getByRole('button', { name: 'ព្យាយាមម្តងទៀត' }).click();
  await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();
  await expect(page.getByText(/^សម្រាប់អានប៉ុណ្ណោះ · គិតត្រឹម .+ · តំណនេះដំណើរការរហូតដល់/)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/shared-km.png`, fullPage: true });

  // Names in the Timeline are words, not buttons, on a phone too.
  await page.locator('button[value="timeline"]').click();
  await expect(page.locator('.vm-list__title--plain').first()).toBeVisible();
  await expect(page.locator('button.vm-list__title')).toHaveCount(0);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.shared-plan__goal').first()).toBeVisible();
  await expect(page.locator('.vm-timeline')).toBeHidden();
  await expect(page.getByRole('link', { name: 'English' })).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  // The choice is in the address, so it holds without an account.
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page.getByText(/^Read only · as of /)).toBeVisible();
  await context.close();
});

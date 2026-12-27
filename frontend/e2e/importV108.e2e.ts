import { expect, test } from '@playwright/test';
import { api, expectNoAccessibilityViolations, expectNoSidewaysScroll, createSeedAccount, deleteSeedAccount, signIn, type Seed } from './support';

/** V108 phase 5 (FR-108-31 to FR-108-34): my own export comes back in once, and an import can be undone. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => deleteSeedAccount(seed));

test('an export brought back in adds nothing, and adding it again can be undone (AC-108-17, AC-108-18)', async ({ page }) => {
  const count = async () => (await api<{ content: unknown[] }>(seed.token, '/tasks')).content.length;
  const before = await count();
  await signIn(page, seed.email);
  await page.goto('/import-export');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export workbook' }).click();
  const path = await (await download).path();

  await page.locator('input[type=file][accept=".xlsx"]').setInputFiles({
    name: 'my-plan.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: (await import('node:fs')).readFileSync(path),
  });
  const check = page.getByRole('region', { name: 'What this file adds' });
  await expect(check.getByText('This file has nothing to add.')).toBeVisible();
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/import-check.png`, fullPage: true });
  await check.getByRole('radio', { name: 'Add them again' }).check();
  await check.getByRole('button', { name: /^Add \d+ records$/ }).click();
  const summary = page.getByRole('region', { name: 'Import Summary' });
  await expect(summary.getByText(/records were added\./)).toBeVisible();
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/import-summary.png`, fullPage: true });
  expect(await count()).toBe(before * 2);

  // Left and come back: the undo is still there.
  await page.goto('/dashboard');
  await page.goto('/import-export');
  await page.getByRole('region', { name: 'Imports you can undo' }).getByRole('button', { name: 'Undo the import of my-plan.xlsx' }).click();
  await expect(page.getByText('The import was undone. What it added is in the archive.')).toBeVisible();
  expect(await count()).toBe(before);
});

test('the check in Khmer on a phone fits and passes the accessibility check (NFR-108-06, NFR-108-08)', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, seed.email);
  await page.goto('/import-export');
  await page.locator('input[type=file][accept=".xlsx"]').setInputFiles({ name: 'notes.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('not a workbook') });
  await expect(page.getByText('ឯកសារនេះគ្មានអ្វីត្រូវបន្ថែមទេ។')).toBeVisible();
  await expect(page.getByText('ឯកសារនេះមិនមែនជាសៀវភៅការងារ .xlsx ដែលអាចអានបានទេ។')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/import-khmer.png`, fullPage: true });
});

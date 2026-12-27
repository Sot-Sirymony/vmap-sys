import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** BRD 110: looking back and sharing, against the real API. */

let seed: Seed;
let finalId: number;
let draftId: number;
let khmerId: number;

const shot = async (page: import('@playwright/test').Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const report = async (name: string) => (await api<{ id: number }>(seed.token, '/reports/saved', 'POST', { dreamId: seed.dreamId, name })).id;
  finalId = await report('November progress');
  await api(seed.token, `/reports/saved/${finalId}/finalize`, 'POST', {});
  khmerId = await report('Khmer report');
  await api(seed.token, `/reports/saved/${khmerId}/finalize?language=km`, 'POST', {});
  draftId = await report('December so far');
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test('an unfinished weekly review is continued, not written twice, and a lesson leads back to it (AC-110-02, -03, -16, -17, -18)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/reviews?type=WEEKLY');
  await settle(page);
  await expect(page.getByRole('button', { name: 'Next week' })).toBeDisabled();
  await page.getByRole('button', { name: /^Write the review of/ }).click();
  const dialog = page.getByRole('dialog', { name: /^Weekly review: / });
  for (let section = 0; section < 2; section += 1) await dialog.getByRole('button', { name: 'Next' }).click();
  await dialog.getByRole('textbox', { name: 'What would you do differently?' }).fill('Book bank calls early');
  await dialog.getByRole('button', { name: 'Save and finish later' }).click();
  await expect(page.getByText('Your review is saved, not finished. Continue it on Weekly Review or in Past reviews.')).toBeVisible();
  const summary = page.getByRole('region', { name: 'Weekly summary' });
  await expect(summary.getByRole('button', { name: /^Continue the review of/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Write the review of/ })).toHaveCount(0);

  await page.goto('/insights?q=bank');
  await settle(page);
  await expectNoAccessibilityViolations(page);
  await page.getByRole('link', { name: 'Weekly review', exact: true }).click();
  await expect(page).toHaveURL(/\/reviews\/\d+$/);
  await expect(page.getByText('Book bank calls early')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('searchbox', { name: 'Search insights' })).toHaveValue('bank');

  await page.goto('/reviews/99999999');
  await expect(page.getByText('This review is not there any more.')).toBeVisible();
  await page.goto('/obstacles?open=99999999&openKind=obstacle');
  await expect(page.getByText('This obstacle is not there any more.')).toBeVisible();
});

test('a draft copy, then a link that is copied and stopped, all on Share and download (AC-110-23, -25 to -27)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto(`/vision-map/reports/${draftId}?prepare=1`);
  await settle(page);
  await page.getByRole('button', { name: 'Download a draft copy' }).click();
  const files = page.getByRole('region', { name: 'Download a draft copy' });
  const download = page.waitForEvent('download');
  await files.getByRole('button', { name: /PDF/ }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  await expectNoAccessibilityViolations(page);
  await shot(page, 'share-draft');

  await page.goto(`/vision-map/reports/${finalId}?tab=sharing`);
  await settle(page);
  await expect(page.getByRole('tab', { name: 'Share and download' })).toHaveAttribute('aria-selected', 'true');
  await expectNoAccessibilityViolations(page);
  await shot(page, 'share-final');
  await page.getByRole('button', { name: 'Create share link' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Create link' }).click();
  const ready = page.getByRole('dialog', { name: 'Link ready' });
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('denied')) } }));
  await ready.getByRole('button', { name: 'Copy link' }).click();
  await expect(ready.getByRole('alert')).toHaveText('The link was not copied. Select it in the field and copy it yourself.');
  await page.keyboard.press('Escape');
  await expect(ready).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await shot(page, 'link-ready');
  await ready.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: /^Stop link made/ }).click();
  const stop = page.getByRole('dialog', { name: 'Stop this link?' });
  await expect(stop).toContainText('People with this link lose access at once.');
  await stop.getByRole('button', { name: 'Stop the link' }).click();
  await expect(stop).toBeHidden();
  expect((await api<{ open: boolean }[]>(seed.token, `/reports/saved/${finalId}/shares`)).filter((link) => link.open)).toHaveLength(0);
});

test('a shared report opens in its own language, once, and in the one the reader chooses (AC-110-14, AC-110-15)', async ({ browser }) => {
  const link = await api<{ token: string }>(seed.token, `/reports/saved/${khmerId}/shares`, 'POST', { expiresInDays: 30, sections: ['COMMENTARY', 'GOAL_HEALTH', 'DETAILS'] });
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`/shared-report/${link.token}`);
  await expect(page.getByText(/^សម្រាប់តែអាន · តំណនេះដំណើរការរហូតដល់ /)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Khmer report' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await shot(page, 'shared-report-km');
  const [shared] = await api<{ viewCount: number }[]>(seed.token, `/reports/saved/${khmerId}/shares`);
  expect(shared.viewCount).toBe(1);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page.getByText(/^Read only · this link works until /)).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await context.close();
});

test('the pages V110 changed fit a phone in Khmer and pass the accessibility check (NFR-110)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, seed.email);
  await page.evaluate(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
  for (const [name, path] of Object.entries({
    insights: '/insights', past: '/reviews/history', weekly: '/reviews?type=WEEKLY', monthly: '/reviews?type=MONTHLY', excel: '/import-export',
    reports: '/vision-map/reports', draft: `/vision-map/reports/${draftId}?tab=share`, final: `/vision-map/reports/${finalId}?tab=share`,
  })) {
    await page.goto(path);
    await settle(page);
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await shot(page, `km-${name}`);
  }
});

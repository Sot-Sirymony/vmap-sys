import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, fillSignIn, settle, signIn, type Seed } from './support';

/** BRD 108: reviews lead to the plan, against the real API. */

let seed: Seed;

/** The Monday `weeks` weeks before this one, in the browser's time zone. */
function monday(weeks: number): string {
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7) - 7 * weeks);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test('a next action of last week\'s review becomes a task, in the top 3, and shows on Today (AC-108-01 to AC-108-05)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto(`/reviews?type=WEEKLY&week=${monday(1)}`);
  await settle(page);
  await page.getByRole('button', { name: /^Write/ }).first().click();
  const dialog = page.getByRole('dialog', { name: /^Weekly review: / });
  for (let section = 0; section < 3; section += 1) await dialog.getByRole('button', { name: 'Next' }).click();
  await dialog.getByLabel('Next week\'s focus').fill('Finish the loan papers');
  await dialog.getByRole('textbox', { name: 'Next action 1' }).fill('Call the printer');
  await dialog.getByRole('textbox', { name: 'Next action 1' }).press('Enter');
  await expect(dialog.getByRole('textbox', { name: 'Next action 2' })).toBeFocused();
  await page.keyboard.type('Think about winter');
  await dialog.getByRole('button', { name: 'Make a task: Call the printer' }).click();
  const form = page.getByRole('form', { name: 'Make a task' });
  await form.getByRole('combobox', { name: 'On step' }).click();
  await page.getByRole('option', { name: 'Compare loans' }).click();
  await form.getByRole('button', { name: 'Add task' }).click();
  await expect(dialog.getByRole('link', { name: /Call the printer/ })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Undo: Call the printer' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Add to top 3: Call the printer' }).click();
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/made.png` });
  await dialog.getByRole('button', { name: 'Next' }).click();
  await dialog.getByRole('button', { name: 'Finish review' }).click();
  await expect(dialog.getByRole('region', { name: 'Made from this review' })).toContainText('Call the printer');
  await expect(dialog.getByRole('region', { name: 'Still a note' })).toContainText('Think about winter');
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/finished.png` });
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toBeHidden();

  await page.goto('/today');
  await settle(page);
  await expect(page.getByText('Finish the loan papers')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This week\'s top 3' })).toBeVisible();
  await expect(page.getByText('Call the printer').first()).toBeVisible();

  // The review of this week starts with it.
  await page.goto('/reviews?type=WEEKLY');
  await settle(page);
  await page.getByRole('button', { name: /^Write the review of/ }).click();
  await expect(dialog.getByRole('region', { name: 'What you planned last week' })).toContainText('Call the printer');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/lastweek.png` });
});

test('the review in Khmer on a phone fits and passes the accessibility check (NFR-108-06, NFR-108-08)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const tasks = await api<{ content: { id: number }[] }>(seed.token, '/tasks?page=0&size=1');
  expect(tasks.content).toHaveLength(1);
  await signIn(page, seed.email);
  // Signing in saves English to the account; Khmer is chosen only after that, or the late answer puts English back.
  await expect(page).not.toHaveURL(/\/login/);
  await settle(page);
  await page.evaluate(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
  await page.goto('/reviews?type=WEEKLY');
  await settle(page);
  await page.getByRole('button', { name: /សរសេរ/ }).first().click();
  const dialog = page.getByRole('dialog');
  for (let section = 0; section < 5; section += 1) {
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/km-review-${section + 1}.png` });
    if (section < 4) await dialog.getByRole('button', { name: 'បន្ទាប់', exact: true }).click();
  }
});

test('a finished review has an address of its own, also after signing in (AC-108-06 to AC-108-09)', async ({ page }) => {
  const review = await api<{ id: number }>(seed.token, '/reviews', 'POST', {
    reviewType: 'QUARTERLY', reviewDate: '2026-11-15T09:00:00', completedTasks: 'Moved the budget forward', lessonsLearned: 'Ask earlier',
  });
  await page.goto(`/reviews/${review.id}`);
  await expect(page).toHaveURL(/\/login/);
  await fillSignIn(page, seed.email);
  await expect(page).toHaveURL(new RegExp(`/reviews/${review.id}$`));
  await expect(page.getByRole('heading', { level: 1, name: /^Quarterly review: Oct 1 – Dec 31, 2026$/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'What moved' })).toContainText('Moved the budget forward');
  await expect(page.getByRole('region', { name: 'Summary' })).toHaveCount(0);
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/read-review.png` });
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'All past reviews' })).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  await page.getByRole('link', { name: 'All past reviews' }).click();
  await page.getByRole('button', { name: 'Looking for something else?' }).click();
  await expect(page.getByRole('link', { name: 'Shared by me' })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/past-reviews.png` });
  await page.getByRole('link', { name: 'Oct 1 – Dec 31, 2026' }).click();
  await page.getByRole('button', { name: 'Change this review' }).click();
  await expect(page.getByRole('dialog', { name: 'Edit Review' })).toBeVisible();
});

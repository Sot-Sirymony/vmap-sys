import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, signIn, settle, today, type Seed } from './support';

let seed: Seed;

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  await signIn(page, seed.email);
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

test('a day on Today: attitude, habit, and finishing due work', async ({ page }) => {
  await page.goto('/today');
  await expect(page.getByText('Call the bank')).toBeVisible();
  // V99 (D-99-5): the first weekly review is due seven days after the first dream, and this one is new.
  await expect(page.getByRole('button', { name: 'Start review' })).toHaveCount(0);

  await page.getByRole('button', { name: '4 Good', exact: true }).click();
  await expect(page.getByRole('button', { name: '4 Good', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.getByLabel('New habit').fill('Read');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Read', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Read', exact: true })).toBeChecked();
  await expect(page.getByText('1 day', { exact: true })).toBeVisible();

  await page.getByRole('checkbox', { name: 'Complete Call the bank' }).click();
  // V52 (FR-52-06): it moves to Done today at once, with Undo. V55 (BR-55-08): Done today starts folded.
  await expect(page.getByText('Done: Call the bank')).toBeVisible();
  await page.getByRole('button', { name: /^Done today/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Complete Call the bank' })).toBeChecked();
  // The backend completes a step when its last task finishes.
  await expect.poll(async () => (await api<{ status: string }>(seed.token, `/steps/${seed.stepId}`)).status).toBe('COMPLETED');
});

test('the fear log saves, edits, archives and restores', async ({ page }) => {
  await page.goto('/journal');
  await page.getByRole('button', { name: 'Write down a fear' }).click();
  await page.getByLabel('What are you afraid of?').fill('Rejected by the bank');
  const answers = page.locator('form textarea:not([aria-hidden=true])');
  await answers.nth(0).fill('Wait a year');
  await answers.nth(1).fill('Ask one bank');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Worst case: Wait a year')).toBeVisible();

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('What are you afraid of?').fill('Edited fear');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Edited fear')).toBeVisible();

  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.getByText('No fears written down yet.')).toBeVisible();
  await page.getByLabel('Show archived').check();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
});

test('modules unlock in order through real data and forms', async ({ page }) => {
  await page.goto('/modules');
  // A locked module is not a button, and names the action step that opens it.
  await expect(page.getByRole('button', { name: /Rewrite Limiting Beliefs/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open: See Your Dream Clearly' }).click();
  // V66 (GS-FR-19): the action step completes the module and opens the next one.
  await page.getByRole('button', { name: 'I did this action step' }).click();
  await page.getByLabel('Note (optional)').fill('Written down');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(/^Done on .* The next module is open\.$/)).toBeVisible();

  await page.goto('/modules');
  await page.getByRole('button', { name: 'Open: Rewrite Limiting Beliefs' }).click();
  await page.getByRole('textbox', { name: 'Limiting belief' }).fill('Too late');
  await page.getByRole('textbox', { name: 'Replacement statement' }).fill('I can start now');
  await page.getByRole('button', { name: 'Save exercise' }).click();
  await expect(page.getByText(/^Saved\./)).toBeVisible();

  await page.goto('/modules/3');
  await expect(page.getByText('Finish the earlier modules to unlock this one.')).toBeVisible();
});

test('plan, milestone, PDF, commitment and the objectives card', async ({ page }) => {
  await page.goto('/plan');
  await page.getByLabel('Milestone').fill('First payment');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('First payment')).toBeVisible();

  await page.getByRole('button', { name: 'More actions' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Download PDF' }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);

  await page.goto(`/dreams/${seed.dreamId}`);
  // The dream's cards are in the Dream panel, hidden until it is shown.
  await expect(page.locator('#map-dream-panel')).toHaveCount(0);
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Show dream panel' }).click();
  await page.getByLabel('First action').fill('Call the bank');
  await page.getByRole('button', { name: 'Sign commitment' }).click();
  await expect(page.getByText('First action: Call the bank')).toBeVisible();

  await page.goto('/');
  // V102: the objectives are in the topic Progress.
  await page.getByRole('button', { name: /^Progress/ }).click();
  await expect(page.getByText('Dreams written and ranked: 1')).toBeVisible();
  await expect(page.getByText('Milestones reached: 1')).toBeVisible();
});

test('assessment saves and reports results', async ({ page }) => {
  await page.goto('/assessment');
  for (const label of ['Settling for average', 'Fear of failure', 'Avoiding criticism', 'Misplaced priorities', 'Giving up too soon', 'Unclear vision']) {
    await page.getByRole('group', { name: label }).getByRole('button', { name: '3' }).click();
  }
  await page.getByRole('button', { name: 'Save assessment' }).click();
  await expect(page.getByText('Your results')).toBeVisible();
  await expect(page.getByText(`Baseline taken ${today}`)).toBeVisible();
});

test('Khmer applies across the app and survives a reload', async ({ page }) => {
  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'ខ្មែរ' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  // The choice is saved to the account; leaving before that would cancel it.
  await settle(page);
  await page.goto('/modules');
  await expect(page.getByText('មើលឃើញក្តីស្រមៃរបស់អ្នកឱ្យច្បាស់', { exact: true })).toBeVisible();
  await page.goto('/today');
  await expect(page.getByText('ថ្ងៃរបស់អ្នក', { exact: true })).toBeVisible();
  await settle(page);
});

test('NFR-01: the whole daily check-in fits a phone and takes a handful of taps', async ({ page }) => {
  await api(seed.token, `/habits?date=${today}`, 'POST', { name: 'Read' });
  await page.setViewportSize({ width: 390, height: 844 });
  const started = Date.now();
  let taps = 0;
  const tap = async (locator: ReturnType<typeof page.getByRole>) => {
    await locator.click();
    taps += 1;
  };

  await page.goto('/today');
  await expect(page.getByText('Call the bank')).toBeVisible();
  await tap(page.getByRole('button', { name: '4 Good', exact: true }));
  await tap(page.getByRole('checkbox', { name: 'Read', exact: true }));
  await tap(page.getByRole('checkbox', { name: 'Complete Call the bank' }));
  await expect(page.getByText('Done: Call the bank')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Read', exact: true })).toBeChecked();
  await expect(page.getByRole('button', { name: '4 Good', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expectNoSidewaysScroll(page);

  // Three taps on one screen: an attitude score, each habit, each due item.
  expect(taps).toBe(3);
  expect(Date.now() - started).toBeLessThan(5 * 60_000);
});

test('Change on the Dashboard\'s reminders line opens the settings, and the email saved there is kept', async ({ page }) => {
  await page.goto('/');
  // V89 (D-89-1): the Dashboard has one line; the settings are on Account settings. V102: it is in Habits and growth.
  await page.getByRole('button', { name: /^Habits and growth/ }).click();
  await page.getByRole('link', { name: /^Reminders.*Change$/ }).click();
  await expect(page).toHaveURL(/\/settings\/account#reminders$/);
  await expect(page.getByText(`Reminders now go to ${seed.email}.`, { exact: false })).toBeVisible();
  await page.getByLabel('Send reminders to').fill('inbox@example.org');
  await page.getByRole('button', { name: 'Save email' }).click();
  // V20 (SV-FR-04): a server with "Verify it's you" on asks for an e-mailed code, which a test cannot read.
  const check = page.getByRole('dialog', { name: "Verify it's you" });
  await expect(page.getByText('Reminder email saved.').or(check)).toBeVisible();
  test.skip(await check.isVisible(), 'this server asks for an e-mailed code; run the backend with the test profile');

  await page.reload();
  await expect(page.getByLabel('Send reminders to')).toHaveValue('inbox@example.org');
  expect((await api<{ sendsTo: string }>(seed.token, '/account/reminders')).sendsTo).toBe('inbox@example.org');
});

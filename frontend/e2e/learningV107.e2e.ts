import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V107 phase 2 (BRD 107.0.0, section 6.1 and 6.2): safe entries and true words about privacy. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

const LOGS = [
  { path: '/setbacks', api: '/growth/setbacks', entry: { whatHappened: 'Asked too late', lesson: 'Ask early', status: 'OPEN' }, shows: ['Asked too late', 'Lesson: Ask early'] },
  { path: '/criticism-log', api: '/growth/criticism-entries', entry: { source: 'A client', whatSaid: 'Too slow', usefulPart: 'Say when' }, shows: ['A client: Too slow', 'Useful part: Say when'] },
  { path: '/character-log', api: '/growth/character-entries', entry: { quality: 'Kindness', situation: 'On the bus', whatIDid: 'Gave my seat' }, shows: ['Kindness: On the bus', 'What I did: Gave my seat'] },
  { path: '/relationship-log', api: '/growth/relationship-entries',
    entry: { person: 'Sokha', whatHappened: 'We argued', listenedFirst: true, answeredGently: false, admittedPart: false, didGood: false, status: 'OPEN' },
    shows: ['Sokha: We argued', '✓ Listened first'] },
  { path: '/verses', api: '/verses', entry: { reference: 'Proverbs 4:23', ownWords: 'Guard my thoughts', ofTheDay: false }, shows: ['Proverbs 4:23', 'Guard my thoughts'] },
];

for (const log of LOGS) {
  test(`${log.path}: archive, Undo, archive, Show archived and Restore (AC-107-01, AC-107-02)`, async ({ page }) => {
    await api(seed.token, log.api, 'POST', log.entry);
    await page.goto(log.path);
    const main = page.locator('main');
    for (const text of log.shows) await expect(main.getByText(text)).toBeVisible();

    await main.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(main.getByText(log.shows[0])).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).click();
    for (const text of log.shows) await expect(main.getByText(text)).toBeVisible();

    await main.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(main.getByText(log.shows[0])).toHaveCount(0);
    await page.reload();
    await main.getByLabel('Show archived').check();
    await main.getByRole('button', { name: 'Restore', exact: true }).click();
    await expect(main.getByRole('button', { name: 'Edit', exact: true })).toBeVisible();
    for (const text of log.shows) await expect(main.getByText(text)).toBeVisible();
  });
}

test('a typed fear is offered again after another page, and gone after signing out (AC-107-03)', async ({ page }) => {
  await page.goto('/journal');
  await page.getByRole('button', { name: 'Write down a fear' }).click();
  await expect(page.getByRole('heading', { name: 'Write down a fear' })).toBeFocused();
  await page.getByLabel('What are you afraid of?').fill('Speaking in public');
  await page.goto('/today');
  // Two loads in a row would cut off the sign-in renewal of the first one.
  await settle(page);
  await page.goto('/journal');
  await page.getByRole('button', { name: 'Write down a fear' }).click();
  await page.getByRole('button', { name: 'Restore what you typed' }).click();
  await expect(page.getByLabel('What are you afraid of?')).toHaveValue('Speaking in public');
  const kept = () => page.evaluate(() => Object.values(sessionStorage).some((value) => String(value).includes('Speaking in public')));
  await expect.poll(kept).toBe(true);
  await page.getByRole('button', { name: /E2E Tester/ }).click();
  await page.getByRole('menuitem', { name: /Log out|Sign out/ }).click();
  await expect(page).toHaveURL(/login/);
  expect(await kept()).toBe(false);
});

test('the privacy line says that only I can read it (AC-107-05)', async ({ page }) => {
  await page.goto('/criticism-log');
  await expect(page.getByTestId('privacy-line')).toContainText('Only you can read what you write here.');
});

test('a log entry has its buttons below the text on a phone (NFR-107-03)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await api(seed.token, '/growth/setbacks', 'POST', { whatHappened: 'A long line about what I tried and how it went in the end', status: 'OPEN' });
  await page.goto('/setbacks');
  const card = page.locator('[id^=log-entry-]').first();
  const title = (await card.getByRole('heading').boundingBox())!;
  const edit = (await card.getByRole('button', { name: 'Edit' }).boundingBox())!;
  expect(edit.y).toBeGreaterThan(title.y + title.height);
  await card.getByRole('button', { name: 'Edit' }).click();
  await settle(page);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
});

/** V107 phase 3: from learning to the plan. */
test('a next try becomes a task, and the entry shows it (AC-107-06)', async ({ page }) => {
  await api(seed.token, '/growth/setbacks', 'POST', { whatHappened: 'Met a partner late', nextTry: 'Send the outline early', status: 'OPEN' });
  await page.goto('/setbacks');
  const entry = page.locator('[id^="log-entry-"]').filter({ hasText: 'Met a partner late' });
  await entry.getByRole('button', { name: 'Add to my plan' }).click();
  const form = page.getByRole('dialog');
  await expect(form.getByLabel('Title')).toHaveValue('Send the outline early');
  await expect(form.getByText('Tasks can be read in plans you share. Change the words if you need to.')).toBeVisible();
  expect(page.url()).not.toContain('outline');
  await form.getByRole('button', { name: 'Create task' }).click();
  await expect(entry.getByText(/In your plan: "Send the outline early" · Not started · due/)).toBeVisible();
  await page.getByRole('button', { name: 'Open the task', exact: true }).click();
  await expect(page.locator('.record-drawer').getByText('Send the outline early').first()).toBeVisible();
});

test('Chain Plans has one open plan with this week’s action (AC-107-07)', async ({ page }) => {
  await page.goto('/chain-plans');
  const main = page.locator('main');
  await expect(main.getByRole('button', { name: 'Save plan' })).toHaveCount(1);
  await main.getByLabel(/^This week's action/).fill('Ask one person');
  await main.getByRole('button', { name: 'Save plan' }).click();
  await main.getByLabel('Done', { exact: true }).check();
  await page.reload();
  await expect(main.getByLabel('Done', { exact: true })).toBeChecked();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
});

/** V107 phase 4: kinder checks. */
test('a full check goes on at the eighth statement after a reload (AC-107-04)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/assessment');
  const main = page.locator('main');
  await main.getByRole('button', { name: 'Take the full check' }).click();
  const statements = main.locator('[id^="full-check-question-"]');
  await expect(statements).toHaveCount(18);
  for (let index = 0; index < 7; index += 1) await statements.nth(index).getByRole('button', { name: '3', exact: true }).click();
  await expect(main.getByText(/7 of 18/).first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await settle(page);
  await page.reload();
  await expect(main.getByTestId('check-resume')).toContainText('You answered 7 of 18.');
  await main.getByTestId('check-resume').getByRole('button', { name: 'Go on' }).click();
  await expect(main.getByText(/7 of 18/).first()).toBeVisible();
  await expect(statements.nth(7).getByRole('button').first()).toBeFocused();
  await expect(statements.nth(7)).toBeInViewport();
});

/** V107 phase 5: one path. */
for (const size of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(`Session Path shows the next step without scrolling at ${size.width} px (AC-107-11)`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/modules');
    const next = page.locator('main').getByRole('button', { name: /^Open: / });
    await expect(next).toBeInViewport({ ratio: 1 });
    await settle(page);
    await expect(next).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
  });
}

test('a finished lesson leads to the next, and a lesson done elsewhere has a way back (AC-107-10)', async ({ page }) => {
  await page.goto('/modules/4');
  await page.getByRole('button', { name: 'I did this action step' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Next lesson: Rewrite Limiting Beliefs' }).click();
  await expect(page).toHaveURL(/\/modules\/1$/);
  await page.getByRole('textbox', { name: 'Limiting belief' }).fill('Too late');
  await page.getByRole('textbox', { name: 'Replacement statement' }).fill('I can start now');
  await page.getByRole('button', { name: 'Save exercise' }).click();
  await page.getByRole('button', { name: /^Next lesson: / }).click();
  await expect(page).toHaveURL(/\/modules\/2$/);

  await page.getByRole('button', { name: 'Open Journal' }).click();
  const bar = page.getByTestId('lesson-bar');
  await expect(bar).toContainText('Log one fear in your Journal');
  await page.getByRole('button', { name: 'Write down a fear' }).click();
  await page.getByLabel('What are you afraid of?').fill('Asking for help');
  const answers = page.locator('main form textarea:not([aria-hidden=true])');
  await answers.nth(0).fill('They say no');
  await answers.nth(1).fill('Ask one friend');
  await page.locator('main form').getByRole('button', { name: /^Save/ }).click();
  await expect(bar).toContainText('Done: your plan shows it.');
  await expectNoAccessibilityViolations(page);
  await bar.getByRole('button', { name: 'Back to the lesson' }).click();
  await page.getByRole('button', { name: 'Finish this lesson' }).click();
  await expect(page.getByRole('button', { name: /^Next lesson: / })).toBeVisible();
  await expect(bar).toHaveCount(0);
});

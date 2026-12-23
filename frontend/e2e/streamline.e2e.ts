import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * BRD 27 SR-NFR-06: one full Streamline review in a real browser — start from a
 * goal, answer stage 1 in bulk, pass through the stages in order (one marked
 * Not needed), make a task repeat, finish, and read the summary. Axe on the way.
 */

let seed: Seed;
/** For the style matrix: a completed review of the seed step, and an open one of a second step. */
let completedId: number;
let openId: number;
/** V82: an open review whose Boil it down is under way, on a third step. */
let groundId: number;

type Review = { id: number; items: { id: number }[] };

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const done = await api<Review>(seed.token, '/streamline-reviews', 'POST', { stepId: seed.stepId });
  await api(seed.token, `/streamline-reviews/${done.id}/items/bulk`, 'PUT',
    { itemIds: done.items.map((item) => item.id), requirementSource: 'SELF', requirementOwner: 'Me', verdict: 'NEEDED' });
  for (let stage = 1; stage <= 5; stage += 1) {
    await api(seed.token, `/streamline-reviews/${done.id}/stages/${stage}/complete`, 'POST');
  }
  completedId = done.id;
  const second = await api<{ id: number }>(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Gather documents', owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'MEDIUM',
    targetDate: today, status: 'NOT_STARTED',
  });
  for (const title of ['Find payslips', 'Scan ID card']) {
    await api(seed.token, '/tasks', 'POST', { stepId: second.id, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today,
      status: 'NOT_STARTED', progressPercent: 0 });
  }
  openId = (await api<{ id: number }>(seed.token, '/streamline-reviews', 'POST', { stepId: second.id })).id;
  const third = await api<{ id: number }>(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Choose a bank', owner: 'E2E Tester', sequenceNumber: 3, complex: false, priority: 'MEDIUM',
    targetDate: today, status: 'NOT_STARTED',
  });
  await api(seed.token, '/tasks', 'POST', { stepId: third.id, title: 'Book three bank meetings', owner: 'E2E Tester', priority: 'MEDIUM',
    dueDate: today, status: 'NOT_STARTED', progressPercent: 0 });
  groundId = (await api<{ id: number }>(seed.token, '/streamline-reviews', 'POST', { stepId: third.id, boilItDown: true })).id;
  await api(seed.token, `/streamline-reviews/${groundId}/ground`, 'PUT', { realGoal: 'A home loan I can afford', usualCost: 600, costUnit: 'MONEY' });
  await api(seed.token, `/streamline-reviews/${groundId}/beliefs`, 'POST', { text: 'The bank needs three meetings', basis: 'INHERITED', limit: false });
  await api(seed.token, `/streamline-reviews/${groundId}/beliefs`, 'POST', { text: 'A deposit must be 10%', basis: 'CHECKED', limit: true, limitSource: 'LAW_OR_SAFETY' });
  await api(seed.token, `/streamline-reviews/${groundId}/parts`, 'POST', { name: 'Fees', cost: 80 });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test('a full Streamline review of a goal, start to summary', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await signIn(page, seed.email);

  // V46 (FR-46-02): the menu link opens a preview; nothing starts until Start review.
  await page.goto(`/streamline/new?goalId=${seed.goalId}&from=PLAN`);
  await expect(page.getByTestId('streamline-preview')).toContainText(/About \d+ minutes/);
  // V82 (FR-82-10, FR-82-11): a goal made today with nothing finished is New, so the review starts with Boil it down.
  await expect(page.getByTestId('streamline-size')).toContainText('Size: New');
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Start review' }).click();

  // V82 (FR-82-13 to FR-82-18, NFR-82-03): Boil it down, by keyboard where it matters, axe on each part.
  await expect(page.getByRole('heading', { name: 'Before you start: Boil it down' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Question.*Locked/ })).toBeDisabled();
  await settle(page);
  await expectNoAccessibilityViolations(page);
  await page.getByLabel('The real goal').fill('Keys to a home I can afford');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('ground-part-title')).toHaveText('What you believe');
  await expect(page.getByTestId('ground-part-title')).toBeFocused();
  const line = page.getByLabel('A belief');
  const written = ['The bank needs three meetings', 'Rent cannot go down', 'I must save every month'];
  for (const [index, belief] of written.entries()) {
    await line.fill(belief);
    await line.press('Enter');
    await expect(page.getByTestId('belief-row')).toHaveCount(index + 1);
    await expect(line).toBeFocused();
  }
  await expect(page.getByTestId('belief-row')).toHaveCount(3);
  await page.getByRole('radiogroup', { name: 'How do you know belief 1?' }).getByLabel('Inherited').click();
  await expect(page.getByTestId('belief-basis').first()).toHaveText('Inherited');
  // FR-82-07: Done needs a mark on every belief.
  await page.getByRole('radiogroup', { name: 'How do you know belief 2?' }).getByLabel('Checked fact').click();
  await expect(page.getByTestId('belief-basis').nth(1)).toHaveText('Checked fact');
  await page.getByRole('radiogroup', { name: 'How do you know belief 3?' }).getByLabel('Not sure').click();
  await expect(page.getByTestId('belief-basis').nth(2)).toHaveText('Not sure');
  await settle(page);
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Usual cost').fill('600');
  await page.getByRole('textbox', { name: 'A part' }).fill('Fees');
  await page.getByLabel('Cost', { exact: true }).fill('80');
  await page.getByLabel('Cost', { exact: true }).press('Enter');
  await expect(page.getByTestId('ground-gap')).toContainText('The parts come to 80 of a usual 600: 13%.');
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Next' }).click();
  // FR-82-07: Done says what is still missing.
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByTestId('ground-done-refused')).toContainText('at least one new answer');
  await page.getByLabel('A new answer').fill('Ask for a smaller deposit');
  await page.getByLabel('A new answer').press('Enter');
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Done', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Stage 1: Question' })).toBeVisible();
  await expect(page.getByTestId('ground-state')).toHaveText('Done');
  await settle(page);
  await expectNoAccessibilityViolations(page);
  // Later stages are locked until the stage before is done (D-27-3).
  await expect(page.getByRole('tab', { name: /Automate.*Locked/ })).toBeDisabled();

  // Stage 1: bulk marking (Q-27-2).
  await page.getByRole('checkbox', { name: /Select all/ }).check();
  const bulk = page.getByRole('group', { name: 'Answer several at once' });
  await bulk.getByRole('combobox', { name: 'Who asked for it' }).click();
  // V46 (FR-46-08): Myself needs no typed name.
  await page.getByRole('option', { name: 'Myself' }).click();
  await bulk.getByRole('combobox', { name: 'Verdict' }).click();
  await page.getByRole('option', { name: 'Needed', exact: true }).click();
  await bulk.getByRole('button', { name: 'Apply to selected' }).click();
  // Done is judged on what the server has, so wait for the answers to be saved.
  await expect(page.getByText('All changes saved')).toBeVisible();
  await page.getByRole('button', { name: 'Done, next stage' }).click();

  // Stage 2 and 3: nothing to cut or simplify in this small plan.
  await expect(page.getByRole('heading', { name: 'Stage 2: Delete' })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Done, next stage' }).click();
  await expect(page.getByRole('heading', { name: 'Stage 3: Simplify' })).toBeVisible();
  await page.getByRole('button', { name: 'Done, next stage' }).click();

  // Stage 4: nothing finished yet, so the stage offers Skip with a suggested reason (V46 FR-46-13).
  await expect(page.getByRole('heading', { name: 'Stage 4: Speed up' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip this stage', exact: true }).click();
  await expect(page.getByLabel(/Reason/)).toHaveValue('Not enough finished tasks to measure yet');
  await page.getByRole('dialog').getByRole('button', { name: 'Skip this stage' }).click();

  // Stage 5: make the task repeat weekly, then finish.
  await expect(page.getByRole('heading', { name: 'Stage 5: Automate' })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await page.getByTestId(/^automate-T-/).first().getByRole('button', { name: 'Make it repeat' }).click();
  await expect(page.getByText(/will repeat\./)).toBeVisible();
  await page.getByRole('button', { name: 'Finish the review' }).click();

  // V46 (FR-46-14): the finish screen.
  const summary = page.getByRole('region', { name: 'Summary' });
  await expect(summary).toBeVisible();
  await expect(summary).toContainText('1 repeating');
  await expect(page.getByRole('heading', { name: 'Review finished' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the goal' })).toBeVisible();
  // V82 (FR-82-22): On one page.
  await expect(page.getByTestId('one-page')).toContainText('The real goal: Keys to a home I can afford');
  await expect(page.getByTestId('one-page')).toContainText('The bank needs three meetings · Inherited');
  // The last click leaves the mouse over the next button: check its resting colours, not hover.
  await page.mouse.move(0, 0);
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'See what you did in each stage' }).click();
  await expectNoAccessibilityViolations(page);

  // The review is listed, and the phone layout does not scroll sideways.
  await page.goto('/streamline');
  await expect(page.getByText(/Save a deposit/).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
});

test('the phone stage header and the start preview at 360 px (V46 FR-46-17, AC-46-16)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await signIn(page, seed.email);
  await page.goto(`/streamline/${openId}`);
  const stages = page.getByTestId('phone-stages');
  await expect(stages).toContainText(/Stage \d of 5:/);
  await expect(page.getByRole('tablist', { name: 'Stages' })).toHaveCount(0);
  await settle(page);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await page.goto(`/streamline/new?goalId=${seed.goalId}`);
  await expect(page.getByTestId('streamline-preview')).toBeVisible();
  await settle(page);
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
});

/**
 * SR-NFR-02 / SRC-09: the Streamline pages pass axe in every interface style,
 * light and dark, English and Khmer; and Khmer does not overflow at 360px
 * (SR-NFR-05).
 */
const STYLES = ['MODERN', 'CLASSIC', 'LIQUID_GLASS'] as const;
const MODES = ['LIGHT', 'DARK'] as const;

for (const style of STYLES) {
  for (const mode of MODES) {
    for (const language of ['en', 'km'] as const) {
      test(`Streamline pages pass axe: ${style.toLowerCase()} ${mode.toLowerCase()} ${language}`, async ({ page }) => {
        test.setTimeout(90_000);
        await api(seed.token, '/preferences/appearance', 'PUT', { interfaceStyle: style, themeMode: mode, reduceMotion: true });
        await page.addInitScript((lang) => localStorage.setItem('vms.language', lang), language);
        await page.setViewportSize({ width: 1280, height: 900 });
        await signIn(page, seed.email);
        for (const path of [`/streamline/${openId}`, `/streamline/${completedId}`, `/streamline/${groundId}`, '/streamline']) {
          await page.goto(path);
          await settle(page);
          await expectNoAccessibilityViolations(page);
        }
        if (language === 'km') {
          await page.setViewportSize({ width: 360, height: 780 });
          for (const path of [`/streamline/${openId}`, `/streamline/${completedId}`, `/streamline/${groundId}`]) {
            await page.goto(path);
            await settle(page);
            await expectNoSidewaysScroll(page);
          }
        }
      });
    }
  }
}

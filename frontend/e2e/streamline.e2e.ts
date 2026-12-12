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
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Start review' }).click();
  await expect(page.getByRole('heading', { name: 'Stage 1: Question' })).toBeVisible();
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
        for (const path of [`/streamline/${openId}`, `/streamline/${completedId}`, '/streamline']) {
          await page.goto(path);
          await settle(page);
          await expectNoAccessibilityViolations(page);
        }
        if (language === 'km') {
          await page.setViewportSize({ width: 360, height: 780 });
          for (const path of [`/streamline/${openId}`, `/streamline/${completedId}`]) {
            await page.goto(path);
            await settle(page);
            await expectNoSidewaysScroll(page);
          }
        }
      });
    }
  }
}

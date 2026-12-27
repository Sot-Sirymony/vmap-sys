import { expect, test, type Locator } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, settle, signIn, today, type Seed } from './support';

/**
 * BRD 81 phase 6: the guided weekly and monthly reviews in a real browser, against the real API.
 * AC-81-01 to AC-81-04, AC-81-06 and AC-81-07; NFR-81-01 (one solid button per section) and V80's
 * next step words in What is stuck.
 */

let seed: Seed;

type Review = { id: number; reviewType: string; draft: boolean; topItems: { id: number }[]; dreamDecisions: { decision: string }[] };

test.beforeAll(async () => {
  seed = await createSeedAccount();
  // One task finished this week, and three more open ones to choose as the top three.
  await api(seed.token, '/tasks', 'POST', { stepId: seed.stepId, title: 'Read the loan terms', owner: 'E2E Tester', priority: 'HIGH',
    dueDate: today, status: 'COMPLETED', progressPercent: 100 });
  for (const title of ['Ask for a quote', 'Open a savings account', 'List monthly costs']) {
    await api(seed.token, '/tasks', 'POST', { stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today,
      status: 'NOT_STARTED', progressPercent: 0 });
  }
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function expectOneSolidButton(dialog: Locator) {
  await expect(dialog.locator('button.MuiButton-contained:visible')).toHaveCount(1);
}

async function reviews(): Promise<Review[]> {
  return (await api<{ content: Review[] }>(seed.token, '/reviews?page=0&size=100')).content;
}

test('a weekly review from the plan, five short sections, top three saved (AC-81-01 to AC-81-03, AC-81-06)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/reviews?type=WEEKLY');
  await settle(page);
  await page.getByRole('button', { name: 'Write this week\'s review' }).click();
  const dialog = page.getByRole('dialog', { name: /Weekly review: week of/ });

  await expect(dialog.getByText('1 of 5')).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'What moved' })).toBeFocused();
  await expect(dialog.getByRole('checkbox', { name: /Read the loan terms/ })).toBeChecked();
  await expectOneSolidButton(dialog);
  await expectNoAccessibilityViolations(page);

  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByRole('heading', { name: 'What is stuck' })).toBeFocused();
  // V80: the seed obstacle has no helper yet, so its next step is Find help.
  await expect(dialog.getByRole('link', { name: 'Find help (opens in a new tab)' })).toBeVisible();
  await expectOneSolidButton(dialog);

  // AC-81-06: save a draft part way, then continue it.
  await dialog.getByRole('button', { name: 'Next' }).click();
  await dialog.getByRole('textbox', { name: 'What would you do differently?' }).fill('Book bank calls early');
  await dialog.getByRole('button', { name: 'Save and finish later' }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await reviews()).filter((review) => review.reviewType === 'WEEKLY' && review.draft)).toHaveLength(1);
  await page.getByRole('button', { name: /^Continue the review of/ }).click();
  await expect(dialog.getByRole('heading', { name: 'What moved' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Next' }).click();
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByRole('textbox', { name: 'What would you do differently?' })).toHaveValue('Book bank calls early');
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByText('4 of 5')).toBeVisible();
  for (let pick = 0; pick < 3; pick += 1) {
    await dialog.getByRole('button', { name: 'Choose' }).first().click();
  }
  await expect(dialog.getByText('3 of 3 chosen')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Choose' })).toHaveCount(0);
  await expectOneSolidButton(dialog);
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByText('5 of 5')).toBeVisible();
  await expectOneSolidButton(dialog);
  await dialog.getByRole('button', { name: 'Finish review' }).click();
  // V108: a finished review ends on what came out of it.
  await expect(dialog.getByRole('heading', { name: 'Review finished' })).toBeFocused();
  await expectOneSolidButton(dialog);
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toBeHidden();

  const weekly = (await reviews()).filter((review) => review.reviewType === 'WEEKLY');
  expect(weekly).toHaveLength(1);
  expect(weekly[0].draft).toBe(false);
  expect(weekly[0].topItems).toHaveLength(3);
  await expect(page.getByText(/Finished · /).first()).toBeVisible();
});

test('a monthly review pauses a dream only after a confirm (AC-81-04)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/reviews?type=MONTHLY');
  await settle(page);
  await expect(page.getByRole('banner').getByText('Monthly Review')).toBeVisible();
  await page.getByRole('button', { name: 'Write this month\'s review' }).click();
  const dialog = page.getByRole('dialog', { name: /Monthly review:/ });
  await expect(dialog.getByText('1 of 4')).toBeVisible();
  await expectOneSolidButton(dialog);

  await dialog.getByRole('group', { name: /What to do with/ }).first().getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Pause the dream' }).click();
  for (let section = 2; section <= 4; section += 1) {
    await dialog.getByRole('button', { name: 'Next' }).click();
    await expect(dialog.getByText(`${section} of 4`)).toBeVisible();
    await expectOneSolidButton(dialog);
  }
  await dialog.getByRole('button', { name: 'Finish review' }).click();
  // V108: a finished review ends on what came out of it.
  await expect(dialog.getByRole('heading', { name: 'Review finished' })).toBeFocused();
  await expectOneSolidButton(dialog);
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toBeHidden();

  const dream = await api<{ status: string }>(seed.token, `/dreams/${seed.dreamId}`);
  expect(dream.status).toBe('PAUSED');
  const monthly = (await reviews()).filter((review) => review.reviewType === 'MONTHLY');
  expect(monthly[0].dreamDecisions.map((decision) => decision.decision)).toEqual(['PAUSE']);
});

test('old review addresses still open, with the records (AC-81-07)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/reviews');
  await expect(page).toHaveURL(/\/reviews\/history$/);
  await expect(page.getByRole('heading', { name: 'Past reviews' })).toBeVisible();
  await expect(page.getByText('A fair day')).toBeVisible();

  const monday = (() => {
    const date = new Date();
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  })();
  await page.goto(`/reviews?type=WEEKLY&week=${monday}`);
  await expect(page.getByText(new RegExp(`Week of ${monday}`))).toBeVisible();
  await page.goto('/reviews?type=MONTHLY');
  await expect(page.getByRole('heading', { name: 'Monthly Review', level: 1 })).toBeVisible();
  await page.goto('/reviews?type=DAILY');
  await expect(page).toHaveURL(/\/reviews\/history\?type=DAILY$/);
});

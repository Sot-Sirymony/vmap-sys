import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/** V115 phase 4: where a percentage comes from, on the map, the record and the overview (AC-115-12, AC-115-13). */
let seed: Seed;

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  const rent = await api<{ id: number }>(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Agree on the rent', owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'MEDIUM', targetDate: today, status: 'NOT_STARTED',
  });
  await api(seed.token, '/tasks', 'POST', {
    stepId: rent.id, title: 'Sign it', owner: 'E2E Tester', priority: 'MEDIUM', dueDate: today, status: 'COMPLETED', progressPercent: 100,
  });
  await api(seed.token, '/goals', 'POST', {
    dreamId: seed.dreamId, title: 'Find a place', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  await signIn(page, seed.email);
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

const why = (page: Page) => page.getByRole('dialog', { name: 'How is this worked out?' });
const ask = (page: Page, percent: string) => page.getByRole('button', { name: `${percent}. How is this worked out?` });

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('.worked-out')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
}

test('the percentage of a dream says where it comes from, and leads to a first step (AC-115-12)', async ({ page }) => {
  await page.goto(`/dreams/${seed.dreamId}`);
  await ask(page, '25%').click();
  await expect(why(page)).toContainText('Own a home: 25%');
  await expect(why(page)).toContainText('The average of its 2 goals: 50% and 0%. Each counts the same.');
  await expect(why(page).getByRole('listitem').last()).toContainText('No steps yet: counts as 0%.');
  await expectAccessible(page);
  await why(page).getByRole('link', { name: 'Add a step' }).click();
  await expect(why(page)).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Create step' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(`/dreams/${seed.dreamId}`);
});

test('a typed percentage shows both numbers, on the map and on the record (AC-115-13)', async ({ page }) => {
  await page.goto(`/dreams/${seed.dreamId}`);
  const goal = page.locator('.map-goals .map-row').filter({ has: page.locator('.map-title', { hasText: 'Save a deposit' }) });
  await goal.hover();
  await goal.getByRole('button', { name: 'Type my own progress for Save a deposit' }).click();
  await goal.getByRole('spinbutton').fill('80');
  await goal.getByRole('spinbutton').press('Enter');
  await goal.getByRole('button', { name: 'Typed. How is this worked out?' }).click();
  await expect(why(page)).toContainText('Typed by you: 80%. Worked out from its steps: 50%.');
  await why(page).getByRole('button', { name: 'Close' }).click();

  await page.goto(`/goals/${seed.goalId}`);
  await expect(page.getByText('Typed by you: 80%. Worked out from its steps: 50%.')).toBeVisible();
  await page.getByRole('button', { name: 'Use 50%' }).click();
  await expect(ask(page, '50%')).toBeVisible();
  await expect(page.getByText(/Typed by you/)).toHaveCount(0);
});

test('the overview explains it too, and a child opens in place', async ({ page }) => {
  await page.goto('/vision-map');
  await ask(page, '25%').click();
  await why(page).getByRole('link', { name: 'Save a deposit' }).click();
  await expect(page.locator('.record-drawer h1')).toHaveText('Save a deposit');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('one tap is enough', async ({ page }) => {
    await page.goto(`/dreams/${seed.dreamId}`);
    await settle(page);
    await ask(page, '25%').first().tap();
    await expect(why(page)).toContainText('The average of its 2 goals');
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
});

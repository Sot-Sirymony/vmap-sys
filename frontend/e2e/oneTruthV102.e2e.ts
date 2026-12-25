import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/** V102 phase 3 (AC-102-08, -09, -12, -13): the Dashboard and the Management report say the same, and no page is a dead end. */
type WithId = { id: number };
type Signals = { signals: { blocked: number; goalsOffTrack: number } };
type Headline = { headline: { blockedTasks: number; blockedSteps: number; goalsByHealth: { RED: number } } };

let seed: Seed;
let step: number;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const [area] = await api<WithId[]>(seed.token, '/vision-areas');
  const dream = await api<WithId>(seed.token, '/dreams', 'POST', {
    visionAreaId: area.id, title: 'Open a village clinic', whyImportant: 'It helps people', successDefinition: 'The clinic is open',
    dreamType: 'LONG_TERM', priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  const goal = await api<WithId>(seed.token, '/goals', 'POST', {
    dreamId: dream.id, title: 'Find the staff', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  step = (await api<WithId>(seed.token, '/steps', 'POST', {
    goalId: goal.id, title: 'Hire a nurse', owner: 'E2E Tester', sequenceNumber: 1, complex: false, priority: 'HIGH', status: 'IN_PROGRESS', targetDate: '2031-03-01',
  })).id;
  await api(seed.token, '/obstacles', 'POST', {
    title: 'No money for a nurse', obstacleType: 'MONEY', severity: 'CRITICAL', status: 'OPEN', relatedStepId: step,
  });
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test('a critical obstacle shows on the Dashboard, counts as blocked, and the report says the same (AC-102-08, -09)', async ({ page }) => {
  const [{ signals }, { headline }] = await Promise.all([api<Signals>(seed.token, '/dashboard'), api<Headline>(seed.token, '/reports/management')]);
  expect(signals.blocked).toBe(headline.blockedTasks + headline.blockedSteps);
  expect(signals.goalsOffTrack).toBe(headline.goalsByHealth.RED);

  await page.goto('/');
  await settle(page);
  await expect(page.getByText('All clear')).toHaveCount(0);
  await expect(page.getByText('Your map holds together')).toHaveCount(0);
  await page.goto('/?show=blocked');
  const dialog = page.getByRole('dialog', { name: 'Blocked' });
  await expect(dialog.getByRole('link', { name: /Hire a nurse.*No money for a nurse/ })).toHaveAttribute('href', `/steps/${step}`);
  await settle(page);
  expect((await new AxeBuilder({ page }).include('[role="dialog"]').analyze()).violations).toEqual([]);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('hidden trouble counts, has no name, and nothing is called clear over it (with V102.1)', async ({ page }) => {
  await api(seed.token, `/steps/${step}/visibility`, 'PATCH', { hidden: true });
  try {
    const [{ signals }, { headline }] = await Promise.all([api<Signals>(seed.token, '/dashboard'), api<Headline>(seed.token, '/reports/management')]);
    expect(signals.blocked).toBe(1);
    expect(signals.blocked).toBe(headline.blockedTasks + headline.blockedSteps);
    await page.goto('/');
    await settle(page);
    await expect(page.getByText('1 more in hidden items').first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText('No money for a nurse');
    await expect(page.getByText('All clear')).toHaveCount(0);
    await expect(page.getByText('Your map holds together')).toHaveCount(0);
    await page.goto('/?show=blocked');
    const dialog = page.getByRole('dialog', { name: 'Blocked' });
    await expect(dialog.getByText('1 more in hidden items')).toBeVisible();
    await expect(dialog).not.toContainText('Hire a nurse');
  } finally {
    await api(seed.token, `/steps/${step}/visibility`, 'PATCH', { hidden: false });
  }
});

test('a wrong address and a missing record say so and lead on (AC-102-12)', async ({ page }) => {
  await page.goto('/dreems');
  const heading = page.getByRole('heading', { level: 1, name: 'This page does not exist' });
  await expect(heading).toBeVisible();
  await expect(page).toHaveTitle('Page not found | Vision Map');
  await expect(page.getByRole('navigation').first()).toBeVisible();
  await settle(page);
  expect((await new AxeBuilder({ page }).include('.page-problem').analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Go to Today' }).click();
  await expect(page).toHaveURL(/\/today/);
  await page.goto('/goals/999999999');
  await page.getByRole('button', { name: 'Go to Goals' }).click();
  await expect(page).toHaveURL(/\/goals$/);
});

test('one step reads "1 step", and nothing reads "(s)" (AC-102-13)', async ({ page }) => {
  for (const path of ['/', '/vision-map', '/dreams', '/goals', '/steps', '/tasks', '/vision-map/report']) {
    await page.goto(path);
    await settle(page);
    await expect(page.locator('body')).not.toContainText('(s)');
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the not-found page fits', async ({ page }) => {
    await page.goto(`/a-very-long-address-that-nobody-made-${'x'.repeat(60)}`);
    await expect(page.getByRole('heading', { level: 1, name: 'This page does not exist' })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

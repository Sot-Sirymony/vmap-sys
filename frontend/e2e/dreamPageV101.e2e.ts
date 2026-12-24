import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/** V101 (BRD 101, WP3): the page of a dream starts with the plan. */
const LATE = '2026-01-05';
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  // 28 more tasks, so the dream has 29, as in the BRD.
  for (let step = 1; step <= 4; step += 1) {
    const made = await api<{ id: number }>(seed.token, '/steps', 'POST', {
      goalId: seed.goalId, title: `Part ${step}`, owner: 'E2E Tester', sequenceNumber: step + 1, complex: false, priority: 'MEDIUM', targetDate: today, status: 'NOT_STARTED',
    });
    for (let task = 1; task <= 7; task += 1) {
      await api(seed.token, '/tasks', 'POST', {
        stepId: made.id, title: `Piece ${step}.${task}`, owner: 'E2E Tester', priority: 'MEDIUM', dueDate: step === 1 && task === 1 ? LATE : today,
        status: 'NOT_STARTED', progressPercent: 0,
      });
    }
  }
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function openDream(page: Page, query = '') {
  await signIn(page, seed.email);
  await page.goto(`/dreams/${seed.dreamId}${query}`);
  await settle(page);
}

const row = (page: Page, title: string) => page.getByRole('treeitem').filter({ has: page.locator('.map-title', { hasText: new RegExp(`^${title}$`) }) });

test('the plan starts within 400 px, goals in view, tasks closed with their number (AC-101-11, AC-101-12)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDream(page);
  const top = (await page.getByRole('tree').boundingBox())!.y;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(`measured: the plan starts at ${Math.round(top)} px; the page with 29 tasks is ${height} px high`);
  expect(top).toBeLessThanOrEqual(400);
  await expect(row(page, 'Save a deposit')).toBeInViewport({ ratio: 1 });
  await expect(row(page, 'Part 1')).toContainText('7 tasks');
  await expect(row(page, 'Part 1')).toContainText('1 late');
  await expect(row(page, 'Piece 1.1')).toHaveCount(0);

  // One row of tools.
  const tools = page.getByRole('toolbar', { name: 'Tree tools' });
  const tops = await tools.locator('.map-find, .map-quick-filter, .map-tool').evaluateAll((all) => all.map((one) => {
    const box = one.getBoundingClientRect();
    return box.top + box.height / 2;
  }));
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(10);

  // What is opened stays open next time.
  await row(page, 'Part 1').focus();
  await page.keyboard.press('ArrowRight');
  await page.reload();
  await settle(page);
  await expect(row(page, 'Piece 1.1')).toHaveCount(1);
  await expect(row(page, 'Piece 2.1')).toHaveCount(0);
});

test('every tool is still there, and old links work (AC-101-13)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openDream(page);
  await page.getByRole('button', { name: 'View', exact: true }).click();
  expect((await page.locator('[role="menuitem"], [role="menuitemcheckbox"]').allTextContents()).map((text) => text.replace('✓', '').trim())).toEqual([
    'Hide completed', 'Select', 'Expand all', 'Collapse all', 'Goals only', 'Down to steps', 'Show assistant', 'Show dream panel', 'Tree help',
  ]);
  // The menu fades in; its colours are checked once it stands.
  await settle(page);
  await expectNoAccessibilityViolations(page);
  await page.getByRole('menuitemcheckbox', { name: 'Hide completed' }).click();
  await expect(page.getByRole('button', { name: 'Turn off: Hide completed' })).toBeVisible();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' }).getByRole('combobox')).toHaveCount(3);
  await settle(page);
  await expectNoAccessibilityViolations(page);
  await page.keyboard.press('Escape');

  await row(page, 'Own a home').focus();
  await page.keyboard.press('Shift+?');
  await expect(page.getByRole('region', { name: 'Tree help' })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Close help' })).toBeFocused();

  await page.goto(`/dreams/${seed.dreamId}?view=timeline`);
  await expect(page.getByRole('region', { name: 'Timeline of Own a home' })).toBeVisible();
  await page.getByRole('link', { name: 'Map', exact: true }).click();
  await expect(page.getByRole('tree')).toBeVisible();
  await page.goto('/vision-map/timeline');
  await expect(page.getByRole('region', { name: 'Timeline of all dreams' })).toBeVisible();
});

for (const width of [360, 768, 1280]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`tree and timeline at ${width} px, ${colorScheme}: nothing scrolls sideways, no accessibility problem`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 800 });
      await openDream(page, '?view=tree&priority=HIGH');
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
      await page.screenshot({ path: test.info().outputPath(`dream-${width}-${colorScheme}.png`) });
      await page.goto(`/dreams/${seed.dreamId}?view=timeline`);
      await settle(page);
      await expectNoSidewaysScroll(page);
      await page.screenshot({ path: test.info().outputPath(`timeline-${width}-${colorScheme}.png`) });
    });
  }
}

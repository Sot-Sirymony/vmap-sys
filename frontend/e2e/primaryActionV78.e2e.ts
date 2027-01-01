import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, settle, signIn, type Seed } from './support';

/**
 * V78 (AC-78-01 to AC-78-03, AC-78-05, AC-78-06): Next up without scrolling, a high
 * Obstacles list, at most one solid primary button per main page, no table row
 * coloured for its status, and a coach button that covers no table or card.
 */
const MAIN_PAGES: ((seed: Seed) => string)[] = [
  () => '/',
  () => '/today',
  () => '/plan',
  () => '/vision-areas',
  () => '/dreams',
  (seed) => `/dreams/${seed.dreamId}`,
  () => '/vision-map',
  () => '/goals',
  () => '/steps',
  () => '/tasks',
  () => '/obstacles',
  () => '/partners',
  () => '/helpers',
  () => '/communication',
  () => '/reviews',
  () => '/strengths',
  () => '/assessment',
  () => '/insights',
  // V105 (FR-105-15): every other page of a signed-in person.
  () => '/daily-log',
  () => '/verses',
  () => '/journal',
  () => '/profile-assessment',
  () => '/passion-check',
  () => '/setbacks',
  () => '/criticism-log',
  () => '/character-log',
  () => '/relationship-log',
  () => '/chain-plans',
  () => '/build-my-plan',
  () => '/modules',
  () => '/modules/1',
  () => '/plan/new',
  () => '/vision-map/timeline',
  () => '/vision-map/report',
  () => '/vision-map/reports',
  () => '/steps/undated',
  () => '/work-style',
  () => '/reviews/history',
  () => '/streamline',
  () => '/streamline/new',
  () => '/import-export',
  () => '/issue-reports',
  () => '/dream-coach',
  () => '/connect/claude',
  () => '/settings/appearance',
  () => '/settings/security',
  () => '/settings/account',
  () => '/settings/appearance#theme',
  () => '/settings/appearance#colours',
  () => '/settings/appearance#font',
  () => '/settings/appearance#style',
  () => '/settings/appearance#menu',
  () => '/settings/account#reminders',
  () => '/settings/account#assistant',
  () => '/settings/account#data',
  () => '/settings/account#delete',
  (seed) => `/dreams/${seed.dreamId}/build`,
  (seed) => `/partners/${seed.partnerId}`,
  // V110 (AC-110-29): every tab of a saved report, in progress and final.
  ...['summary', 'commentary', 'details', 'share'].flatMap((tab) => [
    () => `/vision-map/reports/${reports.draft}?tab=${tab}`,
    () => `/vision-map/reports/${reports.draft}?tab=${tab}&prepare=1`,
    () => `/vision-map/reports/${reports.final}?tab=${tab}`,
  ]),
];

let seed: Seed;
const reports = { draft: 0, final: 0 };

test.beforeAll(async () => {
  seed = await createSeedAccount();
  // Overdue work, so the tables have overdue rows to check.
  const lastWeek = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  await api(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title: 'Send the forms', owner: 'E2E Tester', priority: 'HIGH', dueDate: lastWeek, status: 'IN_PROGRESS', progressPercent: 20,
  });
  await api(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Book a valuation', owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'MEDIUM', targetDate: lastWeek, status: 'IN_PROGRESS',
  });
  const report = async (name: string) => (await api<{ id: number }>(seed.token, '/reports/saved', 'POST', { dreamId: seed.dreamId, name })).id;
  reports.final = await report('Last month');
  await api(seed.token, `/reports/saved/${reports.final}/finalize`, 'POST', {});
  reports.draft = await report('This month');
});

/** Rows washed or striped for their status: a background or a thick left border. */
async function colouredRows(page: Page) {
  return page.locator('main tbody tr, main [role="row"]').evaluateAll((rows) => rows.filter((row) => {
    const style = getComputedStyle(row);
    const washed = style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent'
      && style.backgroundColor !== getComputedStyle(row.closest('table, [role="grid"], [role="table"]') ?? document.body).backgroundColor;
    const striped = Number.parseFloat(style.borderLeftWidth) >= 3;
    return row.classList.contains('row-overdue') && (washed || striped);
  }).length);
}

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

/** A new session opens on Today; moving to the dashboard inside the app shows it at any width. */
async function openDashboard(page: Page) {
  await page.goto('/');
  await settle(page);
  await page.evaluate(() => {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await settle(page);
}

async function solidPrimaryButtons(page: Page) {
  return page.locator('.MuiButton-contained.MuiButton-colorPrimary:visible').allTextContents();
}

for (const language of ['en', 'km'] as const) {
  for (const width of [1366, 390]) {
    test(`each main page has one solid primary button and no status row wash (${language}, ${width} px)`, async ({ page }) => {
      test.setTimeout(420_000);
      await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
      await page.setViewportSize({ width, height: width > 400 ? 768 : 844 });
      await signIn(page, seed.email);
      for (const route of MAIN_PAGES) {
        const path = route(seed);
        if (path === '/') {
          await openDashboard(page);
        } else {
          await page.goto(path);
          await settle(page);
        }
        const solid = await solidPrimaryButtons(page);
        expect.soft(solid.length, `solid primary buttons on ${path}: ${solid.join(', ')}`).toBeLessThanOrEqual(1);
        expect.soft(await colouredRows(page), `overdue rows washed or striped on ${path}`).toBe(0);
      }
    });
  }
}

test('Steps shows the overdue step in words, in a date column, with no row colour (FR-78-11, FR-78-12)', async ({ page }) => {
  await signIn(page, seed.email);
  await page.goto('/steps');
  await settle(page);
  expect(await page.locator('main .row-overdue').count()).toBeGreaterThan(0);
  await expect(page.getByRole('columnheader', { name: /^Target/ }).first()).toBeVisible();
  await expect(page.locator('main tbody').getByText(/overdue/i).first()).toBeVisible();
  expect(await colouredRows(page)).toBe(0);
});

test('the first obstacle starts less than 300 px from the top of the page content (AC-78-02)', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await signIn(page, seed.email);
  await page.goto('/obstacles');
  await settle(page);
  const top = (await page.locator('main h1').boundingBox())!.y;
  const row = (await page.locator('main tbody tr').first().boundingBox())!.y;
  expect(row - top).toBeLessThan(300);
});

for (const [width, height] of [[1366, 768], [390, 844]]) {
  test(`Next up shows on the dashboard without scrolling (AC-78-01, ${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signIn(page, seed.email);
    await openDashboard(page);
    await expect(page.getByText('Send the forms').first()).toBeInViewport({ ratio: 1 });
  });
}

for (const width of [360, 768, 1366]) {
  test(`at the end of a page the coach button covers no table or card (AC-78-06, ${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    // AI is off in a test account; the coach button shows only when it is on.
    // The shared answer would come before this one.
    await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
    await page.route('**/ai/status', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), available: true, reason: 'OK', consentGiven: true } });
    });
    await signIn(page, seed.email);
    for (const path of ['/obstacles', '/steps', '/goals', '/tasks']) {
      await page.goto(path);
      await settle(page);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const covered = await page.evaluate(() => {
        const fab = document.querySelector('.dream-coach-fab')?.getBoundingClientRect();
        if (!fab) return ['no coach button'];
        // On a phone the button sits in the fixed page header (FR-86-19). What scrolls under the header is
        // hidden by the header, not by the button, so only the part below the header counts.
        const header = document.querySelector('header.MuiAppBar-root')?.getBoundingClientRect().bottom ?? 0;
        return [...document.querySelectorAll('main .MuiCard-root, main table')]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return box.width > 0 && box.right > fab.left && box.left < fab.right && box.bottom > fab.top && Math.max(box.top, header) < fab.bottom;
          }).map((element) => element.className.toString().slice(0, 60));
      });
      expect.soft(covered, `covered by the coach button on ${path}`).toEqual([]);
    }
  });
}

test('the dashboard has Start next task as its one solid button (D-78-2)', async ({ page }) => {
  await signIn(page, seed.email);
  await openDashboard(page);
  await expect(page.getByText('Next up', { exact: true }).first()).toBeVisible();
  expect(await solidPrimaryButtons(page)).toEqual(['Start next task']);
});

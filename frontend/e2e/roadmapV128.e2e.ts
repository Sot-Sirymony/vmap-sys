import { expect, test, type Page } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, type Seed,
} from './support';

/** V128: the Roadmap tab of the Vision Map (AC-128-01 to AC-128-06, NFR-128-01, 02 and 04). */
let seed: Seed;
const address = () => `/vision-map/roadmap?dreamId=${seed.dreamId}`;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const goal = await api<{ id: number }>(seed.token, '/goals', 'POST', {
    dreamId: seed.dreamId, title: 'Choose a neighbourhood with a good school and a short way to work', priority: 'MEDIUM',
    status: 'NOT_STARTED', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  await api(seed.token, '/steps', 'POST', {
    goalId: goal.id, title: 'Visit three areas', owner: 'E2E Tester', sequenceNumber: 1, complex: false, priority: 'MEDIUM', status: 'NOT_STARTED',
  });
  await api(seed.token, '/steps', 'POST', {
    goalId: seed.goalId, title: 'Open a savings account', owner: 'E2E Tester', sequenceNumber: 2, complex: false, priority: 'MEDIUM',
    status: 'NOT_STARTED', startsAfterStepId: seed.stepId,
  });
});
test.afterAll(async () => deleteSeedAccount(seed));

async function openRoadmap(page: Page, to = address()) {
  await signIn(page, seed.email);
  await page.goto(to);
  await page.locator('.roadmap__path').waitFor();
  await settle(page);
}

const box = (page: Page, title: string) => page.locator('.roadmap__box', { has: page.getByRole('button', { name: title, exact: true }) });

for (const scheme of ['light', 'dark'] as const) {
  test(`the tab draws the path on a laptop, in ${scheme} (AC-128-01 to 03)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page, seed.email);
    await page.goto('/vision-map');
    await page.getByRole('navigation', { name: 'Vision Map' }).getByRole('link', { name: 'Roadmap' }).click();
    await page.locator('.roadmap__path').waitFor();
    await settle(page);
    // The first goal's steps are to its right, the second goal's to its left, and the goals share the middle.
    const [first, second] = [await box(page, 'Save a deposit').boundingBox(), await box(page, 'Choose a neighbourhood with a good school and a short way to work').boundingBox()];
    const [right, left] = [await box(page, 'Compare loans').boundingBox(), await box(page, 'Visit three areas').boundingBox()];
    expect(right!.x).toBeGreaterThan(first!.x + first!.width);
    expect(left!.x + left!.width).toBeLessThan(second!.x);
    expect(Math.abs(first!.x - second!.x)).toBeLessThan(2);
    await expect(box(page, 'Compare loans')).toContainText('Next');
    await expect(box(page, 'Visit three areas')).toContainText('Visit three areas');
    await expect(box(page, 'Open a savings account')).toContainText('Starts after Compare loans');
    await page.screenshot({ path: `test-results/roadmap-${scheme}.png`, fullPage: true });
    await expectNoAccessibilityViolations(page);
    await expectNoSidewaysScroll(page);
  });
}

test('a box opens its record, and a saved status shows on the roadmap (AC-128-04, NFR-128-02)', async ({ page }) => {
  await openRoadmap(page);
  // By keyboard.
  await page.getByRole('button', { name: 'Visit three areas', exact: true }).focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('button', { name: 'Visit three areas', exact: true })).toBeFocused();

  // Anywhere in the box, not only the title.
  await box(page, 'Visit three areas').click({ position: { x: 8, y: 8 } });
  await drawer.getByRole('button', { name: /^Status/ }).first().click();
  await page.getByRole('menuitem', { name: 'In progress' }).click();
  await settle(page);
  await page.keyboard.press('Escape');
  await expect(box(page, 'Visit three areas')).toContainText('In progress');
});

test('a step opens its tasks', async ({ page }) => {
  await openRoadmap(page);
  await page.getByRole('button', { name: '1 task of Compare loans' }).click();
  await expect(page.getByRole('button', { name: 'Call the bank' })).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

for (const language of ['en', 'km']) {
  test(`one column on a phone, in ${language} (AC-128-05, AC-128-06)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, seed.email);
    // V114: the account's language wins unless the choice waits to be saved; choose after sign-in has saved its own.
    await expect(page).not.toHaveURL(/\/login/);
    await settle(page);
    await page.evaluate((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
    await page.goto(address());
    await page.locator('.roadmap__path').waitFor();
    await settle(page);
    const lefts = await page.locator('.roadmap__step').evaluateAll((steps) => steps.map((step) => Math.round(step.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(language === 'km' ? 'ផែនទីផ្លូវ' : 'Roadmap');
    await page.screenshot({ path: `test-results/roadmap-phone-${language}.png`, fullPage: true });
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    expect((await smallControls(page)).filter((text) => !/Show hidden|បង្ហាញ/.test(text))).toEqual([]);
  });
}

test('20 goals and 100 steps draw within a second of their data (NFR-128-01)', async ({ page }) => {
  const titles = Array.from({ length: 20 }, (_, index) => index + 1);
  const answer = (path: RegExp, body: unknown) => page.route(path, (route) => route.fulfill({ json: body }));
  await signIn(page, seed.email);
  await answer(/\/api\/goals\?/, titles.map((id) => ({ id, dreamId: seed.dreamId, title: `Goal ${id}`, status: 'IN_PROGRESS', progressPercent: 40, sortOrder: id })));
  await answer(/\/api\/steps\?/, titles.flatMap((goal) => [1, 2, 3, 4, 5].map((number) => ({
    id: goal * 10 + number, goalId: goal, title: `Step ${goal}.${number}`, status: 'NOT_STARTED', progressPercent: 0, sequenceNumber: number,
  }))));
  let answered = 0;
  page.on('response', (response) => { if (/\/api\/(goals|steps|tasks|dreams)\?/.test(response.url())) answered = Date.now(); });
  await page.goto(address());
  await page.getByRole('button', { name: 'Step 20.5', exact: true }).waitFor();
  expect(Date.now() - answered).toBeLessThan(1000);
});

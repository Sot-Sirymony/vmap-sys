import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V95 (AC-95-01, -03, -04, -05, -07, -08, -10 and -12): the Vision Areas page on a computer
 * (1,280 px with the sidebar open) and on a phone (360 px).
 */
type WithId = { id: number };

let seed: Seed;
let careerId: number;

/** A date this many days from today. */
function inDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDream(visionAreaId: number, title: string, targetDate: string) {
  return api<WithId>(seed.token, '/dreams', 'POST', {
    visionAreaId, title, whyImportant: 'It matters to my family', successDefinition: 'It is done and seen', dreamType: 'LONG_TERM',
    priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP', targetDate,
  });
}

function addArea(name: string, priority: string, visionStatement?: string) {
  return api<WithId>(seed.token, '/vision-areas', 'POST', { name, priority, status: 'ACTIVE', visionStatement });
}

// One account for the file, since the server limits new accounts. The tests run in this
// order: the ones that change the plan for good come last.
test.beforeAll(async () => {
  seed = await createSeedAccount();
  const [career] = await api<(WithId & { name: string })[]>(seed.token, '/vision-areas');
  careerId = career.id;
  await api(seed.token, `/vision-areas/${careerId}`, 'PUT', {
    name: 'Career', priority: 'HIGH', status: 'ACTIVE',
    visionStatement: 'I do work that helps people, with a team that learns from each other every week of the year',
  });
  await addDream(careerId, 'Lead a research team', inDays(-5));
  const health = await addArea('Health', 'MEDIUM', 'I have energy every day');
  await addDream(health.id, 'Run a marathon', inDays(12));
  await addArea('Family', 'LOW');
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function openAreas(page: Page, query = '') {
  await page.goto(`/vision-areas${query}`);
  await settle(page);
  await expect(page.getByText('5 days overdue')).toBeVisible();
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  const card = (page: Page, name: string) => page.locator('.table-card').filter({ hasText: name });

  test('short cards open the window with one tap and move up and down (AC-95-12)', async ({ page }) => {
    await openAreas(page);
    await expect(card(page, 'Career')).toContainText('2 dreams · Target 5 days overdue');
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);

    // BO-95-5: three areas fit once the list is at the top, above the bottom bar.
    const [first, third] = [await page.locator('.table-card').first().boundingBox(), await page.locator('.table-card').nth(2).boundingBox()];
    expect(third!.y + third!.height - first!.y, 'height of three cards').toBeLessThanOrEqual(800 - 64 - 64);

    await card(page, 'Career').getByRole('button', { name: 'Vision area actions' }).click();
    await page.getByRole('menuitem', { name: 'Move down' }).click();
    await expect(page.locator('.table-card').first()).toContainText('Health');
    await card(page, 'Career').getByRole('button', { name: 'Vision area actions' }).click();
    await page.getByRole('menuitem', { name: 'Move up' }).click();
    await expect(page.locator('.table-card').first()).toContainText('Career');

    await card(page, 'Career').getByRole('link', { name: 'Career', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Vision Area' }).locator('h1')).toHaveText('Career');
    await expect(page).toHaveURL(/\/vision-areas\?open=/);
  });
});

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  const row = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name });

  test('shows what happens in each area, and its window leads to its dreams (AC-95-01, -03, -04)', async ({ page }) => {
    await openAreas(page);
    await expect(row(page, 'Career')).toContainText('1 goal');
    await expect(row(page, 'Health')).toContainText('in 12 days');
    await expect(row(page, 'Family').getByRole('link', { name: 'Add dream: Family' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);

    const { visionAreaProgress } = await api<{ visionAreaProgress: { name: string; progress: number }[] }>(seed.token, '/dashboard');
    const career = visionAreaProgress.find((area) => area.name === 'Career');
    await expect(row(page, 'Career')).toContainText(`${Number(career?.progress)}%`);

    await page.getByRole('button', { name: 'With overdue dreams 1' }).click();
    await expect(page).toHaveURL(/overdue=true/);
    await expect(row(page, 'Health')).toHaveCount(0);
    await page.getByRole('link', { name: 'Career' }).first().click();
    await page.getByRole('dialog').getByRole('link', { name: 'View dreams' }).click();
    await expect(page).toHaveURL(new RegExp(`/dreams\\?visionAreaId=${careerId}$`));
    await expect(page.getByRole('link', { name: 'Lead a research team' })).toBeVisible();
    await expect(page.getByText('Run a marathon')).toHaveCount(0);
    await page.goBack();
    // V142: the area's window is open again, as it was left.
    await expect(page.getByRole('dialog', { name: 'Vision Area' })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await expect(page).toHaveURL(/\/vision-areas\?overdue=true$/);
    await expect(row(page, 'Career')).toBeVisible();
  });

  test('keeps the filters after a reload and in a new tab (AC-95-07)', async ({ page, context }) => {
    await openAreas(page, '?priority=HIGH');
    await expect(row(page, 'Health')).toHaveCount(0);
    await page.reload();
    await expect(row(page, 'Career')).toBeVisible();
    await expect(row(page, 'Health')).toHaveCount(0);
    const other = await context.newPage();
    await other.goto(page.url());
    await expect(row(other, 'Career')).toBeVisible();
    await expect(row(other, 'Health')).toHaveCount(0);
  });

  test('the board moves a card with the status only, and never into Archived (AC-95-10)', async ({ page }) => {
    await openAreas(page);
    await page.getByRole('button', { name: 'Board' }).click();
    await expect(page.locator('[data-column=ARCHIVED]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Filters' }).click();
    await page.getByRole('checkbox', { name: 'Show archived' }).check();
    await expect(page.locator('[data-column=ARCHIVED]')).toBeVisible();
    const card = page.locator('article').filter({ hasText: 'Health' });
    await card.dragTo(page.locator('[data-column=ARCHIVED]'));
    await expect(page.locator('[data-column=ACTIVE]')).toContainText('Health');
    const saved = page.waitForRequest((request) => request.url().endsWith('/status') && request.method() === 'PATCH');
    await card.dragTo(page.locator('[data-column=PAUSED]'));
    expect((await saved).postDataJSON()).toEqual({ status: 'PAUSED' });
    await expect(page.locator('[data-column=PAUSED]')).toContainText('Health');
    await expectNoAccessibilityViolations(page);
  });

  test('has the right numbers after an archive and a restore, without a reload (AC-95-08)', async ({ page }) => {
    await openAreas(page);
    await row(page, 'Health').getByRole('button', { name: 'Vision area actions' }).click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).click();
    await expect(row(page, 'Health')).toHaveCount(0);
    await expect(page.locator('.summary-tag', { hasText: /^Vision areas 2$/ })).toBeVisible();

    await page.getByRole('button', { name: 'Filters' }).click();
    await page.getByRole('checkbox', { name: 'Show archived' }).check();
    await expect(row(page, 'Health')).toContainText('—');
    await expect(row(page, 'Health').getByRole('link', { name: 'Add dream: Health' })).toHaveCount(0);
    await row(page, 'Health').getByRole('button', { name: 'Vision area actions' }).click();
    await page.getByRole('menuitem', { name: 'Restore' }).click();
    // Since V102 the area comes back with the dreams archived along with it, and with its own status.
    await expect(row(page, 'Health')).toContainText('in 12 days');
    await expect(row(page, 'Health').getByRole('link', { name: 'Add dream: Health' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Without dreams 1' })).toBeVisible();
  });

  test('a completed dream is no longer overdue (AC-95-05)', async ({ page }) => {
    await openAreas(page);
    await page.getByRole('link', { name: 'Career' }).first().click();
    await page.getByRole('dialog').getByRole('link', { name: 'View dreams' }).click();
    // Both pages have a Board button: wait for the Dreams page before pressing it.
    await expect(page.getByRole('heading', { name: 'Dreams', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Board' }).click();
    await page.locator('article').filter({ hasText: 'Lead a research team' }).getByRole('combobox', { name: 'Move to status' }).click();
    await page.getByRole('option', { name: 'Completed' }).click();
    await expect(page.locator('[data-column=COMPLETED]')).toContainText('Lead a research team');
    await page.getByRole('link', { name: 'Vision Areas', exact: true }).first().click();
    await expect(row(page, 'Career')).toContainText('1 goal');
    await expect(page.getByText('5 days overdue')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^With overdue dreams/ })).toHaveCount(0);
  });
});

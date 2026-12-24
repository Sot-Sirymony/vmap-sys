import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V98 phase 2 (FR-98-01 to FR-98-12): every list starts high on the page, has the same toolbar on one line, says which
 * filters are in use, and is remembered by its address.
 */
type ListPage = {
  path: string;
  /** How far down the first record may start at 1,280 x 800 with no filter (BRD V98, section 1). */
  limit: number;
  /** One search and one filter, and a record each still leaves. */
  query: string;
  search: string;
  chip: string;
  record: string;
};

const LISTS: ListPage[] = [
  { path: '/tasks', limit: 500, query: 'priority=CRITICAL', search: 'bank', chip: 'Priority: Critical', record: 'Call the bank' },
  { path: '/goals', limit: 473, query: 'status=IN_PROGRESS', search: 'deposit', chip: 'Status: In Progress', record: 'Save a deposit' },
  { path: '/steps', limit: 473, query: 'priority=HIGH', search: 'loans', chip: 'Priority: High', record: 'Compare loans' },
  { path: '/dreams', limit: 412, query: 'type=LONG_TERM', search: 'home', chip: 'Type: Long Term', record: 'Own a home' },
  { path: '/vision-areas', limit: 412, query: 'status=ACTIVE', search: 'career', chip: 'Status: Active', record: 'Career' },
  { path: '/obstacles', limit: 500, query: 'type=MONEY', search: 'funding', chip: 'Kind: Money', record: 'Need funding' },
  { path: '/partners', limit: 500, query: 'supportType=MENTOR', search: 'mentor', chip: 'Support Type: Mentor', record: 'A Mentor' },
  { path: '/helpers', limit: 500, query: 'kind=BOOK', search: 'loans', chip: 'Kind: Book', record: 'Loans explained' },
  { path: '/communication', limit: 500, query: 'status=DRAFT', search: 'advice', chip: 'Status: Draft', record: 'Advice on a loan' },
];

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  for (let index = 1; index <= 24; index += 1) {
    await api(seed.token, '/tasks', 'POST', {
      stepId: seed.stepId, title: `Practice task ${index}`, owner: 'E2E Tester', priority: 'LOW', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
    });
  }
  await api(seed.token, '/helpers', 'POST', { category: 'MONEY', kind: 'BOOK', name: 'Loans explained' });
  await api(seed.token, '/communication-messages', 'POST', { partnerId: seed.partnerId, subject: 'Advice on a loan', purpose: 'Advice', status: 'DRAFT' });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

const table = (page: Page) => page.getByRole('region', { name: 'Records' });
const searchBox = (page: Page) => page.locator('main input[type=search]');

test.describe('at 1,280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const list of LISTS) {
    test(`${list.path}: the first record starts high, with the toolbar on one line (FR-98-01, FR-98-03)`, async ({ page }) => {
      await page.goto(list.path);
      await settle(page);
      const first = page.locator('main tbody tr').first();
      await expect(first).toBeVisible();
      const top = Math.round((await first.boundingBox())!.y);
      test.info().annotations.push({ type: 'first record', description: `${list.path} ${top} px` });
      console.log(`first record ${list.path}: ${top} px`);
      expect(top).toBeLessThanOrEqual(list.limit);
      // Search, Filters and the view stand on one line, in this order.
      const centre = async (selector: string) => {
        const box = (await page.locator(selector).first().boundingBox())!;
        return { x: box.x, middle: box.y + box.height / 2 };
      };
      const [search, filters, view] = [await centre('.filter-panel .search-bar'), await centre('.filter-panel-toggle'), await centre('.filter-panel .view-toggle')];
      expect(search.x).toBeLessThan(filters.x);
      expect(filters.x).toBeLessThan(view.x);
      expect(Math.abs(search.middle - filters.middle)).toBeLessThan(4);
      expect(Math.abs(filters.middle - view.middle)).toBeLessThan(4);
      await expect(page.getByRole('list', { name: 'Filters in use' })).toHaveCount(0);
    });

    test(`${list.path}: a search and a filter come back with Back and a reload (FR-98-07 to FR-98-09)`, async ({ page }) => {
      await page.goto(`${list.path}?${list.query}`);
      await settle(page);
      await searchBox(page).fill(list.search);
      await expect(page).toHaveURL(new RegExp(`q=${list.search}`));
      await settle(page);
      await expect(table(page).getByText(list.record).first()).toBeVisible();
      const address = page.url();

      const expectSameList = async () => {
        await settle(page);
        expect(page.url()).toBe(address);
        await expect(searchBox(page)).toHaveValue(list.search);
        await expect(page.getByRole('list', { name: 'Filters in use' })).toContainText(list.chip);
        await expect(table(page).getByText(list.record).first()).toBeVisible();
      };
      await page.locator('nav a[href="/today"]').first().click();
      await expect(page).toHaveURL(/\/today/);
      await page.goBack();
      await expectSameList();
      await page.reload();
      await expectSameList();

      await page.getByRole('button', { name: `Remove filter ${list.chip}` }).click();
      await expect(page.getByRole('list', { name: 'Filters in use' })).toHaveCount(0);
      await expect(searchBox(page)).toHaveValue(list.search);
    });

    test(`${list.path}: old and unknown values open the full list (FR-98-11)`, async ({ page }) => {
      const key = list.query.split('=')[0];
      await page.goto(`${list.path}?${key}=NO_SUCH_VALUE&page=99&sort=nothing,asc`);
      await settle(page);
      await expect(page.locator('main tbody tr').first()).toBeVisible();
      await expect(page.getByRole('list', { name: 'Filters in use' })).toHaveCount(0);
      await expect(page.locator('main .MuiAlert-colorError')).toHaveCount(0);
    });
  }

  test('typing adds no history step for each letter, and the menu opens the full list (FR-98-09, FR-98-10)', async ({ page }) => {
    await page.goto('/goals');
    await settle(page);
    const before = await page.evaluate(() => window.history.length);
    await searchBox(page).pressSequentially('nothing like this', { delay: 40 });
    await expect(page).toHaveURL(/q=nothing\+like\+this/);
    expect(await page.evaluate(() => window.history.length)).toBe(before);
    await page.locator('nav a[href="/goals"]').first().click();
    await expect(page).toHaveURL(/\/goals$/);
    await expect(searchBox(page)).toHaveValue('');
    await expect(table(page).getByText('Save a deposit').first()).toBeVisible();
  });

  test('sorting, the page and the place on the page come back (FR-98-08)', async ({ page }) => {
    await page.goto('/tasks');
    await settle(page);
    await page.getByRole('button', { name: 'Task', exact: true }).click();
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page).toHaveURL(/sort=title%2Casc&page=2/);
    await settle(page);
    const titles = await page.locator('main tbody tr .record-open').allTextContents();
    await page.evaluate(() => window.scrollTo(0, 260));
    await page.waitForTimeout(200);
    const place = await page.evaluate(() => window.scrollY);
    expect(place).toBeGreaterThan(100);
    await page.locator('nav a[href="/goals"]').first().evaluate((link: HTMLElement) => link.click());
    await expect(page).toHaveURL(/\/goals$/);
    await settle(page);
    await page.goBack();
    await settle(page);
    expect(await page.locator('main tbody tr .record-open').allTextContents()).toEqual(titles);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place);
    await page.reload();
    await settle(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place);
  });

  test('Clear all, and the filter line for assistive technology (FR-98-02, NFR-98-04)', async ({ page }) => {
    await page.goto('/tasks?priority=CRITICAL&overdue=true&q=bank');
    await settle(page);
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(page).toHaveURL(/\/tasks\?q=bank$/);
    await expect(page.getByRole('list', { name: 'Filters in use' })).toHaveCount(0);
    await expect(page.getByTestId('list-results')).toHaveText('1 result');
  });
});

test.describe('at 360 px', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  for (const list of LISTS) {
    test(`${list.path}: the filter line fits the screen (NFR-98-06)`, async ({ page }) => {
      await page.goto(list.path);
      await settle(page);
      // A phone browser zooms out to fit a page that is too wide, so the layout width is checked too.
      await expectNoSidewaysScroll(page);
      expect(await page.evaluate(() => window.innerWidth), 'width of the page').toBe(360);
      await page.goto(`${list.path}?${list.query}`);
      await settle(page);
      await expect(page.getByRole('list', { name: 'Filters in use' })).toContainText(list.chip);
      await expectNoSidewaysScroll(page);
    });
  }
});

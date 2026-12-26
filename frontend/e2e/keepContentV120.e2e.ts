import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, settle, signIn, today, type Seed } from './support';

/**
 * V120 (AC-120-01): after a change, a page reads its data again without taking
 * away what is shown. Reads are slowed so a skeleton, if one came, would be seen.
 */
let seed: Seed;

test.use({ viewport: { width: 1280, height: 800 } });

test.beforeEach(async () => {
  seed = await createSeedAccount();
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

/** Slows every later read, and notes any skeleton that appears from now on. */
async function watch(page: Page) {
  await page.route('**/api/**', async (route) => {
    if (route.request().method() === 'GET') await new Promise((resolve) => { setTimeout(resolve, 1500); });
    await route.continue().catch(() => undefined);
  });
  await page.evaluate(() => {
    const note = window as unknown as { skeletons: number };
    note.skeletons = 0;
    new MutationObserver(() => {
      if (document.querySelector('main [role=status][aria-label=Loading]')) note.skeletons += 1;
    }).observe(document.querySelector('main')!, { childList: true, subtree: true });
  });
}

const skeletons = (page: Page) => page.evaluate(() => (window as unknown as { skeletons: number }).skeletons);

/** Archives the record named, from the menu of its row or card, and waits for the reads that follow. */
async function archive(page: Page, row: ReturnType<Page['locator']>) {
  await row.getByRole('button', { name: /actions/i }).first().click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  const confirm = page.getByRole('dialog').getByRole('button', { name: 'Archive' });
  if (await confirm.isVisible({ timeout: 1000 }).catch(() => false)) await confirm.click();
}

async function open(page: Page, path: string) {
  await signIn(page, seed.email);
  await page.goto(path);
  await settle(page);
}

const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });

async function expectKept(page: Page, kept: ReturnType<Page['locator']>) {
  await page.waitForTimeout(700);
  await expect(kept).toBeVisible();
  await page.waitForTimeout(3000);
  expect(await skeletons(page), 'skeletons shown after the change').toBe(0);
  await expect(kept).toBeVisible();
}

test('vision areas', async ({ page }) => {
  await api(seed.token, '/vision-areas', 'POST', { name: 'Spare area', priority: 'LOW', status: 'ACTIVE' });
  await open(page, '/vision-areas');
  await watch(page);
  await archive(page, row(page, 'Spare area'));
  await expectKept(page, row(page, 'Career'));
});

test('past reviews', async ({ page }) => {
  await api(seed.token, '/reviews', 'POST', { reviewType: 'WEEKLY', reviewDate: `${today}T10:00:00`, summary: 'Spare review' });
  await open(page, '/reviews/history');
  await watch(page);
  await archive(page, row(page, 'Weekly'));
  await expectKept(page, row(page, 'Daily'));
});

test('messages', async ({ page }) => {
  for (const subject of ['Kept subject', 'Spare subject']) {
    await api(seed.token, '/communication-messages', 'POST', { partnerId: seed.partnerId, audience: 'Mentor', purpose: 'Advice', subject, status: 'DRAFT' });
  }
  await open(page, '/communication');
  await watch(page);
  await archive(page, row(page, 'Spare subject'));
  await expectKept(page, row(page, 'Kept subject'));
});

test('vision map overview', async ({ page }) => {
  const dreams = await api<{ visionAreaId: number }[]>(seed.token, '/dreams');
  await api(seed.token, '/dreams', 'POST', {
    visionAreaId: dreams[0].visionAreaId, title: 'Spare dream', whyImportant: 'x', successDefinition: 'x', letterRank: 'B',
    dreamType: 'LONG_TERM', priority: 'LOW', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  await open(page, '/vision-map');
  await watch(page);
  await archive(page, page.locator('.map-overview-card').filter({ hasText: 'Spare dream' }));
  await expectKept(page, page.locator('.map-overview-card').filter({ hasText: 'Own a home' }));
});

test('goals keep their list, as before', async ({ page }) => {
  await api(seed.token, '/goals', 'POST', { dreamId: seed.dreamId, title: 'Spare goal', priority: 'LOW', status: 'NOT_STARTED', moonshot: false, scheduleMode: 'BOTTOM_UP' });
  await open(page, '/goals');
  await watch(page);
  await archive(page, row(page, 'Spare goal'));
  await expectKept(page, row(page, 'Save a deposit'));
});

test('who can help: a new person', async ({ page }) => {
  await open(page, '/partners');
  await watch(page);
  await page.locator('main').getByRole('button', { name: 'Add', exact: true }).first().click();
  await page.getByRole('dialog').getByRole('textbox').first().fill('Second Mentor');
  await page.getByRole('dialog').getByRole('button', { name: /^Add/ }).last().click();
  await expectKept(page, page.locator('main').getByText('A Mentor').first());
  await expect(page.locator('main').getByText('Second Mentor').first()).toBeVisible();
});

test('timeline keeps its bars while it reads again', async ({ page }) => {
  await open(page, '/vision-map/timeline');
  const bar = page.getByRole('button', { name: /^Dream .* Own a home/ });
  await expect(bar).toBeVisible();
  await watch(page);
  // "Show archived" is part of the address; changing it there reads the plan again on the open page.
  await page.evaluate(() => {
    window.history.pushState({ key: 'archived', idx: 1 }, '', '/vision-map/timeline?archived=true');
    window.dispatchEvent(new PopStateEvent('popstate', { state: { key: 'archived' } }));
  });
  await expectKept(page, bar);
});

test('a save says it is running on its button and cannot be sent twice (AC-120-03)', async ({ page }) => {
  await open(page, '/vision-areas');
  let posts = 0;
  await page.route('**/api/vision-areas', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posts += 1;
    await new Promise((resolve) => { setTimeout(resolve, 2000); });
    return route.continue();
  });
  await page.locator('main').getByRole('button', { name: /New vision area|Create vision area|Add vision area/i }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').first().fill('Health');
  const save = dialog.locator('button[type=submit]').first();
  await save.click();
  await expect(save).toHaveAttribute('aria-busy', 'true');
  await expect(save.getByRole('progressbar')).toBeVisible();
  await save.click({ force: true });
  await expect(page.getByRole('row').filter({ hasText: 'Health' })).toBeVisible();
  expect(posts).toBe(1);
});

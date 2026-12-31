import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/** V145 phase 1: the Goals board and list in a real browser — the fixed table head, quick create, and a phone in Khmer. */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  for (let index = 1; index <= 24; index += 1) {
    await api(seed.token, '/goals', 'POST', {
      dreamId: seed.dreamId, title: `Practice goal ${index}`, priority: 'LOW', status: 'NOT_STARTED', targetDate: today, moonshot: false, scheduleMode: 'BOTTOM_UP',
    });
  }
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.describe('at 1,280 px', () => {
  test.use({ viewport: { width: 1280, height: 700 } });

  test('the column names stay while the rows scroll (AC-145-08)', async ({ page }) => {
    await page.goto('/goals');
    await settle(page);
    const frame = page.getByRole('region', { name: 'Records' });
    const head = frame.locator('thead th').first();
    const before = (await head.boundingBox())!.y - (await frame.boundingBox())!.y;
    await frame.evaluate((element) => element.scrollTo(0, 600));
    await expect.poll(() => frame.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
    const after = (await head.boundingBox())!.y - (await frame.boundingBox())!.y;
    expect(Math.abs(after - before)).toBeLessThan(2);
    await expectNoSidewaysScroll(page);
  });

  test('+ on Waiting creates the goal in Waiting (AC-145-03)', async ({ page }) => {
    await page.goto('/goals');
    await page.getByRole('button', { name: 'Board', exact: true }).click();
    await page.getByRole('button', { name: 'Create goal in Waiting', exact: true }).click();
    const form = page.getByRole('dialog');
    await form.getByRole('textbox', { name: /^Title/ }).fill('Wait for the answer');
    await form.getByRole('button', { name: 'Create goal', exact: true }).click();
    await expect(page.locator('[data-column="WAITING"]').getByRole('button', { name: 'Wait for the answer', exact: true })).toBeVisible();
  });
});

test.describe('on a phone in Khmer', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, colorScheme: 'dark' });

  test('both views fit the width (AC-145-10)', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('vms.language', 'km');
      localStorage.setItem('vms.languagePending', '1');
    });
    for (const view of ['list', 'board']) {
      await page.evaluate((value) => localStorage.setItem('vms-view-goals', JSON.stringify(value)), view);
      await page.goto('/goals');
      await settle(page);
      await expectNoSidewaysScroll(page);
    }
  });
});

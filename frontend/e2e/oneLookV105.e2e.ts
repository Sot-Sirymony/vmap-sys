import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, settle, signIn, type Seed } from './support';

/**
 * BRD 105 WP2: on every page, no word in capitals by style and no coloured stripe
 * or turquoise box (FR-105-09, FR-105-10, FR-105-12), and a coach button that
 * covers no control at the top, middle or end of a page (FR-105-17).
 */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  // One at a time: task codes are numbered in order.
  for (let index = 0; index < 12; index += 1) {
    await api(seed.token, '/tasks', 'POST', {
      stepId: seed.stepId, title: `Errand ${index}`, owner: 'E2E Tester', priority: 'LOW', dueDate: '2027-01-01',
      status: index === 0 ? 'BLOCKED' : 'IN_PROGRESS', ...(index === 0 ? { blockerReason: 'No answer yet' } : {}), progressPercent: 10,
    });
  }
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const PAGES = ['/', '/today', '/plan', '/vision-areas', '/dreams', '/vision-map', '/goals', '/steps', '/tasks', '/obstacles',
  '/partners', '/communication', '/reviews', '/insights', '/import-export', '/settings/security', '/settings/account',
  '/settings/appearance#theme', '/settings/appearance#colours', '/settings/appearance#font', '/settings/appearance#style', '/settings/appearance#menu',
  '/settings/account#reminders', '/settings/account#assistant', '/settings/account#data', '/settings/account#delete'];

function looks(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      if (!element.checkVisibility()) continue;
      const style = getComputedStyle(element);
      const name = `${element.tagName} ${String(element.className).slice(0, 60)}`;
      if (style.textTransform === 'uppercase' && element.textContent?.trim()) found.push(`capitals: ${name}`);
      const width = parseFloat(style.borderLeftWidth);
      const channels = style.borderLeftColor.match(/\d+/g)?.map(Number) ?? [];
      const coloured = channels.length >= 3 && Math.max(...channels.slice(0, 3)) - Math.min(...channels.slice(0, 3)) > 40;
      if (width >= 2 && width > parseFloat(style.borderTopWidth) && coloured) found.push(`stripe: ${name}`);
      if (style.backgroundColor === 'rgb(239, 253, 253)' || style.backgroundColor === 'rgb(202, 253, 245)') found.push(`turquoise: ${name}`);
    }
    return [...new Set(found)];
  });
}

test('one look on every page', async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page, seed.email);
  const findings: string[] = [];
  for (const path of PAGES) {
    await page.goto(path);
    await settle(page);
    findings.push(...(await looks(page)).map((line) => `${path} ${line}`));
  }
  expect(findings, findings.join('\n')).toEqual([]);
});

/** Controls and status chips whose middle the coach button lies on. */
function covered(page: Page) {
  return page.evaluate(() => {
    const fab = document.querySelector('.dream-coach-fab')?.getBoundingClientRect();
    if (!fab || fab.width === 0) return ['no coach button'];
    return [...document.querySelectorAll<HTMLElement>('button, a[href], input, [role=combobox], [role=checkbox], .MuiChip-root')]
      .filter((element) => !element.classList.contains('dream-coach-fab') && element.checkVisibility())
      .filter((element) => {
        const box = element.getBoundingClientRect();
        const overlaps = box.right > fab.left && box.left < fab.right && box.bottom > fab.top && box.top < fab.bottom;
        if (!overlaps || box.width === 0) return false;
        // What scrolls under the top bar is hidden by the bar, not by the button.
        return Boolean(element.closest('header.MuiAppBar-root'));
      })
      .map((element) => element.outerHTML.slice(0, 100));
  });
}

for (const [width, height] of [[1280, 800], [1366, 768], [768, 900], [390, 844]]) {
  test(`the coach button covers no control at any scroll position (AC-105-09, ${width} px)`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height });
    // AI is off in a test account; the coach button shows only when it is on.
    // The shared answer would come before this one.
    await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
    await page.route('**/ai/status', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), available: true, reason: 'OK', consentGiven: true } });
    });
    await signIn(page, seed.email);
    for (const path of ['/tasks', '/obstacles', `/dreams/${seed.dreamId}/build`, '/plan', '/goals']) {
      await page.goto(path);
      await settle(page);
      const fab = page.locator('.dream-coach-fab').first();
      await expect(fab, path).toBeVisible();
      for (const share of [0, 0.5, 1]) {
        await page.evaluate((at) => window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) * at), share);
        const box = (await fab.boundingBox())!;
        const bar = (await page.locator('header.MuiAppBar-root').boundingBox())!;
        expect(box.y, `${path}: inside the top bar`).toBeGreaterThanOrEqual(bar.y);
        expect(box.y + box.height, `${path}: inside the top bar`).toBeLessThanOrEqual(bar.y + bar.height + 1);
        expect(await covered(page), `${path} at ${share}`).toEqual([]);
      }
    }
  });
}

for (const [width, height] of [[1366, 768], [390, 844]]) {
  test(`the coach button covers nothing in an open record panel (AC-105-09, ${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // The shared answer would come before this one.
    await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
    await page.route('**/ai/status', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), available: true, reason: 'OK', consentGiven: true } });
    });
    await signIn(page, seed.email);
    await page.goto('/tasks');
    await settle(page);
    await page.getByText('Call the bank').first().click();
    await expect(page.locator('.record-drawer')).toBeVisible();
    const over = await page.evaluate(() => {
      const fab = document.querySelector<HTMLElement>('.dream-coach-fab');
      if (!fab || !fab.checkVisibility()) return 0;
      const at = fab.getBoundingClientRect();
      return [...document.querySelectorAll('.record-drawer button, .record-drawer a')].filter((element) => {
        const box = element.getBoundingClientRect();
        return box.right > at.left && box.left < at.right && box.bottom > at.top && box.top < at.bottom;
      }).length;
    });
    expect(over).toBe(0);
  });
}

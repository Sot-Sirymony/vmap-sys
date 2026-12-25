import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V96 (AC-96-01 to -08, -10 to -12): the title column of the dream, goal and step tables is
 * at least 320 px wide and shows every title in full.
 */
const TITLES = {
  short: 'Learn AI research tools',
  medium: 'Build a repeatable literature review workflow for public health research projects',
  // 220 characters, the most a title may have.
  long: 'Prepare one complete concept note about community health workers in rural provinces, with a clear research gap, rationale, objectives and draft methodology, and present it to my mentor and the team before the end of June',
  khmer: 'រៀបចំឯកសារគំនិតស្រាវជ្រាវមួយអំពីបុគ្គលិកសុខភាពសហគមន៍នៅតាមខេត្តជនបទ ដោយមានគោលបំណងនិងវិធីសាស្ត្រច្បាស់លាស់',
  address: 'Read https://example.org/reports/2026/community-health-workers-in-rural-provinces-final-version-with-annexes.pdf',
};

type TablePage = { name: string; path: string; title: string; before: number | null };

/** `before`: the width of the table at 1,280 px before V96 (BRD V96, section 1). */
const TABLES: TablePage[] = [
  { name: 'Dreams', path: '/dreams', title: '.table-title-link', before: 958 },
  { name: 'Goals', path: '/goals', title: '.record-open', before: 1246 },
  { name: 'Steps', path: '/steps', title: '.record-open', before: 1006 },
  { name: 'Vision Map', path: '/vision-map', title: '.title-col > a', before: null },
];

let seed: Seed;

/** A date this many days from today. */
function inDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const { visionAreaId } = await api<{ visionAreaId: number }>(seed.token, `/dreams/${seed.dreamId}`);
  for (const title of Object.values(TITLES)) {
    await api(seed.token, '/dreams', 'POST', {
      visionAreaId, title, whyImportant: 'It matters to my family', successDefinition: 'It is done and seen', dreamType: 'LONG_TERM',
      priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP', targetDate: inDays(351),
    });
    await api(seed.token, '/goals', 'POST', {
      dreamId: seed.dreamId, title, priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP', targetDate: inDays(-14),
    });
    await api(seed.token, '/steps', 'POST', {
      goalId: seed.goalId, title, owner: 'E2E Tester', sequenceNumber: 1, complex: false, priority: 'HIGH', targetDate: inDays(-14), status: 'NOT_STARTED',
    });
  }
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function open(page: Page, table: TablePage, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(table.path);
  await settle(page);
  if (table.name === 'Vision Map') await page.getByRole('button', { name: 'Table', exact: true }).click();
  await expect(page.locator(table.title).filter({ hasText: TITLES.long })).toBeVisible();
}

/** The table and its title cells as they are drawn. */
function measure(page: Page, title: string) {
  return page.evaluate((selector) => {
    const table = document.querySelector('.data-table') as HTMLElement;
    const frame = table.parentElement as HTMLElement;
    const titles = [...table.querySelectorAll(selector)].map((element) => {
      const cell = element.closest('td') as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(element);
      const boxes = [...range.getClientRects()];
      const tops = boxes.map((box) => box.top).sort((a, b) => a - b).filter((top, index, all) => index === 0 || top - all[index - 1] > 8);
      const edge = cell.getBoundingClientRect();
      return {
        text: element.textContent ?? '',
        lines: tops.length,
        column: Math.round(edge.width),
        inside: boxes.every((box) => box.left >= edge.left - 1 && box.right <= edge.right + 1 && box.top >= edge.top && box.bottom <= edge.bottom),
        clamped: getComputedStyle(element).webkitLineClamp !== 'none' || getComputedStyle(element).textOverflow === 'ellipsis',
      };
    });
    const dates = [...table.querySelectorAll('.date-col')].map((cell) => {
      // Only what is seen: a date that can be changed also carries words for a screen reader (V103).
      const words = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, (node) => (
        node.parentElement?.closest('.sr-only') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
      const tops: number[] = [];
      for (let node = words.nextNode(); node; node = words.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        tops.push(...[...range.getClientRects()].map((box) => Math.round(box.top / 8)));
      }
      return new Set(tops).size;
    });
    return { table: frame.scrollWidth, frame: frame.clientWidth, titles, dates };
  }, title);
}

for (const table of TABLES) {
  test(`${table.name}: every title is shown in full in a column of 320 px or more`, async ({ page }) => {
    for (const width of [640, 900, 1280, 1440, 1920]) {
      await open(page, table, width);
      const seen = await measure(page, table.title);
      for (const title of Object.values(TITLES)) {
        const cell = seen.titles.find((item) => item.text === title);
        expect(cell, `${title} at ${width} px`).toMatchObject({ inside: true, clamped: false });
        expect(cell!.column).toBeGreaterThanOrEqual(320);
      }
      const lines = (text: string) => seen.titles.find((item) => item.text === text)!.lines;
      expect(lines(TITLES.short)).toBe(1);
      expect(lines(TITLES.medium)).toBeLessThanOrEqual(2);
      expect(lines(TITLES.long)).toBeLessThanOrEqual(6);
      expect(Math.max(...seen.dates)).toBe(1);
      if (width === 1280 && table.before) expect(seen.table).toBeLessThanOrEqual(table.before);
      if (width === 1920) expect(seen.table).toBe(seen.frame);
      await expectNoSidewaysScroll(page);
    }
    await expectNoAccessibilityViolations(page);
  });
}

for (const table of TABLES.slice(0, 3)) {
  test(`${table.name}: signs stand before the first line, and a chip never makes the title narrower (AC-96-08)`, async ({ page }) => {
    const listOf = async (path: string) => {
      const body = await api<{ id: number; title: string }[] | { content: { id: number; title: string }[] }>(seed.token, path);
      return Array.isArray(body) ? body : body.content;
    };
    const marked = (await listOf(table.path)).find((item) => item.title === TITLES.medium)!;
    // Signs and chips come from other work in the plan, so the answers are changed here.
    await page.route(new RegExp(String.raw`/api(/v1)?${table.path}(\?|$)`), async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      for (const item of Array.isArray(body) ? body : body.content) {
        if (item.id === marked.id) Object.assign(item, { current: true, moonshot: true, scheduleOverrun: true });
      }
      await route.fulfill({ response, json: body });
    });
    const goal = table.name === 'Goals';
    await page.route(/\/streamline-reviews(\?|$)/, (route) => route.fulfill({
      json: table.name === 'Dreams' ? [] : [{
        id: 1, code: 'SL-001', status: 'COMPLETED', currentStage: 5, startedAt: '2026-12-01T00:00:00Z', completedAt: '2026-12-02T00:00:00Z',
        deleted: 5, addedBack: 0, stepsBefore: 9, stepsAfter: 4, tasksBefore: 9, tasksAfter: 4, anchorTitle: marked.title,
        anchorType: goal ? 'GOAL' : 'STEP', goalId: goal ? marked.id : null, stepId: goal ? null : marked.id,
      }],
    }));
    await open(page, table, 1280);
    const cell = page.locator('.title-col').filter({ hasText: TITLES.medium });
    await expect(cell.locator('.MuiChip-root').first()).toBeVisible();
    const seen = await cell.evaluate((element, selector) => {
      const title = element.querySelector(selector) as Element;
      const range = document.createRange();
      range.selectNodeContents(title);
      const lines = [...range.getClientRects()];
      const edge = element.getBoundingClientRect();
      const chips = [...element.querySelectorAll('.MuiChip-root')] as HTMLElement[];
      const linesNow = () => {
        const tops = [...range.getClientRects()].map((rect) => rect.top).sort((a, b) => a - b);
        return tops.filter((top, index) => index === 0 || top - tops[index - 1] > 8).length;
      };
      const withChips = linesNow();
      chips.forEach((chip) => { chip.style.display = 'none'; });
      const withoutChips = linesNow();
      chips.forEach((chip) => { chip.style.display = ''; });
      return {
        withChips,
        withoutChips,
        signs: [...element.querySelectorAll('[role=img]')].map((sign) => {
          const box = sign.getBoundingClientRect();
          return box.left < lines[0].left && Math.abs(box.top - lines[0].top) < 8;
        }),
        // A chip beside the title, or at the left edge of a line of its own.
        chips: chips.map((chip) => {
          const box = chip.getBoundingClientRect();
          return Math.abs(box.left - edge.left - 5) < 2 || box.left >= lines[lines.length - 1].left + 6;
        }),
      };
    }, table.title);
    expect(seen.withChips).toBe(seen.withoutChips);
    // A goal's title is a button, which a browser draws as one box: its signs narrow every line, not only the first.
    expect(seen.withChips).toBeLessThanOrEqual(table.name === 'Goals' ? 3 : 2);
    expect(seen.signs).toEqual(table.name === 'Steps' ? [] : [true, true]);
    expect(seen.chips.length).toBeGreaterThan(0);
    expect(seen.chips).not.toContain(false);
  });
}

test('Vision Map: the Archived chip keeps its distance from the title', async ({ page }) => {
  await page.route(/\/api(\/v1)?\/dreams(\?|$)/, async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    for (const dream of Array.isArray(body) ? body : body.content) {
      if (dream.title === TITLES.short) dream.archived = true;
    }
    await route.fulfill({ response, json: body });
  });
  await open(page, TABLES[3], 1280);
  if (await page.locator('.title-col .MuiChip-root').count() === 0) await page.getByRole('checkbox', { name: 'Show archived' }).check();
  const title = (await page.locator('.title-col > a').filter({ hasText: TITLES.short }).boundingBox())!;
  const chip = (await page.locator('.title-col .MuiChip-root').first().boundingBox())!;
  expect(chip.x - (title.x + title.width)).toBeGreaterThanOrEqual(5);
});

test('the phone cards and other tables stay as they were (AC-96-10, -11)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ['/dreams', '/goals', '/steps']) {
    await page.goto(path);
    await settle(page);
    await expect(page.locator('.table-card').filter({ hasText: TITLES.short }).first()).toBeVisible();
    await expect(page.locator('.data-table')).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const path of ['/tasks?view=list', '/partners']) {
    await page.goto(path);
    await settle(page);
    const list = page.getByRole('button', { name: 'List', exact: true });
    if (await list.count()) await list.click();
    await expect(page.locator('.data-table td').nth(1)).toHaveCSS('padding-left', '14px');
    await expect(page.locator('.wide-title-table')).toHaveCount(0);
  }
});

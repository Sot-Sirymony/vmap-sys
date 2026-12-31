import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, smallControls, type Seed } from './support';

/**
 * V98 phase 4 (FR-98-26 to FR-98-30): Who can help, Requests and Timeline on a phone, one name for a page everywhere,
 * and controls that are large enough.
 */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/helpers', 'POST', { category: 'MONEY', kind: 'BOOK', name: 'Loans explained' });
  await api(seed.token, '/communication-messages', 'POST', { partnerId: seed.partnerId, subject: 'Advice on a loan', purpose: 'Advice', status: 'DRAFT' });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

test.beforeEach(async ({ page }) => {
  await signIn(page, seed.email);
});

const heading = (page: Page) => page.locator('main .page-heading');

const PHONE_PAGES = [
  { path: '/partners', name: 'Who can help', plus: 'Add', card: 'A Mentor' },
  { path: '/helpers', name: 'Who can help', plus: 'Add', card: 'Loans explained' },
  { path: '/communication', name: 'Requests', plus: 'Write a message', card: 'Advice on a loan' },
];

for (const width of [360, 390]) {
  test.describe(`on a phone, ${width} px wide`, () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });

    for (const { path, name, plus, card } of PHONE_PAGES) {
      test(`${path}: + beside the title, one line for the rest, the first card high (FR-98-26, FR-98-27, FR-98-29, AC-98-12)`, async ({ page }) => {
        await page.goto(path);
        await settle(page);
        const first = page.locator('main .table-card').first();
        await expect(page.locator('main .table-card').filter({ hasText: card })).toBeVisible();
        const top = Math.round((await first.boundingBox())!.y);
        console.log(`first card ${path} at ${width}: ${top} px`);
        // V143 (D-143-6): the filter buttons have a line each; the lines after the first are not counted.
        const buttons = page.locator('main .summary-tags');
        const moreLines = await buttons.count() ? (await buttons.boundingBox())!.height - 44 : 0;
        expect(top - moreLines).toBeLessThanOrEqual(500);

        const title = (await heading(page).getByRole('heading', { level: 1 }).boundingBox())!;
        const create = (await heading(page).getByRole('button', { name: plus, exact: true }).boundingBox())!;
        expect(Math.abs(title.y + title.height / 2 - (create.y + create.height / 2))).toBeLessThan(6);
        const help = (await heading(page).getByRole('button', { name: 'Get help' }).boundingBox())!;
        const due = (await heading(page).getByRole('link', { name: /Follow-ups due/ }).boundingBox())!;
        expect(Math.abs(help.y + help.height / 2 - (due.y + due.height / 2))).toBeLessThan(6);

        // One card deep: nothing around the card has a frame of its own.
        const frames = await first.evaluate((element) => {
          let count = 0;
          for (let node = element.parentElement; node && node.tagName !== 'MAIN'; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== 'none') count += 1;
          }
          return count + element.querySelectorAll('.MuiCard-root, .support-card').length;
        });
        expect(frames).toBe(0);
        await expect(first.locator('.phone-card')).toHaveCount(1);
        expect(await smallControls(page)).toEqual([]);
        await expect(page.locator('header').getByText(name, { exact: true })).toBeVisible();
        await expectNoSidewaysScroll(page);
      });
    }

    test('/vision-map/timeline: the filters sit behind Filters, and what is in use shows (FR-98-28, BR-98-1)', async ({ page }) => {
      await page.goto('/vision-map/timeline');
      await settle(page);
      await expect(page.getByRole('button', { name: /Management report|Back to the Vision Map/ })).toHaveCount(0);
      await expect(page.getByLabel('Priority')).toBeHidden();
      const filters = page.getByRole('button', { name: /^Filters/ });
      await filters.click();
      await settle(page);
      expect(await smallControls(page)).toEqual([]);
      await expectNoSidewaysScroll(page);
      await page.getByRole('combobox', { name: 'Priority' }).click();
      await page.getByRole('option', { name: 'High', exact: true }).click();
      // Escape in a filter clears it, so the panel is closed by a press beside it.
      await page.mouse.click(5, 5);
      const chip = page.getByRole('button', { name: 'Turn off: Priority: High' });
      await expect(chip).toHaveText('Priority: High');
      await chip.click();
      await expect(chip).toHaveCount(0);
      await expect(page).toHaveURL(/timeline$/);
    });
  });
}

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the menu, the top bar and the title use the same name (FR-98-30, AC-98-13)', async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/today');
    await settle(page);
    const sidebar = page.getByRole('navigation').filter({ has: page.getByRole('link', { name: /^Today/ }) }).first();
    for (const group of await sidebar.getByRole('button', { expanded: false }).all().then((all) => Promise.all(all.map((one) => one.textContent())))) {
      if (group) await sidebar.getByRole('button', { name: group.trim(), expanded: false }).first().click().catch(() => undefined);
    }
    const links = await sidebar.locator('a[href]').evaluateAll((all) => all.map((one) => ({
      to: one.getAttribute('href')!, name: (one.querySelector('.MuiListItemText-primary') ?? one).textContent!.trim().replace(/, (\d+ )?due$/, ''),
    // Ask the coach is an action (V77), not the name of a page.
    })).filter((one) => one.to !== '/dream-coach'));
    expect(links.length).toBeGreaterThan(15);
    const wrong: string[] = [];
    for (const { to, name } of links) {
      await page.goto(to);
      await settle(page);
      const title = (await page.locator('main h1').first().textContent())?.trim();
      const bar = (await page.locator('header.app-header').textContent()) ?? '';
      console.log(`${to}: menu "${name}", title "${title}"`);
      if (!bar.includes(name)) wrong.push(`${to}: the top bar says "${bar.slice(0, 40)}", the menu "${name}"`);
      // The Dashboard greets the person instead.
      if (to !== '/' && title !== name) wrong.push(`${to}: the title says "${title}", the menu "${name}"`);
    }
    expect(wrong).toEqual([]);
  });

  test('a new account is not told about a new order (FR-98-30, AC-98-14)', async ({ page }) => {
    await page.goto('/today');
    await settle(page);
    await expect(page.getByText('The sidebar has a new order. Search finds any page.')).toHaveCount(0);
  });

  test('tabs and switches are in sentence case (FR-98-30)', async ({ page }) => {
    for (const path of ['/tasks', '/partners', '/communication', '/vision-map']) {
      await page.goto(path);
      await settle(page);
      const capitals = await page.locator('main [role=tab], main .MuiToggleButton-root').evaluateAll((all) =>
        all.filter((one) => getComputedStyle(one).textTransform === 'uppercase').map((one) => one.textContent));
      expect(capitals, path).toEqual([]);
    }
  });

  for (const path of ['/tasks', '/steps', '/goals', '/dreams', '/vision-areas', '/obstacles', '/partners', '/helpers', '/communication']) {
    test(`${path}: links and buttons in the table have a press area of 24 px (FR-98-30)`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expect(page.locator('main tbody tr').first()).toBeVisible();
      const small = await page.locator('main table').evaluateAll((tables) => tables.flatMap((table) =>
        [...table.querySelectorAll<HTMLElement>('a[href], button, [role=button]')].flatMap((element) => {
          const box = element.getBoundingClientRect();
          if (box.width === 0 || (box.height >= 23.5 && box.width >= 23.5)) return [];
          return [`${Math.round(box.width)}x${Math.round(box.height)} ${element.className.toString().slice(0, 60)} "${element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 30)}"`];
        })));
      expect([...new Set(small)]).toEqual([]);
    });
  }
});

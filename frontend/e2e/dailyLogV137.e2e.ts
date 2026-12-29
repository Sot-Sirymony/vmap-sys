import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, type Seed } from './support';

/**
 * V137 (BRD 137): Proverbs in English and Khmer. The server of this run has no Khmer text (it is not in the
 * repository), so made-up test sentences are added to its answers on the way to the page. Never scripture.
 */
let seed: Seed;

test.beforeEach(async ({ page }) => {
  seed = await createSeedAccount();
  await api(seed.token, '/daily-log/time-zone', 'PUT', { timeZone: 'UTC' });
  await addTestKhmer(page);
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

const LONG = 'នេះជាអត្ថបទសាកល្បងវែងមួយ សម្រាប់ពិនិត្យការបង្ហាញអក្សរខ្មែរនៅលើទូរស័ព្ទ និងកុំព្យូទ័រ ដើម្បីកុំឱ្យបន្ទាត់ជាន់គ្នា។';

async function addTestKhmer(page: Page) {
  await page.route(/\/api(\/v1)?\/daily-log(\?.*)?$/, async (route) => {
    const response = await route.fetch();
    const day = await response.json();
    day.khmer = { version: 'ការបោះពុម្ពសាកល្បង', notice: 'អត្ថបទសាកល្បងប៉ុណ្ណោះ' };
    day.chapterText = day.chapterText.map((line: { verse: number }) => ({ ...line, textKm: LONG, kmFrom: line.verse, kmTo: line.verse }));
    await route.fulfill({ response, json: day });
  });
}

for (const width of [360, 1440]) {
  test(`the chapter reads in Khmer and in English at ${width}px (AC-137-02, AC-137-09)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signIn(page, seed.email);
    await page.goto('/daily-log');
    await settle(page);
    const read = page.getByRole('button', { name: /^1\. / });
    if ((await read.getAttribute('aria-expanded')) !== 'true') await read.click();

    await page.getByRole('button', { name: 'ខ្មែរ', exact: true }).click();
    await expect(page.getByText('អត្ថបទសាកល្បងប៉ុណ្ណោះ')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    if (width === 360) expect((await smallControls(page)).filter((one) => /English|ខ្មែរ/.test(one))).toEqual([]);

    await page.reload();
    await settle(page);
    if ((await read.getAttribute('aria-expanded')) !== 'true') await read.click();
    await expect(page.getByRole('button', { name: 'ខ្មែរ', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await expect(page.getByText('អត្ថបទសាកល្បងប៉ុណ្ណោះ')).toBeHidden();
  });
}

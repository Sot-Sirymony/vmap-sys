import { expect, test } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed,
} from './support';

/**
 * V76 Phase 1 (AC-76-01, AC-76-02, AC-76-04, AC-76-16, AC-76-17): the gap flow in
 * Build my plan on a narrow phone and on a desktop, without AI, down to the
 * obstacle and helpers in the plan and Undo.
 */
let seed: Seed;

test.beforeEach(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/partners', 'POST', { name: 'Aunt Mary', supportType: 'FINANCIAL', status: 'TO_CONTACT' });
  await api(seed.token, '/helpers', 'POST', { name: 'Youth grant', kind: 'FUNDING', category: 'MONEY' });
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

for (const [name, size] of [['a 360 px phone', { width: 360, height: 740 }], ['a desktop', { width: 1280, height: 800 }]] as const) {
  test(`a gap is written, helped, added and undone on ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await signIn(page, seed.email);
    await page.goto(`/dreams/${seed.dreamId}/build?stage=STEPS&goalId=${seed.goalId}`);
    await settle(page);
    await page.getByRole('button', { name: 'Add a step' }).click();
    await page.getByRole('textbox', { name: 'Step', exact: true }).fill('Edit the video');
    await page.getByRole('radio', { name: 'Something is missing' }).click();

    const sheet = page.getByRole('dialog', { name: 'What is missing for "Edit the video"?' });
    await sheet.getByRole('combobox', { name: /What kind of thing is missing/ }).click();
    await page.getByRole('option', { name: /^Money/ }).click();
    await sheet.getByRole('textbox', { name: /What exactly/ }).fill('a laptop for editing');
    await sheet.getByRole('radio', { name: 'Yes, it could stop it' }).click();
    await expect(sheet.getByText('Money: a financial partner, sponsor or fund usually helps')).toBeVisible();
    const offered = sheet.getByRole('list', { name: 'Your partners and helpers' }).getByRole('button');
    await expect(offered).toHaveText(['Use', 'Use']);
    await expect(offered.nth(0)).toHaveAccessibleName('Use Aunt Mary');
    await expect(offered.nth(1)).toHaveAccessibleName('Use Youth grant');
    await offered.nth(0).click();
    await sheet.getByRole('button', { name: 'New book, course, tool or other' }).click();
    await sheet.getByRole('textbox', { name: /^Name/ }).fill('Saving course');
    await sheet.getByRole('button', { name: 'Add helper' }).click();
    await expect(sheet.getByRole('button', { name: 'Save gap' })).toBeInViewport();
    await expectNoSidewaysScroll(page);
    await page.waitForTimeout(400);
    await expectNoAccessibilityViolations(page);
    if (process.env.E2E_SHOTS) {
      await page.screenshot({ path: `${process.env.E2E_SHOTS}/gap-${size.width}.png` });
    }
    await sheet.getByRole('button', { name: 'Save gap' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByText('Missing: Money · could stop it · 2 helpers')).toBeVisible();

    await page.getByRole('button', { name: 'Gaps and help for this dream (1)' }).click();
    await expect(page.getByRole('list', { name: 'Gaps' }).getByRole('button', { name: /Aunt Mary, Saving course/ })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    if (process.env.E2E_SHOTS) {
      await page.screenshot({ path: `${process.env.E2E_SHOTS}/steps-${size.width}.png`, fullPage: true });
    }

    // The step's date is asked for on When; the goal and dream have none, so any day fits.
    await page.goto(`/dreams/${seed.dreamId}/build?stage=WHEN`);
    await settle(page);
    await page.getByRole('button', { name: 'Suggest dates' }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    const add = page.getByRole('button', { name: 'Add plan' });
    await expect(page.getByText(/^Ready to add: .*1 gap\(s\)/)).toBeVisible();
    // The rule check answers after a moment; accept each Worth a look item it lists.
    await expect(async () => {
      const accept = page.getByRole('button', { name: 'Accept', exact: true });
      while (await accept.count() > 0) {
        await accept.first().click();
      }
      await expect(add).toBeEnabled({ timeout: 500 });
    }).toPass({ timeout: 15_000 });
    await add.click();
    await expect(page.getByRole('heading', { name: 'Plan added' })).toBeVisible();

    type Obstacle = { title: string; severity: string; obstacleType: string; relatedStepId: number; helpers: { helpStatus: string; name?: string }[] };
    const find = async () => (await api<{ content: Obstacle[] } | Obstacle[]>(seed.token, '/obstacles?size=50'));
    const list = (answer: { content: Obstacle[] } | Obstacle[]) => (Array.isArray(answer) ? answer : answer.content);
    const added = list(await find()).find((item) => item.title === 'a laptop for editing');
    expect(added).toMatchObject({ severity: 'HIGH', obstacleType: 'MONEY' });
    expect(added?.relatedStepId).toBeTruthy();
    expect(added?.helpers).toHaveLength(2);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Undone. What was just added is archived.')).toBeVisible();
    expect(list(await find()).some((item) => item.title === 'a laptop for editing')).toBe(false);
  });
}

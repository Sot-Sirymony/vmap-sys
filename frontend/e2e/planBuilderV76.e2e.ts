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
    await page.getByRole('dialog', { name: 'Check these dates' }).getByRole('button', { name: 'Apply' }).click();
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

/** V76 Phase 2 (AC-76-05, AC-76-06, AC-76-08, AC-76-16, AC-76-17): the Tasks step without AI, on a saved step. */
for (const [name, size] of [['a 360 px phone', { width: 360, height: 740 }], ['a desktop', { width: 1280, height: 800 }]] as const) {
  test(`a saved step is broken into tasks on ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await signIn(page, seed.email);
    await page.goto(`/dreams/${seed.dreamId}/build?stage=STEPS&goalId=${seed.goalId}`);
    await settle(page);
    await page.getByRole('button', { name: 'Add a step' }).click();
    await page.getByRole('textbox', { name: 'Step', exact: true }).fill('Show the film');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tasks$/ })).toBeVisible();
    if (size.width < 600) {
      await page.getByRole('combobox', { name: 'Step', exact: true }).click();
      await page.getByRole('option', { name: 'Show the film · Simple · Break into tasks' }).click();
    } else {
      await page.getByRole('button', { name: 'Show the film · Simple · Break into tasks' }).click();
    }
    await expect(page.getByText('"Show the film" now has its own tasks.')).toBeVisible();
    const box = page.getByRole('textbox', { name: 'One task per line' });
    await box.fill('Book a room');
    await box.press('Enter');
    await expect(box).toBeFocused();
    await box.fill('Call the school and print the posters');
    await box.press('Enter');
    await expect(page.getByTestId('task-row')).toHaveCount(2);
    await expect(page.getByText('This might be two tasks.')).toBeVisible();
    await page.getByRole('button', { name: 'Split Call the school and print the posters' }).click();
    await expect(page.getByTestId('task-row')).toHaveCount(3);

    await page.getByRole('button', { name: 'Owner: Me' }).first().click();
    await page.getByRole('menuitem', { name: 'Aunt Mary' }).click();
    await expect(page.getByRole('button', { name: 'Owner: Aunt Mary' })).toBeVisible();
    await page.getByRole('button', { name: 'Estimated hours: No estimate' }).first().click();
    await page.getByRole('button', { name: '30 min' }).click();
    await page.getByRole('button', { name: 'More for Book a room' }).click();
    await page.getByRole('menuitem', { name: "Can't start yet" }).click();
    const sheet = page.getByRole('dialog', { name: 'What keeps "Book a room" from starting?' });
    await sheet.getByRole('combobox', { name: /What kind of thing is missing/ }).click();
    await page.getByRole('option', { name: /^Money/ }).click();
    await sheet.getByRole('textbox', { name: /What exactly/ }).fill('the room fee');
    await sheet.getByRole('button', { name: 'Save gap' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByText(/^Can't start yet · Missing: Money/)).toBeVisible();
    await page.waitForTimeout(400);
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    if (process.env.E2E_SHOTS) {
      await page.screenshot({ path: `${process.env.E2E_SHOTS}/tasks-${size.width}.png`, fullPage: true });
    }
  });
}

/** V76 Phase 3 (AC-76-10, AC-76-16): dates, the weekly chart and the review rhythm on When. */
for (const [name, size] of [['a 360 px phone', { width: 360, height: 740 }], ['a desktop', { width: 1280, height: 800 }]] as const) {
  test(`dates and weeks are put right on ${name}`, async ({ page }) => {
    const day = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10);
    const step = (key: string, title: string, patch: object) => ({ key, title, owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, tasks: [], ...patch });
    await api(seed.token, '/ai/plan/capacity', 'PUT', { hoursPerWeek: 6 });
    await api(seed.token, `/ai/plan/drafts/${seed.dreamId}`, 'PUT', { stage: 'WHEN', content: { goals: [
      { key: 'g1', title: 'Show the film in three schools', successCriteria: 'Three showings', targetDate: day(70), priority: 'HIGH', moonshot: false,
        edited: true, steps: [
          step('s1', 'Edit the video', { estimatedHours: 12, targetDate: day(10) }),
          step('s2', 'Ask the schools', { estimatedHours: 4, startsAfterKey: 's1', complex: true, targetDate: day(20), tasks: [
            { key: 't1', title: 'Call the first school', owner: 'Me', priority: 'MEDIUM', edited: true, estimatedHours: 1, dueDate: day(25) },
            { key: 't2', title: 'Print the posters', owner: 'Me', priority: 'MEDIUM', edited: true },
          ] }),
          step('s3', 'Hold the showings', { estimatedHours: 20 }),
        ] }] } });
    await page.setViewportSize(size);
    await signIn(page, seed.email);
    await page.goto(`/dreams/${seed.dreamId}/build?stage=DATES`);
    await settle(page);
    await expect(page.getByText(/^3 of 6 new items dated · 3 problems$|^4 of 6 new items dated · 3 problems$/)).toBeVisible();
    await expect(page.getByText(/^After this step's date/)).toBeVisible();
    await expect(page.getByText('Too full').first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    if (process.env.E2E_SHOTS) {
      await page.screenshot({ path: `${process.env.E2E_SHOTS}/when-${size.width}.png`, fullPage: true });
    }

    await page.getByRole('button', { name: 'Fix all (3)' }).click();
    const preview = page.getByRole('dialog', { name: 'Check these dates' });
    await expect(preview.getByRole('listitem')).toHaveCount(3);
    await expect(preview.getByRole('button', { name: 'Apply' })).toBeInViewport();
    await page.waitForTimeout(400);
    await expectNoAccessibilityViolations(page);
    if (process.env.E2E_SHOTS) {
      await page.screenshot({ path: `${process.env.E2E_SHOTS}/when-preview-${size.width}.png` });
    }
    await preview.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByText('6 of 6 new items dated · 0 problems')).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText(/3 problems$/)).toBeVisible();

    await page.getByRole('button', { name: "It's fine as it is" }).click();
    await expect(page.getByText(/You chose to keep it as it is\.$/)).toBeVisible();
    await page.getByRole('combobox', { name: 'Monthly review' }).click();
    await page.getByRole('option', { name: 'Last day' }).click();
    await page.getByRole('button', { name: 'Add hours' }).click();
    await expect(page.getByRole('list', { name: 'Items without hours' }).getByRole('listitem')).toHaveCount(1);
    await page.getByRole('button', { name: 'Back to When' }).click();
    await expect(page.getByRole('combobox', { name: 'Monthly review' })).toHaveText('Last day');
  });
}

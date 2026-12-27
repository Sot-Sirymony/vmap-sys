import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, signIn, type Seed } from './support';

/** V111: one day for each person, the coming days, the week's plan and the plans in progress. */
let seed: Seed;

type WithId = { id: number };
/** A day as YYYY-MM-DD in a zone; the plan's dates are made from the person's own day. */
const dayIn = (zone: string, plus = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(Date.now() + plus * 86_400_000));
const HOME = 'Asia/Phnom_Penh';
/** The next Monday to Friday after today, so the strip or the seven days hold it. */
const monday = () => {
  const today = dayIn(HOME);
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return dayIn(HOME, -weekday);
};

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/v111-${name}.png`, fullPage: true });
};
const task = (title: string, dueDate: string, more: object = {}) => api<WithId>(seed.token, '/tasks', 'POST', {
  stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'MEDIUM', dueDate, status: 'NOT_STARTED', progressPercent: 0, ...more,
});

test.use({ timezoneId: HOME });

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/account/time-zone', 'PUT', { timeZone: HOME });
  await api(seed.token, '/ai/plan/capacity', 'PUT', { hoursPerWeek: 6 });
  await task('Order the sign', dayIn(HOME, 21), { estimatedHours: 5 });
  await task('Paint the wall', dayIn(HOME, 1), { estimatedHours: 7 });
  await task('Ask Sok for a price', dayIn(HOME, 30));
});

test.afterAll(async () => deleteSeedAccount(seed));

test.describe('on a trip', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });

  test('one line names both times; Use changes the days, and Undo gives them back (FR-111-03, FR-111-04)', async ({ page }) => {
    await signIn(page, seed.email);
    await page.goto('/today');
    const line = page.getByTestId('time-zone-notice');
    await expect(line).toContainText('Your device is on Tokyo time. Your days follow Phnom Penh.');
    await expectNoAccessibilityViolations(page);
    await shot(page, 'trip');
    await line.getByRole('button', { name: 'Use Tokyo time' }).click();
    await expect(page.getByText('Your days and reminders now follow this time.')).toBeVisible();
    await expect(line).toHaveCount(0);
    expect(await api<{ timeZone: string }>(seed.token, '/account/time-zone')).toEqual({ timeZone: 'Asia/Tokyo' });
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(line).toBeVisible();
    expect(await api<{ timeZone: string }>(seed.token, '/account/time-zone')).toEqual({ timeZone: HOME });
    await line.getByRole('button', { name: 'Keep' }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Your day' })).toBeVisible();
    await expect(line).toHaveCount(0);

    await page.goto('/settings/account#reminders');
    const zone = page.getByRole('combobox', { name: 'Time zone' });
    await expect(zone).toHaveValue('Phnom Penh (Asia)');
    await zone.click();
    await zone.fill('bangkok');
    await expect(page.getByRole('option', { name: /Bangkok/ })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
});

for (const [language, width] of [['en', 1280], ['en', 390], ['km', 1280], ['km', 390], ['km', 360]] as const) {
  test(`a week is planned and reaches Today, ${language} at ${width} px (FR-111-09 to FR-111-23)`, async ({ page }) => {
    // The account and the browser agree, or the app would load once more for the language of the account in the middle of a step.
    await api(seed.token, '/account/language', 'PUT', { language, onlyIfNone: false });
    await page.addInitScript((lang) => localStorage.setItem('vms.language', lang), language);
    await page.setViewportSize({ width, height: 844 });
    await signIn(page, seed.email);
    const say = (en: string, km: string) => (language === 'en' ? en : km);

    // Add to this week: two at once.
    await page.goto('/tasks?view=week');
    const plan = page.locator('.week-plan');
    await plan.getByRole('button', { name: say('Add to this week', 'បន្ថែមទៅសប្តាហ៍នេះ') }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('checkbox', { name: /Order the sign/ }).check();
    await dialog.getByRole('checkbox', { name: /Ask Sok for a price/ }).check();
    await expectNoAccessibilityViolations(page);
    await shot(page, `add-${language}-${width}`);
    await dialog.getByRole('button', { name: /2$/ }).click();
    await expect(dialog).toHaveCount(0);
    await expect(plan.getByText('Order the sign')).toBeVisible();
    await expect(plan.getByRole('status')).toContainText(say('you have 6 h a week', '6 ម៉ោងក្នុងមួយសប្តាហ៍'));
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await shot(page, `week-${language}-${width}`);

    // The planned work is on Today, first in Coming up, with its mark.
    await page.goto('/today');
    await page.getByRole('button', { name: say('planned', 'បានគ្រោង') }).filter({ hasText: say('coming up', 'នឹងមកដល់') }).click();
    const row = page.getByTestId(/^today-row-/).filter({ hasText: 'Order the sign' });
    await expect(row).toContainText(say('Planned this week', 'បានគ្រោងសប្តាហ៍នេះ'));
    // The strip: seven days in one row.
    const days = page.getByTestId('week-strip').getByRole('listitem');
    await expect(days).toHaveCount(7);
    const tops = await days.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await shot(page, `today-${language}-${width}`);

    // Tomorrow is full, and says so in words.
    await page.getByRole('button', { name: say('Tomorrow', 'ថ្ងៃស្អែក'), exact: true }).first().click();
    const panel = page.getByRole('dialog').or(page.locator('.MuiDrawer-paper'));
    await expect(panel.getByText('Paint the wall').first()).toBeVisible();
    await expect(page.getByTestId('day-hours')).toContainText('7');
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await shot(page, `day-${language}-${width}`);

    const rows = await api<{ content: (WithId & { plannedWeek: string | null })[] }>(seed.token, '/tasks');
    const planned = rows.content.filter((item) => item.plannedWeek);
    expect(planned.map((item) => item.plannedWeek)).toEqual([monday(), monday()]);
    await api(seed.token, '/tasks/planned-week', 'PATCH', { taskIds: planned.map((item) => item.id), plannedWeek: '' });
  });
}

test.describe('the coming days', () => {
  // A Sunday is the last day of its week, so on one the test lives where it is Monday already, or still Saturday.
  const isSunday = (zone: string) => new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short' }).format(new Date()) === 'Sun';
  const zone = [HOME, 'Pacific/Kiritimati', 'Pacific/Pago_Pago'].find((candidate) => !isSunday(candidate))!;
  test.use({ timezoneId: zone });

  test('a day opens from the strip, and an item moved there changes its number (FR-111-14, FR-111-15)', async ({ page }) => {
    const own = await createSeedAccount();
    try {
      await api(own.token, '/account/time-zone', 'PUT', { timeZone: zone });
      await api(own.token, '/tasks', 'POST', {
        stepId: own.stepId, title: 'Paint the wall', owner: 'E2E Tester', priority: 'MEDIUM', dueDate: dayIn(zone, 1), status: 'NOT_STARTED',
        progressPercent: 0,
      });
      await signIn(page, own.email);
      await page.goto('/today');
      const weekday = (new Date(`${dayIn(zone)}T00:00:00Z`).getUTCDay() + 6) % 7;
      const tomorrow = page.getByTestId('week-strip').locator('li').nth(weekday + 1).locator('button');
      await expect(tomorrow).toHaveText(/: 1 due/);
      await tomorrow.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'More actions for Paint the wall' }).click();
      await page.getByRole('menuitem', { name: 'Move to the next day' }).click();
      await expect(page.getByText('Nothing is due tomorrow.')).toBeVisible();
      await expect(tomorrow).toHaveText(/: 0 due/);
      await page.getByRole('button', { name: 'Undo' }).click();
      await expect(page.getByTestId('tomorrow-list').getByText('Paint the wall')).toBeVisible();
      await expect(tomorrow).toHaveText(/: 1 due/);
      await page.keyboard.press('Escape');
      await expect(tomorrow).toBeFocused();
    } finally {
      await deleteSeedAccount(own);
    }
  });
});

test('two started plans are found on Build my plan, and the Dream Coach offers what was written (FR-111-24 to FR-111-26)', async ({ page }) => {
  const area = (await api<WithId[]>(seed.token, '/vision-areas'))[0];
  const second = await api<WithId>(seed.token, '/dreams', 'POST', {
    visionAreaId: area.id, title: 'Learn to swim', whyImportant: 'Health', successDefinition: '100 metres', dreamType: 'SHORT_TERM',
    priority: 'MEDIUM', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  for (const dreamId of [seed.dreamId, second.id]) {
    await api(seed.token, `/ai/plan/drafts/${dreamId}`, 'PUT', { stage: 'GOALS', content: { goals: [{ key: 'g1', title: 'First', successCriteria: 'Done', priority: 'HIGH' }] } });
  }
  await signIn(page, seed.email);
  await page.goto('/build-my-plan');
  await expect(page.getByRole('heading', { name: 'Plans in progress' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Continue: / })).toHaveCount(2);
  await expectNoAccessibilityViolations(page);
  await shot(page, 'drafts');
  await page.getByRole('button', { name: 'Continue: Learn to swim' }).click();
  await expect(page).toHaveURL(new RegExp(`/dreams/${second.id}/build`));

  await page.goto('/plan/new');
  await page.getByRole('combobox', { name: 'Vision area' }).click();
  await page.getByRole('option', { name: 'A new vision area' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Community');
  await page.reload();
  await page.getByRole('button', { name: 'Restore what you typed' }).click();
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Community');
  await expectNoAccessibilityViolations(page);
});

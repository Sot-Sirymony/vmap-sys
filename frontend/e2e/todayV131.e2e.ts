import { expect, test } from '@playwright/test';
import { createSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, signIn, smallControls } from './support';

/** BRD 131: Today as a dashboard, in the Modern style. */
test('Today has two columns on a computer and one on a phone, and an indicator shows its group alone', async ({ page }) => {
  const seed = await createSeedAccount();

  await signIn(page, seed.email);
  for (const [width, columns] of [[320, 1], [390, 1], [768, 1], [1280, 2], [1440, 2]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/today');
    await expect(page.getByTestId('close-the-day')).toBeVisible();
    await expectNoSidewaysScroll(page);
    const tracks = await page.locator('.today-grid').evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    expect(tracks, `columns at ${width}px`).toBe(columns);
  }

  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/today');
  const indicators = page.getByTestId('day-summary').getByRole('button');
  await expect(indicators).toHaveCount(5);
  await indicators.filter({ hasText: 'stuck' }).click();
  await expect(page.getByRole('button', { name: 'Show all groups' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all groups' }).click();
  expect(await smallControls(page)).toEqual([]);
  await expectNoAccessibilityViolations(page);
});

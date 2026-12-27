import { expect, test } from '@playwright/test';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed,
} from './support';

/**
 * V76 Phase 5 (FR-76-54, NFR-76-02, AC-76-16, AC-76-17): the four changed steps
 * of Build my plan at 360 px, without AI, in every interface style, light and
 * dark, English and Khmer: nothing scrolls sideways, no accessibility problem,
 * and the main button is on screen above the bottom navigation.
 */
const STYLES = ['MODERN', 'CLASSIC', 'LIQUID_GLASS', 'TRACKER'] as const;
const STAGES = ['STEPS', 'TASKS', 'WHEN', 'REVIEW'] as const;

let seed: Seed;

test.beforeEach(async () => {
  seed = await createSeedAccount();
  const day = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10);
  const step = { owner: 'Me', priority: 'MEDIUM', edited: true };
  await api(seed.token, '/ai/plan/capacity', 'PUT', { hoursPerWeek: 6 });
  await api(seed.token, `/ai/plan/drafts/${seed.dreamId}`, 'PUT', { stage: 'STEPS', content: { goals: [
    { key: 'g1', title: 'Show the film in three schools', successCriteria: 'Three showings', targetDate: day(70), priority: 'HIGH', moonshot: false,
      edited: true, steps: [
        { ...step, key: 's1', title: 'Edit the video', complex: false, estimatedHours: 12, targetDate: day(10), tasks: [],
          gaps: [{ key: 'p1', kind: 'MONEY', note: 'a laptop for editing', couldStop: true }, { key: 'p2', kind: null, note: 'a quiet room', couldStop: false }] },
        { ...step, key: 's2', title: 'Ask the schools', complex: true, targetDate: day(20), tasks: [
          { key: 't1', title: 'Call the first school', owner: 'Me', priority: 'MEDIUM', edited: true, estimatedHours: 1, dueDate: day(25) },
        ] },
      ] }] } });
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

for (const language of ['en', 'km'] as const) {
  for (const mode of ['LIGHT', 'DARK'] as const) {
    test(`the changed steps fit a phone in every style, ${language}, ${mode.toLowerCase()}`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width: 360, height: 740 });
      await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
      const saved = await api<Record<string, unknown>>(seed.token, '/preferences/appearance');
      await signIn(page, seed.email);
      for (const interfaceStyle of STYLES) {
        await api(seed.token, '/preferences/appearance', 'PUT', { ...saved, interfaceStyle, themeMode: mode });
        for (const stage of STAGES) {
          await test.step(`${interfaceStyle} ${stage}`, async () => {
            await page.goto(`/dreams/${seed.dreamId}/build?stage=${stage}`);
            await settle(page);
            await expect(page.locator('html')).toHaveAttribute('data-theme', mode.toLowerCase());
            if (stage === 'WHEN') {
              await expect(page.locator('.recharts-wrapper')).toBeVisible();
            }
            if (stage === 'REVIEW') {
              await expect(page.locator('#pb-creates')).toBeVisible({ timeout: 15_000 });
            }
            await page.waitForTimeout(500);
            await expectNoSidewaysScroll(page);
            await expectNoAccessibilityViolations(page);
            const main = page.locator('main .MuiButton-contained, main .Mui-disabled.MuiButton-contained').last();
            const box = await main.boundingBox();
            const nav = await page.locator('.bottom-nav').boundingBox();
            expect(box && nav && box.y >= 0 && box.y + box.height <= nav.y + 1, `main button of ${stage}`).toBe(true);
            if (process.env.E2E_SHOTS && (stage === 'WHEN' || stage === 'REVIEW')) {
              await page.screenshot({ path: `${process.env.E2E_SHOTS}/close-${language}-${mode}-${interfaceStyle}-${stage}.png`, fullPage: stage === 'WHEN' });
            }
          });
        }
      }
    });
  }
}

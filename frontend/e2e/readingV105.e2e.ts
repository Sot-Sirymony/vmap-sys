import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoSidewaysScroll, settle, signIn, animationsDone, type Seed } from './support';
import AxeBuilder from '@axe-core/playwright';

/**
 * BRD 105 WP1 (FR-105-03 to FR-105-05): the main pages and the settings, in
 * light and dark mode and in English and Khmer, with records that are archived,
 * late, blocked and have an energy value.
 */
const PAGES = ['/', '/today', '/vision-areas', '/dreams', '/goals', '/steps', '/tasks?archived=true', '/obstacles', '/settings/appearance', '/settings/account',
  '/settings/appearance#theme', '/settings/appearance#colours', '/settings/account#reminders', '/settings/account#data'];

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const task = (title: string, extra: object) => api<{ id: number }>(seed.token, '/tasks', 'POST', {
    stepId: seed.stepId, title, owner: 'E2E Tester', priority: 'HIGH', dueDate: day(0), status: 'NOT_STARTED', progressPercent: 0, ...extra,
  });
  await task('Late paperwork', { dueDate: day(-5), energyDemand: 'DRAIN' });
  await task('Draining call', { energyDemand: 'DRAIN' });
  await task('Waiting on a document', { status: 'BLOCKED', blockerReason: 'No answer yet' });
  const old = await task('Old errand', {});
  await api(seed.token, `/tasks/${old.id}`, 'DELETE');
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function open(page: Page, path: string, mode: 'light' | 'dark', language: 'en' | 'km') {
  await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
  await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
  await page.goto(path);
  await settle(page);
  // The Tasks page keeps "Show archived" as a switch, not in the address.
  if (path.startsWith('/tasks')) {
    const filters = page.getByRole('button', { name: /^(Filters|តម្រង)/ });
    if (await filters.count()) await filters.first().click();
    const archived = page.getByRole('checkbox', { name: /Show archived|បង្ហាញ/ }).first();
    if (await archived.count()) await archived.check();
    await page.keyboard.press('Escape');
    await settle(page);
  }
}

/** Contrast only: the other rules have their own checks. */
async function contrastFindings(page: Page) {
  await animationsDone(page);
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  return violations.flatMap((violation) => violation.nodes.map((node) => `${node.html.slice(0, 120)} ${node.any[0]?.message ?? ''}`));
}

/** The smallest text on screen, and (in Khmer) any line that is too tight. */
function textFindings(page: Page, khmer: boolean) {
  return page.evaluate((isKhmer) => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? '';
      const element = node.parentElement;
      if (!text || !element || element.closest('svg, [aria-hidden="true"]') || !element.checkVisibility({ visibilityProperty: true })) continue;
      const box = element.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue;
      const style = getComputedStyle(element);
      const size = parseFloat(style.fontSize);
      const smallest = isKhmer ? 13 : 12;
      if (size < smallest - 0.01) found.push(`${size}px "${text.slice(0, 30)}"`);
      if (isKhmer && style.lineHeight !== 'normal') {
        const ratio = parseFloat(style.lineHeight) / size;
        const title = element.closest('h1, h2, h3, h4, h5, h6, [class*="MuiTypography-h"], .MuiDialogTitle-root');
        if (ratio < (title ? 1.49 : 1.69)) found.push(`line height ${ratio.toFixed(2)} "${text.slice(0, 30)}" ${element.className}`);
      }
    }
    return [...new Set(found)];
  }, khmer);
}

for (const mode of ['light', 'dark'] as const) {
  for (const language of ['en', 'km'] as const) {
    test(`reading: ${mode}, ${language}`, async ({ page }) => {
      test.setTimeout(180_000);
      await signIn(page, seed.email);
      const findings: string[] = [];
      for (const path of PAGES) {
        await open(page, path, mode, language);
        findings.push(...(await contrastFindings(page)).map((line) => `${path} contrast: ${line}`));
        findings.push(...(await textFindings(page, language === 'km')).map((line) => `${path}: ${line}`));
        await expectNoSidewaysScroll(page);
      }
      expect(findings, findings.join('\n')).toEqual([]);
    });
  }
}

test('Text size Small keeps captions at 12px and text fields at 16px (AC-105-03)', async ({ page }) => {
  await api(seed.token, '/preferences/appearance', 'PUT', { fontSize: 'SMALL' });
  try {
    await signIn(page, seed.email);
    for (const path of ['/', '/tasks', '/settings/account']) {
      await page.goto(path);
      await settle(page);
      await expect(page.locator('html')).toHaveAttribute('data-fontsize', 'small');
      expect(await textFindings(page, false), path).toEqual([]);
      const fields = await page.locator('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]), textarea')
        .evaluateAll((all) => all.filter((field) => field.checkVisibility() && parseFloat(getComputedStyle(field).fontSize) < 16 && !field.closest('[aria-hidden="true"]')).map((field) => `${getComputedStyle(field).fontSize} ${field.outerHTML.slice(0, 200)} IN ${field.parentElement?.className}`));
      expect(fields, path).toEqual([]);
    }
  } finally {
    await api(seed.token, '/preferences/appearance', 'PUT', { fontSize: 'MEDIUM' });
  }
});

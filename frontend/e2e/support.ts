import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const API = process.env.E2E_API_URL ?? 'http://localhost:8080/api';
const PASSWORD = 'Steady-Harbor-Lamp-42';

export const today = (() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
})();

export type Seed = {
  email: string;
  token: string;
  dreamId: number;
  goalId: number;
  stepId: number;
  partnerId: number;
};

export async function api<T = unknown>(token: string | null, path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${method} ${path} answered ${response.status}: ${await response.text()}`);
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

type WithId = { id: number };

/** A throwaway account with one record of each main kind, so pages show real rows. */
export async function createSeedAccount(): Promise<Seed> {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.invalid`;
  const { token } = await api<{ token: string }>(null, '/auth/register', 'POST', { fullName: 'E2E Tester', email, password: PASSWORD });
  // V127: a new account is Light. The dark-mode checks emulate a dark device, so the seed follows the device.
  await api(token, '/preferences/appearance', 'PUT', { themeMode: 'SYSTEM', themePreset: 'FLUENT_SYSTEM' });
  // A new session opens on Today; '/' must show the Dashboard here, so its checks see the Dashboard.
  await api(token, '/today-preferences', 'PUT', { hiddenBlocks: [], startOnToday: false });
  const area = await api<WithId>(token, '/vision-areas', 'POST', { name: 'Career', priority: 'HIGH', status: 'ACTIVE' });
  const dream = await api<WithId>(token, '/dreams', 'POST', {
    visionAreaId: area.id, title: 'Own a home', whyImportant: 'For my family', successDefinition: 'Keys in hand', letterRank: 'A',
    dreamType: 'LONG_TERM', priority: 'HIGH', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  const goal = await api<WithId>(token, '/goals', 'POST', {
    dreamId: dream.id, title: 'Save a deposit', priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
  });
  const step = await api<WithId>(token, '/steps', 'POST', {
    goalId: goal.id, title: 'Compare loans', owner: 'E2E Tester', sequenceNumber: 1, complex: false, priority: 'HIGH', targetDate: today, status: 'NOT_STARTED',
  });
  await api(token, '/tasks', 'POST', {
    stepId: step.id, title: 'Call the bank', owner: 'E2E Tester', priority: 'CRITICAL', dueDate: today, status: 'NOT_STARTED', progressPercent: 0,
  });
  const partner = await api<WithId>(token, '/partners', 'POST', { name: 'A Mentor', supportType: 'MENTOR', status: 'AGREED', relatedDreamId: dream.id });
  await api(token, '/obstacles', 'POST', { relatedStepId: step.id, title: 'Need funding', obstacleType: 'MONEY', severity: 'HIGH', status: 'OPEN' });
  await api(token, '/reviews', 'POST', { reviewType: 'DAILY', reviewDate: `${today}T09:00:00`, summary: 'A fair day' });
  await api(token, '/communication-messages', 'POST', { partnerId: partner.id, audience: 'Mentor', purpose: 'Advice', status: 'DRAFT' });
  await api(token, '/gratitude-entries', 'POST', { category: 'OTHER', description: 'A helpful friend' });
  return { email, token, dreamId: dream.id, goalId: goal.id, stepId: step.id, partnerId: partner.id };
}

/**
 * Best-effort cleanup. Since V20/V24, deleting an account asks for a "Verify
 * it's you" code sent by e-mail, which a test cannot read; the throwaway
 * @example.invalid account is then left in the local database with a warning,
 * rather than failing a test whose checks passed.
 */
export async function deleteSeedAccount(seed: Seed | undefined) {
  if (!seed) return;
  try {
    await api(seed.token, '/account/delete', 'POST', { password: PASSWORD });
  } catch (error) {
    if (String(error).includes('STEP_UP_REQUIRED')) {
      console.warn(`e2e: left ${seed.email} in the database (account deletion needs a step-up code)`);
      return;
    }
    throw error;
  }
}

export async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await fillSignIn(page, email);
}

/** On the sign-in page a protected address led to, which then opens that address. */
export async function fillSignIn(page: Page, email: string) {
  await page.locator('input[type=email], input[name=email]').first().fill(email);
  await page.locator('input[type=password]').first().fill(PASSWORD);
  // V114 (FR-114-04): the language of the account counts, and an earlier test may have saved Khmer for it.
  await page.evaluate(() => {
    if (localStorage.getItem('vms.language')) return;
    localStorage.setItem('vms.language', 'en');
    localStorage.setItem('vms.languagePending', '1');
  });
  await page.locator('button[type=submit]').first().click();
  await page.waitForURL((url) => !url.pathname.includes('login'));
  // A test that puts another language in storage must not meet the first page while it still opens and saves this one:
  // the page would load again in the middle of the test's next step. Pages without a heading go on after a moment.
  await page.waitForFunction(() => document.querySelector('h1') && !localStorage.getItem('vms.languagePending'), undefined, { timeout: 5000 })
    .catch(() => undefined);
}

/** Lets a page finish loading its data, so checks see content and not a spinner. */
export async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);
}

/** The controls in the main area that are under 44 x 44 px; a plain link inside a sentence is excepted (FR-86-20). */
export async function smallControls(page: Page): Promise<string[]> {
  return page.locator('main').evaluate((main) => [...main.querySelectorAll<HTMLElement>(
    'button, a[href], input:not([type=hidden]), select, [role=button], [role=combobox], [role=checkbox]',
  )].filter((element) => {
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0 || getComputedStyle(element).visibility === 'hidden') return false;
    if (element.closest('[aria-hidden=true], [hidden]') || element.matches('.MuiSelect-nativeInput')) return false;
    // A tick box or radio input inside a 44 px control is measured by its control.
    if (element.matches('input[type=checkbox], input[type=radio]')) return false;
    if (element.matches('a') && element.closest('p')) return false;
    return box.height < 43.5 || box.width < 43.5;
  }).map((element) => {
    const box = element.getBoundingClientRect();
    return `${Math.round(box.width)}x${Math.round(box.height)} ${element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 30)}`;
  }));
}

/** Waits until a menu, window or message has finished fading in, so its own colours are measured. */
export async function animationsDone(page: Page) {
  await page.evaluate(() => Promise.allSettled(document.getAnimations()
    .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
    .map((animation) => animation.finished)));
}

export async function expectNoAccessibilityViolations(page: Page) {
  await animationsDone(page);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const summary = violations.map((violation) =>
    `${violation.id} (${violation.nodes.length}): ${violation.nodes.slice(0, 3).map((node) => node.html.slice(0, 130)).join(' | ')}`);
  expect(summary).toEqual([]);
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'pixels of sideways scroll').toBeLessThanOrEqual(0);
}

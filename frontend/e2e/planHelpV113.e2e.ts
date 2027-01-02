import { expect, test, type Page, type Route } from '@playwright/test';
import { km } from '../src/i18n/km';
import {
  api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, type Seed,
} from './support';

/**
 * V113: plan help that does not get lost. Drafts are listed, kept and brought back on the real server; the AI answers
 * are made up, so nothing is sent to an AI provider.
 */
const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1280, height: 800 };
let seed: Seed;

test.beforeEach(async () => {
  seed = await createSeedAccount();
});

test.afterEach(async () => {
  await deleteSeedAccount(seed);
});

const goal = (key: string, title: string) => ({ key, title, successCriteria: 'It is done', priority: 'HIGH', moonshot: false, edited: true, steps: [] });

const saveDraft = (dreamId: number, stage: string, goals = [goal('g1', 'Save a deposit'), goal('g2', 'Fix my credit'), goal('g3', 'Pick an area')]) =>
  api(seed.token, `/ai/plan/drafts/${dreamId}`, 'PUT', { stage, content: { goals } });

/** `count` drafts, each for a dream of its own; the first is for the seed's dream. */
async function seedDrafts(count: number) {
  const { visionAreaId } = await api<{ visionAreaId: number }>(seed.token, `/dreams/${seed.dreamId}`);
  for (let at = 0; at < count; at += 1) {
    const dreamId = at === 0 ? seed.dreamId : (await api<{ id: number }>(seed.token, '/dreams', 'POST', {
      visionAreaId, title: `Open a small community clinic near the market, part ${at}`, whyImportant: 'Care close to home', successDefinition: 'It opens',
      dreamType: 'LONG_TERM', priority: 'MEDIUM', status: 'ACTIVE', moonshot: false, scheduleMode: 'BOTTOM_UP',
    })).id;
    await saveDraft(dreamId, at % 2 === 0 ? 'GOALS' : 'STEPS');
  }
}

/** The state of AI as the test sets it; `allowed` turns true when the person allows AI. */
async function standInForAi(page: Page, start: { allowed: boolean }) {
  const ai = { ...start };
  const status = () => ({
    available: ai.allowed, reason: ai.allowed ? 'OK' : 'NO_CONSENT', consentGiven: ai.allowed, dailyLimit: 20, messagesLeftToday: 20,
  });
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/ai/status', (route) => route.fulfill({ json: status() }));
  await page.route('**/ai/consent', (route) => {
    ai.allowed = (route.request().postDataJSON() as { consent: boolean }).consent;
    return route.fulfill({ json: status() });
  });
}

/** Every AI request that was sent, with the answer the test gives. */
async function answerAi(page: Page, url: string, answer: (route: Route, sent: number) => Promise<void>) {
  const sent = { count: 0 };
  await page.route(url, (route) => {
    sent.count += 1;
    return answer(route, sent.count);
  });
  return sent;
}

async function expectGoodPage(page: Page) {
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
}

for (const language of ['en', 'km'] as const) {
  const say = (text: keyof typeof km & string) => (language === 'km' ? km[text] : text);

  for (const count of [0, 1, 5]) {
    test(`Build my plan with ${count} drafts, on a phone and a laptop (${language})`, async ({ page }) => {
      await seedDrafts(count);
      await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
      await page.setViewportSize(PHONE);
      await signIn(page, seed.email);
      await page.goto('/build-my-plan');
      await settle(page);
      await expect(page.getByTestId('plan-in-progress')).toHaveCount(count);
      await expect(page.getByRole('heading', { name: say('Plans in progress') })).toHaveCount(count ? 1 : 0);
      await expect(page.locator('main .MuiButton-contained.MuiButton-colorPrimary:visible')).toHaveCount(1);
      if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/plans-${count}-${language}-390.png`, fullPage: true });
      await expectGoodPage(page);
      expect(await smallControls(page)).toEqual([]);

      await page.setViewportSize(LAPTOP);
      if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/plans-${count}-${language}-1280.png`, fullPage: true });
      await expectGoodPage(page);
    });
  }
}

test('a draft goes on from the list, and comes back after Discard draft', async ({ page }) => {
  await saveDraft(seed.dreamId, 'GOALS');
  await page.setViewportSize(PHONE);
  await signIn(page, seed.email);
  await page.goto('/build-my-plan');
  await page.getByRole('button', { name: 'Continue: Own a home' }).click();
  await expect(page.getByRole('heading', { name: '3. Goals' })).toBeVisible();
  await expect(page.getByText(/^Picked up where you left off on .+ Kept until .+/)).toBeVisible();

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Discard draft' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Discard draft' }).click();
  await expect(page.getByText('Draft discarded.')).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByText('Your draft is back.')).toBeVisible();
  await expect(page.getByText('Fix my credit').or(page.locator('input[value="Fix my credit"], textarea')).first()).toBeVisible();

  const drafts = await api<{ dreamId: number }[]>(seed.token, '/ai/plan/drafts');
  expect(drafts.map((draft) => draft.dreamId)).toEqual([seed.dreamId]);
});

test('a draft in its last 14 days says so, and Keep it gives it 90 more', async ({ page }) => {
  await saveDraft(seed.dreamId, 'GOALS');
  // Only the day of the first answer is made up; Keep it is the server's own.
  await page.route('**/ai/plan/drafts', async (route) => {
    const response = await route.fetch();
    const drafts = await response.json() as { expiresAt: string }[];
    await route.fulfill({ response, json: drafts.map((draft) => ({ ...draft, expiresAt: new Date(Date.now() + 10 * 86_400_000).toISOString() })) });
  });
  await page.setViewportSize(PHONE);
  await signIn(page, seed.email);
  await page.goto('/build-my-plan');
  await expect(page.getByText(/^Will be deleted on /)).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('button', { name: 'Keep it: Own a home' }).click();
  await expect(page.getByText(/^"Own a home" is kept until /)).toBeVisible();
  await expect(page.getByText(/^Will be deleted on /)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continue: Own a home' })).toBeFocused();
});

test('Allow AI on the spot, then steps for all goals: progress, a failure that says so, and Try again', async ({ page }) => {
  await saveDraft(seed.dreamId, 'STEPS');
  await standInForAi(page, { allowed: false });
  const steps = await answerAi(page, '**/draft-step-suggestions**', async (route, sent) => {
    if (sent === 2) return route.fulfill({ status: 503, json: { message: 'AI help is temporarily unavailable.' } });
    await new Promise((resolve) => { setTimeout(resolve, 400); });
    return route.fulfill({ json: { requestId: sent, steps: [{ title: `Made-up step ${sent}`, owner: 'Me', priority: 'MEDIUM', complex: false }] } });
  });
  await page.setViewportSize(PHONE);
  await signIn(page, seed.email);
  await page.goto(`/dreams/${seed.dreamId}/build?stage=STEPS`);
  await settle(page);
  await expect(page.getByText('AI can suggest here if you allow it.')).toHaveCount(1);
  await expectGoodPage(page);
  await page.getByRole('button', { name: 'Allow AI', exact: true }).click();
  await page.getByRole('switch', { name: 'Allow AI to use my data' }).click();
  await expect(page.getByText('AI can suggest here now.')).toBeFocused();

  await page.getByRole('button', { name: /^Suggest steps for all \d goals · uses up to \d requests$/ }).click();
  await expect(page.getByText(/^1 of \d goals$/)).toBeVisible();
  await expect(page.getByText('AI could not answer. Nothing in your plan changed.')).toBeVisible();
  expect(steps.count).toBe(2);
  await expectGoodPage(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('AI could not answer. Nothing in your plan changed.')).toHaveCount(0);
  await expect.poll(() => steps.count).toBeGreaterThanOrEqual(4);
});

test('what is typed to the assistant and on Start a dream is still there after leaving', async ({ page }) => {
  await standInForAi(page, { allowed: true });
  await page.setViewportSize(PHONE);
  await signIn(page, seed.email);
  await page.goto('/dream-coach');
  await settle(page);
  await page.getByLabel('Your message').fill('How do I start the savings plan?');
  await page.goto('/dreams');
  await page.goto('/dream-coach');
  await expect(page.getByLabel('Your message')).toHaveValue('How do I start the savings plan?');

  await page.goto('/plan/new');
  await expect(page.getByRole('heading', { name: 'Start a dream' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Vision area' }).click();
  await page.getByRole('option', { name: 'Career', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('textbox', { name: /Your dream, in your own words/ }).fill('Teach a class about saving');
  await page.goto('/dreams');
  await page.goto('/plan/new');
  await page.getByRole('button', { name: /^Restore/ }).click();
  await expect(page.getByRole('textbox', { name: /Your dream, in your own words/ })).toHaveValue('Teach a class about saving');
  await expectGoodPage(page);
});

test('Streamline asks AI only on a press, and Not now can be taken back', async ({ page }) => {
  const { id } = await api<{ id: number }>(seed.token, '/streamline-reviews', 'POST', { stepId: seed.stepId });
  await standInForAi(page, { allowed: true });
  const asked = await answerAi(page, '**/streamline-reviews/*/stages/*/suggestions**', async (route) => {
    if (route.request().method() === 'GET') return route.fallback();
    return route.fulfill({ json: { requestId: 1, stage: 1, suggestions: [] } });
  });
  const posts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && /suggest/.test(request.url())) posts.push(request.url());
  });
  await page.route('**/streamline-reviews/candidates**', (route) => route.fulfill({
    json: [{ anchorType: 'STEP', anchorId: seed.stepId, code: 'S-001', title: 'Compare loans', reason: 'MANY_STEPS', detail: '9 open steps' }],
  }));
  await page.setViewportSize(PHONE);
  await signIn(page, seed.email);
  await page.goto(`/streamline/${id}`);
  await settle(page);
  expect(posts).toEqual([]);
  await expectGoodPage(page);
  const line = page.getByRole('button', { name: 'Show', exact: true });
  if (await line.count()) await line.first().click();
  await page.getByRole('button', { name: 'Ask AI for this stage · uses 1 request' }).click();
  await expect(page.getByText('No suggestions for this stage.')).toBeVisible();
  expect(posts).toHaveLength(1);
  expect(asked.count).toBeGreaterThan(0);

  await page.goto('/streamline');
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByText('Hidden for 90 days.')).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Not now' })).toBeVisible();
});

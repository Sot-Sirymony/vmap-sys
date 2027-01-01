import { expect, test, type Page } from '@playwright/test';
import {
  animationsDone, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed,
} from './support';

/**
 * V132: the assistant's panel and conversation in a real browser. A test has no Claude key, so only the AI answers are
 * stood in; the rest of the app is the real backend.
 */

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const summary = [
  'Good morning, E2E.', '',
  '### [late] Late (9)', '- **T-1** Call the bank, due yesterday', '- S-1 Compare loans', '- [+4]', '',
  '### [stuck] Stuck', '- S-2 Submit the application form to the housing office', '',
  '### [waiting] Waiting on others', '- T-2 Hear back from the adviser', '',
  '### [due] Due today', '- T-3 Print the papers', '',
  '### [done] Done', '- T-4 Open the account', '',
  '1. Start with the bank.', '2. Then **send** the form.', '', 'Shall I move T-1 to tomorrow?',
].join('\n');
const at = (minute: number) => `${today}T08:${String(minute).padStart(2, '0')}:00Z`;
const long = Array.from({ length: 20 }, (_, index) => (index % 2 === 0
  ? { id: 200 + index, role: 'USER', content: `Question ${index}`, createdAt: at(index) }
  : { id: 200 + index, role: 'ASSISTANT', content: summary, createdAt: at(index), contextSources: ['tasks'] }));
const extras = {
  toolCalls: [{ label: 'Looking up late tasks', group: 'PLAN_READ', status: 'RAN', codes: ['T-1'] }],
  approvals: [{
    callId: 41, kind: 'CHANGE', title: 'Update a task', itemCode: 'T-1', itemTitle: 'Call the bank',
    fields: [{ name: 'due date', before: today, after: '2027-01-08' }], rows: [], expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
  }],
  changes: [], stoppedAtLimit: false, needsPermission: null, links: { 'T-1': '/tasks/1' },
};

async function standInForClaude(page: Page) {
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/ai/status', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response, json: { ...await response.json(), available: true, reason: 'OK', consentGiven: true, messagesLeftToday: 20, dailyLimit: 20, assistantTools: true },
    });
  });
  const reply = { id: 9102, role: 'ASSISTANT', content: summary, createdAt: at(1), contextSources: ['tasks'] };
  await page.route('**/ai/chat/stream', (route) => route.fulfill({
    status: 200,
    contentType: 'text/event-stream',
    body: [
      `event: delta\ndata: ${JSON.stringify({ text: summary.slice(0, 90) })}\n\n`,
      `event: done\ndata: ${JSON.stringify({
        conversationId: 9001, title: 'My day', participantMessage: { id: 9101, role: 'USER', content: 'hi', createdAt: at(0) }, reply, assistant: extras,
      })}\n\n`,
    ].join(''),
  }));
  await page.route(/\/ai\/conversations$/, (route) => route.fulfill({ json: [
    { id: 8000, title: 'Last week', updatedAt: '2026-12-01T08:00:00Z' }, { id: 8001, title: 'A very long title about the loan, the bank and the papers I need', updatedAt: at(0) },
  ] }));
  await page.route('**/ai/conversations/8000', (route) => route.fulfill({ json: { id: 8000, title: 'Last week', updatedAt: at(0), messages: long } }));
}

async function openPanel(page: Page, language = 'en') {
  await page.goto('/today');
  await settle(page);
  await page.getByRole('button', { name: language === 'en' ? 'Open the assistant' : 'បើកជំនួយការ' }).click();
  await expect(page.locator('.ai-composer textarea').first()).toBeVisible();
  await animationsDone(page);
}

const panel = (page: Page) => page.locator('.assistant-panel');
const box = (page: Page) => page.locator('.ai-composer textarea').first();

/** The controls of the panel that are smaller than the rule allows (BR-132-3); a link inside a sentence is excepted. */
async function tooSmall(page: Page, least: number): Promise<string[]> {
  return panel(page).evaluate((root, min) => [...root.querySelectorAll<HTMLElement>('button, a[href], summary')]
    .filter((element) => {
      const { width, height } = element.getBoundingClientRect();
      if (width === 0 || element.closest('[hidden], .ai-reply-text, .ai-reply-context, section')) return false;
      return height < min - 0.5 || width < min - 0.5;
    })
    .map((element) => `${Math.round(element.getBoundingClientRect().width)}x${Math.round(element.getBoundingClientRect().height)} ${element.getAttribute('aria-label') ?? element.textContent}`), least);
}

async function expectInside(page: Page) {
  await expectNoSidewaysScroll(page);
  const over = await page.locator('.ai-chat-box').evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(over, 'pixels of sideways scroll in the messages').toBeLessThanOrEqual(0);
}

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`welcome, conversation and history fit at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 780 : 900 });
    await standInForClaude(page);
    await signIn(page, seed.email);
    await openPanel(page);
    const least = width < 600 ? 44 : 41;
    const area = (await panel(page).boundingBox())!;
    if (width < 600) {
      expect(area).toEqual({ x: 0, y: 0, width, height: 780 });
    } else {
      expect(Math.round(area.width)).toBe(532);
      expect(Math.round(area.x + area.width)).toBe(width - 12);
      expect(Math.round(area.y)).toBe(12);
    }
    await expectInside(page);
    expect(await tooSmall(page, least)).toEqual([]);

    await box(page).fill('hi');
    await box(page).press('Enter');
    await expect(panel(page).getByRole('heading', { name: 'Late 6' })).toBeVisible();
    await expect(panel(page)).not.toContainText('**');
    expect(await panel(page).locator('.ai-reply-text ol').evaluate((list) => getComputedStyle(list.children[0]).listStyleType)).toBe('decimal');
    if (width === 390) expect((await page.locator('.assistant-panel-tools').boundingBox())!.height).toBeLessThan(60);
    await expectInside(page);
    expect(await tooSmall(page, least)).toEqual([]);

    await page.getByRole('button', { name: 'All conversations' }).click();
    await expect(page.getByRole('button', { name: /^Last week/ })).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(await tooSmall(page, least)).toEqual([]);
  });
}

test('a long conversation keeps the box in view, on a phone and a computer (AC-132-03)', async ({ page }) => {
  await standInForClaude(page);
  await signIn(page, seed.email);
  for (const size of [{ width: 390, height: 780 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size);
    await openPanel(page);
    await page.getByRole('button', { name: 'All conversations' }).click();
    await page.getByRole('button', { name: /^Last week/ }).click();
    await expect(page.getByText('Question 18')).toBeVisible();
    await expect(box(page)).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();

    // FR-132-28: away from the end, the way back shows; at the end, it goes.
    await page.locator('.ai-chat-box').evaluate((element) => { element.scrollTop = 0; });
    const jump = page.getByRole('button', { name: 'Jump to latest' });
    await jump.click();
    await expect(jump).toBeHidden();
    await expect(page.getByText('Question 18')).toBeVisible();
    await page.reload();
    await settle(page);
    // FR-132-32: the open conversation is still there after a reload.
    await page.getByRole('button', { name: 'Open the assistant' }).click();
    await expect(page.getByText('Question 18')).toBeVisible();
    await page.getByRole('button', { name: 'New conversation' }).first().click();
  }
});

test('Expand is remembered, Esc steps back, and the focus returns (FR-132-02, FR-132-04)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await standInForClaude(page);
  await signIn(page, seed.email);
  await openPanel(page);
  await expect(box(page)).toBeFocused();
  await page.getByRole('button', { name: 'Expand' }).click();
  await expect.poll(async () => Math.round((await panel(page).boundingBox())!.width)).toBe(745);
  await page.getByRole('button', { name: 'All conversations' }).click();
  await expect(page.getByRole('link', { name: 'Open the Assistant page' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(box(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open the assistant' })).toBeFocused();
  await openPanel(page);
  expect(Math.round((await panel(page).boundingBox())!.width)).toBe(745);
});

test('opens over a form and leaves it as it was (FR-132-07, AC-132-10)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await standInForClaude(page);
  await signIn(page, seed.email);
  await page.goto('/partners');
  await settle(page);
  await page.getByRole('button', { name: /^(Add|New)/ }).first().click();
  const form = page.getByRole('dialog').first();
  const field = form.getByRole('textbox').first();
  await field.fill('Half typed');
  await page.locator('.dream-coach-fab').click();
  await expect(box(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(field).toHaveValue('Half typed');
});

for (const look of [
  { name: 'light', theme: 'light', contrast: '', language: 'en' },
  { name: 'dark', theme: 'dark', contrast: '', language: 'en' },
  { name: 'high contrast', theme: 'light', contrast: 'high', language: 'en' },
  { name: 'dark high contrast', theme: 'dark', contrast: 'high', language: 'en' },
  { name: 'Khmer on a phone', theme: 'light', contrast: '', language: 'km' },
]) {
  test(`welcome, reply and history pass axe: ${look.name} (AC-132-11)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: look.theme as 'light' | 'dark' });
    await page.setViewportSize(look.language === 'km' ? { width: 390, height: 780 } : { width: 1280, height: 900 });
    if (look.language === 'km') {
      await page.addInitScript(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
    }
    await standInForClaude(page);
    await signIn(page, seed.email);
    await openPanel(page, look.language);
    if (look.contrast) await page.evaluate(() => { document.documentElement.dataset.contrast = 'high'; });
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(look.theme);
    await expectNoAccessibilityViolations(page);
    await box(page).fill('hi');
    await box(page).press('Enter');
    await expect(panel(page).locator('.ai-reply-count').first()).toHaveText('6');
    await expectNoAccessibilityViolations(page);
    await expectInside(page);
    await panel(page).locator('.assistant-panel-tools button').nth(1).click();
    await expect(panel(page).locator('.assistant-history-row').first()).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
}

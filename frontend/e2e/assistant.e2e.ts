import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V83 (NFR-83-06, AC-83-09): the assistant's status line, change card, Done
 * with Undo, and Account → What the assistant may do, in a real browser, by
 * keyboard, in English and Khmer, with axe. A test has no Claude key, so only
 * the AI answers are stood in; the rest of the app is the real backend.
 */

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const later = new Date(Date.now() + 30 * 60_000).toISOString();
const approval = {
  callId: 41, kind: 'CHANGE', title: 'Update a task', itemCode: 'T-001', itemTitle: 'Call the bank',
  fields: [{ name: 'due date', before: today, after: '2027-01-08' }], rows: [], expiresAt: later,
};
const turn = {
  conversationId: 9001,
  title: 'Late tasks',
  participantMessage: { id: 9101, role: 'USER', content: 'What is late?', createdAt: `${today}T08:00:00Z` },
  reply: { id: 9102, role: 'ASSISTANT', content: 'T-001 is due today. Here is the change I would make.', createdAt: `${today}T08:00:01Z` },
  assistant: {
    toolCalls: [{ label: 'Looking up late tasks', group: 'PLAN_READ', status: 'RAN', codes: ['T-001'] }],
    approvals: [approval], changes: [], stoppedAtLimit: false, needsPermission: null, links: { 'T-001': '/tasks/1' },
  },
};

async function standInForClaude(page: Page) {
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/ai/status', async (route) => {
    const response = await route.fetch();
    const status = await response.json();
    await route.fulfill({ response, json: { ...status, available: true, reason: 'OK', consentGiven: true, messagesLeftToday: 20, dailyLimit: 20, assistantTools: true } });
  });
  await page.route('**/ai/chat/stream', (route) => route.fulfill({
    status: 200,
    contentType: 'text/event-stream',
    body: [
      `event: tool\ndata: ${JSON.stringify({ label: 'Looking up late tasks', group: 'PLAN_READ', status: 'RUNNING', codes: [] })}\n\n`,
      `event: delta\ndata: ${JSON.stringify({ text: 'T-001 is due today.' })}\n\n`,
      `event: approval\ndata: ${JSON.stringify(approval)}\n\n`,
      `event: done\ndata: ${JSON.stringify(turn)}\n\n`,
    ].join(''),
  }));
  await page.route('**/ai/conversations/9001', (route) => route.fulfill({ json: { id: 9001, title: 'Late tasks', messages: [] } }));
  await page.route('**/ai/conversations/9001/approvals/41/approve', (route) => route.fulfill({
    json: { callId: 41, status: 'APPROVED', message: null, change: { callId: 41, changeId: 77, text: "Update a task T-001 'Call the bank'" }, turn: null },
  }));
  await page.route('**/ai/assistant-permissions', (route) => route.fulfill({
    json: { seePlan: true, changeItems: true, archive: false, reflections: false, sharing: false, criticism: false, toolsOn: true },
  }));
}

for (const language of ['en', 'km'] as const) {
  test(`the assistant's card and permissions pass axe and work by keyboard (${language})`, async ({ page }) => {
    await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
    await standInForClaude(page);
    await signIn(page, seed.email);
    await page.goto('/dream-coach');
    await settle(page);

    const box = page.getByRole('textbox').last();
    await box.focus();
    await page.keyboard.type('What is late?');
    await page.keyboard.press('Enter');

    const card = page.getByRole('region', { name: language === 'en' ? 'Update a task' : 'កែប្រែកិច្ចការ' });
    await expect(card).toBeVisible();
    await expect(page.getByRole('link', { name: 'T-001' }).first()).toHaveAttribute('href', '/tasks/1');
    await expectNoAccessibilityViolations(page);
    await expectNoSidewaysScroll(page);

    const approve = card.getByRole('button', { name: language === 'en' ? 'Approve' : 'យល់ព្រម' });
    await approve.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText(language === 'en' ? /^Done: Update a task T-001/ : /^រួចរាល់៖/)).toBeVisible();
    await expect(page.getByRole('button', { name: language === 'en' ? 'Undo' : 'មិនធ្វើវិញ' })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.goto('/settings/account#assistant');
    await settle(page);
    const archive = page.getByRole('checkbox', { name: language === 'en' ? /Archive and restore/ : /ទុកក្នុងបណ្ណសារ និងស្ដារ/ });
    await expect(archive).not.toBeChecked();
    await expectNoAccessibilityViolations(page);
  });
}

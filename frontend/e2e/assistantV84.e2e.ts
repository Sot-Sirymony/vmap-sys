import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V84 (NFR-84-06, AC-84-02, AC-84-03, AC-84-04, AC-84-09): waiting cards that come
 * back with a conversation and Approve all, and Review my week with the
 * assistant filling in the form, in a real browser, by keyboard, in English and
 * Khmer, with axe. A test has no Claude key, so only the AI answers are stood in.
 */

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const later = new Date(Date.now() + 30 * 60_000).toISOString();
const card = (callId: number, field: string, before: string, after: string) => ({
  callId, kind: 'CHANGE', title: 'Update a task', itemCode: 'T-001', itemTitle: 'Call the bank',
  fields: [{ name: field, before, after }], rows: [], expiresAt: later, canApproveAll: true, problems: [], blocked: false,
});
const waiting = [card(51, 'due date', today, '2027-01-08'), card(52, 'priority', 'MEDIUM', 'HIGH')];
const message = (id: number, role: string, content: string) => ({ id, role, content, createdAt: `${today}T08:00:00Z` });

async function standInForClaude(page: Page) {
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/ai/status', async (route) => {
    const response = await route.fetch();
    const status = await response.json();
    await route.fulfill({ response, json: { ...status, available: true, reason: 'OK', consentGiven: true, messagesLeftToday: 20, dailyLimit: 20, assistantTools: true } });
  });
  await page.route(/\/ai\/conversations(\?.*)?$/, (route) => route.fulfill({
    json: route.request().url().includes('REVIEW') ? [] : [{ id: 9201, title: 'Bank call', createdAt: `${today}T08:00:00Z`, updatedAt: `${today}T08:00:00Z` }],
  }));
  await page.route('**/ai/conversations/9201', (route) => route.fulfill({
    json: {
      id: 9201, title: 'Bank call',
      messages: [message(9301, 'USER', 'Move T-001 to Friday and make it high'), message(9302, 'ASSISTANT', 'Here are the two changes.')],
      assistant: { 9302: { toolCalls: [], approvals: waiting, changes: [], stoppedAtLimit: false, needsPermission: null, links: { 'T-001': '/tasks/1' } } },
    },
  }));
  await page.route('**/ai/conversations/9201/approvals/approve-all', (route) => route.fulfill({
    json: {
      results: waiting.map((approval, index) => ({ callId: approval.callId, status: 'APPROVED', message: null,
        change: { callId: approval.callId, changeId: 80 + index, text: `Update a task T-001 'Call the bank' (${approval.fields[0].name})` }, turn: null })),
      turn: { conversationId: 9201, title: 'Bank call', participantMessage: null,
        reply: message(9303, 'ASSISTANT', 'Both changes are made.'), assistant: null },
    },
  }));
  await page.route('**/ai/chat/stream', (route) => route.fulfill({
    status: 200,
    contentType: 'text/event-stream',
    body: [
      `event: tool\ndata: ${JSON.stringify({ label: 'Filling in the form', group: 'FORM', status: 'RUNNING', codes: [] })}\n\n`,
      `event: field\ndata: ${JSON.stringify({ field: 'learned', value: 'Book bank calls early' })}\n\n`,
      `event: delta\ndata: ${JSON.stringify({ text: 'What is stuck this week?' })}\n\n`,
      `event: done\ndata: ${JSON.stringify({ conversationId: 9202, title: 'Weekly review',
        participantMessage: message(9311, 'USER', 'Start my weekly review'), reply: message(9312, 'ASSISTANT', 'What is stuck this week?'),
        assistant: { toolCalls: [{ label: 'Filling in the form', group: 'FORM', status: 'RAN', codes: [] }], approvals: [], changes: [],
          stoppedAtLimit: false, needsPermission: null, links: {} } })}\n\n`,
    ].join(''),
  }));
  await page.route('**/ai/conversations/9202', (route) => route.fulfill({ json: { id: 9202, title: 'Weekly review', messages: [] } }));
}

for (const language of ['en', 'km'] as const) {
  const en = language === 'en';

  test(`waiting cards come back with the conversation and Approve all takes them (${language})`, async ({ page }) => {
    await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
    await standInForClaude(page);
    await signIn(page, seed.email);
    await page.goto('/dream-coach');
    await settle(page);
    await page.getByRole('button', { name: /^Bank call/ }).click();

    await expect(page.getByRole('region', { name: en ? 'Update a task' : 'កែប្រែកិច្ចការ' })).toHaveCount(2);
    const all = page.getByRole('button', { name: en ? 'Approve all (2)' : 'យល់ព្រមទាំងអស់ (2)' });
    await expectNoAccessibilityViolations(page);
    await expectNoSidewaysScroll(page);

    await all.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: en ? 'Undo' : 'មិនធ្វើវិញ' })).toHaveCount(2);
    await expect(page.getByText('Both changes are made.')).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test(`Review my week with the assistant fills in the review (${language})`, async ({ page }) => {
    await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
    await standInForClaude(page);
    await signIn(page, seed.email);
    await page.goto('/reviews?type=WEEKLY');
    await settle(page);
    await page.getByRole('button', { name: en ? /^Write the review of/ : /^សរសេរការពិនិត្យនៃ/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: en ? 'Draft with AI' : 'ព្រាងជាមួយ AI' })).toHaveCount(0);

    await dialog.getByRole('button', { name: en ? 'Review my week with the assistant' : 'ពិនិត្យសប្តាហ៍របស់ខ្ញុំជាមួយជំនួយការ' }).click();
    const panel = dialog.getByRole('region', { name: en ? 'Review my week with the assistant' : 'ពិនិត្យសប្តាហ៍របស់ខ្ញុំជាមួយជំនួយការ' });
    const start = panel.getByRole('button', { name: en ? 'Start my weekly review' : 'ចាប់ផ្តើមការពិនិត្យប្រចាំសប្តាហ៍របស់ខ្ញុំ' });
    await start.focus();
    await page.keyboard.press('Enter');

    await expect(panel.getByRole('status').filter({ hasText: en ? /^Filled in: / : /^បានបំពេញ៖/ })).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: en ? 'What would you do differently?' : 'តើអ្នកនឹងធ្វើអ្វីខុសពីមុន?' })).toHaveValue('Book bank calls early');
    await expectNoAccessibilityViolations(page);
  });

  test(`Work with my plan switches the tools off and on, by keyboard (${language})`, async ({ page }) => {
    await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
    await standInForClaude(page);
    const bodies: { useTools?: boolean }[] = [];
    await page.route('**/ai/chat/stream', (route) => {
      bodies.push(route.request().postDataJSON() as { useTools?: boolean });
      return route.fallback();
    });
    await signIn(page, seed.email);
    await page.goto('/dream-coach');
    await settle(page);

    const toggle = page.getByRole('switch', { name: en ? 'Work with my plan (MCP)' : 'ធ្វើការជាមួយផែនការរបស់ខ្ញុំ (MCP)' });
    await expect(toggle).toBeChecked();
    await expect(page.getByRole('heading', { name: en ? 'Assistant' : 'ជំនួយការ', exact: true })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).not.toBeChecked();
    await expect(page.getByText(en ? 'Off: just talking; your plan is not used.' : 'បិទ៖ គ្រាន់តែជជែក មិនប្រើផែនការរបស់អ្នកទេ។')).toBeVisible();
    // V113 (FR-113-16): one name, with the tools on or off.
    await expect(page.getByRole('heading', { name: en ? 'Assistant' : 'ជំនួយការ', exact: true })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    const box = page.getByRole('textbox').last();
    await box.focus();
    await page.keyboard.type('Create a vision area named ABC');
    await page.keyboard.press('Enter');
    await expect.poll(() => bodies.length).toBe(1);
    expect(bodies[0].useTools).toBe(false);

    await page.reload();
    await settle(page);
    await expect(page.getByRole('switch', { name: en ? 'Work with my plan (MCP)' : 'ធ្វើការជាមួយផែនការរបស់ខ្ញុំ (MCP)' })).not.toBeChecked();
  });
}

import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, today, type Seed } from './support';

/**
 * V90 (AC-90-02 to AC-90-07, AC-90-10, AC-90-12, AC-90-14, AC-90-16): a 30-row batch in the chat, by keyboard, at 1280
 * and 360 px, in English and Khmer, with axe; and a batch of 50 tasks saved in the background by the real server.
 * A test has no Claude key, so in the first part only the AI answers and the batch they plan are stood in.
 * The second part runs with E2E_CONNECTOR=true, against a server with the batch worker on (BATCH_BACKGROUND=true) and
 * the Claude connector open to everyone (Admin → Claude connector, or connector_settings.mode = 'ALL').
 */

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

type Row = Record<string, unknown> & { row: number; state: string; canTick: boolean };

const row = (number: number, extra: Record<string, unknown>): Row => ({
  row: number, parentRow: null, parent: null, action: 'ADD', kind: 'TASK', title: `Task ${number}`, target: null, fields: [], note: null,
  state: 'READY', tries: 0, failureKind: null, message: null, code: null, path: null, canTick: true, ...extra,
});

/** One dream with 4 goals and 24 tasks, and one task with a wrong date: 30 rows. */
const planned: Row[] = [
  row(1, { kind: 'DREAM', title: 'Run a marathon before I am forty', parent: 'VA-001 Career' }),
  ...[2, 3, 4, 5].map((number) => row(number, { kind: 'GOAL', title: `Goal ${number}`, parentRow: 1 })),
  ...Array.from({ length: 24 }, (_, index) => row(index + 6, {
    title: `Training day ${index + 1}`, parentRow: 2 + (index % 4), fields: [{ name: 'due date', before: null, after: '2027-01-08' }],
  })),
  row(30, { title: 'Book the visit', parent: 'S-001 Compare loans', state: 'UNTICKED', canTick: false, failureKind: 'FIX_INPUT', message: 'due_date: "soon" is not a date like 2027-05-31.' }),
];

function batch(state: string, rows: Row[], extra: Record<string, unknown> = {}) {
  const of = (...states: string[]) => rows.filter((each) => states.includes(each.state)).length;
  return {
    id: 'e2e-batch', source: 'ASSISTANT', title: 'Add 1 dream, 4 goals and 24 tasks', state, createdAt: `${today}T08:00:00Z`,
    parts: [{ action: 'ADD', kind: 'DREAM', count: 1 }, { action: 'ADD', kind: 'GOAL', count: 4 }, { action: 'ADD', kind: 'TASK', count: 24 }],
    expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(), finishedAt: null,
    counts: {
      total: rows.length, ready: of('READY'), open: of('WAITING', 'RUNNING', 'RETRYING'), done: of('DONE'), skipped: of('SKIPPED'),
      failed: of('FAILED'), unticked: of('UNTICKED'), cancelled: 0,
    },
    rows, conversationId: 9001, summaryMessageId: null, canRetry: false, canUndo: false, undone: false, maxTries: 5, ...extra,
  };
}

const message = (id: number, role: string, content: string) => ({ id, role, content, createdAt: `${today}T08:00:00Z` });
const turn = (value: unknown) => ({ toolCalls: [], approvals: [], changes: [], stoppedAtLimit: false, needsPermission: null, links: {}, batch: value });

async function standIn(page: Page) {
  const asked = { untick: [] as number[], sent: [] as string[] };
  let stage = 0;
  const left = (each: Row) => (asked.untick.includes(each.row) ? 'UNTICKED' : each.state);
  const during = () => planned.map((each, index): Row => {
    const state = left(each);
    if (state !== 'READY') return { ...each, state, canTick: false };
    if (index === 1) return { ...each, state: 'RETRYING', tries: 2, canTick: false };
    return index < 12 ? { ...each, state: 'DONE', code: `T-${100 + index}`, path: `/tasks/${100 + index}`, canTick: false } : { ...each, state: 'WAITING', canTick: false };
  });
  const after = () => planned.map((each, index): Row => {
    const state = left(each);
    return state === 'READY' ? { ...each, state: 'DONE', code: `T-${100 + index}`, path: `/tasks/${100 + index}`, canTick: false } : { ...each, state, canTick: false };
  });
  const now = () => {
    if (stage === 0) return batch('PLANNED', planned);
    if (stage === 1) return batch('RUNNING', during());
    return batch('PARTLY_DONE', after(), { finishedAt: new Date().toISOString(), summaryMessageId: 9103, canUndo: true });
  };
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/ai/status', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), available: true, reason: 'OK', consentGiven: true, messagesLeftToday: 20, dailyLimit: 20, assistantTools: true } });
  });
  await page.route('**/ai/conversations/9001', (route) => route.fulfill({
    json: { id: 9001, title: 'Marathon',
      messages: [message(9101, 'USER', 'Plan my marathon'), message(9102, 'ASSISTANT', 'Here is the plan.'),
        ...(stage === 2 ? [message(9103, 'ASSISTANT', 'Saved the dream, its goals and the training days.')] : [])],
      assistant: { 9102: turn(now()) } },
  }));
  await page.route('**/ai/chat/stream', (route) => {
    asked.sent.push((route.request().postDataJSON() as { message: string }).message);
    return route.fulfill({
      status: 200, contentType: 'text/event-stream',
      body: `event: batch\ndata: ${JSON.stringify(now())}\n\nevent: delta\ndata: ${JSON.stringify({ text: 'Here is the plan.' })}\n\n`
        + `event: done\ndata: ${JSON.stringify({ conversationId: 9001, title: 'Marathon', participantMessage: message(9101, 'USER', 'Plan my marathon'), reply: message(9102, 'ASSISTANT', 'Here is the plan.'), assistant: turn(now()) })}\n\n`,
    });
  });
  await page.route('**/assistant/batches', (route) => route.fulfill({ json: stage === 0 ? [] : [{ ...now(), rows: [] }] }));
  await page.route('**/assistant/batches/e2e-batch', (route) => route.fulfill({ json: now() }));
  await page.route('**/assistant/batches/e2e-batch/events', (route) => route.fulfill({ status: 503, json: {} }));
  await page.route('**/assistant/batches/e2e-batch/approve', (route) => {
    asked.untick = (route.request().postDataJSON() as { untick: number[] }).untick;
    stage = 1;
    return route.fulfill({ json: now() });
  });
  return { asked, finish: () => { stage = 2; } };
}

async function expectTouchSized(page: Page) {
  const small = await page.locator('.plan-batch').evaluate((card) => [...card.querySelectorAll('button, .MuiCheckbox-root')]
    .map((control) => ({ name: control.textContent || control.className, box: control.getBoundingClientRect() }))
    .filter(({ box }) => box.height < 43.5 || box.width < 43.5).map(({ name, box }) => `${name} ${box.width}x${box.height}`));
  expect(small, 'controls smaller than 44 px').toEqual([]);
}

for (const width of [1280, 360]) {
  for (const language of ['en', 'km'] as const) {
    const en = language === 'en';
    test.describe(`${width} px, ${language}`, () => {
      test.use({ viewport: { width, height: 800 }, hasTouch: width < 600, isMobile: width < 600 });

      test('a 30-row batch: one table, one approval, live progress and the end message', async ({ page }) => {
        await page.addInitScript((lang) => { localStorage.setItem('vms.language', lang); localStorage.setItem('vms.languagePending', '1'); }, language);
        const { asked, finish } = await standIn(page);
        await signIn(page, seed.email);
        await page.goto('/goals');
        await settle(page);
        await page.getByRole('button', { name: en ? 'Open the assistant' : 'បើកជំនួយការ' }).click();
        await page.getByRole('textbox', { name: en ? 'Your message' : 'សាររបស់អ្នក' }).fill('Plan my marathon');
        await page.keyboard.press('Enter');

        const card = page.locator('.plan-batch');
        await expect(card.getByText(en ? '29 of 30 ticked · 1 cannot be saved as they are' : 'បានគូសធីក 29 ក្នុងចំណោម 30')).toBeVisible();
        await expect(card.getByText('Book the visit')).toBeVisible();
        await expect(card.getByText('due date: "soon" is not a date like 2027-05-31.')).toBeVisible();
        await expectNoAccessibilityViolations(page);
        await expectNoSidewaysScroll(page);
        if (width < 600) await expectTouchSized(page);
        expect(await card.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);

        // FR-90-08: by keyboard, a goal takes its tasks with it.
        await card.getByRole('checkbox', { name: /^Goal 3/ }).focus();
        await page.keyboard.press('Space');
        await expect(card.getByRole('checkbox', { name: /^Training day 2\b/ })).toBeDisabled();
        await card.getByRole('button', { name: en ? 'Approve and run' : 'យល់ព្រម និងដំណើរការ' }).focus();
        await page.keyboard.press('Enter');

        await expect(card.getByRole('progressbar')).toBeVisible();
        await expect(card.getByText(en ? 'Retrying (try 2 of 5)' : /កំពុងព្យាយាមម្តងទៀត/)).toBeVisible();
        expect(asked.untick).toContain(3);
        expect(asked.untick).toHaveLength(7);
        await expectNoAccessibilityViolations(page);
        if (width < 600) await expectTouchSized(page);

        // FR-90-27: with the panel closed, the button says how far it is.
        await page.getByRole('dialog').getByRole('button', { name: en ? 'Close' : 'បិទ' }).first().click();
        await expect(page.getByRole('button', { name: en ? /Open the assistant\. \d+% saved/ : /បើកជំនួយការ\. បានរក្សាទុក \d+%/ })).toBeVisible();
        await page.getByRole('button', { name: en ? /Open the assistant/ : /បើកជំនួយការ/ }).click();

        finish();
        await expect(page.getByText('Saved the dream, its goals and the training days.')).toBeVisible({ timeout: 10_000 });
        await expect(card.getByRole('button', { name: en ? 'Undo all' : 'មិនធ្វើវិញទាំងអស់' })).toBeVisible();
        await expectNoAccessibilityViolations(page);
        await expectNoSidewaysScroll(page);

        await card.getByRole('button', { name: en ? 'Fix with the assistant' : 'កែជាមួយជំនួយការ' }).click();
        await expect.poll(() => asked.sent.length).toBe(2);
        expect(asked.sent[1]).toContain('Book the visit');
      });
    });
  }
}

const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const VERIFIER = 'a-very-long-pkce-verifier-0123456789-abcdefghijklmnop';
const SERVER = (process.env.E2E_API_URL ?? 'http://localhost:8080/api').replace(/\/api$/, '');

/** Connects as claude.ai does, and answers the access token. */
async function connect(token: string): Promise<string> {
  const client = await (await fetch(`${SERVER}/oauth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ redirect_uris: [REDIRECT], client_name: 'Claude', grant_types: ['authorization_code', 'refresh_token'] }),
  })).json() as { client_id: string; client_secret: string };
  const ask = new URLSearchParams({
    response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, scope: 'plan.read plan.write offline_access', state: 'x',
    code_challenge: createHash('sha256').update(VERIFIER).digest('base64url'), code_challenge_method: 'S256', resource: `${SERVER}/mcp`,
  });
  const consent = await fetch(`${SERVER}/oauth/authorize?${ask}`, { redirect: 'manual' });
  const request = new URL(consent.headers.get('location') ?? '').searchParams.get('request');
  const approved = await api<{ redirectUrl: string }>(token, `/connector/requests/${request}/approve`, 'POST', { scopes: ['plan.read', 'plan.write'] });
  const code = new URL(approved.redirectUrl).searchParams.get('code') ?? '';
  const answer = await fetch(`${SERVER}/oauth/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${client.client_id}:${client.client_secret}`).toString('base64')}` },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: VERIFIER }),
  });
  return ((await answer.json()) as { access_token: string }).access_token;
}

test('50 tasks from the connector are saved in the background, listed, and undone together (real server)', async ({ page }) => {
  test.skip(process.env.E2E_CONNECTOR !== 'true', 'needs a server with the connector open: see the comment at the top');
  const access = await connect(seed.token);
  await signIn(page, seed.email);

  const started = await fetch(`${SERVER}/mcp`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'start_plan_batch', arguments: {
      changes: Array.from({ length: 50 }, (_, index) => ({ add_task_to: 'S-001', title: `Background task ${index + 1}`, due_date: today })),
    } } }),
  });
  expect(await started.text()).toContain('batch_id');

  // AC-90-14: another page opens in under a second while the batch runs.
  const from = Date.now();
  await api(seed.token, '/tasks');
  expect(Date.now() - from).toBeLessThan(1000);

  await page.goto('/settings/account#assistant-batches');
  const list = page.locator('#assistant-batches');
  await expect(list.getByText(/50 of 50 done/)).toBeVisible({ timeout: 30_000 });
  await list.getByRole('button', { name: /^Open: Add 50 tasks/ }).click();
  await expect(list.getByText('Background task 1', { exact: true })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await expect(list.getByRole('link', { name: /^T-\d+$/ }).first()).toBeVisible();

  await list.getByRole('button', { name: 'Undo all' }).click();
  await list.getByRole('button', { name: 'Yes, undo them' }).click();
  await expect(list.getByText('Undone', { exact: true })).toBeVisible({ timeout: 30_000 });
  const left = JSON.stringify(await api(seed.token, '/tasks'));
  expect(left).not.toContain('Background task');
});

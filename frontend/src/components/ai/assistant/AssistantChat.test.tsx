import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiConversation, rateAiMessage, streamAiMessage } from '../../../api/aiApi';
import { approveAssistantChange, declineAssistantChange } from '../../../api/assistantApi';
import { undoConnectorChange } from '../../../api/connectorApi';
import type { AssistantApproval, AssistantTurn } from '../../../types/assistant';
import type { AiChatTurn, AiStatus } from '../../../types/vision';
import { DreamCoachChat } from '../DreamCoachChat';
import { describeRow } from './AssistantParts';

vi.mock('../../../api/aiApi', () => ({
  getAiConversation: vi.fn(),
  getAiStatus: vi.fn().mockResolvedValue({}),
  rateAiMessage: vi.fn(),
  streamAiMessage: vi.fn(),
}));
vi.mock('../../../api/assistantApi', () => ({ approveAssistantChange: vi.fn(), declineAssistantChange: vi.fn() }));
vi.mock('../../../api/connectorApi', () => ({ undoConnectorChange: vi.fn() }));

const status: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20, assistantTools: true };
const later = new Date(Date.now() + 30 * 60_000).toISOString();

const approval: AssistantApproval = {
  callId: 41, kind: 'CHANGE', title: 'Move', itemCode: 'T-014', itemTitle: 'Call the bank',
  fields: [{ name: 'due date', before: '1 Dec 2026', after: '8 Dec 2026' }], rows: [], expiresAt: later,
};

const assistantTurn = (extra: Partial<AssistantTurn> = {}): AssistantTurn => ({
  toolCalls: [{ label: 'Looking up late tasks', group: 'PLAN_READ', status: 'RAN', codes: ['T-014'] }],
  approvals: [approval], changes: [], stoppedAtLimit: false, needsPermission: null, links: { 'T-014': '/tasks/14' }, ...extra,
});

const chatTurn = (extra: Partial<AssistantTurn> = {}): AiChatTurn => ({
  conversationId: 7,
  title: 'Late tasks',
  participantMessage: { id: 1, role: 'USER', content: 'What is late?', createdAt: '2026-12-01T08:00:00Z' },
  reply: { id: 2, role: 'ASSISTANT', content: 'T-014 is late. Here is the change I would make.', createdAt: '2026-12-01T08:00:01Z' },
  assistant: assistantTurn(extra),
});

function renderChat(conversationId: number | null = null, onConversationChange = vi.fn()) {
  return render(
    <MemoryRouter>
      <DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={conversationId}
        onConversationChange={onConversationChange} focus={{ page: '/today' }} quickActions={[]} />
    </MemoryRouter>,
  );
}

async function ask(text = 'What is late?') {
  await userEvent.type(screen.getByLabelText('Your message'), text);
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
}

describe('The assistant in the chat (V83 Phase 4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(getAiConversation).mockResolvedValue({ id: 7, title: 'Late tasks', messages: [] } as never);
  });

  it('shows what the switch means until it is closed (FR-132-08), and the line while it looks something up', async () => {
    let finish: (turn: AiChatTurn) => void = () => undefined;
    vi.mocked(streamAiMessage).mockImplementation((_t, _c, _m, _l, _f, _onText, onEvent) => {
      onEvent?.('tool', { label: 'Looking up late tasks', group: 'PLAN_READ', status: 'RUNNING', codes: [] });
      return new Promise((resolve) => { finish = resolve; });
    });
    renderChat();
    const meaning = 'On: the Assistant can look things up and propose changes.';
    expect(screen.getByText(meaning)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose what it may do' })).toHaveAttribute('href', '/settings/account#assistant');
    expect(screen.getByPlaceholderText('Ask the assistant…')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText(meaning)).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Work with my plan (MCP)' })).toBeChecked();
    expect(window.localStorage.getItem('vms.assistant.planHintClosed')).toBe('yes');

    await ask();
    expect(await screen.findByText('Looking up late tasks…')).toHaveAttribute('role', 'status');
    finish(chatTurn({ approvals: [] }));
    expect(await screen.findByText('Looked up 1 thing')).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: 'T-014' });
    expect(links[0]).toHaveAttribute('href', '/tasks/14');
  });

  it('shows the change card as soon as it streams, and Approve shows Done with Undo, then the reply carries on', async () => {
    let finish: (turn: AiChatTurn) => void = () => undefined;
    vi.mocked(streamAiMessage).mockImplementation((_t, _c, _m, _l, _f, onText, onEvent) => {
      onText('T-014 is late.');
      onEvent?.('approval', approval);
      return new Promise((resolve) => { finish = resolve; });
    });
    vi.mocked(approveAssistantChange).mockResolvedValue({
      callId: 41, status: 'APPROVED', message: null,
      change: { callId: 41, changeId: 90, text: "Moved T-014 'Call the bank' to 8 Dec 2026" },
      turn: { ...chatTurn(), reply: { id: 4, role: 'ASSISTANT', content: 'Done. Anything else?', createdAt: '2026-12-01T08:01:00Z' }, assistant: null },
    });
    vi.mocked(undoConnectorChange).mockResolvedValue({ changes: 1, items: ['T-014'], batch: null });
    const onConversationChange = vi.fn();
    const { rerender } = renderChat(null, onConversationChange);
    await ask();

    expect(await screen.findByRole('region', { name: 'Move' })).toBeInTheDocument();
    finish(chatTurn());
    await waitFor(() => expect(onConversationChange).toHaveBeenCalledWith(7));
    rerender(
      <MemoryRouter>
        <DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={7}
          onConversationChange={onConversationChange} focus={{ page: '/today' }} quickActions={[]} />
      </MemoryRouter>,
    );

    const card = await screen.findByRole('region', { name: 'Move' });
    expect(within(card).getByText("'Call the bank'", { exact: false })).toBeInTheDocument();
    expect(within(card).getByText('Due date: 1 Dec 2026 → 8 Dec 2026')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Approve' }));

    expect(approveAssistantChange).toHaveBeenCalledWith('token', 7, 41, 'en');
    expect(await screen.findByText("Done: Moved T-014 'Call the bank' to 8 Dec 2026")).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Move' })).not.toBeInTheDocument();
    expect(screen.getByText('Done. Anything else?')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(undoConnectorChange).toHaveBeenCalledWith('token', 90);
    expect(await screen.findByText("Undone: Moved T-014 'Call the bank' to 8 Dec 2026")).toBeInTheDocument();
  });

  it('Not this sends the reason, an expired card does nothing, and a missing permission links to Account', async () => {
    vi.mocked(streamAiMessage).mockResolvedValue(chatTurn({
      approvals: [approval, { ...approval, callId: 42, title: 'Archive', expiresAt: '2020-01-01T00:00:00Z' }],
      needsPermission: 'plan.archive',
    }));
    vi.mocked(declineAssistantChange).mockResolvedValue({ callId: 41, status: 'DECLINED', message: null, change: null, turn: null });
    renderChat(7);
    await ask();

    const expired = await screen.findByRole('region', { name: 'Archive' });
    expect(within(expired).getByText('Not done: this request expired')).toBeInTheDocument();
    expect(within(expired).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account → AI' })).toHaveAttribute('href', '/settings/account#assistant');
    expect(screen.getByText(/Archive and restore/)).toBeInTheDocument();

    const card = screen.getByRole('region', { name: 'Move' });
    await userEvent.click(within(card).getByRole('button', { name: 'Not this' }));
    await userEvent.type(within(card).getByLabelText('Why not? (optional)'), 'Keep the date');
    await userEvent.click(within(card).getByRole('button', { name: 'Not this' }));
    expect(declineAssistantChange).toHaveBeenCalledWith('token', 7, 41, 'Keep the date', 'en');
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Move' })).not.toBeInTheDocument());
  });

  it('a change that cannot be made says why', async () => {
    vi.mocked(streamAiMessage).mockResolvedValue(chatTurn());
    vi.mocked(approveAssistantChange).mockResolvedValue({
      callId: 41, status: 'EXPIRED', message: 'Not done: this request expired', change: null, turn: null,
    });
    renderChat(7);
    await ask();
    await userEvent.click(within(await screen.findByRole('region', { name: 'Move' })).getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('Not done: this request expired')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Move' })).not.toBeInTheDocument();
  });

  it('Stop ends the request and changes nothing', async () => {
    vi.mocked(streamAiMessage).mockImplementation((_t, _c, _m, _l, _f, _onText, _onEvent, signal) => new Promise((_resolve, reject) => {
      signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));
    renderChat(7);
    await ask();
    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }));
    expect(await screen.findByText('Stopped. Nothing was changed.')).toBeInTheDocument();
    expect(screen.getByLabelText('Your message')).toHaveValue('What is late?');
  });

  it('after a thumbs down, offers "It did the wrong thing" on a reply that used tools', async () => {
    vi.mocked(streamAiMessage).mockResolvedValue(chatTurn({ approvals: [] }));
    vi.mocked(rateAiMessage).mockImplementation(async (_t, _id, rating) => ({ ...chatTurn().reply, rating }));
    renderChat(7);
    await ask();
    await userEvent.click(await screen.findByRole('button', { name: 'Not helpful' }));
    await userEvent.click(await screen.findByRole('button', { name: 'It did the wrong thing' }));
    expect(rateAiMessage).toHaveBeenLastCalledWith('token', 2, -1, 'It did the wrong thing');
  });

  it('a preview card shows its table and Apply all', async () => {
    vi.mocked(streamAiMessage).mockResolvedValue(chatTurn({
      approvals: [{
        ...approval, kind: 'PREVIEW', title: 'Apply these changes', itemCode: null, itemTitle: null, fields: [],
        rows: [{ item: 'T-014', title: 'Call the bank', due_date: '2026-12-08' }, { new: 'task', title: 'Book a meeting', under: 'S-003' }],
      }],
    }));
    renderChat(7);
    await ask();
    const card = await screen.findByRole('region', { name: 'Apply these changes' });
    expect(within(card).getByRole('table', { name: 'Changes to approve' })).toBeInTheDocument();
    expect(within(card).getByText('due date: 2026-12-08')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Apply all' })).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
  });

  it('describes a preview row in words', () => {
    expect(describeRow({ note: 'Already there' })).toBe('Already there');
    expect(describeRow({ fields: { target_date: '2027-01-01' }, priority: 'HIGH' })).toBe('target date: 2027-01-01; priority: HIGH');
    expect(describeRow({ fields: { links: { a: 1 } } })).toBe('links: {"a":1}');
  });
});

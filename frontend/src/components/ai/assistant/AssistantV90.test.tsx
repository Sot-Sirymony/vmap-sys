import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiConversation, getAiStatus, streamAiMessage } from '../../../api/aiApi';
import { approvePlanBatch, listPlanBatches, openPlanBatchEvents } from '../../../api/planBatchApi';
import type { PlanBatch } from '../../../types/planBatch';
import type { AiChatTurn, AiConversation, AiMessage, AiStatus } from '../../../types/vision';
import { DreamCoachChat } from '../DreamCoachChat';
import { DreamCoachLauncher } from '../DreamCoachLauncher';
import { putBatch, resetBatches } from './batch/planBatchStore';

vi.mock('../../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
vi.mock('../../../api/aiApi', () => ({
  getAiConversation: vi.fn(), getAiStatus: vi.fn(), rateAiMessage: vi.fn(), streamAiMessage: vi.fn(), deleteAiConversation: vi.fn(), setAiConsent: vi.fn(),
}));
vi.mock('../../../api/planBatchApi', () => ({
  approvePlanBatch: vi.fn(), cancelPlanBatch: vi.fn(), getPlanBatch: vi.fn(), listPlanBatches: vi.fn(), openPlanBatchEvents: vi.fn(),
  retryPlanBatch: vi.fn(), undoPlanBatch: vi.fn(),
}));

const status: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20, assistantTools: true };
const message = (id: number, role: 'USER' | 'ASSISTANT', content: string): AiMessage => ({ id, role, content, createdAt: '2026-12-20T08:00:00Z' });

const planned: PlanBatch = {
  id: 'b9', source: 'ASSISTANT', title: 'Add 2 tasks', parts: [{ action: 'ADD', kind: 'TASK', count: 2 }], state: 'PLANNED',
  createdAt: '2026-12-20T08:00:00Z', expiresAt: new Date(Date.now() + 3600_000).toISOString(), finishedAt: null,
  counts: { total: 2, ready: 2, open: 0, done: 0, skipped: 0, failed: 0, unticked: 0, cancelled: 0 },
  rows: [1, 2].map((row) => ({
    row, parentRow: null, parent: null, action: 'ADD', kind: 'TASK', title: `Task ${row}`, target: null, fields: [], note: null, state: 'READY',
    tries: 0, failureKind: null, message: null, code: null, path: null, canTick: true,
  })),
  conversationId: 9, summaryMessageId: null, canRetry: false, canUndo: false, undone: false, maxTries: 5,
};
const assistant = (batch: PlanBatch) => ({ toolCalls: [], approvals: [], changes: [], stoppedAtLimit: false, needsPermission: null, links: {}, batch });
const partly: PlanBatch = {
  ...planned, state: 'PARTLY_DONE', finishedAt: new Date().toISOString(), summaryMessageId: 33,
  counts: { ...planned.counts, ready: 0, done: 1, failed: 1 },
  rows: [{ ...planned.rows[0], state: 'DONE', canTick: false },
    { ...planned.rows[1], state: 'FAILED', failureKind: 'FIX_INPUT', message: 'The title is too long.', canTick: false }],
};

const chat = () => render(
  <MemoryRouter>
    <DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={9} onConversationChange={vi.fn()} focus={{ page: 'GOALS' }} quickActions={[]} />
  </MemoryRouter>,
);

beforeEach(() => {
  vi.clearAllMocks();
  resetBatches();
  vi.mocked(openPlanBatchEvents).mockImplementation(() => new Promise(() => undefined));
  vi.mocked(listPlanBatches).mockResolvedValue([]);
});

describe('A batch in the chat (V90 Phase 4)', () => {
  it('shows the table as it is planned, one approval runs it, and the end message joins the chat (FR-90-11, FR-90-25)', async () => {
    const first = { id: 9, title: 'Plan', messages: [message(1, 'ASSISTANT', 'Hello')] } as unknown as AiConversation;
    vi.mocked(getAiConversation).mockResolvedValue(first);
    let finish: (turn: AiChatTurn) => void = () => undefined;
    vi.mocked(streamAiMessage).mockImplementation((_token, _id, _message, _language, _focus, _onText, onEvent) => {
      onEvent?.('batch', planned);
      return new Promise((resolve) => { finish = resolve; });
    });
    chat();
    await screen.findByText('Hello');
    await userEvent.type(screen.getByRole('textbox', { name: 'Your message' }), 'Add 2 tasks');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('region', { name: 'Add 2 tasks' })).toBeInTheDocument();
    await act(async () => finish({
      conversationId: 9, title: 'Plan', participantMessage: message(31, 'USER', 'Add 2 tasks'), reply: message(32, 'ASSISTANT', 'Here is the plan.'),
      assistant: assistant(planned),
    } as unknown as AiChatTurn));
    expect(screen.getAllByRole('region', { name: 'Add 2 tasks' })).toHaveLength(1);

    vi.mocked(approvePlanBatch).mockResolvedValue({ ...planned, state: 'QUEUED', counts: { ...planned.counts, ready: 0, open: 2 } });
    await userEvent.click(screen.getByRole('button', { name: 'Approve and run' }));
    expect(await screen.findByRole('progressbar', { name: '0% saved' })).toBeInTheDocument();

    vi.mocked(getAiConversation).mockResolvedValue({
      ...first, messages: [...(first.messages ?? []), message(31, 'USER', 'Add 2 tasks'), message(32, 'ASSISTANT', 'Here is the plan.'),
        message(33, 'ASSISTANT', 'Saved 1 of 2 changes.')],
      assistant: { 32: assistant(partly) },
    } as unknown as AiConversation);
    act(() => putBatch(partly));
    expect(await screen.findByText('Saved 1 of 2 changes.')).toBeInTheDocument();
    expect(getAiConversation).toHaveBeenCalledTimes(2);

    // FR-90-22: the failed rows go to the assistant as a message.
    await userEvent.click(screen.getByRole('button', { name: 'Fix with the assistant' }));
    await waitFor(() => expect(streamAiMessage).toHaveBeenCalledTimes(2));
    expect(vi.mocked(streamAiMessage).mock.calls[1][2]).toContain('New task "Task 2": The title is too long.');
  });
});

describe('The Assistant button while a batch runs (FR-90-27)', () => {
  const at = () => render(<MemoryRouter initialEntries={['/goals']}><DreamCoachLauncher /></MemoryRouter>);

  it('finds a running batch after a reload and says how far it is', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(status);
    vi.mocked(listPlanBatches).mockResolvedValue([
      { ...planned, rows: [], state: 'RUNNING', counts: { ...planned.counts, ready: 0, open: 1, done: 1 } }, { ...partly, id: 'old' }]);
    at();
    expect(await screen.findByRole('button', { name: 'Open the assistant. 50% saved' })).toBeInTheDocument();
    expect(openPlanBatchEvents).toHaveBeenCalledWith('token', 'b9', expect.any(AbortSignal));
    act(() => putBatch({ ...partly }));
    expect(screen.getByRole('button', { name: 'Open the assistant' })).toBeInTheDocument();
  });

  it('asks for no batches while the tools are off', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...status, assistantTools: false });
    at();
    await screen.findByRole('button', { name: 'Open the Dream Coach' });
    expect(listPlanBatches).not.toHaveBeenCalled();
  });
});

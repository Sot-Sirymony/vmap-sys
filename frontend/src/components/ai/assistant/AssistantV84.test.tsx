import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiConversation, streamAiMessage } from '../../../api/aiApi';
import { updateAiSettings } from '../../../api/aiSettingsApi';
import { approveAllAssistantChanges, getAssistantEvalStatus, getAssistantMetrics } from '../../../api/assistantApi';
import { listCohorts } from '../../../api/cohortApi';
import type { AssistantApproval, AssistantMetrics, AssistantTurn } from '../../../types/assistant';
import type { AiSettings, AiStatus } from '../../../types/vision';
import { DreamCoachChat, extrasFrom } from '../DreamCoachChat';
import { AssistantAccuracyCard } from './AssistantAccuracyCard';
import { AssistantMetricsCard, AssistantToolsCard } from './AssistantAdminCards';
import { AssistantExtras, approvableTogether } from './AssistantParts';
import { focusFields, openAssistant, registerAssistantFocus, useAssistantFocus, useAssistantOpenRequests } from './assistantBridge';

vi.mock('../../../api/aiApi', () => ({
  getAiConversation: vi.fn(),
  getAiStatus: vi.fn().mockResolvedValue({}),
  rateAiMessage: vi.fn(),
  streamAiMessage: vi.fn(),
}));
vi.mock('../../../api/assistantApi', () => ({
  approveAssistantChange: vi.fn(),
  declineAssistantChange: vi.fn(),
  approveAllAssistantChanges: vi.fn(),
  getAssistantMetrics: vi.fn(),
  getAssistantEvalStatus: vi.fn(),
}));
vi.mock('../../../api/connectorApi', () => ({ undoConnectorChange: vi.fn() }));
vi.mock('../../../api/aiSettingsApi', () => ({ updateAiSettings: vi.fn() }));
vi.mock('../../../api/cohortApi', () => ({ listCohorts: vi.fn() }));

const status: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 20, assistantTools: true };
const later = new Date(Date.now() + 30 * 60_000).toISOString();

const card = (callId: number, extra: Partial<AssistantApproval> = {}): AssistantApproval => ({
  callId, kind: 'CHANGE', title: 'Update a task', itemCode: 'T-014', itemTitle: 'Call the bank',
  fields: [{ name: 'due date', before: '2026-12-01', after: '2026-12-08' }], rows: [], expiresAt: later, canApproveAll: true, ...extra,
});

const turn = (extra: Partial<AssistantTurn> = {}): AssistantTurn => ({
  toolCalls: [], approvals: [card(1), card(2)], changes: [], stoppedAtLimit: false, needsPermission: null, links: {}, ...extra,
});

function renderExtras(value: AssistantTurn, onApproveAll = vi.fn().mockResolvedValue(undefined)) {
  render(
    <MemoryRouter>
      <AssistantExtras turn={value} onApprove={vi.fn()} onDecline={vi.fn()} onUndo={vi.fn()} onApproveAll={onApproveAll} />
    </MemoryRouter>,
  );
  return onApproveAll;
}

describe('Waiting cards and Approve all (V84 Phase 3)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('offers Approve all for two or three single changes, never for one, an archive or an expired card', () => {
    expect(approvableTogether([card(1), card(2)])).toHaveLength(2);
    expect(approvableTogether([card(1)])).toHaveLength(0);
    expect(approvableTogether([card(1), card(2, { canApproveAll: false })])).toHaveLength(0);
    expect(approvableTogether([card(1), card(2, { expiresAt: '2020-01-01T00:00:00Z' })])).toHaveLength(0);
    expect(approvableTogether([card(1), card(2), card(3), card(4)])).toHaveLength(0);
  });

  it('approves the cards in order with one button', async () => {
    const onApproveAll = renderExtras(turn());
    await userEvent.click(screen.getByRole('button', { name: 'Approve all (2)' }));
    expect(onApproveAll).toHaveBeenCalledWith([expect.objectContaining({ callId: 1 }), expect.objectContaining({ callId: 2 })]);
  });

  it('shows a broken page rule in words and keeps Approve off', () => {
    renderExtras(turn({
      approvals: [card(3, { blocked: true, canApproveAll: false, problems: [{ text: 'Choose a date from today on.', params: {} }] })],
    }));
    expect(screen.getByText('Choose a date from today on.')).toBeInTheDocument();
    expect(screen.getByText('This change breaks a rule of this page. Ask the assistant for another version.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Approve all/ })).not.toBeInTheDocument();
  });

  it('after a reload shows changes made, undone ones and answered cards', () => {
    renderExtras(turn({
      approvals: [],
      changes: [{ callId: 5, changeId: 9, text: 'Update a task T-014', undone: true }],
      answered: [{ callId: 6, status: 'DECLINED', text: 'You chose not to make this change.' }],
      fills: [{ field: 'moved', value: 'Opened the account' }],
    }));
    expect(screen.getByText('Undone: Update a task T-014')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(screen.getByText('You chose not to make this change.')).toBeInTheDocument();
    expect(screen.getByText('Filled in on the form: moved. Nothing is saved until you save.')).toBeInTheDocument();
  });

  it('a reload never fills the form again', () => {
    const extras = extrasFrom({ 12: turn({ fills: [{ field: 'moved', value: 'x' }] }) });
    expect(extras[12].fills).toEqual([]);
    expect(extrasFrom(null)).toEqual({});
  });

  it('the chat shows the cards of an opened conversation and approves them together', async () => {
    vi.mocked(getAiConversation).mockResolvedValue({
      id: 7, title: 'Bank', updatedAt: '2026-12-01T08:00:00Z',
      messages: [
        { id: 1, role: 'USER', content: 'Move it', createdAt: '2026-12-01T08:00:00Z' },
        { id: 2, role: 'ASSISTANT', content: 'Two changes.', createdAt: '2026-12-01T08:00:01Z' },
      ],
      assistant: { 2: turn() },
    });
    const onFill = vi.fn();
    vi.mocked(approveAllAssistantChanges).mockResolvedValue({
      results: [
        { callId: 1, status: 'APPROVED', message: null, change: { callId: 1, changeId: 30, text: 'Update a task T-014' }, turn: null },
        { callId: 2, status: 'APPROVED', message: null, change: { callId: 2, changeId: 31, text: 'Update a task T-014' }, turn: null },
      ],
      turn: {
        conversationId: 7, title: 'Bank',
        participantMessage: { id: 3, role: 'USER', content: 'Approved: ...', createdAt: '2026-12-01T08:01:00Z' },
        reply: { id: 4, role: 'ASSISTANT', content: 'Both done.', createdAt: '2026-12-01T08:01:01Z' },
        assistant: turn({ approvals: [], fills: [{ field: 'title', value: 'Bank call' }] }),
      },
    });
    render(
      <MemoryRouter>
        <DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={7} onConversationChange={vi.fn()}
          focus={{ page: '/today' }} quickActions={[]} onFill={onFill} />
      </MemoryRouter>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Approve all (2)' }));
    expect(approveAllAssistantChanges).toHaveBeenCalledWith('token', 7, [1, 2], 'en');
    expect(await screen.findByText('Both done.')).toBeInTheDocument();
    expect(screen.getAllByText('Done: Update a task T-014')).toHaveLength(2);
    expect(onFill).toHaveBeenCalledWith({ field: 'title', value: 'Bank call' });
  });

  it('passes each field the assistant fills to the page as it streams', async () => {
    vi.mocked(streamAiMessage).mockImplementation(async (_t, _c, _m, _l, _f, _onText, onEvent) => {
      onEvent?.('field', { field: 'solution', value: 'Ask a friend' });
      return {
        conversationId: 8, title: 'Help',
        participantMessage: { id: 1, role: 'USER', content: 'Help', createdAt: '2026-12-01T08:00:00Z' },
        reply: { id: 2, role: 'ASSISTANT', content: 'Filled in.', createdAt: '2026-12-01T08:00:01Z' },
        assistant: turn({ approvals: [] }),
      };
    });
    const onFill = vi.fn();
    render(
      <MemoryRouter>
        <DreamCoachChat token="token" status={status} onStatusChange={vi.fn()} conversationId={null} onConversationChange={vi.fn()}
          focus={{ page: '/obstacles' }} quickActions={[]} onFill={onFill} />
      </MemoryRouter>,
    );
    await userEvent.type(screen.getByLabelText('Your message'), 'Help');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onFill).toHaveBeenCalledWith({ field: 'solution', value: 'Ask a friend' }));
  });
});

describe('One Assistant on every page (V84 Phase 5)', () => {
  it('a page hands its focus and form to the Assistant, and takes them back when it leaves', () => {
    const form = { current: { read: () => ({ title: 'Bank', 'q-1': 'x' }), apply: vi.fn() } };
    const { result } = renderHook(() => ({ focus: useAssistantFocus(), opens: useAssistantOpenRequests() }));
    expect(result.current.focus).toBeNull();
    let unregister = () => undefined as void;
    act(() => {
      unregister = registerAssistantFocus({ page: 'OBSTACLES', itemId: 12, form });
    });
    expect(result.current.focus?.page).toBe('OBSTACLES');
    expect(focusFields(result.current.focus)).toEqual({
      focusPage: 'OBSTACLES', focusItemId: 12, form: { title: 'Bank', 'q-1': 'x' }, formFields: ['title'],
    });
    const before = result.current.opens;
    act(() => openAssistant());
    expect(result.current.opens).toBe(before + 1);
    act(() => unregister());
    expect(result.current.focus).toBeNull();
    expect(focusFields(null)).toEqual({});
    expect(focusFields({ page: 'PLAN', itemId: 4, form: { current: null } })).toEqual({
      focusPage: 'PLAN', focusItemId: 4, form: null, formFields: [],
    });
  });
});

const settings = {
  enabled: true, model: 'claude-opus-5-6', models: [], monthlyBudgetUsd: 50, keySource: 'DATABASE', keyReadable: true,
  dailyMessageLimit: 20, helpLines: '', spendThisMonthUsd: 0, requestsThisMonth: 0, aiReminders: false,
  assistantToolsOn: true, assistantToolGroups: ['PLAN_READ'], assistantToolsAudience: 'EVERYONE', assistantToolsCohorts: [],
} as AiSettings;

describe('Accuracy, warnings and cohorts for admins (V84 Phases 2 and 5)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('warns before the switch, in words, without stopping the admin', async () => {
    vi.mocked(getAssistantEvalStatus).mockResolvedValue({
      run: null, modelInUse: 'claude-opus-5-6', warnings: [{ text: "The assistant's test set has not been run yet.", params: {} }],
    });
    vi.mocked(listCohorts).mockResolvedValue([]);
    render(<AssistantToolsCard settings={settings} token="token" onChanged={vi.fn()} />);
    expect(await screen.findByText("The assistant's test set has not been run yet.")).toBeInTheDocument();
    expect(screen.getByText('You can still turn the tools on.')).toBeInTheDocument();
  });

  it('gives the tools to the cohorts the admin ticks', async () => {
    vi.mocked(getAssistantEvalStatus).mockResolvedValue({ run: null, modelInUse: 'm', warnings: [] });
    vi.mocked(listCohorts).mockResolvedValue([
      { id: 3, name: 'Pilot', joinCode: 'A', archived: false }, { id: 4, name: 'Old', joinCode: 'B', archived: true },
    ] as never);
    vi.mocked(updateAiSettings).mockImplementation(async (_token, body) => ({ ...settings, ...body }) as AiSettings);
    const onChanged = vi.fn();
    const { rerender } = render(<AssistantToolsCard settings={settings} token="token" onChanged={onChanged} />);
    await userEvent.click(screen.getByRole('radio', { name: 'These cohorts' }));
    // With none ticked yet, nothing is saved.
    expect(updateAiSettings).not.toHaveBeenCalled();
    rerender(<AssistantToolsCard settings={{ ...settings, assistantToolsAudience: 'COHORTS' }} token="token" onChanged={onChanged} />);
    expect(await screen.findByText('Tick at least one cohort. Until then, the choice is not saved.')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Old' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Pilot' }));
    expect(updateAiSettings).toHaveBeenCalledWith('token', expect.objectContaining({
      assistantToolsAudience: 'COHORTS', assistantToolsCohorts: [3],
    }));
  });

  it('shows the last test run by check, group and failed case', async () => {
    vi.mocked(getAssistantEvalStatus).mockResolvedValue({
      run: {
        id: 1, model: 'claude-opus-5-6', ranAt: '2026-12-20T10:00:00Z', cases: 50, passed: 45, overall: 0.9,
        groups: { question: 0.94, injection: 1 }, checks: { approval: 1, lookups: 0.88 },
        failed: [{ id: 'AE-07', reason: 'It did not use list_late.' }],
      },
      modelInUse: 'claude-opus-5-6', warnings: [],
    });
    render(<AssistantAccuracyCard token="token" />);
    expect(await screen.findByText(/45 of 50 cases passed \(90%\) with claude-opus-5-6/)).toBeInTheDocument();
    expect(screen.getByText('No change without approval')).toBeInTheDocument();
    expect(screen.getByText('Text in records that gives orders')).toBeInTheDocument();
    expect(screen.getByText('AE-07: It did not use list_late.')).toBeInTheDocument();
  });

  it('says when the test set was never run, or could not be loaded', async () => {
    vi.mocked(getAssistantEvalStatus).mockResolvedValueOnce({ run: null, modelInUse: 'm', warnings: [] });
    const { unmount } = render(<AssistantAccuracyCard token="token" />);
    expect(await screen.findByText(/Not run yet/)).toBeInTheDocument();
    unmount();
    vi.mocked(getAssistantEvalStatus).mockRejectedValueOnce(new Error('Unable to load the test results.'));
    render(<AssistantAccuracyCard token="token" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load the test results.');
  });

  it('shows use by mode and by cohort', async () => {
    const metrics: AssistantMetrics = {
      days: 30, messages: 40, toolMessages: 30, callsByGroup: {}, approved: 10, declined: 2, expired: 1, undone: 1,
      callsPerToolMessage: 2.5, approvalRate: 0.83, undoRate: 0.1, callsByMode: { CHAT: 50, REVIEW: 12 }, reviews: 6,
      byCohort: [{ cohort: 'Pilot', people: 7, toolMessages: 20, approved: 8, approvalRate: 0.8, undoRate: 0.13 }],
    };
    vi.mocked(getAssistantMetrics).mockResolvedValue(metrics);
    render(<AssistantMetricsCard token="token" />);
    expect(await screen.findByRole('rowheader', { name: 'Undo rate' })).toBeInTheDocument();
    expect(screen.getByText('Lookups and changes in a review')).toBeInTheDocument();
    expect(screen.getByText('Weekly reviews with the assistant')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Assistant use by cohort' })).toHaveTextContent('Pilot');
    expect(screen.queryByText('Lookups and changes on a page')).not.toBeInTheDocument();
  });
});

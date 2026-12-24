import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  approvePlanBatch, cancelPlanBatch, getPlanBatch, getPlanBatchMetrics, listPlanBatches, openPlanBatchEvents, retryPlanBatch, undoPlanBatch,
} from '../../../../api/planBatchApi';
import type { PlanBatch, PlanBatchRow } from '../../../../types/planBatch';
import { BatchMetricsCard } from './BatchMetricsCard';
import { PlanBatchCard, SAY_EVERY_MS } from './PlanBatchCard';
import { PlanBatchesCard } from './PlanBatchesCard';
import { treeOf } from './PlanBatchRows';
import { isSettled, POLL_MS, progressOf, putBatch, resetBatches } from './planBatchStore';
import { batchTitle, fixMessage, kindLabel, reasonText, rowKind, rowStateText } from './planBatchText';

vi.mock('../../../../api/planBatchApi', () => ({
  approvePlanBatch: vi.fn(), cancelPlanBatch: vi.fn(), getPlanBatch: vi.fn(), getPlanBatchMetrics: vi.fn(),
  listPlanBatches: vi.fn(), openPlanBatchEvents: vi.fn(), retryPlanBatch: vi.fn(), undoPlanBatch: vi.fn(),
}));

const later = new Date(Date.now() + 24 * 3600_000).toISOString();

const line = (row: number, extra: Partial<PlanBatchRow> = {}): PlanBatchRow => ({
  row, parentRow: null, parent: null, action: 'ADD', kind: 'TASK', title: `Task ${row}`, target: null, fields: [], note: null,
  state: 'READY', tries: 0, failureKind: null, message: null, code: null, path: null, canTick: true, ...extra,
});

const refused = line(4, {
  title: 'Book the visit', state: 'UNTICKED', canTick: false, failureKind: 'FIX_INPUT', message: 'due_date: "soon" is not a date like 2027-05-31.',
});

const rows = [
  line(1, { kind: 'GOAL', title: 'Run 5 km', parent: 'D-001 Be healthy' }),
  line(2, { kind: 'STEP', title: 'Train', parentRow: 1 }),
  line(3, { title: 'Buy shoes', parentRow: 2, fields: [{ name: 'due date', before: null, after: '2027-01-08' }] }),
  refused,
  line(5, { action: 'ARCHIVE', kind: 'TASK', target: 'T-009', title: 'Old task', state: 'UNTICKED', canTick: false, failureKind: 'NOT_ALLOWED', message: 'Not allowed.' }),
  line(6, { action: 'EDIT', target: 'T-010', title: 'Call', fields: [{ name: 'priority', before: 'MEDIUM', after: 'HIGH' }] }),
];

function batch(extra: Partial<PlanBatch> = {}, all: PlanBatchRow[] = rows): PlanBatch {
  const of = (...states: string[]) => all.filter((row) => states.includes(row.state)).length;
  return {
    id: 'b1', source: 'ASSISTANT', title: 'Add 1 goal', parts: [{ action: 'ADD', kind: 'GOAL', count: 1 }, { action: 'ADD', kind: 'STEP', count: 2 },
      { action: 'EDIT', kind: 'TASK', count: 1 }],
    state: 'PLANNED', createdAt: '2026-12-20T08:00:00Z', expiresAt: later, finishedAt: null,
    counts: {
      total: all.length, ready: of('READY'), open: of('WAITING', 'RUNNING', 'RETRYING'), done: of('DONE'), skipped: of('SKIPPED'), failed: of('FAILED'),
      unticked: of('UNTICKED'), cancelled: of('CANCELLED'),
    },
    rows: all, conversationId: null, summaryMessageId: null, canRetry: false, canUndo: false, undone: false, maxTries: 5, ...extra,
  };
}

/** A stream that stays open; send() adds events as the server would. */
function stream() {
  let controller: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (given) => { controller = given; } });
  const encode = (event: string, data: unknown) => new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  return {
    response: { ok: true, body } as unknown as Response,
    send: (event: string, data: unknown) => act(async () => { controller.enqueue(encode(event, data)); await Promise.resolve(); }),
  };
}

const show = (given: PlanBatch, props: Partial<Parameters<typeof PlanBatchCard>[0]> = {}) => render(
  <MemoryRouter><PlanBatchCard token="token" batch={given} {...props} /></MemoryRouter>,
);

beforeEach(() => {
  vi.clearAllMocks();
  resetBatches();
  vi.mocked(openPlanBatchEvents).mockImplementation(() => new Promise(() => undefined));
});
afterEach(() => vi.useRealTimers());

describe('The batch card before approval (FR-90-07 to FR-90-10)', () => {
  it('names the batch, counts its rows and shows old and new values', () => {
    show(batch());
    expect(screen.getByRole('region', { name: 'Add 1 goal and 2 steps; change 1 task' })).toBeInTheDocument();
    expect(screen.getByText('4 of 6 ticked · 2 cannot be saved as they are')).toBeInTheDocument();
    expect(screen.getByText('Change task · Priority: MEDIUM → HIGH')).toBeInTheDocument();
    expect(screen.getByText('New task · Due date: 2027-01-08')).toBeInTheDocument();
    expect(screen.getByText('due date: "soon" is not a date like 2027-05-31.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account → AI' })).toHaveAttribute('href', '/settings/account#assistant');
    expect(screen.queryByRole('checkbox', { name: /Book the visit/ })).not.toBeInTheDocument();
  });

  it('unticks the children with their parent, and a child cannot be ticked alone', async () => {
    vi.mocked(approvePlanBatch).mockResolvedValue(batch({ state: 'QUEUED' }));
    show(batch());
    const step = screen.getByRole('checkbox', { name: /^Train/ });
    await userEvent.click(step);
    const task = screen.getByRole('checkbox', { name: /^Buy shoes/ });
    expect(task).not.toBeChecked();
    expect(task).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Goals in D-001 Be healthy (1)' })).toBePartiallyChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Approve and run' }));
    expect(approvePlanBatch).toHaveBeenCalledWith('token', 'b1', [2, 3], 'en');
    expect(await screen.findByText('Waiting to start')).toBeInTheDocument();
  });

  it('ticks a whole group again, and needs one row to run', async () => {
    show(batch());
    const group = screen.getByRole('checkbox', { name: 'Goals in D-001 Be healthy (1)' });
    await userEvent.click(group);
    await userEvent.click(screen.getByRole('checkbox', { name: /T-010/ }));
    expect(screen.getByRole('button', { name: 'Approve and run' })).toBeDisabled();
    await userEvent.click(group);
    expect(screen.getByRole('checkbox', { name: /^Buy shoes/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Approve and run' })).toBeEnabled();
  });

  it('says no for now, and says why an approval failed', async () => {
    vi.mocked(approvePlanBatch).mockRejectedValue(new Error('This plan expired. Ask again to see it fresh.'));
    vi.mocked(cancelPlanBatch).mockResolvedValue(batch({ state: 'CANCELLED' }, rows.map((row) => ({ ...row, canTick: false }))));
    show(batch());
    await userEvent.click(screen.getByRole('button', { name: 'Approve and run' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This plan expired. Ask again to see it fresh.');
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(await screen.findByText('Not now. Nothing was changed.')).toBeInTheDocument();
  });

  it('offers nothing once it expired', () => {
    show(batch({ expiresAt: '2020-01-01T00:00:00Z' }));
    expect(screen.getByText('This plan expired. Ask again to see it fresh.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the first 30 rows of a long batch, and every refused one', async () => {
    const many = Array.from({ length: 50 }, (_, index) => line(index + 1));
    many[44] = { ...refused, row: 45 };
    show(batch({}, many));
    expect(screen.getAllByRole('listitem')).toHaveLength(31);
    await userEvent.click(screen.getByRole('button', { name: 'Show all 50 rows' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(50);
  });
});

describe('The progress card (FR-90-22 to FR-90-26)', () => {
  const running = (state: PlanBatchRow['state'], extra: Partial<PlanBatchRow> = {}) => batch({ state: 'RUNNING' }, [
    line(1, { state: 'DONE', code: 'T-101', path: '/tasks/101', canTick: false }), line(2, { state, canTick: false, ...extra }),
  ]);

  it('follows the live events to the end, and tells the chat when the end message is there', async () => {
    const live = stream();
    vi.mocked(openPlanBatchEvents).mockResolvedValue(live.response);
    const onSummary = vi.fn();
    show(running('WAITING'), { onSummary });
    expect(screen.getByText('· 1 of 2 done · 1 waiting', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '50% saved' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'T-101' })).toHaveAttribute('href', '/tasks/101');

    await live.send('batch', running('RETRYING', { tries: 2 }));
    expect(await screen.findByText('Retrying (try 2 of 5)')).toBeInTheDocument();

    const done = running('DONE', { code: 'T-102', path: '/tasks/102' });
    await live.send('batch', { ...done, state: 'DONE', conversationId: 9, summaryMessageId: 77, finishedAt: new Date().toISOString(), canUndo: true });
    await live.send('end', '');
    expect(await screen.findByText('All saved')).toBeInTheDocument();
    expect(onSummary).toHaveBeenCalledWith(77);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('All saved. 2 of 2 done');
    expect(openPlanBatchEvents).toHaveBeenCalledTimes(1);
  });

  it('looks every 2 seconds when the live events are not there', async () => {
    vi.useFakeTimers();
    vi.mocked(openPlanBatchEvents).mockRejectedValue(new Error('offline'));
    vi.mocked(getPlanBatch).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(running('RUNNING'))
      .mockResolvedValue({ ...running('DONE'), state: 'DONE' });
    show(running('WAITING'));
    await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS); });
    expect(screen.getByText('Saving…')).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS); });
    expect(screen.getByText('All saved')).toBeInTheDocument();
    const calls = vi.mocked(getPlanBatch).mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS * 3); });
    expect(getPlanBatch).toHaveBeenCalledTimes(calls);
  });

  it('says the progress aloud at most every 10 seconds (NFR-90-06)', async () => {
    vi.useFakeTimers();
    show(running('WAITING'));
    const first = screen.getByRole('status').textContent;
    act(() => putBatch(running('RUNNING')));
    act(() => putBatch({ ...running('DONE'), state: 'RUNNING' }));
    expect(screen.getByRole('status')).toHaveTextContent(first ?? '');
    await act(async () => { await vi.advanceTimersByTimeAsync(SAY_EVERY_MS); });
    expect(screen.getByRole('status')).toHaveTextContent('Saving. 2 of 2 done');
  });

  it('stops following while the tab is hidden, and goes on when it is back', async () => {
    const signals: AbortSignal[] = [];
    vi.mocked(openPlanBatchEvents).mockImplementation((_token, _id, signal) => {
      signals.push(signal as AbortSignal);
      return new Promise(() => undefined);
    });
    show(running('WAITING'));
    expect(signals).toHaveLength(1);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(signals[0].aborted).toBe(true);
    hidden.mockReturnValue(false);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(signals).toHaveLength(2);
    hidden.mockRestore();
  });

  it('stops the rest', async () => {
    vi.mocked(cancelPlanBatch).mockResolvedValue({ ...running('CANCELLED'), state: 'CANCELLED' });
    show(running('WAITING'));
    await userEvent.click(screen.getByRole('button', { name: 'Stop the rest' }));
    expect(await screen.findByText('· 1 of 2 done · 1 stopped', { exact: false })).toBeInTheDocument();
  });

  const partly = batch({ state: 'PARTLY_DONE', canRetry: true, canUndo: true }, [
    line(1, { state: 'DONE', code: 'T-101', canTick: false }),
    line(2, { state: 'FAILED', failureKind: 'TEMPORARY', message: 'Could not save yet.', canTick: false }),
    line(3, { state: 'SKIPPED', failureKind: 'NOT_FOUND', message: 'Skipped: its step was not added.', canTick: false }),
    { ...refused, fields: [{ name: 'due date', before: null, after: 'soon' }] },
  ]);

  it('retries only what failed, and sends the failed rows to the assistant', async () => {
    const onFix = vi.fn();
    vi.mocked(retryPlanBatch).mockResolvedValue({ ...partly, state: 'QUEUED', canRetry: false, canUndo: false });
    show(partly, { onFix });
    expect(screen.getByText('Skipped: its step was not added.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fix with the assistant' }));
    expect(onFix).toHaveBeenCalledWith(expect.stringContaining('- New task "Book the visit" [due date: soon]: due_date: "soon" is not a date'));
    await userEvent.click(screen.getByRole('button', { name: 'Retry failed' }));
    expect(retryPlanBatch).toHaveBeenCalledWith('token', 'b1');
    expect(await screen.findByRole('button', { name: 'Stop the rest' })).toBeInTheDocument();
  });

  it('undoes everything after one more question, and says what it could not undo', async () => {
    vi.mocked(undoPlanBatch).mockResolvedValue({ undone: 1, notUndone: ['T-101 was changed later.'], batch: { ...partly, undone: true, canUndo: false, canRetry: false } });
    show(partly);
    expect(screen.queryByRole('button', { name: 'Fix with the assistant' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo all' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep them' }));
    expect(undoPlanBatch).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Undo all' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, undo them' }));
    expect(await screen.findByText('T-101 was changed later.')).toBeInTheDocument();
    expect(screen.getByText('Undone')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo all' })).not.toBeInTheDocument();
  });

  it('asks the server when the page and the chat disagree', async () => {
    putBatch({ ...partly, state: 'RUNNING' });
    vi.mocked(getPlanBatch).mockResolvedValue({ ...partly, state: 'DONE' });
    show(partly);
    expect(await screen.findByText('All saved')).toBeInTheDocument();
  });
});

describe('My batches (FR-90-28) and the admin counts (FR-90-35)', () => {
  it('lists the batches and opens one with its rows', async () => {
    const listed = batch({ state: 'DONE', source: 'CONNECTOR', canUndo: true, rows: [] }, [line(1, { state: 'DONE', canTick: false })]);
    vi.mocked(listPlanBatches).mockResolvedValue([{ ...listed, rows: [] }]);
    vi.mocked(getPlanBatch).mockResolvedValue({ ...listed, rows: [line(1, { state: 'DONE', code: 'T-101', canTick: false })] });
    render(<MemoryRouter><PlanBatchesCard token="token" /></MemoryRouter>);
    expect(await screen.findByText(/From Claude · All saved · 1 of 1 done/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Open: Add 1 goal/ }));
    expect(await screen.findByText('Task 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo all' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Close: / }));
    expect(screen.queryByText('Task 1')).not.toBeInTheDocument();
  });

  it('says why a batch could not be opened, and hides an empty list', async () => {
    vi.mocked(listPlanBatches).mockResolvedValue([batch({ state: 'DONE' }, [])]);
    vi.mocked(getPlanBatch).mockRejectedValue(new Error('Unable to load this.'));
    const { unmount } = render(<MemoryRouter><PlanBatchesCard token="token" /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: /^Open: / }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load this.');
    unmount();
    vi.mocked(listPlanBatches).mockRejectedValue(new Error('no'));
    const { container } = render(<MemoryRouter><PlanBatchesCard token="token" /></MemoryRouter>);
    await waitFor(() => expect(listPlanBatches).toHaveBeenCalledTimes(2));
    expect(container).toBeEmptyDOMElement();
  });

  it('shows weekly numbers and withholds a small week', async () => {
    vi.mocked(getPlanBatchMetrics).mockResolvedValue({ minimumPeople: 10, weeks: [
      { weekStart: '2026-12-14', withheld: false, batches: 20, items: 200, saved: 198, successRate: 0.99, failures: { TEMPORARY: 2 }, medianSeconds: 3.4 },
      { weekStart: '2026-12-07', withheld: true, batches: null, items: null, saved: null, successRate: null, failures: {}, medianSeconds: null },
    ] });
    render(<BatchMetricsCard token="token" />);
    const week = await screen.findByRole('row', { name: /14 Dec 2026/ });
    expect(within(week).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['20', '200', '99%', '3 s', 'Temporary problem: 2']);
    expect(screen.getByRole('row', { name: /7 Dec 2026/ })).toHaveTextContent('Too few users');
  });

  it('says when there are no numbers', async () => {
    vi.mocked(getPlanBatchMetrics).mockResolvedValueOnce({ minimumPeople: 10, weeks: [] }).mockRejectedValueOnce(new Error('No.'));
    const { unmount } = render(<BatchMetricsCard token="token" />);
    expect(await screen.findByText('No batches yet.')).toBeInTheDocument();
    unmount();
    render(<BatchMetricsCard token="token" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('No.');
  });
});

describe('Words and order', () => {
  it('puts parts, kinds and reasons into words', () => {
    expect(batchTitle({ parts: [] })).toBe('No changes');
    expect(batchTitle({ parts: [{ action: 'ADD', kind: 'AREA', count: 5 }] })).toBe('Add 5 vision areas');
    expect(batchTitle({ parts: [{ action: 'SHIFT', kind: 'STEP', count: 1 }, { action: 'ADD', kind: 'weekly_plan', count: 2 }] }))
      .toBe('Shift the dates of 1 step; add 2 weekly plans');
    expect(kindLabel('')).toBe('Item');
    expect(rowKind(line(1, { action: 'SHIFT', kind: 'GOAL' }))).toBe('Shift dates of goal');
    expect(reasonText('Skipped: its vision area was not added.')).toBe('Skipped: its vision area was not added.');
    expect(rowStateText(line(1, { state: 'UNTICKED' }), 5)).toBe('Left out');
    expect(rowStateText(line(1, { state: 'SKIPPED' }), 5)).toBe('Already in your plan');
    expect(rowStateText(line(1, { state: 'CANCELLED' }), 5)).toBe('Stopped');
    expect(rowStateText(line(1, { state: 'WAITING' }), 5)).toBe('Waiting');
  });

  it('keeps the message to the assistant within what the chat accepts', () => {
    const long = Array.from({ length: 100 }, (_, index) => line(index, { title: 'x'.repeat(150), message: 'No.' }));
    expect(fixMessage(long).length).toBeLessThanOrEqual(4000);
  });

  it('is safe with rows that name each other or a missing parent', () => {
    const tree = treeOf([line(1, { parentRow: 9 }), line(2, { parentRow: 2 })]);
    expect(tree.order.map((row) => row.row)).toEqual([1, 2]);
  });

  it('knows when nothing more will come, and how far a batch is', () => {
    const ended = batch({ state: 'DONE', conversationId: 9, finishedAt: new Date().toISOString() });
    expect(isSettled(ended)).toBe(false);
    expect(isSettled(ended, Date.now() + 61_000)).toBe(true);
    expect(isSettled(batch({ state: 'RUNNING' }))).toBe(false);
    expect(progressOf(batch({}, []))).toEqual({ all: 0, percent: 100 });
  });
});

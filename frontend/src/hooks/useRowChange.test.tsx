import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as recordChangeApi from '../api/recordChangeApi';
import type { RecordChangeResult, RecordKind } from '../api/recordChangeApi';
import { DateCell, RowNoteLine, ValueCell } from '../components/common/RowValue';
import { renderPage } from '../test/render';
import type { BulkRecord } from '../utils/recordChanges';
import { useRowChange, type RowChangeConfig } from './useRowChange';

vi.mock('../api/recordChangeApi');

const PRIORITIES = [{ value: 'LOW', label: 'Low' }, { value: 'HIGH', label: 'High' }];
const STATUSES = [{ value: 'OPEN', label: 'Open' }, { value: 'RESOLVED', label: 'Resolved' }];
const saved = vi.fn<(result: RecordChangeResult) => void>();
const opened = vi.fn();

function record(values: BulkRecord['values'] = { PRIORITY: 'HIGH', DATE: '2027-01-30', STATUS: 'OPEN' }): BulkRecord {
  return { title: 'Call the venue', archived: false, completed: false, values };
}

function Harness({ kind = 'TASK', value = record(), completed = false, wayOut }: Readonly<{
  kind?: RecordKind; value?: BulkRecord; completed?: boolean; wayOut?: RowChangeConfig['wayOut'];
}>) {
  const row = useRowChange({
    token: 'token', kind, recordOf: () => value, statuses: STATUSES, level: { field: 'PRIORITY', options: PRIORITIES },
    onSaved: saved, openRecord: opened, wayOut,
  });
  return (
    <>
      <ValueCell row={row} id={1} field="PRIORITY" label="Priority" title={value.title} value={value.values.PRIORITY ?? ''} options={PRIORITIES}
        locked={completed} badge={(priority) => <span>{priority}</span>} />
      <ValueCell row={row} id={1} field="STATUS" label="Status" title={value.title} value={value.values.STATUS ?? ''} options={STATUSES}
        locked={false} badge={(status) => <span>{status}</span>} />
      <DateCell row={row} id={1} label="Due date" title={value.title} date={value.values.DATE} optional completed={completed}
        archived={false} priority={{ value: value.values.PRIORITY ?? '', options: PRIORITIES }} />
      <RowNoteLine note={row.note(1)} onClose={() => row.dismiss(1)} />
      {row.dialogs}
    </>
  );
}

const answer = (result: Partial<RecordChangeResult> = {}) => [{ kind: 'TASK' as const, id: 1, saved: true, undo: 'entry', ...result }];

async function pickPriority(label = 'Low') {
  await userEvent.click(screen.getByRole('button', { name: /^Priority of Call the venue/ }));
  await userEvent.click(screen.getByRole('menuitem', { name: label }));
}

async function pickDate(choice: string) {
  await userEvent.click(screen.getByRole('button', { name: /^Due date of Call the venue/ }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: choice }));
}

const sentTo = () => vi.mocked(recordChangeApi.applyRecordChanges).mock.calls.at(-1)?.[1][0];

describe('useRowChange (V103 WP3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2027-01-06T10:00:00'));
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(answer());
  });
  afterEach(() => vi.useRealTimers());

  it('saves one field, says Saved for a moment, and undoes it (FR-103-25, FR-103-28)', async () => {
    vi.mocked(recordChangeApi.undoRecordChanges).mockResolvedValue(answer());
    renderPage(<Harness />);
    await pickPriority();
    expect(sentTo()).toEqual({ kind: 'TASK', id: 1, field: 'PRIORITY', from: 'HIGH', to: 'LOW' });
    expect(await screen.findByText('"Call the venue" now has Low priority.')).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(2500));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(recordChangeApi.undoRecordChanges).toHaveBeenCalledWith('token', ['entry']);
    expect(await screen.findByText('Undone: Call the venue')).toBeInTheDocument();
  });

  it('says Saving… when it takes longer than a second', async () => {
    let finish: (value: RecordChangeResult[]) => void = () => undefined;
    vi.mocked(recordChangeApi.applyRecordChanges).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    renderPage(<Harness />);
    await pickPriority();
    expect(screen.queryByText('Saving…')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1100));
    expect(screen.getByText('Saving…')).toBeInTheDocument();
    await act(async () => finish(answer({ undo: null })));
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('does not overwrite a change made elsewhere when undoing, and offers Undo again after a failure', async () => {
    vi.mocked(recordChangeApi.undoRecordChanges).mockRejectedValueOnce(new Error('The server is busy.'))
      .mockResolvedValue(answer({ saved: false, code: 'CHANGED_ELSEWHERE' }));
    renderPage(<Harness />);
    await pickPriority();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('"Call the venue" was changed elsewhere, so nothing was undone.')).toBeInTheDocument();
  });

  it.each([
    ['Today', '2027-01-06'], ['Tomorrow', '2027-01-07'], ['Next Monday', '2027-01-11'], ['A week later', '2027-02-06'], ['No date', null],
  ])('sets the date with %s (FR-103-21)', async (choice, date) => {
    renderPage(<Harness />);
    await pickDate(choice);
    expect(sentTo()).toMatchObject({ field: 'DATE', from: '2027-01-30', to: date });
  });

  it('takes a typed date, and names it in the message', async () => {
    renderPage(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: /^Due date of/ }));
    const window = screen.getByRole('dialog');
    const field = within(window).getByLabelText('Due date', { selector: 'input' });
    await userEvent.clear(field);
    await userEvent.type(field, '2027-03-15');
    await userEvent.click(within(window).getByRole('button', { name: 'Set' }));
    expect(sentTo()).toMatchObject({ to: '2027-03-15' });
    expect(await screen.findByText(/^"Call the venue" is now due /)).toBeInTheDocument();
  });

  it('keeps a refusal under the row with the earliest date as the way on, until closed (FR-103-26)', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges)
      .mockResolvedValueOnce(answer({ saved: false, code: 'DATE_BEFORE_CHILD', suggestion: '2027-02-01' }));
    renderPage(<Harness kind="STEP" />);
    await pickDate('Today');
    expect(await screen.findByRole('alert')).toHaveTextContent('The earliest date is');
    await userEvent.click(screen.getByRole('button', { name: /^Use / }));
    expect(sentTo()).toMatchObject({ to: '2027-02-01' });
  });

  it.each([
    ['NEEDS_TASK', 'link', 'Add task'], ['NEEDS_WHY', 'button', 'Open it'], ['CHANGED_ELSEWHERE', 'button', 'Dismiss'],
  ] as const)('offers the way out of %s', async (code, role, name) => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(answer({ saved: false, code }));
    renderPage(<Harness kind="STEP" />);
    await pickPriority();
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole(role, { name }));
    if (code === 'NEEDS_WHY') expect(opened).toHaveBeenCalledWith(1);
  });

  it('shows a network failure under the row with Try again, then closes it', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockRejectedValueOnce(new Error('The server is busy.'));
    renderPage(<Harness />);
    await pickPriority();
    expect(await screen.findByRole('alert')).toHaveTextContent('The server is busy.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('notes a task that is now after its step\'s date, with a link to the step', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(answer({ warning: { code: 'AFTER_STEP_DATE', stepId: 3, date: '2027-01-02' } }));
    renderPage(<Harness />);
    await pickDate('Tomorrow');
    expect(await screen.findByRole('link', { name: 'Open the step' })).toHaveAttribute('href', '/steps?open=3');
  });

  it('asks for the root cause before resolving an obstacle that has none', async () => {
    renderPage(<Harness kind="OBSTACLE" />);
    await userEvent.click(screen.getByRole('button', { name: /^Status of/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Resolved' }));
    const dialog = screen.getByRole('dialog', { name: 'Root cause' });
    expect(recordChangeApi.applyRecordChanges).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark resolved' }));
    expect(await within(dialog).findByText('Fill in this field.')).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What was the root cause?' }), 'No plan');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark resolved' }));
    expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token', expect.anything(), { rootCause: 'No plan' });
  });

  it('shows a completed record\'s priority and date as text (D-103-4)', () => {
    renderPage(<Harness completed />);
    expect(screen.queryByRole('button', { name: /^Priority of/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Due date of/ })).not.toBeInTheDocument();
  });

  it('opens sheets on a phone, with the priority in the date sheet (FR-103-24)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('599.95px'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined,
      addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false,
    }));
    renderPage(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: /^Due date of/ }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Due date: Call the venue' })).getByRole('button', { name: 'Low' }));
    expect(sentTo()).toMatchObject({ field: 'PRIORITY', to: 'LOW' });
    await screen.findByText('"Call the venue" now has Low priority.');
    await userEvent.click(screen.getByRole('button', { name: /^Priority of/ }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Priority: Call the venue' })).getByRole('button', { name: /^High/ }));
    vi.unstubAllGlobals();
  });
});

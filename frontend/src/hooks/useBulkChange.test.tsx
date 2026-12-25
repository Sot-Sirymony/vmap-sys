import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RecordChangeResult, RecordKind } from '../api/recordChangeApi';
import { expectErrorInDialog, serve } from '../test/dialogErrors';
import { currentLocation, renderPage } from '../test/render';
import type { BulkRecord } from '../utils/recordChanges';
import { useBulkChange } from './useBulkChange';

type Row = BulkRecord & { id: number };

const row = (id: number, over: Partial<Row> = {}): Row => ({
  id, code: `T-${id}`, title: `Task ${id}`, archived: false, completed: false,
  values: { STATUS: 'IN_PROGRESS', PRIORITY: 'MEDIUM', DATE: '2027-01-10' }, ...over,
});

const saved = vi.fn<(result: RecordChangeResult) => void>();
const opened = vi.fn<(id: number) => void>();

/** A list with every row selected, a button that filters the second row away, and the bar's menus. */
function Harness({ rows, kind = 'TASK' }: Readonly<{ rows: Row[]; kind?: RecordKind }>) {
  const [selectedIds, setSelectedIds] = useState(new Set(rows.map((item) => item.id)));
  const [filtered, setFiltered] = useState(false);
  const bulk = useBulkChange({
    token: 'token', kind, recordOf: (id) => rows.find((item) => item.id === id),
    statuses: [{ value: 'IN_PROGRESS', label: 'In Progress' }, { value: 'BLOCKED', label: 'Blocked' }, { value: 'RESOLVED', label: 'Resolved' }],
    level: { field: 'PRIORITY', options: [{ value: 'HIGH', label: 'High' }] },
    date: { optional: true },
    selectedIds, onSelectionChange: setSelectedIds,
    visibleIds: rows.filter((item) => !filtered || item.id !== 2).map((item) => item.id),
    ready: true, onSaved: saved, openRecord: opened,
  });
  return (
    <>
      <p>{`${selectedIds.size} selected`}</p>
      <button type="button" onClick={() => setFiltered(true)}>Filter</button>
      {bulk.menus}
      {bulk.dialogs}
    </>
  );
}

async function choose(menu: string, choice: string) {
  await userEvent.click(screen.getByRole('button', { name: menu }));
  await userEvent.click(await screen.findByRole('menuitem', { name: choice }));
}

const answered = (...results: RecordChangeResult[]) => ({ 'POST record-changes': { results } });
const ok = (id: number, over: Partial<RecordChangeResult> = {}): RecordChangeResult => ({ kind: 'TASK', id, saved: true, undo: `u${id}`, ...over });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('useBulkChange (V103 WP2)', () => {
  it('keeps a refused request in its dialog, with Try again', async () => {
    const server = serve(answered(ok(1)));
    server.refuse('The server is busy.');
    renderPage(<Harness rows={[row(1)]} />);
    await choose('Priority', 'High');
    const dialog = await expectErrorInDialog('The server is busy.');
    server.accept();
    await userEvent.click(dialog.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('1 task set to High.')).toBeInTheDocument();
  });

  it('drops what a filter hides from the selection and says so (FR-103-17)', async () => {
    serve({});
    renderPage(<Harness rows={[row(1), row(2)]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(await screen.findByText('1 left the list and are no longer selected.')).toBeInTheDocument();
    expect(screen.getByText('1 selected')).toBeInTheDocument();
  });

  it('asks once what blocks them, and what changed when they leave Blocked (FR-103-13, FR-103-14)', async () => {
    const server = serve(answered(ok(1), ok(2)));
    renderPage(<Harness rows={[row(1), row(2, { blockerReason: 'Kept' })]} />);
    await choose('Status', 'Blocked');
    const question = await screen.findByRole('dialog', { name: 'What is blocking them?' });
    expect(within(question).getByText('1 already have a reason; those keep it.')).toBeInTheDocument();
    await userEvent.click(within(question).getByRole('button', { name: 'Mark blocked' }));
    expect(server.sent).not.toHaveBeenCalled();
    await userEvent.type(within(question).getByRole('textbox'), 'No money');
    await userEvent.click(within(question).getByRole('button', { name: 'Mark blocked' }));
    await waitFor(() => expect(server.sent).toHaveBeenCalledWith('POST', 'record-changes'));
  });

  it('asks what changed when a blocked task goes on, and it may be left empty', async () => {
    const server = serve(answered(ok(1)));
    renderPage(<Harness rows={[row(1, { values: { STATUS: 'BLOCKED' } })]} />);
    await choose('Status', 'In Progress');
    const question = await screen.findByRole('dialog', { name: 'No longer blocked' });
    await userEvent.click(within(question).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(server.sent).toHaveBeenCalledTimes(1));
  });

  it('asks before 20 or more are changed, and sends nothing on Cancel (FR-103-19)', async () => {
    const server = serve({});
    renderPage(<Harness rows={Array.from({ length: 20 }, (_, index) => row(index + 1))} />);
    await choose('Priority', 'High');
    const question = await screen.findByRole('dialog', { name: 'Change 20 tasks?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
    expect(server.sent).not.toHaveBeenCalled();
  });

  it('moves each date by the chosen amount and names what it left out (FR-103-10)', async () => {
    serve(answered(ok(1)));
    renderPage(<Harness rows={[row(1), row(2, { values: {} }), row(3, { completed: true }), row(4, { archived: true })]} />);
    await choose('Date', 'Move by…');
    const dialog = await screen.findByRole('dialog', { name: 'Move dates' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(await screen.findByText('1 task moved 1 week later. 1 archived left out. 1 completed left out. 1 without a date left out.'))
      .toBeInTheDocument();
  });

  it('names what was not changed, offers its form, and undoes the rest (FR-103-12)', async () => {
    const server = serve({
      'POST record-changes': { results: [
        ok(1, { warning: { code: 'AFTER_STEP_DATE', stepId: 3, date: '2027-01-12' } }),
        { kind: 'TASK', id: 2, saved: false, code: 'NEEDS_FORM' },
      ] },
      'POST record-changes/undo': { results: [{ kind: 'TASK', id: 1, saved: false, code: 'CHANGED_ELSEWHERE', current: 'HIGH' }] },
    });
    renderPage(<Harness rows={[row(1), row(2)]} />);
    await choose('Date', 'Tomorrow');
    const report = await screen.findByRole('dialog', { name: '1 of 2 changed' });
    expect(within(report).getByText(/T-2 Task 2: This needs the form/)).toBeInTheDocument();
    await userEvent.click(within(report).getByRole('link', { name: 'Open' }));
    expect(opened).toHaveBeenCalledWith(2);
    expect(saved).toHaveBeenCalledTimes(2);
    expect(server.sent).toHaveBeenCalledTimes(1);
  });

  it('says which records could not be undone', async () => {
    serve({
      'POST record-changes': { results: [ok(1)] },
      'POST record-changes/undo': { results: [{ kind: 'TASK', id: 1, saved: false, code: 'CHANGED_ELSEWHERE', current: 'HIGH' }] },
    });
    renderPage(<Harness rows={[row(1)]} />);
    await choose('Priority', 'High');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('dialog', { name: '0 of 1 undone' })).toBeInTheDocument();
  });

  it('says when the steps of the completed tasks are done (FR-103-16)', async () => {
    serve(answered(ok(1, { related: [{ kind: 'STEP', id: 3, record: { status: 'COMPLETED' } }] })));
    renderPage(<Harness rows={[row(1)]} />);
    await choose('Status', 'In Progress');
    expect(await screen.findByText('All tasks done in 1 step.')).toBeInTheDocument();
    // Undo stays beside it, and "See them" opens the step.
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'See them' }));
    expect(currentLocation()).toBe('/steps?open=3');
  });

  it('opens the completed steps when the tasks finished several (FR-103-16)', async () => {
    const done = (id: number) => ({ kind: 'STEP' as const, id, record: { status: 'COMPLETED' } });
    serve(answered(ok(1, { related: [done(3)] }), ok(2, { related: [done(4)] })));
    renderPage(<Harness rows={[row(1), row(2)]} />);
    await choose('Status', 'In Progress');
    expect(await screen.findByText('All tasks done in 2 steps.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'See them' }));
    expect(currentLocation()).toBe('/steps?status=COMPLETED');
  });

  it('asks the root cause once before obstacles are resolved', async () => {
    const server = serve({ 'POST record-changes': { results: [ok(1, { kind: 'OBSTACLE' })] } });
    renderPage(<Harness kind="OBSTACLE" rows={[row(1)]} />);
    await choose('Status', 'Resolved');
    const question = await screen.findByRole('dialog', { name: 'What was the root cause?' });
    await userEvent.type(within(question).getByRole('textbox'), 'No plan');
    await userEvent.click(within(question).getByRole('button', { name: 'Resolve' }));
    await waitFor(() => expect(server.sent).toHaveBeenCalledTimes(1));
  });

  it('sets one chosen date for all, or none', async () => {
    const server = serve(answered(ok(1)));
    renderPage(<Harness rows={[row(1)]} />);
    await choose('Date', 'Set a date for all…');
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Set a date for all' })).getByRole('button', { name: 'Set date' }));
    await waitFor(() => expect(server.sent).toHaveBeenCalledTimes(1));
  });
});

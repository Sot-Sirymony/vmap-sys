import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataTable, type DataTableColumn } from './DataTable';
import { RowActionsMenu } from './RowActionsMenu';
import { StatusBoard } from './StatusBoard';
import { ToastProvider } from '../../context/ToastContext';
import { orderWithin, saveMove } from '../../utils/reorder';

/** V116 (WP4): the order of a list and of a column, from the menu and with Alt and an arrow. */
type Row = { id: number; name: string; place: number; parent: number; archived: boolean; status: string };
const START: Row[] = ['One', 'Two', 'Three', 'Four', 'Five'].map((name, index) => ({ id: index + 1, name, place: index, parent: 1, archived: false, status: 'TODO' }));

const saved = vi.fn<(ids: number[]) => void>();
let refused = false;
beforeEach(() => {
  refused = false;
  saved.mockClear();
  localStorage.clear();
});

function useRows(start: Row[]) {
  const [rows, setRows] = useState(start);
  const order = orderWithin(rows, (row) => row.parent, (left, right) => left.place - right.place);
  const onReorder = (moved: number, target: number) => saveMove(order.siblings(moved), moved, target, async (ids) => {
    saved(ids);
    if (refused) return false;
    setRows((current) => current.map((row) => (ids.includes(row.id) ? { ...row, place: ids.indexOf(row.id) } : row)));
    return true;
  });
  return { rows, order, onReorder };
}

const menu = (row: Row, actions: { label: string; onClick: () => void }[]) => (
  <RowActionsMenu onEdit={vi.fn()} onArchive={() => Promise.resolve()} extraActions={actions} label={`Actions for ${row.name}`} />
);

function List({ start = START }: Readonly<{ start?: Row[] }>) {
  const { rows, order, onReorder } = useRows(start);
  const columns: DataTableColumn<Row>[] = [
    { key: 'place', label: 'Order', sortValue: (row) => row.place, render: (row) => row.place + 1 },
    { key: 'name', label: 'Name', sortValue: (row) => row.name, render: (row) => row.name },
    { key: 'actions', label: 'Action', render: (row, tools) => menu(row, tools.moveActions) },
  ];
  return (
    <DataTable rows={rows} columns={columns} emptyMessage="None" defaultSortKey="place" defaultRowsPerPage={3} rowsPerPageOptions={[3, 10]}
      reorder={{ columnKey: 'place', onReorder, canDrag: order.canDrag, canDrop: order.canDrop }} />
  );
}

const names = () => within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row').map((row) => within(row).getAllByRole('cell')[1].textContent);
const rowOf = (name: string) => screen.getByRole('cell', { name }).closest('tr') as HTMLElement;
const openMenu = (name: string) => userEvent.click(screen.getByRole('button', { name: `Actions for ${name}` }));
const items = () => screen.getAllByRole('menuitem').map((item) => item.textContent);
const alt = (element: HTMLElement, key: string) => act(async () => { fireEvent.keyDown(element, { key, altKey: true }); });
const show = (start?: Row[]) => render(<ToastProvider><List start={start} /></ToastProvider>);

describe('a list on a wide screen', () => {
  it('offers Move up and Move down where they lead somewhere (FR-116-16)', async () => {
    show();
    await openMenu('One');
    expect(items()).toEqual(['Move down', 'Edit', 'Archive']);
    await userEvent.keyboard('{Escape}');
    await openMenu('Two');
    expect(items()).toEqual(['Move up', 'Move down', 'Edit', 'Archive']);
  });

  it('says the new place, and Undo brings the whole order back (FR-116-18)', async () => {
    show();
    await openMenu('Two');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }));
    expect(await screen.findByText('Moved up. Now 1 of 5.')).toBeInTheDocument();
    expect(names()).toEqual(['Two', 'One', 'Three']);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(names()).toEqual(['One', 'Two', 'Three']));
    expect(saved).toHaveBeenLastCalledWith([1, 2, 3, 4, 5]);
  });

  it('takes Alt and an arrow on the row, and turns to the page it went to (FR-116-17)', async () => {
    show();
    await alt(rowOf('One'), 'ArrowUp');
    expect(saved).not.toHaveBeenCalled();
    await alt(rowOf('Three'), 'ArrowDown');
    expect(await screen.findByText('Moved down. Now 4 of 5.')).toBeInTheDocument();
    await waitFor(() => expect(names()).toEqual(['Three', 'Five']));
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(names()).toEqual(['One', 'Two', 'Four']);
  });

  it('says nothing of a move that was refused', async () => {
    refused = true;
    show();
    await alt(rowOf('Two'), 'ArrowUp');
    expect(saved).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/^Moved/)).not.toBeInTheDocument();
    expect(names()).toEqual(['One', 'Two', 'Three']);
  });

  it('moves among the records of the same parent only', async () => {
    show(START.map((row) => ({ ...row, parent: row.id === 2 ? 9 : 1, archived: row.id === 3 })));
    await openMenu('Two');
    expect(items()).toEqual(['Edit', 'Archive']);
    await userEvent.keyboard('{Escape}');
    await alt(rowOf('One'), 'ArrowDown');
    expect(saved).toHaveBeenLastCalledWith([4, 1, 5]);
  });

  it('sorted by another column, offers the sorting that makes it possible (FR-116-19)', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await alt(rowOf('One'), 'ArrowDown');
    expect(saved).not.toHaveBeenCalled();
    await openMenu('One');
    expect(items()).toEqual(['Sort by Order to change the order', 'Edit', 'Archive']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sort by Order to change the order' }));
    expect(names()).toEqual(['One', 'Two', 'Three']);
  });
});

function Board({ limited = false }: Readonly<{ limited?: boolean }>) {
  const { rows, onReorder } = useRows(START.map((row) => ({ ...row, status: row.id === 2 ? 'DONE' : 'TODO', archived: row.id === 4 })));
  return (
    <StatusBoard items={[...rows].sort((left, right) => left.place - right.place)} columns={[{ value: 'TODO', label: 'To do' }, { value: 'DONE', label: 'Done' }]}
      statusOf={(row) => row.status} renderCard={(row) => <h3>{row.name}</h3>} entityLabel="tasks" onReorder={onReorder}
      columnLimit={limited ? { column: 'TODO', limit: 9, compare: (left, right) => left.id - right.id, showAll: true, onShowAll: vi.fn() } : undefined}
      cardActions={(row, tools) => menu(row, tools.moveActions)} />
  );
}

describe('a column of the board', () => {
  const card = (name: string) => screen.getByRole('heading', { name }).closest('article') as HTMLElement;

  it('moves a card past the next live one of its column, and says its place there (AC-116-09)', async () => {
    render(<ToastProvider><Board /></ToastProvider>);
    await openMenu('One');
    expect(items()).toEqual(['Move down', 'Edit', 'Archive']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move down' }));
    expect(await screen.findByText('Moved down. Now 2 of 3.')).toBeInTheDocument();
    expect(saved).toHaveBeenLastCalledWith([2, 3, 1, 5]);
    await alt(card('One'), 'ArrowUp');
    expect(await screen.findByText('Moved up. Now 1 of 3.')).toBeInTheDocument();
    await alt(card('One'), 'ArrowUp');
    expect(saved).toHaveBeenCalledTimes(2);
  });

  it('leaves a column with an order of its own alone', async () => {
    render(<ToastProvider><Board limited /></ToastProvider>);
    await openMenu('One');
    expect(items()).toEqual(['Edit', 'Archive']);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    await alt(card('One'), 'ArrowDown');
    expect(saved).not.toHaveBeenCalled();
  });
});

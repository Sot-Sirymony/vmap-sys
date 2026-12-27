import { useState } from 'react';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNavigate } from 'react-router';
import { useToast } from '../../context/ToastContext';
import { useListAddress } from '../../hooks/useListAddress';
import { usePhoneSelect } from '../../hooks/usePhoneSelect';
import { renderPage } from '../../test/render';
import { stubScreen } from '../../test/screenSize';
import { CommandPaletteProvider } from '../layout/command-palette-context';
import { GlobalShortcuts } from '../layout/GlobalShortcuts';
import { DataTable, type DataTableColumn } from './DataTable';
import { ListToolbar } from './ListToolbar';
import { useHiddenColumns } from './useHiddenColumns';

type Row = { id: number; title: string; position: number };
const ROWS: Row[] = [1, 2, 3, 4].map((id) => ({ id, title: `Task ${id}`, position: id }));
const pressed = vi.fn<(what: string) => void>();
const undone = vi.fn<() => void>();

function Keys({ card = false }: Readonly<{ card?: boolean }>) {
  const [selectedIds, setSelectedIds] = useState(new Set<number>());
  const { showToast } = useToast();
  const phoneSelect = usePhoneSelect();
  const navigate = useNavigate();
  const list = useListAddress({});
  const button = (id: number, action: string, name: string) => (
    <button type="button" data-row-action={action} onClick={() => pressed(`${name} ${id}`)}>{`${name} ${id}`}</button>
  );
  const columns: DataTableColumn<Row>[] = [
    { key: 'position', label: 'Order', sortValue: (row) => row.position, render: (row) => row.position },
    { key: 'title', label: 'Task', render: (row) => row.title },
    { key: 'rank', label: 'Rank', render: () => 'A' },
    { key: 'values', label: 'Values', render: (row) => <>{button(row.id, 's', 'Status')}{button(row.id, 'p', 'Priority')}{button(row.id, 'd', 'Date')}</> },
  ];
  const hidden = useHiddenColumns('test', columns);
  return (
    <main>
      <ListToolbar list={list} entityLabel="tasks" filters={[]} select={phoneSelect} view={hidden.chooser} />
      <DataTable rows={ROWS} columns={columns} emptyMessage="None" hiddenColumns={hidden.hidden} defaultSortKey="position"
        reorder={{ columnKey: 'position', onReorder: () => Promise.resolve(false) }}
        mobileCard={card ? (row) => <span>{row.title}</span> : undefined}
        selection={{ selectedIds, onChange: setSelectedIds, rowLabel: (row) => row.title, phone: phoneSelect.on, actions: <button type="button">Set status</button> }} />
      <button type="button" onClick={() => showToast('First', { action: { label: 'Undo', onClick: () => pressed('old undo') } })}>first</button>
      <button type="button" onClick={() => showToast('Second', { action: { label: 'Undo', onClick: undone } })}>second</button>
      <button type="button" onClick={() => void navigate(-1)}>back</button>
    </main>
  );
}

const show = (card = false) => renderPage(<CommandPaletteProvider><Keys card={card} /><GlobalShortcuts /></CommandPaletteProvider>, { route: '/tasks' });
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const tick = (id: number) => screen.getByRole('checkbox', { name: `Select Task ${id}` });
const ticked = () => ROWS.filter((row) => (tick(row.id) as HTMLInputElement).checked).map((row) => row.id);

describe('keys, phone selection and Columns (V103 WP4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('presses the status, priority and date of the focused row with s, p and d (FR-103-29)', () => {
    show();
    press('p');
    expect(pressed).not.toHaveBeenCalled();
    press('j');
    for (const key of ['s', 'p', 'd']) press(key);
    expect(pressed.mock.calls.flat()).toEqual(['Status 1', 'Priority 1', 'Date 1']);
  });

  it('presses the Undo of the newest message with u (FR-103-30)', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: 'first' }));
    await userEvent.click(screen.getByRole('button', { name: 'second' }));
    press('u');
    expect(undone).not.toHaveBeenCalled();
    screen.getAllByRole('row')[1].focus();
    press('u');
    expect(undone).toHaveBeenCalledOnce();
    expect(pressed).not.toHaveBeenCalled();
  });

  it('keeps working after a tick box was pressed, and Shift selects the rows between (FR-103-31)', async () => {
    show();
    const user = userEvent.setup();
    await user.click(tick(1));
    press('j');
    expect(document.activeElement).toBe(screen.getAllByRole('row')[2]);
    press('x');
    expect(ticked()).toEqual([1, 2]);
    await user.click(tick(1));
    await user.click(tick(1));
    await user.keyboard('{Shift>}');
    await user.click(tick(4));
    await user.keyboard('{/Shift}');
    expect(ticked()).toEqual([1, 2, 3, 4]);
    await user.keyboard('{Shift>}');
    await user.click(tick(2));
    await user.keyboard('{/Shift}');
    expect(ticked()).toEqual([1]);
  });

  it('hides a column, keeps it hidden on this device and keeps the title (FR-103-33)', async () => {
    const first = show();
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    expect(screen.queryByRole('menuitemcheckbox', { name: 'Task' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Rank' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('columnheader', { name: 'Rank' })).not.toBeInTheDocument();
    first.unmount();
    show();
    expect(screen.getByRole('columnheader', { name: 'Task' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Rank' })).not.toBeInTheDocument();
  });

  it.each([false, true])('selects on a phone with Select, and Done or Back leaves it (FR-103-32, own card: %s)', async (card) => {
    stubScreen(390);
    show(card);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Columns' })).not.toBeInTheDocument();
    expect(screen.getByText(/drag a card/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Select' }));
    expect(screen.queryByText(/drag a card/)).not.toBeInTheDocument();
    await userEvent.click(tick(2));
    await userEvent.click(tick(3));
    const bar = screen.getByText('2 selected').closest('.bulk-actions-bar--phone') as HTMLElement;
    expect(within(bar).getByRole('button', { name: 'Set status' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByText('2 selected')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Select' }));
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'back' }));
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('opens a link that is already selecting, and Done tidies the address', async () => {
    stubScreen(390);
    renderPage(<Keys />, { route: '/tasks?select=1' });
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('button', { name: 'Select' })).toBeInTheDocument();
  });
});

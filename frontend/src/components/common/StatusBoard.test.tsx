import { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusBoard, type StatusBoardColumn } from './StatusBoard';

type Status = 'NOT_STARTED' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED';
type Card = { id: number; title: string; status: Status; archived: boolean };

const columns: StatusBoardColumn<Status>[] = [
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'COMPLETED', label: 'Completed' },
];

const cards: Card[] = [
  { id: 1, title: 'Search PubMed', status: 'NOT_STARTED', archived: false },
  { id: 2, title: 'Save 15 articles', status: 'IN_PROGRESS', archived: false },
  { id: 3, title: 'Old idea', status: 'NOT_STARTED', archived: true },
];

function renderBoard(onMove?: (card: Card, status: Status) => void, items = cards) {
  render(
    <StatusBoard
      items={items}
      columns={columns}
      statusOf={(card) => card.status}
      renderCard={(card) => <h3>{card.title}</h3>}
      cardClassName={(card) => (card.status === 'BLOCKED' ? 'card--blocked' : '')}
      cardActions={(card) => <button type="button">Edit {card.title}</button>}
      onMove={onMove}
      entityLabel="tasks"
    />,
  );
}

const column = (label: string) => screen.getByRole('heading', { level: 2, name: new RegExp(`^${label}`) }).closest('section') as HTMLElement;

/** Drag-and-drop events need a dataTransfer object, which jsdom does not provide. */
function dataTransfer() {
  const data = new Map<string, string>();
  return { effectAllowed: '', dropEffect: '', setData: (key: string, value: string) => data.set(key, value), getData: (key: string) => data.get(key) ?? '' };
}

describe('StatusBoard (CLAUDE.md page 7: Kanban columns)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows each column with its count and cards, and an empty message', () => {
    renderBoard(vi.fn());
    expect(within(column('Not Started')).getByText('2')).toBeInTheDocument();
    expect(within(column('Not Started')).getByText('Search PubMed')).toBeInTheDocument();
    expect(within(column('In Progress')).getByText('Save 15 articles')).toBeInTheDocument();
    expect(within(column('Blocked')).getByText('Drop tasks here')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Search PubMed' })).toBeInTheDocument();
  });

  it('says "No tasks" in an empty column when cards cannot be moved', () => {
    renderBoard(undefined);
    expect(within(column('Blocked')).getByText('No tasks')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Move to status' })).not.toBeInTheDocument();
  });

  it('moves a card with its status menu and announces the move', async () => {
    const onMove = vi.fn();
    renderBoard(onMove);
    const [firstMenu] = screen.getAllByRole('combobox', { name: 'Move to status' });
    await userEvent.click(firstMenu);
    await userEvent.click(await screen.findByRole('option', { name: 'Blocked' }));
    expect(onMove).toHaveBeenCalledWith(cards[0], 'BLOCKED');
    expect(screen.getByRole('status')).toHaveTextContent('Moved to Blocked.');
  });

  it('moves a card by dragging it to another column', () => {
    const onMove = vi.fn();
    renderBoard(onMove);
    const card = screen.getByText('Search PubMed').closest('article') as HTMLElement;
    expect(card).toHaveAttribute('draggable', 'true');
    const transfer = dataTransfer();
    fireEvent.dragStart(card, { dataTransfer: transfer });
    expect(card).toHaveClass('list-card--dragging');
    fireEvent.dragOver(column('Completed'), { dataTransfer: transfer });
    expect(column('Completed')).toHaveClass('kanban-column--over');
    fireEvent.drop(column('Completed'), { dataTransfer: transfer });
    expect(onMove).toHaveBeenCalledWith(cards[0], 'COMPLETED');
    expect(screen.getByRole('status')).toHaveTextContent('Moved to Completed.');
    expect(column('Completed')).not.toHaveClass('kanban-column--over');
  });

  it('ignores a drop on the same column, and a drag that leaves or ends', () => {
    const onMove = vi.fn();
    renderBoard(onMove);
    const card = screen.getByText('Search PubMed').closest('article') as HTMLElement;
    const transfer = dataTransfer();
    fireEvent.dragStart(card, { dataTransfer: transfer });
    fireEvent.dragOver(column('Blocked'), { dataTransfer: transfer });
    fireEvent.dragLeave(column('Blocked'));
    expect(column('Blocked')).not.toHaveClass('kanban-column--over');
    fireEvent.drop(column('Not Started'), { dataTransfer: transfer });
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.dragStart(card, { dataTransfer: transfer });
    fireEvent.dragEnd(card);
    expect(card).not.toHaveClass('list-card--dragging');
  });

  it('keeps archived cards in place: not draggable, no status menu, shown as archived', () => {
    renderBoard(vi.fn());
    const archived = screen.getByText('Old idea').closest('article') as HTMLElement;
    expect(archived).toHaveAttribute('draggable', 'false');
    expect(archived).toHaveClass('list-card--archived');
    expect(within(archived).queryByRole('combobox', { name: 'Move to status' })).not.toBeInTheDocument();
  });

  it('adds the page’s highlight class, for example for blocked cards', () => {
    renderBoard(vi.fn(), [{ id: 5, title: 'Waiting on mentor', status: 'BLOCKED', archived: false }]);
    expect(screen.getByText('Waiting on mentor').closest('article')).toHaveClass('card--blocked');
  });

  it('shows one column at a time on a phone, picked from status tabs with counts', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:599.95px'), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    renderBoard(vi.fn());
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(screen.getByRole('tablist', { name: 'Show column' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'In Progress 1' }));
    expect(screen.getByRole('tab', { name: 'In Progress 1' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { level: 2, name: /In Progress/ })).toBeInTheDocument();
    expect(screen.getByText('Save 15 articles')).toBeInTheDocument();
  });

  describe('ordering cards', () => {
    const ordered: Card[] = [
      { id: 1, title: 'First', status: 'NOT_STARTED', archived: false },
      { id: 2, title: 'Second', status: 'NOT_STARTED', archived: false },
      { id: 3, title: 'Third', status: 'NOT_STARTED', archived: false },
      { id: 4, title: 'Doing', status: 'IN_PROGRESS', archived: false },
    ];

    function renderOrdered(onMove = vi.fn(), onReorder = vi.fn()) {
      render(
        <StatusBoard
          items={ordered}
          columns={columns}
          statusOf={(card) => card.status}
          renderCard={(card) => <h3>{card.title}</h3>}
          onMove={onMove}
          onReorder={onReorder}
          entityLabel="tasks"
        />,
      );
      return { onMove, onReorder };
    }

    const cardOf = (title: string) => screen.getByText(title).closest('article') as HTMLElement;

    it('drops a card onto another in its column to take its place', () => {
      const { onMove, onReorder } = renderOrdered();
      const transfer = dataTransfer();
      fireEvent.dragStart(cardOf('Third'), { dataTransfer: transfer });
      fireEvent.dragOver(cardOf('First'), { dataTransfer: transfer });
      expect(cardOf('First')).toHaveClass('list-card--drop-target');
      fireEvent.drop(cardOf('First'), { dataTransfer: transfer });
      expect(onReorder).toHaveBeenCalledWith(3, 1);
      expect(onMove).not.toHaveBeenCalled();
      expect(cardOf('First')).not.toHaveClass('list-card--drop-target');
    });

    it('drops a card onto a card in another column: moves it there and into that place', () => {
      const { onMove, onReorder } = renderOrdered();
      const transfer = dataTransfer();
      fireEvent.dragStart(cardOf('Doing'), { dataTransfer: transfer });
      fireEvent.dragOver(cardOf('Second'), { dataTransfer: transfer });
      fireEvent.drop(cardOf('Second'), { dataTransfer: transfer });
      expect(onMove).toHaveBeenCalledWith(ordered[3], 'NOT_STARTED');
      expect(onReorder).toHaveBeenCalledWith(4, 2);
    });

    it('still only changes status when dropped on a column, not a card', () => {
      const { onMove, onReorder } = renderOrdered();
      const transfer = dataTransfer();
      fireEvent.dragStart(cardOf('First'), { dataTransfer: transfer });
      fireEvent.dragOver(column('Blocked'), { dataTransfer: transfer });
      fireEvent.drop(column('Blocked'), { dataTransfer: transfer });
      expect(onMove).toHaveBeenCalledWith(ordered[0], 'BLOCKED');
      expect(onReorder).not.toHaveBeenCalled();
    });

    it('takes no card into a column that canMove closes, even onto a card in it (V95, FR-95-29)', async () => {
      const onMove = vi.fn();
      const onReorder = vi.fn();
      render(
        <StatusBoard items={ordered} columns={columns} statusOf={(card) => card.status} renderCard={(card) => <h3>{card.title}</h3>}
          onMove={onMove} canMove={(card, status) => card.id !== 1 && status !== 'NOT_STARTED'} onReorder={onReorder} entityLabel="tasks" />,
      );
      const transfer = dataTransfer();
      fireEvent.dragStart(cardOf('Doing'), { dataTransfer: transfer });
      fireEvent.drop(cardOf('Second'), { dataTransfer: transfer });
      expect(onMove).not.toHaveBeenCalled();
      expect(onReorder).not.toHaveBeenCalled();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      // A card that may go nowhere has no status menu; the others offer only what is allowed.
      expect(within(cardOf('First')).queryByRole('combobox')).not.toBeInTheDocument();
      await userEvent.click(within(cardOf('Doing')).getByRole('combobox', { name: 'Move to status' }));
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['In Progress', 'Blocked', 'Completed']);
    });

    it('gives each card a drag handle on a phone, which moves it with the arrow keys', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width:599.95px'), media: query, onchange: null,
        addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      }));
      const { onReorder } = renderOrdered();
      expect(cardOf('First')).toHaveAttribute('draggable', 'false');
      within(cardOf('Second')).getByRole('button', { name: /Drag to reorder/ }).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(onReorder).toHaveBeenCalledWith(2, 1);
    });
  });

  describe('folding, edges and the column limit (V88)', () => {
    type Props = Partial<Parameters<typeof StatusBoard<Card, Status>>[0]>;
    const board = (props: Props = {}) => (
      <StatusBoard
        items={cards}
        columns={columns}
        statusOf={(card) => card.status}
        renderCard={(card) => <h3>{card.title}</h3>}
        entityLabel="tasks"
        boardKey="tasks"
        defaultFolded={['COMPLETED']}
        onMove={vi.fn()}
        {...props}
      />
    );
    const stored = () => JSON.parse(localStorage.getItem('vms-board-folded-tasks') ?? 'null');
    const fold = (name: string) => screen.queryByRole('button', { name });

    beforeEach(() => localStorage.clear());

    it('starts with the default columns folded, says so, and keeps the person’s choice', async () => {
      const { unmount } = render(board());
      expect(screen.getByRole('heading', { name: 'Completed, 0 tasks, folded' })).toBeInTheDocument();
      expect(fold('Open Completed column')).toHaveAttribute('aria-expanded', 'false');
      expect(fold('Fold In Progress column')).toHaveAttribute('aria-expanded', 'true');

      await userEvent.click(fold('Open Completed column')!);
      expect(fold('Fold Completed column')).toHaveFocus();
      await userEvent.click(fold('Fold In Progress column')!);
      expect(fold('Open In Progress column')).toHaveFocus();
      expect(screen.queryByText('Save 15 articles')).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'In Progress, 1 task, folded' })).toBeInTheDocument();
      expect(stored()).toEqual(['IN_PROGRESS']);

      unmount();
      render(board());
      expect(fold('Open In Progress column')).toBeInTheDocument();
      expect(fold('Fold Completed column')).toBeInTheDocument();
    });

    it('folds nothing without a board name, and ignores a broken stored value', () => {
      const { unmount } = render(board({ boardKey: undefined }));
      expect(screen.queryByRole('button', { name: /column$/ })).not.toBeInTheDocument();
      unmount();
      localStorage.setItem('vms-board-folded-tasks', '{"a":1}');
      render(board());
      expect(screen.getAllByRole('button', { name: /^Fold/ })).toHaveLength(4);
    });

    it('shows the one column of a filter open, and leaves the stored choice alone', () => {
      render(board({ columns: [columns[3]] }));
      expect(screen.queryByRole('button', { name: /column$/ })).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /^Completed/ })).not.toHaveTextContent('folded');
      expect(stored()).toBeNull();
    });

    it('takes a card dropped on a folded strip', () => {
      const onMove = vi.fn();
      render(board({ onMove }));
      const transfer = dataTransfer();
      fireEvent.dragStart(screen.getByText('Search PubMed').closest('article')!, { dataTransfer: transfer });
      fireEvent.dragOver(column('Completed'), { dataTransfer: transfer });
      expect(column('Completed')).toHaveClass('kanban-column--over', 'kanban-column--folded');
      fireEvent.drop(column('Completed'), { dataTransfer: transfer });
      expect(onMove).toHaveBeenCalledWith(cards[0], 'COMPLETED');
      expect(screen.getByRole('status')).toHaveTextContent('Moved to Completed.');
      expect(column('Completed')).toHaveClass('kanban-column--folded');
    });

    it('does not fold on a phone, and shows every card there', () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width:599.95px'), media: query, onchange: null,
        addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      }));
      const limit = { column: 'NOT_STARTED' as const, limit: 1, compare: (a: Card, b: Card) => b.id - a.id, showAll: false, onShowAll: vi.fn() };
      render(board({ defaultFolded: ['NOT_STARTED'], columnLimit: limit }));
      expect(screen.queryByRole('button', { name: /column$/ })).not.toBeInTheDocument();
      expect(screen.getAllByRole('article').map((card) => card.getAttribute('data-row-id'))).toEqual(['1', '3']);
    });

    it('shows the first cards of a limited column in its own order, then all of them', async () => {
      const done: Card[] = [1, 2, 3, 4].map((id) => ({ id, title: `Done ${id}`, status: 'COMPLETED', archived: false }));
      const doing: Card = { id: 9, title: 'Doing', status: 'IN_PROGRESS', archived: false };
      const onReorder = vi.fn();
      const onMove = vi.fn();
      function Limited() {
        const [showAll, setShowAll] = useState(false);
        return board({
          items: [...done, doing], defaultFolded: [], onMove, onReorder,
          columnLimit: { column: 'COMPLETED', limit: 2, compare: (a, b) => b.id - a.id, showAll, onShowAll: () => setShowAll(true) },
        });
      }
      render(<Limited />);
      const titles = () => within(column('Completed')).getAllByRole('heading', { level: 3 }).map((title) => title.textContent);
      expect(titles()).toEqual(['Done 4', 'Done 3']);
      expect(within(column('Completed')).getByRole('heading', { level: 2 })).toHaveTextContent('Completed4');

      // A drop on a card in it is a drop on the column: it has its own order.
      const transfer = dataTransfer();
      fireEvent.dragStart(screen.getByText('Doing').closest('article')!, { dataTransfer: transfer });
      fireEvent.dragOver(screen.getByText('Done 3').closest('article')!, { dataTransfer: transfer });
      fireEvent.drop(screen.getByText('Done 3').closest('article')!, { dataTransfer: transfer });
      expect(onMove).toHaveBeenCalledWith(doing, 'COMPLETED');
      expect(onReorder).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole('button', { name: 'Show all (4)' }));
      expect(titles()).toEqual(['Done 4', 'Done 3', 'Done 2', 'Done 1']);
      expect(screen.getByText('Done 2').closest('article')).toHaveFocus();
      expect(screen.queryByRole('button', { name: /Show all/ })).not.toBeInTheDocument();
    });

    /** jsdom has no layout: columns 260 px wide with an 8 px gap, in a frame 600 px wide. */
    function layOut() {
      const frame = document.querySelector<HTMLElement>('.kanban')!;
      const sections = [...frame.querySelectorAll<HTMLElement>('[data-column]')];
      const total = sections.length * 268 - 8;
      Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 600 });
      Object.defineProperty(frame, 'scrollWidth', { configurable: true, value: total });
      let position = 0;
      Object.defineProperty(frame, 'scrollLeft', {
        configurable: true,
        get: () => position,
        set: (next: number) => { position = Math.max(0, Math.min(total - 600, next)); fireEvent.scroll(frame); },
      });
      const box = (left: number, width: number) => ({ left, right: left + width, top: 0, bottom: 100, width, height: 100 }) as DOMRect;
      frame.getBoundingClientRect = () => box(0, 600);
      sections.forEach((section, index) => { section.getBoundingClientRect = () => box(index * 268 - position, 260); });
      fireEvent.scroll(frame);
      return frame;
    }

    it('offers a button at an edge that hides columns, one column at a time', async () => {
      render(board({ defaultFolded: [] }));
      expect(screen.queryByRole('button', { name: 'Show more columns' })).not.toBeInTheDocument();
      const frame = layOut();
      expect(frame).toHaveClass('kanban--more-right');
      expect(screen.queryByRole('button', { name: 'Show earlier columns' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Show more columns' }));
      expect(frame.scrollLeft).toBe(2 * 268 + 260 - 600 + 48);
      expect(frame).toHaveClass('kanban--more-left', 'kanban--more-right');
      await userEvent.click(screen.getByRole('button', { name: 'Show more columns' }));
      expect(screen.queryByRole('button', { name: 'Show more columns' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Show earlier columns' })).toHaveFocus();
      await userEvent.click(screen.getByRole('button', { name: 'Show earlier columns' }));
      expect(frame.scrollLeft).toBe(268 - 48);
    });

    it('scrolls to a card moved from its status menu, and highlights it for a moment', async () => {
      const onMove = vi.fn();
      const { rerender } = render(board({ defaultFolded: [], onMove }));
      const frame = layOut();
      await userEvent.click(screen.getAllByRole('combobox', { name: 'Move to status' })[0]);
      await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
      expect(frame.scrollLeft).toBe(0);
      rerender(board({ defaultFolded: [], onMove, items: cards.map((card) => (card.id === 1 ? { ...card, status: 'COMPLETED' } : card)) }));
      expect(frame.scrollLeft).toBe(4 * 268 - 8 - 600);
      const moved = () => screen.getByText('Search PubMed').closest('article');
      expect(moved()).toHaveClass('list-card--moved');
      await waitFor(() => expect(moved()).not.toHaveClass('list-card--moved'), { timeout: 3000 });
    });

    it('scrolls to a folded column a card was moved to, without opening it', async () => {
      const { rerender } = render(board());
      const frame = layOut();
      await userEvent.click(screen.getAllByRole('combobox', { name: 'Move to status' })[0]);
      await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
      rerender(board({ items: cards.map((card) => (card.id === 1 ? { ...card, status: 'COMPLETED' } : card)) }));
      expect(frame.scrollLeft).toBeGreaterThan(0);
      expect(screen.getByRole('heading', { name: 'Completed, 1 task, folded' })).toBeInTheDocument();
    });
  });
});

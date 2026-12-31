import { CSSProperties, DragEvent, ReactNode, useEffect, useRef, useState } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { EmptyState } from './EmptyState';
import { tr } from '../../i18n/translate';
import { usePointerReorder } from './usePointerReorder';
import { useMoveByOne, type OnReorder } from './useMoveByOne';
import { moveKey } from '../../utils/reorder';
import type { RowTools } from './DataTable';
import { BoardEdgeButton, BoardFoldedColumn, BoardFoldButton } from './StatusBoardParts';
import { useBoardEdges, useRevealMovedCard } from './useBoardScroll';
import { Button } from './Button';
import { Lozenge } from './Lozenge';
import { useStoredState } from '../../hooks/useStoredState';
import { statusFamily } from '../../theme';
import { styleTokens } from '../../design/tokens';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { Plus, type LucideIcon } from 'lucide-react';
import type { StatusFamily } from '../../design/tokens';
import { ICON_SIZE } from '../../design/sizes';

export type StatusBoardColumn<S extends string> = { value: S; label: string };

/** V144 (FR-144-05 to FR-144-11): the look of a column's head, and its quick-create button where it has one. */
export type StatusBoardColumnHead = {
  icon: LucideIcon;
  /** The colours of the status chip of this column. */
  family: StatusFamily;
  /** The name of the quick-create button, such as "Create task in Waiting". Left out where the column has none. */
  createLabel?: string;
  onCreate?: () => void;
};

/** V144: the board's own controls of a card, for a card that places them itself. */
export type StatusBoardCardParts = { status: ReactNode; menu: ReactNode };

/** V88 (FR-88-22): one column that shows its first cards only, in its own order. */
export type StatusBoardColumnLimit<T, S extends string> = {
  column: S;
  limit: number;
  /** The column's own order, e.g. most recently completed first. Cards are not reordered by hand in it. */
  compare: (left: T, right: T) => number;
  showAll: boolean;
  onShowAll: () => void;
};

type StatusBoardProps<T extends { id: number; archived: boolean }, S extends string> = {
  items: T[];
  /** Columns to show, in order. */
  columns: StatusBoardColumn<S>[];
  /** Statuses offered by each card's move dropdown; defaults to `columns`. */
  moveOptions?: StatusBoardColumn<S>[];
  statusOf: (item: T) => S;
  /** Card body: title, meta, badges. The board supplies the card shell, drag handling, and the actions row. */
  renderCard: (item: T, parts: StatusBoardCardParts) => ReactNode;
  /** V144: the card places the status menu and ⋮ itself, so the board draws no row for them. */
  cardPlacesActions?: boolean;
  /** V144: gives each column an icon, a tinted count and, where named, a quick-create button. */
  columnHead?: (status: S) => StatusBoardColumnHead;
  /** Extra class for a card, e.g. "list-card--overdue". Archived styling is applied automatically. */
  cardClassName?: (item: T) => string;
  /** Row actions (edit/archive menu), rendered next to the move dropdown. */
  cardActions?: (item: T, tools: RowTools) => ReactNode;
  /** Enables drag-and-drop between columns and the per-card status dropdown. */
  /** V120 (FR-120-11): return the promise of a server call, and the card shows that it is moving. */
  onMove?: (item: T, status: S) => unknown;
  /** V95 (FR-95-29): closes a column to moves, by drag and by dropdown. Defaults to every move allowed. */
  canMove?: (item: T, status: S) => boolean;
  /**
   * Enables ordering: drop a card onto another and it takes that card's
   * place (`items` must already be in that order). Dropped onto a card in
   * another column, the card also moves there. On a phone each card gets a
   * drag handle for this, since native drag needs a mouse.
   */
  onReorder?: OnReorder;
  /** Plural noun for empty columns, e.g. "tasks". */
  entityLabel: string;
  /** Extra class on the board, for a page's own card rules. */
  className?: string;
  /**
   * V88 (FR-88-12 to FR-88-16): lets columns fold, and names the board in the
   * device's storage (`vms-board-folded-{boardKey}`). A folded column is a
   * strip with its name and count that still takes a dropped card.
   */
  boardKey?: string;
  /** Columns folded until the person folds or opens one. */
  defaultFolded?: S[];
  /** Wider than a phone only; the phone board shows every card. */
  columnLimit?: StatusBoardColumnLimit<T, S>;
  /** V116 (FR-116-02): the page's own message says each move, so the board does not say it a second time. */
  movesHaveMessage?: boolean;
};

export function StatusBoard<T extends { id: number; archived: boolean }, S extends string>({
  items,
  columns,
  moveOptions = columns,
  statusOf,
  renderCard,
  cardClassName,
  cardActions,
  onMove,
  canMove = () => true,
  onReorder,
  entityLabel,
  className,
  boardKey,
  defaultFolded = [],
  columnLimit,
  movesHaveMessage = false,
  cardPlacesActions = false,
  columnHead,
}: StatusBoardProps<T, S>) {
  const { settings, resolvedMode } = useThemeSettings();
  const statusShape = styleTokens[settings.interfaceStyle][resolvedMode].statusShape;
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<S | null>(null);
  const [dragOverCard, setDragOverCard] = useState<number | null>(null);
  // FR-26.2: moves are announced for screen readers, whether they came from
  // drag-and-drop or the per-card dropdown.
  const [announcement, setAnnouncement] = useState('');
  // V120 (FR-120-11): cards whose move is not answered yet.
  const [moving, setMoving] = useState<ReadonlySet<number>>(new Set());

  function sendMove(item: T, status: S) {
    const answer = onMove?.(item, status);
    if (!(answer instanceof Promise)) return;
    setMoving((current) => new Set(current).add(item.id));
    const done = () => setMoving((current) => new Set([...current].filter((id) => id !== item.id)));
    answer.then(done, done);
  }
  // FR-28.2: one column at a time on small screens, chosen by a switcher —
  // moves keep working through each card's dropdown (drag needs no pointer
  // estate we don't have).
  const isNarrow = useMediaQuery('(max-width:599.95px)');
  const [chosenColumn, setActiveColumn] = useState<S>(columns[0]?.value);
  // A page filter can take the chosen column away (tapping "blocked" leaves
  // only that column), so fall back to the first one still shown.
  const activeColumn = columns.some((column) => column.value === chosenColumn) ? chosenColumn : columns[0]?.value;

  const boardRef = useRef<HTMLDivElement>(null);
  const [storedFolded, setFolded] = useStoredState<S[]>(boardKey ? `vms-board-folded-${boardKey}` : null, defaultFolded);
  // A filter that leaves one column always shows it open, and never changes the
  // stored choice (FR-88-15). The phone picks its column by tab (FR-88-17).
  const canFold = Boolean(boardKey) && !isNarrow && columns.length > 1;
  const folded = canFold && Array.isArray(storedFolded) ? storedFolded : [];
  const template = columns.map((column) => (folded.includes(column.value) ? 'var(--board-fold)' : 'var(--board-column)')).join(' ');
  const { edges, step } = useBoardEdges(boardRef, !isNarrow, template);
  const { movedId, revealAfterMove } = useRevealMovedCard(boardRef, (id, column) => items.some((item) => item.id === id && statusOf(item) === column));

  // The fold button is drawn again in its other form, so focus follows it.
  const toggled = useRef<S | null>(null);
  useEffect(() => {
    if (toggled.current) {
      boardRef.current?.querySelector<HTMLElement>(`[data-column="${toggled.current}"] [data-fold]`)?.focus();
      toggled.current = null;
    }
  }, [template]);

  function toggleFold(column: S) {
    toggled.current = column;
    setFolded(folded.includes(column) ? folded.filter((value) => value !== column) : [...folded, column]);
  }

  const limitFor = (column: S) => (!isNarrow && columnLimit?.column === column ? columnLimit : undefined);

  // "Show all" goes away once pressed; focus moves to the first card it added.
  const showedAll = useRef(false);
  const allShown = columnLimit?.showAll;
  useEffect(() => {
    if (showedAll.current && allShown && columnLimit) {
      showedAll.current = false;
      boardRef.current?.querySelectorAll<HTMLElement>(`[data-column="${columnLimit.column}"] [data-row-id]`)[columnLimit.limit]?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allShown]);

  function announceMove(status: S) {
    if (movesHaveMessage) return;
    const label = columns.find((column) => column.value === status)?.label ?? status;
    setAnnouncement(tr('Moved to {status}.', { status: label }));
  }

  function handleDragStart(event: DragEvent<HTMLElement>, id: number) {
    setDraggedId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(id));
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverColumn(null);
    setDragOverCard(null);
  }

  // Ordering on a wide screen: hovering a card marks it as the drop spot.
  function handleCardDragOver(event: DragEvent<HTMLElement>, target: T) {
    // In a column with its own order the drop goes to the column (FR-88-25).
    if (!onReorder || limitFor(statusOf(target)) || draggedId === null || draggedId === target.id || target.archived) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverCard !== target.id) {
      setDragOverCard(target.id);
    }
    const column = statusOf(target);
    if (dragOverColumn !== column) {
      setDragOverColumn(column);
    }
  }

  // Dropped onto a card: take its place, and its column if that differs.
  function handleCardDrop(event: DragEvent<HTMLElement>, target: T) {
    if (!onReorder || limitFor(statusOf(target))) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const id = draggedId ?? Number(event.dataTransfer.getData('text/plain'));
    handleDragEnd();
    const item = items.find((candidate) => candidate.id === id);
    if (!item || item.id === target.id || target.archived) {
      return;
    }
    const targetStatus = statusOf(target);
    if (onMove && statusOf(item) !== targetStatus) {
      if (!canMove(item, targetStatus)) {
        return;
      }
      sendMove(item, targetStatus);
      announceMove(targetStatus);
    }
    void onReorder(item.id, target.id);
  }

  function handleColumnDragOver(event: DragEvent<HTMLElement>, column: S) {
    const dragged = items.find((item) => item.id === draggedId);
    if (!onMove || (dragged && !canMove(dragged, column))) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== column) {
      setDragOverColumn(column);
    }
  }

  function handleColumnDrop(event: DragEvent<HTMLElement>, column: S) {
    event.preventDefault();
    const id = draggedId ?? Number(event.dataTransfer.getData('text/plain'));
    setDraggedId(null);
    setDragOverColumn(null);
    setDragOverCard(null);
    const item = items.find((candidate) => candidate.id === id);
    if (!item || statusOf(item) === column || !onMove || !canMove(item, column)) {
      return;
    }
    sendMove(item, column);
    announceMove(column);
  }

  function cardClasses(item: T) {
    const classes = ['list-card'];
    if (draggedId === item.id) {
      classes.push('list-card--dragging');
    }
    if (movedId === item.id) {
      classes.push('list-card--moved');
    }
    if (item.archived) {
      classes.push('list-card--archived');
    } else {
      const extra = cardClassName?.(item);
      if (extra) {
        classes.push(extra);
      }
    }
    return classes.join(' ');
  }

  const shownColumns = isNarrow
    ? columns.filter((column) => column.value === activeColumn)
    : columns;

  // Phone: reorder within the one column on screen, by a handle.
  const shownItems = items.filter((item) => statusOf(item) === activeColumn);
  const pointerReorder = usePointerReorder({
    enabled: Boolean(onReorder) && isNarrow,
    orderedIds: shownItems.filter((item) => !item.archived).map((item) => item.id),
    onReorder: (draggedItemId, targetId) => void onReorder?.(draggedItemId, targetId),
    onStep: (id, delta) => {
      const item = items.find((candidate) => candidate.id === id);
      if (item) moveCard(item, delta);
    },
    canDrag: (id) => !items.find((item) => item.id === id)?.archived,
    canDrop: (_draggedItemId, targetId) => !items.find((item) => item.id === targetId)?.archived,
  });

  // V116 (FR-116-16, FR-116-17): one place up or down among the cards of its column.
  const moveByOne = useMoveByOne(onReorder);
  /** The cards of its column in order, or none where the order is not the person's own. */
  function ownOrder(item: T): number[] {
    if (!onReorder || item.archived || moving.has(item.id) || limitFor(statusOf(item))) return [];
    return items.filter((other) => !other.archived && statusOf(other) === statusOf(item)).map((other) => other.id);
  }

  function moveCard(item: T, delta: 1 | -1) {
    const ids = ownOrder(item);
    const to = ids.indexOf(item.id) + delta;
    if (to < 0 || to >= ids.length) return;
    void moveByOne(item.id, ids[to], delta, { position: to + 1, count: ids.length });
  }

  function toolsFor(item: T): RowTools {
    const ids = ownOrder(item);
    const at = ids.indexOf(item.id);
    return {
      moveActions: [
        ...(at > 0 ? [{ label: tr('Move up'), onClick: () => moveCard(item, -1) }] : []),
        ...(at !== -1 && at < ids.length - 1 ? [{ label: tr('Move down'), onClick: () => moveCard(item, 1) }] : []),
      ],
    };
  }

  /** Where this card may go; a card that may go nowhere has no dropdown. */
  function movesOf(item: T) {
    return moveOptions.filter((option) => option.value === statusOf(item) || canMove(item, option.value));
  }

  function renderCardShell(item: T) {
    const moves = movesOf(item);
    const canChangeStatus = Boolean(onMove) && moves.some((option) => option.value !== statusOf(item));
    const handle = isNarrow ? pointerReorder.handle(item.id) : null;
    const parts: StatusBoardCardParts = {
      status: (
        <>
          {moving.has(item.id) && <CircularProgress size={16} aria-label={tr('Saving...')} />}
          {onMove && canChangeStatus && !item.archived && (
            <FormControl size="small">
              <Select
                SelectDisplayProps={{ 'aria-label': tr('Move to status') }}
                value={statusOf(item)}
                disabled={moving.has(item.id)}
                onChange={(event) => {
                  const next = event.target.value as S;
                  if (!isNarrow) {
                    revealAfterMove(item.id, next);
                  }
                  sendMove(item, next);
                  announceMove(next);
                }}
              >
                {moves.map((option) => (
                  <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </>
      ),
      menu: cardActions?.(item, toolsFor(item)),
    };
    return (
      <article
        className={`${cardClasses(item)}${dragOverCard === item.id ? ' list-card--drop-target' : ''}${handle ? ' list-card--with-handle' : ''}${pointerReorder.cardClassName(item.id, 'board-card')}`}
        key={item.id}
        data-row-id={item.id}
        data-nav-item=""
        data-keep-row={item.id}
        aria-busy={moving.has(item.id) || undefined}
        tabIndex={-1}
        style={pointerReorder.cardStyle(item.id)}
        draggable={!isNarrow && (canChangeStatus || Boolean(onReorder)) && !item.archived && !moving.has(item.id)}
        onKeyDown={(event) => {
          const delta = onReorder ? moveKey(event) : null;
          if (delta === null) return;
          event.preventDefault();
          moveCard(item, delta);
        }}
        onDragStart={(event) => handleDragStart(event, item.id)}
        onDragEnd={handleDragEnd}
        onDragOver={(event) => handleCardDragOver(event, item)}
        onDragLeave={() => setDragOverCard((current) => (current === item.id ? null : current))}
        onDrop={(event) => handleCardDrop(event, item)}
      >
        {handle && <div className="list-card-handle">{handle}</div>}
        {item.archived && <span className="archived-word">{tr('Archived')}</span>}
        {cardPlacesActions ? renderCard(item, parts) : (
          <>
            {renderCard(item, parts)}
            <div className="row-actions">
              {parts.status}
              {parts.menu}
            </div>
          </>
        )}
      </article>
    );
  }

  function renderColumn(column: StatusBoardColumn<S>) {
    const limit = limitFor(column.value);
    const columnItems = items.filter((item) => statusOf(item) === column.value);
    const ordered = limit ? [...columnItems].sort(limit.compare) : columnItems;
    const shown = limit && !limit.showAll ? ordered.slice(0, limit.limit) : ordered;
    const isFolded = folded.includes(column.value);
    const head = columnHead?.(column.value);
    const HeadIcon = head?.icon;
    const heading = (
      <h2 className="text-sm font-semibold flex items-center gap-1.5">
        {HeadIcon && <HeadIcon className="kanban-column-icon" size={ICON_SIZE.control} aria-hidden="true" />}
        {/* BRD 41 §4.1: in Tracker the column head is a bold lozenge,
            because the status is the subject of the column. */}
        {statusShape === 'lozenge' ? <Lozenge label={column.label} family={statusFamily(column.value)} bold mode={resolvedMode} /> : column.label}
        <span className={head ? 'kanban-count' : 'text-muted-foreground font-normal'}>{columnItems.length}</span>
      </h2>
    );
    const create = head?.onCreate && (
      <button type="button" className="kanban-create" aria-label={head.createLabel} title={head.createLabel} onClick={head.onCreate}>
        <Plus size={ICON_SIZE.control} aria-hidden="true" />
      </button>
    );
    const empty = <EmptyState>{tr(onMove ? 'Drop {items} here' : 'No {items}', { items: entityLabel })}</EmptyState>;
    return (
      <section
        className={`kanban-column${isFolded ? ' kanban-column--folded' : ''}${dragOverColumn === column.value ? ' kanban-column--over' : ''}`}
        key={column.value}
        data-column={column.value}
        data-status-family={head?.family}
        data-keep-scope={column.value}
        onDragOver={(event) => handleColumnDragOver(event, column.value)}
        onDragLeave={() => setDragOverColumn((current) => (current === column.value ? null : current))}
        onDrop={(event) => handleColumnDrop(event, column.value)}
      >
        {isFolded ? (
          <BoardFoldedColumn label={column.label} count={columnItems.length} entityLabel={entityLabel} onOpen={() => toggleFold(column.value)} icon={HeadIcon} />
        ) : (
          <>
            {canFold || create ? (
              <div className="kanban-column-head">
                {heading}
                <span className="kanban-column-tools">
                  {create}
                  {canFold && <BoardFoldButton label={column.label} onFold={() => toggleFold(column.value)} />}
                </span>
              </div>
            ) : heading}
            {columnItems.length === 0 ? (
              head?.onCreate ? (
                <button type="button" className="kanban-drop" aria-label={`${tr('Drop {items} here', { items: entityLabel })}. ${head.createLabel}`} onClick={head.onCreate}>
                  <Plus size={ICON_SIZE.nav} aria-hidden="true" />
                  {tr('Drop {items} here', { items: entityLabel })}
                </button>
              ) : empty
            ) : (
              <div className={`stack-list${pointerReorder.dragging ? ' stack-list--dragging' : ''}`} ref={isNarrow ? pointerReorder.listRef : undefined}>
                {shown.map(renderCardShell)}
                {limit && shown.length < ordered.length && (
                  <Button variant="text" className="kanban-show-all" onClick={() => { showedAll.current = true; limit.onShowAll(); }}>
                    {tr('Show all ({count})', { count: ordered.length })}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </section>
    );
  }

  return (
    <div className={`kanban-frame${className ? ` ${className}` : ''}`}>
      {edges.left && <BoardEdgeButton side="left" onStep={step} />}
      <div
        ref={boardRef}
        data-keep-list={`board-${boardKey ?? entityLabel}`}
        className={`kanban${isNarrow ? ' kanban--mobile' : ''}${edges.left ? ' kanban--more-left' : ''}${edges.right ? ' kanban--more-right' : ''}`}
        style={{ '--kanban-cols': shownColumns.length, ...(isNarrow ? {} : { '--kanban-template': template }) } as CSSProperties}
      >
        <span className="sr-only" role="status">{announcement}</span>
        {isNarrow && (
          // One tap per column: a sideways-scrolling row of status tabs, each
          // with its count, instead of a dropdown you have to open first.
          <div className="kanban-tabs" role="tablist" aria-label={tr('Show column')}>
            {columns.map((column) => {
              const active = column.value === activeColumn;
              return (
                <button
                  type="button"
                  role="tab"
                  key={column.value}
                  aria-selected={active}
                  className={`kanban-tab${active ? ' kanban-tab--active' : ''}`}
                  onClick={() => setActiveColumn(column.value)}
                >
                  {column.label}
                  <span className="kanban-tab-count">{items.filter((item) => statusOf(item) === column.value).length}</span>
                </button>
              );
            })}
          </div>
        )}
        {shownColumns.map(renderColumn)}
      </div>
      {edges.right && <BoardEdgeButton side="right" onStep={step} />}
    </div>
  );
}

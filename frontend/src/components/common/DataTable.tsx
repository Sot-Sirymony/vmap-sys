import { Fragment, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useStoredState } from '../../hooks/useStoredState';
import Checkbox from '@mui/material/Checkbox';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';
import { Button } from './Button';
import { KeptRow } from '../vision-map/tree/KeptRow';
import { EmptyState } from './EmptyState';
import { TablePaginationActions } from './TablePaginationActions';
import { tr } from '../../i18n/translate';
import { usePointerReorder } from './usePointerReorder';
import { useMoveByOne, type OnReorder } from './useMoveByOne';
import { moveKey } from '../../utils/reorder';
import { MAX_RECORDS } from '../../api/recordChangeApi';
import './DataTable.css';

export type SortDirection = 'asc' | 'desc';

export type SortValue = string | number | boolean | null | undefined;

/** V86 (FR-86-04), V116 (FR-116-16): what a row's ⋮ menu gets from the list: Move up and Move down, with Undo. */
export type RowTools = {
  moveActions: { label: string; onClick: () => void }[];
  /** V144: what `shared` shows above the table is not repeated in the row. */
  shared?: boolean;
};

export type DataTableColumn<T> = {
  /** Stable key, also used as the sort key. */
  key: string;
  label: ReactNode;
  render: (row: T, tools: RowTools) => ReactNode;
  /** Providing this makes the column sortable. */
  sortValue?: (row: T) => SortValue;
  align?: 'left' | 'center' | 'right';
  className?: string;
  sx?: SxProps<Theme>;
};

export type DataTableSelection<T> = {
  selectedIds: Set<number>;
  onChange: (selectedIds: Set<number>) => void;
  /** Accessible label for a row's checkbox. */
  rowLabel: (row: T) => string;
  /** Extra bulk controls rendered in the selection toolbar. */
  actions?: ReactNode;
  /** V103 (FR-103-32): selecting on a phone, turned on by Select in the list's toolbar. */
  phone?: boolean;
};

/**
 * Opt-in drag-and-drop row reorder. Only active while the table is sorted
 * ascending by `columnKey` (its "natural" position order — a different
 * column sort would make dragging mean something else). It works on every
 * page: `onReorder` gets ids, and pages rebuild the full order from all their
 * records, so a drop onto any visible row is enough. On a wide screen
 * the rows drag natively; on a phone each card gets a drag handle that works
 * with a finger (pointer events), since native HTML5 drag needs a mouse.
 */
export type DataTableReorder = {
  columnKey: string;
  /** Answers false when it was not saved; the page then shows the reason. */
  onReorder: OnReorder;
  /**
   * Whether a row may be dropped onto another, e.g. only tasks of the same
   * step. Rows that can't take the drop fade out while dragging. Defaults to
   * any other row.
   */
  canDrop?: (draggedId: number, targetId: number) => boolean;
  /** Whether a row can be picked up at all (e.g. not archived). Defaults to yes. */
  canDrag?: (rowId: number) => boolean;
};

/**
 * Server-driven paging and sorting. Rows are then rendered as given: the table
 * does not re-sort or re-slice them, because the server already did.
 */
export type DataTableServerPaging = {
  page: number;
  rowsPerPage: number;
  totalRows: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  onSortChange: (key: string, direction: SortDirection) => void;
};

/**
 * V98 (FR-98-07): the sorting and the page kept outside the table, in the page address
 * (`useListAddress`). An unknown sort key falls back to the default sorting.
 */
export type DataTableAddress = {
  sortKey?: string;
  sortDirection: SortDirection;
  /** From 0. */
  page: number;
  onSort: (key: string, direction: SortDirection) => void;
  onPage: (page: number) => void;
};

type DataTableProps<T> = {
  rows: T[];
  columns: DataTableColumn<T>[];
  /** Shown instead of the table when there are no rows. */
  emptyMessage: string;
  /** V48 (FR-48-17): the button that leads on from an empty list. */
  emptyAction?: ReactNode;
  rowClassName?: (row: T) => string;
  /** V103 (FR-103-26): a line under one row, such as why a change was not made. */
  rowNote?: (row: T) => ReactNode;
  /**
   * Optional phone card (below the sm breakpoint). When given, it replaces
   * the generic label/value card, so a page can show a short card with only
   * the fields that matter on a small screen.
   */
  /** V86 (FR-86-04): the card also gets `tools.moveActions`, Move up and Move down for its ⋮ menu. */
  mobileCard?: (row: T, tools: RowTools) => ReactNode;
  defaultSortKey?: string;
  defaultSortDirection?: SortDirection;
  selection?: DataTableSelection<T>;
  /** Omit to page in the browser over `rows`. */
  serverPaging?: DataTableServerPaging;
  rowsPerPageOptions?: number[];
  defaultRowsPerPage?: number;
  /**
   * Changing this jumps back to the first page. Pass whatever narrows the rows
   * (a search term, the active filters) so results are not hidden behind a page
   * number left over from the previous, longer list.
   */
  pageResetKey?: string | number;
  /** Persist the rows-per-page choice under this key (FR-23.3). */
  storageKey?: string;
  /** Keeps the sorting and the page in the page address. `pageResetKey` is then not needed. */
  address?: DataTableAddress;
  reorder?: DataTableReorder;
  /** V103 (FR-103-33): columns the person has hidden; the title and the actions always show. */
  hiddenColumns?: string[];
  /**
   * V144 (FR-144-22): when every row on the page has the same key, `render` shows once above the table and the rows are
   * told so (`tools.shared`). Not on a phone, where each card stands on its own.
   */
  shared?: { keyOf: (row: T) => string; render: (row: T) => ReactNode };
  /**
   * V158 (FR-158-04): everything a row shows and everything its handlers read, besides the row itself. With it, a row
   * is drawn again only when one of these changed, so a search redraws no row that stays as it was. A handler that
   * reads the page address must come from `useLatestCallbacks`, because a kept row keeps its handlers.
   */
  rowStamp?: (row: T) => readonly unknown[];
};

function compare(left: SortValue, right: SortValue, direction: 1 | -1) {
  const leftEmpty = left === null || left === undefined || left === '';
  const rightEmpty = right === null || right === undefined || right === '';
  if (leftEmpty || rightEmpty) {
    // Empty values always sort last, in both directions, so they are not
    // flipped by the direction like the other values below.
    return leftEmpty && rightEmpty ? 0 : leftEmpty ? 1 : -1;
  }
  return compareValues(left, right) * direction;
}

function compareValues(left: SortValue, right: SortValue) {
  if (typeof left === 'number' && typeof right === 'number') {
    return left - right;
  }
  if (typeof left === 'boolean' && typeof right === 'boolean') {
    return Number(left) - Number(right);
  }
  return String(left).localeCompare(String(right), undefined, { sensitivity: 'base', numeric: true });
}

/**
 * The shared table for every list page: sortable headers, optional checkbox
 * selection with a bulk-action toolbar, and pagination with first/last page
 * actions. Columns describe how to read and render each cell, so pages stay
 * declarative instead of hand-rolling markup per entity.
 */
export function DataTable<T extends { id: number }>({
  rows,
  columns,
  emptyMessage,
  emptyAction,
  rowClassName,
  rowNote,
  mobileCard,
  defaultSortKey,
  defaultSortDirection = 'asc',
  selection,
  serverPaging,
  rowsPerPageOptions = [5, 10, 25, 50],
  defaultRowsPerPage = 10,
  pageResetKey,
  storageKey,
  address,
  reorder,
  hiddenColumns,
  shared,
  rowStamp,
}: DataTableProps<T>) {
  const [ownSort, setOwnSort] = useState({ key: defaultSortKey, direction: defaultSortDirection });
  const [ownPage, setOwnPage] = useState(0);
  const addressSorts = address !== undefined && columns.some((column) => column.key === address.sortKey && column.sortValue);
  const { key: sortKey, direction: sortDirection } = addressSorts
    ? { key: address.sortKey, direction: address.sortDirection }
    : ownSort;
  const page = address ? address.page : ownPage;
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  // FR-23.3: with a storageKey, the rows-per-page choice survives reloads.
  const [rowsPerPage, setRowsPerPage] = useStoredState(storageKey ? `vms-rows-${storageKey}` : null, defaultRowsPerPage);

  useEffect(() => {
    setOwnPage(0);
  }, [pageResetKey]);

  const sortedRows = useMemo(() => {
    const column = columns.find((item) => item.key === sortKey);
    if (serverPaging || !column?.sortValue) {
      return rows;
    }
    const sortValue = column.sortValue;
    const direction = sortDirection === 'asc' ? 1 : -1;
    return [...rows].sort((left, right) => compare(sortValue(left), sortValue(right), direction));
  }, [rows, columns, sortKey, sortDirection, serverPaging]);

  const currentPage = serverPaging ? serverPaging.page : page;
  const currentRowsPerPage = serverPaging ? serverPaging.rowsPerPage : rowsPerPage;
  const totalRows = serverPaging ? serverPaging.totalRows : sortedRows.length;
  // Rows can shrink under a stale page (a filter change, an archive); fall back
  // to the last page that still holds rows instead of rendering an empty table.
  const safePage = serverPaging
    ? currentPage
    : Math.min(currentPage, Math.max(0, Math.ceil(totalRows / currentRowsPerPage) - 1));
  const visibleRows = serverPaging
    ? sortedRows
    : sortedRows.slice(safePage * currentRowsPerPage, safePage * currentRowsPerPage + currentRowsPerPage);

  // See DataTableReorder: only while sorted ascending by its column and not
  // server-paged. Paging is fine — a drop names rows by id.
  const reorderActive = Boolean(
    reorder && !selection?.phone && !serverPaging && sortKey === reorder.columnKey && sortDirection === 'asc',
  );

  function rowDragProps(rowId: number) {
    if (!reorderActive || !reorder || !canPickUp(rowId)) {
      return {};
    }
    return {
      draggable: true,
      onDragStart: () => setDraggedId(rowId),
      onDragOver: (event: DragEvent) => {
        if (draggedId === null || !canDropOn(draggedId, rowId)) {
          return;
        }
        event.preventDefault();
        setDragOverId(rowId);
      },
      onDragLeave: () => setDragOverId((current) => (current === rowId ? null : current)),
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        const sourceId = draggedId;
        setDraggedId(null);
        setDragOverId(null);
        if (sourceId !== null && sourceId !== rowId) {
          void reorder.onReorder(sourceId, rowId);
        }
      },
      onDragEnd: () => {
        setDraggedId(null);
        setDragOverId(null);
      },
    };
  }

  function canDropOn(sourceId: number, targetId: number): boolean {
    return sourceId !== targetId && (reorder?.canDrop?.(sourceId, targetId) ?? true);
  }

  function canPickUp(rowId: number): boolean {
    return reorder?.canDrag?.(rowId) ?? true;
  }

  // Phone cards: drag by a handle with a finger (see usePointerReorder).
  const pointerReorder = usePointerReorder({
    enabled: reorderActive,
    orderedIds: visibleRows.map((row) => row.id),
    onReorder: (draggedId, targetId) => void reorder?.onReorder(draggedId, targetId),
    onStep: (rowId, delta) => moveRow(rowId, delta),
    canDrop: reorder?.canDrop,
    canDrag: reorder?.canDrag,
  });

  const goToPage = address ? address.onPage : setOwnPage;

  // V116 (FR-116-18): the row that is moving, so that the table turns to its page and the focus stays on it.
  const followed = useRef<number | null>(null);
  const followTimer = useRef<number | undefined>(undefined);
  function follow(rowId: number | null) {
    window.clearTimeout(followTimer.current);
    followed.current = rowId;
  }
  useEffect(() => () => window.clearTimeout(followTimer.current), []);
  useEffect(() => {
    if (followed.current === null || serverPaging) return;
    const at = sortedRows.findIndex((row) => row.id === followed.current);
    const pageOfRow = Math.floor(at / currentRowsPerPage);
    if (at !== -1 && pageOfRow !== safePage) goToPage(pageOfRow);
  });
  /** Long enough for the new order to show; after that the person turns the pages. */
  function stopFollowing() {
    window.clearTimeout(followTimer.current);
    followTimer.current = window.setTimeout(() => follow(null), 1000);
  }

  const moveByOne = useMoveByOne(reorder && (async (rowId, targetId) => {
    const send = async <R,>(action: () => Promise<R>) => {
      follow(rowId);
      try {
        return await action();
      } finally {
        stopFollowing();
      }
    };
    const done = await send(() => reorder.onReorder(rowId, targetId));
    return done && { ...done, undo: () => send(done.undo) };
  }));

  /** The next row, on this page or another, whose place this one may take. */
  function neighbourOf(rowId: number, delta: 1 | -1): number | undefined {
    const from = sortedRows.findIndex((row) => row.id === rowId);
    if (from === -1) return undefined;
    for (let at = from + delta; at >= 0 && at < sortedRows.length; at += delta) {
      if (canDropOn(rowId, sortedRows[at].id)) return sortedRows[at].id;
    }
    return undefined;
  }

  function moveRow(rowId: number, delta: 1 | -1) {
    const neighbour = reorderActive && canPickUp(rowId) ? neighbourOf(rowId, delta) : undefined;
    if (neighbour !== undefined) void moveByOne(rowId, neighbour, delta);
  }

  // V86 (FR-86-04), V116 (FR-116-16, FR-116-19): Move up and Move down for a row's ⋮, on every screen.
  function toolsFor(rowId: number): RowTools {
    if (!reorder || selection?.phone || serverPaging || !canPickUp(rowId)) return { moveActions: [] };
    if (!reorderActive) {
      if (!rows.some((row) => canDropOn(rowId, row.id))) return { moveActions: [] };
      return {
        moveActions: [{
          label: tr('Sort by {column} to change the order', { column: reorderColumnName(tr('Order')) }),
          onClick: () => {
            follow(rowId);
            sortBy(reorder.columnKey, 'asc');
            stopFollowing();
          },
        }],
      };
    }
    return {
      moveActions: [
        ...(neighbourOf(rowId, -1) === undefined ? [] : [{ label: tr('Move up'), onClick: () => moveRow(rowId, -1) }]),
        ...(neighbourOf(rowId, 1) === undefined ? [] : [{ label: tr('Move down'), onClick: () => moveRow(rowId, 1) }]),
      ],
    };
  }

  /** Draws a row's content, or keeps the one already drawn when nothing it shows has changed. */
  function kept(row: T, tools: RowTools, draw: () => ReactNode): ReactNode {
    if (!rowStamp) return draw();
    // Move up and Move down act on the row's neighbours, which a search or a filter changes.
    const movable = tools.moveActions.length > 0;
    return (
      <KeptRow shown={[
        row, tools.shared, reorderActive,
        tools.moveActions.map((action) => action.label).join('|'),
        movable ? neighbourOf(row.id, -1) : undefined, movable ? neighbourOf(row.id, 1) : undefined,
        shownColumns.map((column) => column.key).join('|'),
        ...rowStamp(row),
      ]}>
        {draw}
      </KeptRow>
    );
  }

  /** FR-116-17. */
  function handleRowKeyDown(event: KeyboardEvent, rowId: number) {
    const delta = reorderActive ? moveKey(event) : null;
    if (delta === null) return;
    event.preventDefault();
    moveRow(rowId, delta);
  }

  function reorderColumnName(fallback: string): string {
    const label = columns.find((column) => column.key === reorder?.columnKey)?.label;
    return typeof label === 'string' ? label : fallback;
  }

  function rowDragClassName(rowId: number): string {
    if (!reorderActive) {
      return '';
    }
    return `row--reorderable${draggedId === rowId ? ' row--dragging' : ''}${dragOverId === rowId ? ' row--drag-over' : ''}`;
  }

  // Reorder is off while sorted by another column or direction, which would
  // otherwise look like "dragging just doesn't work" — say how to turn it on.
  function reorderStatusMessage(): string | null {
    if (!reorder) {
      return null;
    }
    if (reorderActive) {
      return tr('Drag a row to move it to a new position.');
    }
    if (sortKey !== reorder.columnKey || sortDirection !== 'asc') {
      return tr('Sort by "{column}" ascending (click its header) to drag rows into a new order.', { column: reorderColumnName(tr('its position column')) });
    }
    return null;
  }

  function handleSort(key: string) {
    sortBy(key, sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc');
  }

  function sortBy(key: string, nextDirection: SortDirection) {
    if (address) {
      address.onSort(key, nextDirection);
    } else {
      setOwnSort({ key, direction: nextDirection });
      setOwnPage(0);
    }
    serverPaging?.onSortChange(key, nextDirection);
  }

  function handlePageChange(nextPage: number) {
    follow(null);
    if (serverPaging) {
      serverPaging.onPageChange(nextPage);
    } else {
      goToPage(nextPage);
    }
  }

  function handleRowsPerPageChange(nextRowsPerPage: number) {
    if (serverPaging) {
      serverPaging.onRowsPerPageChange(nextRowsPerPage);
    } else {
      setRowsPerPage(nextRowsPerPage);
      goToPage(0);
    }
  }

  const selectedCount = selection ? visibleRows.filter((row) => selection.selectedIds.has(row.id)).length : 0;
  const allVisibleSelected = selectedCount > 0 && selectedCount === visibleRows.length;

  // V103 (FR-103-31): Shift and a press on a second tick box do the same to the rows between.
  const lastToggled = useRef<number | null>(null);
  function toggleRow(id: number, range = false) {
    if (!selection) {
      return;
    }
    const ids = visibleRows.map((row) => row.id);
    const from = range && lastToggled.current !== null ? ids.indexOf(lastToggled.current) : -1;
    const to = ids.indexOf(id);
    const changed = from === -1 ? [id] : ids.slice(Math.min(from, to), Math.max(from, to) + 1);
    const select = !selection.selectedIds.has(id);
    const next = new Set(selection.selectedIds);
    for (const each of changed) {
      if (select) {
        next.add(each);
      } else {
        next.delete(each);
      }
    }
    lastToggled.current = id;
    selection.onChange(next);
  }

  function toggleAllVisible() {
    if (!selection) {
      return;
    }
    const next = new Set(selection.selectedIds);
    for (const row of visibleRows) {
      if (allVisibleSelected) {
        next.delete(row.id);
      } else {
        next.add(row.id);
      }
    }
    selection.onChange(next);
  }

  // V105 (FR-105-02): an archived row says so in words, beside its title.
  const titleColumn = columns.find((column) => column.key === 'title' || column.key === 'name') ?? columns[0];
  const shownColumns = columns.filter((column) => column === titleColumn || column.key === 'actions' || !hiddenColumns?.includes(column.key));
  function cell(column: DataTableColumn<T>, row: T, tools: RowTools): ReactNode {
    const content = column.render(row, tools);
    const classes = rowClassName?.(row).split(' ') ?? [];
    // A row whose status already reads "Archived" (or that says so itself) does not say it twice.
    const saysSo = classes.includes('says-archived') || (row as { status?: string }).status === 'ARCHIVED';
    if (column !== titleColumn || !classes.includes('row-archived') || saysSo) return content;
    return <>{content}<span className="archived-word">{tr('Archived')}</span></>;
  }

  // FR-28.1: below the sm breakpoint the table becomes a card list — same
  // columns, stacked as label/value pairs, with the title column as the card
  // header and row actions in the header corner. Selection is turned on by Select (V103).
  const isNarrow = useMediaQuery('(max-width:599.95px)');
  const selecting = Boolean(selection?.phone);

  // V103 (FR-103-32): Done, or Back, leaves the selection behind.
  const wasSelecting = useRef(selecting);
  useEffect(() => {
    if (wasSelecting.current && !selecting && selection?.selectedIds.size) selection.onChange(new Set());
    wasSelecting.current = selecting;
  }, [selecting, selection]);

  if (rows.length === 0) {
    return <EmptyState action={emptyAction}>{emptyMessage}</EmptyState>;
  }

  const totalSelected = selection?.selectedIds.size ?? 0;

  function selectionBar(className: string, offer?: ReactNode) {
    if (!selection || totalSelected === 0) return null;
    return (
      <Toolbar
        className={className}
        data-keep-bar=""
        sx={{ gap: 1.5, flexWrap: 'wrap', borderRadius: 'var(--style-radius-control)', mb: 1.5, minHeight: 56 }}
      >
        <Typography className="bulk-count" variant="subtitle2" component="span">
          {tr('{count} selected', { count: totalSelected })}
        </Typography>
        {offer}
        {selection.actions}
        <Button type="button" variant="secondary" onClick={() => selection.onChange(new Set())}>
          {tr('Clear selection')}
        </Button>
      </Toolbar>
    );
  }

  if (isNarrow) {
    const headerColumn = titleColumn;
    const actionsColumn = columns.find((column) => column.key === 'actions');
    const detailColumns = shownColumns.filter((column) => column !== headerColumn && column !== actionsColumn);
    return (
      <>
        <div className={`table-cards${pointerReorder.dragging ? ' table-cards--dragging' : ''}`} ref={pointerReorder.listRef} data-keep-list={storageKey ?? 'table'}>
          {visibleRows.map((row) => {
            const handle = pointerReorder.handle(row.id);
            const style = pointerReorder.cardStyle(row.id);
            const tools = toolsFor(row.id);
            const body = kept(row, tools, () => (mobileCard ? mobileCard(row, tools) : (
              <>
                <div className="table-card-header">
                  <div className="table-card-title">{cell(headerColumn, row, tools)}</div>
                  {actionsColumn && <div>{actionsColumn.render(row, tools)}</div>}
                </div>
                <div className="table-card-details">
                  {detailColumns.map((column) => (
                    <div className="table-card-field" key={column.key}>
                      <span className="table-card-label">{column.label}</span>
                      <span>{column.render(row, tools)}</span>
                    </div>
                  ))}
                </div>
              </>
            )));
            return (
              <article
                className={`table-card${mobileCard ? ' table-card--custom' : ''}${handle ? ' table-card--reorderable' : ''}${selecting ? ' table-card--selecting' : ''}${pointerReorder.cardClassName(row.id, 'table-card')} ${rowClassName?.(row) ?? ''}`}
                key={row.id}
                data-row-id={row.id}
                data-keep-row={row.id}
                tabIndex={-1}
                style={style}
                onKeyDown={(event) => handleRowKeyDown(event, row.id)}
              >
                {handle}
                {selecting && selection && (
                  <Checkbox
                    className="table-card-tick"
                    checked={selection.selectedIds.has(row.id)}
                    onChange={() => toggleRow(row.id)}
                    slotProps={{ input: { 'aria-label': tr('Select {name}', { name: selection.rowLabel(row) }) } }}
                  />
                )}
                {handle || selecting ? <div className="table-card-body">{body}</div> : body}
                {rowNote?.(row)}
              </article>
            );
          })}
        </div>
        {/* V98 (FR-98-06): below the list, so that it does not push the list down. */}
        {reorder && !selecting && (
          <p className="field-hint">
            {reorderActive ? tr('Hold ⠿ and drag a card, or use ⋮ › Move up or Move down.') : reorderStatusMessage()}
          </p>
        )}
        <TablePagination
          component="div"
          count={totalRows}
          page={safePage}
          rowsPerPage={currentRowsPerPage}
          rowsPerPageOptions={rowsPerPageOptions}
          onPageChange={(_event, nextPage) => handlePageChange(nextPage)}
          onRowsPerPageChange={(event) => handleRowsPerPageChange(Number(event.target.value))}
          ActionsComponent={TablePaginationActions}
          labelRowsPerPage={tr('Rows per page:')}
          labelDisplayedRows={({ from, to, count }) => tr('{from}–{to} of {count}', { from, to, count })}
        />
        {/* Outside the card, which would hold it in place; the space keeps the last card clear of it. */}
        {selecting && totalSelected > 0 && (
          <>
            <div className="bulk-actions-space" />
            {createPortal(selectionBar('bulk-actions-bar bulk-actions-bar--phone'), document.body)}
          </>
        )}
      </>
    );
  }

  const reorderStatus = reorderStatusMessage();
  const sharedKey = shared && visibleRows.length > 0 ? shared.keyOf(visibleRows[0]) : '';
  const allShare = sharedKey !== '' && visibleRows.every((row) => shared!.keyOf(row) === sharedKey);
  // V103 (FR-103-17, FR-103-18): the selection keeps across pages; say so, and offer the other results.
  const elsewhere = totalSelected - selectedCount;
  const offerAll = !serverPaging && allVisibleSelected && sortedRows.length > totalSelected && sortedRows.length <= MAX_RECORDS;

  return (
    <>
      {selectionBar('bulk-actions-bar', (
        <>
          {elsewhere > 0 && <span className="field-hint">{tr('{count} on other pages', { count: elsewhere })}</span>}
          {offerAll && (
            <Button type="button" variant="text" onClick={() => selection?.onChange(new Set([...selection.selectedIds, ...sortedRows.map((row) => row.id)]))}>
              {tr('Select all {count} results', { count: sortedRows.length })}
            </Button>
          )}
        </>
      ))}
      {allShare && <div className="table-shared">{shared!.render(visibleRows[0])}</div>}
      <TableContainer tabIndex={0} role="region" aria-label={tr('Records')} data-keep-list={storageKey ?? 'table'}>
        <Table className="data-table">
          <TableHead>
            <TableRow>
              {selection && (
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={allVisibleSelected}
                    indeterminate={selectedCount > 0 && !allVisibleSelected}
                    onChange={toggleAllVisible}
                    slotProps={{ input: { 'aria-label': tr('Select all rows on this page') } }}
                  />
                </TableCell>
              )}
              {shownColumns.map((column) => (
                <TableCell key={column.key} align={column.align} sortDirection={sortKey === column.key ? sortDirection : false}>
                  {column.sortValue ? (
                    <TableSortLabel
                      active={sortKey === column.key}
                      direction={sortKey === column.key ? sortDirection : 'asc'}
                      onClick={() => handleSort(column.key)}
                    >
                      {column.label}
                    </TableSortLabel>
                  ) : (
                    column.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleRows.map((row) => {
              const note = rowNote?.(row);
              const tools = { ...toolsFor(row.id), shared: allShare };
              return (
              <Fragment key={row.id}>
              <TableRow
                className={`${rowClassName?.(row) ?? ''} ${rowDragClassName(row.id)}`.trim()}
                selected={selection?.selectedIds.has(row.id) ?? false}
                // BRD 41 §5.4: j / k move focus between rows; Enter or o opens
                // the row, x selects it. tabIndex -1 lets the shortcut focus it.
                data-nav-item=""
                data-keep-row={row.id}
                tabIndex={-1}
                onKeyDown={(event) => handleRowKeyDown(event, row.id)}
                {...rowDragProps(row.id)}
              >
                {selection && (
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selection.selectedIds.has(row.id)}
                      onChange={(event) => toggleRow(row.id, (event.nativeEvent as MouseEvent).shiftKey)}
                      slotProps={{ input: { 'aria-label': tr('Select {name}', { name: selection.rowLabel(row) }) } }}
                    />
                  </TableCell>
                )}
                {kept(row, tools, () => shownColumns.map((column) => (
                  <TableCell key={column.key} align={column.align} className={column.className} sx={column.sx}>
                    {cell(column, row, tools)}
                  </TableCell>
                )))}
              </TableRow>
              {note && (
                <TableRow className="row-note-row">
                  <TableCell colSpan={shownColumns.length + (selection ? 1 : 0)}>{note}</TableCell>
                </TableRow>
              )}
              </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {/* V98 (FR-98-06): on the page line below the table, so that it does not push the list down. */}
      <div className="table-foot">
        {reorderStatus && <p className="field-hint">{reorderStatus}</p>}
        <TablePagination
          component="div"
          count={totalRows}
          page={safePage}
          rowsPerPage={currentRowsPerPage}
          rowsPerPageOptions={rowsPerPageOptions}
          onPageChange={(_event, nextPage) => handlePageChange(nextPage)}
          onRowsPerPageChange={(event) => handleRowsPerPageChange(Number(event.target.value))}
          ActionsComponent={TablePaginationActions}
          labelRowsPerPage={tr('Rows per page:')}
          labelDisplayedRows={({ from, to, count }) => tr('{from}–{to} of {count}', { from, to, count })}
        />
      </div>
    </>
  );
}

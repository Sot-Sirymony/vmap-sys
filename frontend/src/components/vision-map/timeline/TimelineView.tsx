import '../VisionMapTree.css';
import '../VisionMapTimeline.css';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import Alert from '@mui/material/Alert';
import useMediaQuery from '@mui/material/useMediaQuery';
import { flushSync } from 'react-dom';
import { TimelineAgenda } from '../TimelineAlternateViews';
import { Button } from '../../common/Button';
import { useThemeSettings } from '../../../context/ThemeModeContext';
import { useLatestCallbacks } from '../../../hooks/useLatestCallbacks';
import { useMapDensity, type MapDensity } from '../../../hooks/useMapDensity';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { useStoredState } from '../../../hooks/useStoredState';
import { useI18n } from '../../../i18n/I18nContext';
import { dreamStatusLabels, reviewTypeLabels, workStatusLabels } from '../../../utils/enumLabels';
import {
  MARKER_TYPES,
  expandedFor,
  filterTimelineRows,
  fromDay,
  rowMatchesFind,
  todayDay,
  visibleRows,
  type DreamTimeline,
  type TimelineFold,
  type TimelineKind,
  type TimelineMarker,
  type TimelineMarkerType,
  type TimelineRow,
} from '../../../utils/timeline';
import { typingIn } from '../../../utils/typingIn';
import type { QuickFilter } from '../tree/treeModel';
import { DateProblemsPanel } from './DateProblemsPanel';
import { findDateProblems } from './dateProblems';
import { MoveWholeDialog, type MoveWhole } from './MoveWholeDialog';
import { TimelineCalendar, headerHeight, type CalendarItem } from './TimelineCalendar';
import { TimelineFilterRow, type TimelineFilters } from './TimelineFilterRow';
import { ColourLine, TimelineLegend } from './TimelineLegend';
import { TimelineRowMenu, TimelineRowView, type RowActions } from './TimelineRowView';
import { TimelineTable } from './TimelineTable';
import { DateProblemsButton, MoveDatesBar, TimelineKeys, TimelineToolbar } from './TimelineToolbar';
import { DEFAULT_ZOOM, ROW_HEIGHTS, TOUCH_ROW, weekEndDay, zoomStep, type TimelineZoom } from './timelineScale';
import { barDay, daysInViewText } from './timelineText';
import { UndatedBanner } from './UndatedBanner';
import { singleKeysOn } from '../../../utils/singleKeys';
import { shiftedSpan, useBarShift, type Shift } from './useBarShift';
import { useCalendar } from './useCalendar';
import type { TimelineWork } from './useTimelineWork';

/** What a bar or an undated item points at; enough to open it. */
export type TimelineTarget = { kind: TimelineKind; id: number; dreamId: number };

/** Rows above this many are drawn only when on screen (TL-FR-37, NFR-124-04). */
const WINDOW_FROM = 100;
const NO_MARKERS: TimelineMarker[] = [];

export type TimelineViewProps = {
  timeline: DreamTimeline;
  /** The region's accessible name. */
  label: string;
  priorityFilter?: string;
  statusFilter?: string;
  /** Rows expanded on first open; ignored when `expanded` is controlled. */
  initialExpanded: Set<string>;
  expanded?: Set<string>;
  onExpandedChange?: (next: Set<string>) => void;
  zoom?: TimelineZoom;
  onZoomChange?: (next: TimelineZoom) => void;
  /** V124 (FR-124-05): Find, shared with the Map of a dream. */
  find?: string;
  onFindChange?: (next: string) => void;
  /** FR-49-04: Needs attention, Due this week and Hide completed. */
  quick?: QuickFilter[];
  onQuickChange?: (next: QuickFilter[]) => void;
  /** V124 (FR-124-07): the density of the Map; its own when none is given. */
  density?: MapDensity;
  onDensityChange?: (next: MapDensity) => void;
  /** V124 (FR-124-06): the page's Filters; none on a shared plan. */
  filters?: TimelineFilters;
  asTable?: boolean;
  onAsTableChange?: (next: boolean) => void;
  /** The day to centre on first open; without one, today stands at a third of the width. */
  initialCentre?: number | null;
  /** Told the centred day after scrolling stops (TL-FR-36). */
  onCentreChange?: (day: number) => void;
  /** A row to bring into view on first open (TL-FR-34). */
  focusKey?: string | null;
  /** FR-49-12: open the record (the record drawer for goals, steps and tasks). */
  onOpen: (target: TimelineTarget) => void;
  /** TL-FR-13: commitment, milestone, review and follow-up marks on dream rows. */
  markers?: TimelineMarker[];
  hiddenMarkers?: TimelineMarkerType[];
  onHiddenMarkersChange?: (next: TimelineMarkerType[]) => void;
  /** TL-FR-38: offer Print in View. */
  printable?: boolean;
  /** When given, dates can be changed: Move dates, the undated banner and Date problems fixes. */
  onReschedule?: (change: DateChange) => Promise<void>;
  /** V112 (FR-112-12): opens the window "Move dates" for a row. */
  onMoveDates?: (row: TimelineRow) => void;
  /** V124 (FR-124-22, FR-124-23): when given, tasks have a tick circle and the Table is changed in its cells. */
  work?: TimelineWork;
  /** TL-FR-31: when given, dream, goal and step rows offer to add a child. */
  onQuickAdd?: (target: TimelineRow) => void;
  /** When given, each live row's menu offers Archive. */
  onArchive?: (target: TimelineRow) => void;
  /** When given, each archived row's menu offers Restore. */
  onRestore?: (target: TimelineRow) => void;
  /** TL-FR-48 and AC-49-14: a view-only timeline: nothing opens or changes. */
  readOnly?: boolean;
  /** For tests: the day treated as today. */
  today?: number;
};

/** The value of the page when it keeps one, else the Timeline's own. */
function useOwn<T>(given: T | undefined, initial: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [own, setOwn] = useState(given ?? initial);
  return [given ?? own, (next) => { setOwn(next); onChange?.(next); }];
}

/** True while the page is printed: then every row and every day is drawn. */
function usePrinting() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    // Drawn at once: the browser takes the page as it is when the event ends.
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return printing;
}

/** Group headers go in front of the first row of each vision area (TL-FR-33). */
function withGroups(rows: TimelineRow[]): CalendarItem[] {
  const list: CalendarItem[] = [];
  let lastGroup: string | undefined;
  for (const row of rows) {
    if (row.groupKey && row.groupKey !== lastGroup) list.push({ type: 'group', key: row.groupKey, label: row.groupLabel ?? '' });
    lastGroup = row.groupKey;
    list.push({ type: 'row', key: row.key, row });
  }
  return list;
}

/** The marks of each dream; the same lists until the marks change. */
function byDream(markers: TimelineMarker[]) {
  const map = new Map<number, TimelineMarker[]>();
  for (const marker of markers) map.set(marker.dreamId, [...(map.get(marker.dreamId) ?? []), marker]);
  return map;
}

/**
 * V16 (BRD 16.0.0): goals, steps and tasks on a calendar, shared by a
 * dream's Timeline, the Timeline tab and a shared plan. V49: bars that explain
 * themselves, the undated banner, Date problems, Move dates, and keys. V124:
 * one row to find and filter, one row of calendar tools, and a calendar whose
 * colours say the level or the state.
 */
export function TimelineView({
  timeline, label, priorityFilter = '', statusFilter = '', initialExpanded, expanded: expandedProp, onExpandedChange,
  zoom: zoomProp, onZoomChange, find: findProp, onFindChange, quick: quickProp, onQuickChange, density: densityProp, onDensityChange, filters,
  asTable: asTableProp, onAsTableChange, initialCentre, onCentreChange, focusKey, onOpen, markers = NO_MARKERS, hiddenMarkers: hiddenMarkersProp,
  onHiddenMarkersChange, printable = false, onReschedule, onMoveDates, work: givenWork, onQuickAdd, onArchive, onRestore, readOnly = false, today: todayOverride,
}: TimelineViewProps) {
  const { t } = useI18n();
  const { settings: themeSettings } = useThemeSettings();
  const today = todayOverride ?? todayDay();
  const work = readOnly ? undefined : givenWork;
  const [zoom, setZoom] = useOwn(zoomProp, DEFAULT_ZOOM, onZoomChange);
  const [quick, setQuick] = useOwn<QuickFilter[]>(quickProp, [], onQuickChange);
  const [find, setFind] = useOwn(findProp, '', onFindChange);
  const [expandedRows, setExpandedRows] = useOwn(expandedProp, initialExpanded, onExpandedChange);
  const [hiddenMarkers, setHiddenMarkers] = useOwn<TimelineMarkerType[]>(hiddenMarkersProp, [], onHiddenMarkersChange);
  const [asTable, setAsTable] = useOwn(asTableProp, false, onAsTableChange);
  const [ownDensity, setOwnDensity] = useMapDensity();
  const density = densityProp ?? ownDensity;
  const [legendOpen, setLegendOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [problemsOpen, setProblemsOpen] = useState(false);
  const [busyOn, setBusyOn] = useStoredState('vision-map:timeline-busy', true);
  // TL-FR-44: the same breakpoint the Vision Map uses for its phone layout.
  const isPhone = useMediaQuery('(max-width:600px)');
  // TL-NFR-06: no animation when the participant or the system asks for less motion.
  const systemReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const reduceMotion = themeSettings.reduceMotion || systemReducedMotion;
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  // TL-FR-42: dates move only on request, and never by dragging on touch screens. V124 (FR-124-24): off each time the page opens.
  const coarsePointer = useMediaQuery('(pointer: coarse)');
  const canMoveDates = Boolean(onReschedule) && !readOnly && !coarsePointer;
  const [moveDatesOn, setMoveDatesOn] = useState(false);
  const moveDates = moveDatesOn && canMoveDates && !isPhone && !asTable;
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [rescheduleError, setRescheduleError] = useState('');
  const [moveWhole, setMoveWhole] = useState<MoveWhole | null>(null);
  const quickRef = useRef<HTMLDivElement>(null);
  const findRef = useRef<HTMLInputElement>(null);
  const [paged, setPaged] = useState('');

  // --- What is shown ---
  const weekEnd = weekEndDay(today);
  const filtered = useMemo(
    () => filterTimelineRows(timeline.rows, {
      priority: priorityFilter,
      status: statusFilter,
      showCompleted: !quick.includes('hideCompleted'),
      attention: quick.includes('attention'),
      dueThisWeek: quick.includes('week') ? { today, weekEnd } : undefined,
      find,
    }),
    [timeline.rows, priorityFilter, statusFilter, quick, find, today, weekEnd],
  );
  // FR-124-05: what is looked for stands open with its parents, as on the Map; folding then is for that view only.
  const searching = find.trim() !== '' || quick.includes('attention') || quick.includes('week');
  const searchKey = searching ? `${find.trim()}|${quick.join()}` : '';
  const [searchFold, setSearchFold] = useState<{ key: string; closed: Set<string> }>({ key: '', closed: new Set() });
  const expanded = useMemo(() => {
    if (!searching) return expandedRows;
    const closed = searchFold.key === searchKey ? searchFold.closed : new Set<string>();
    return new Set(filtered.filter((row) => row.hasChildren && !closed.has(row.key)).map((row) => row.key));
  }, [searching, searchKey, searchFold, expandedRows, filtered]);
  const rows = useMemo(() => visibleRows(filtered, expanded), [filtered, expanded]);
  const items = useMemo(() => withGroups(rows), [rows]);
  const manyDreams = timeline.rows.filter((row) => row.kind === 'dream').length > 1;
  const nothingMatches = (searching || quick.length > 0 || priorityFilter !== '' || statusFilter !== '') && timeline.rows.some((row) => row.kind !== 'dream')
    && !filtered.some((row) => row.kind !== 'dream' || (find.trim() !== '' && rowMatchesFind(row, find)));
  const problems = useMemo(() => findDateProblems(timeline.rows), [timeline.rows]);

  function setExpanded(next: Set<string>) {
    if (searching) setSearchFold({ key: searchKey, closed: new Set(filtered.filter((row) => row.hasChildren && !next.has(row.key)).map((row) => row.key)) });
    else setExpandedRows(next);
  }

  function toggle(key: string) {
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpanded(next);
  }

  function fold(choice: TimelineFold) {
    setExpanded(expandedFor(choice, timeline.rows));
  }

  function toggleQuick(filter: QuickFilter) {
    setQuick(quick.includes(filter) ? quick.filter((item) => item !== filter) : [...quick, filter]);
  }

  function clearFilters() {
    if (find !== '') setFind('');
    if (quick.length > 0) setQuick([]);
    if (priorityFilter || statusFilter) filters?.onClearAll();
  }

  const markerTypesPresent = MARKER_TYPES.filter((type) => markers.some((marker) => marker.type === type));
  const shownMarkers = useMemo(() => markers.filter((marker) => !hiddenMarkers.includes(marker.type)), [markers, hiddenMarkers]);
  const markersByDream = useMemo(() => byDream(shownMarkers), [shownMarkers]);

  // --- The calendar ---
  const printing = usePrinting();
  const showsCalendar = timeline.rows.length > 0 && !isPhone && !asTable;
  // NFR-124-03: a row on a touch screen has room for a 44 px control, in both densities.
  const rowHeight = coarsePointer ? Math.max(TOUCH_ROW, ROW_HEIGHTS[density]) : ROW_HEIGHTS[density];
  const calendar = useCalendar({ rows: timeline.rows, zoom, today, shown: showsCalendar, initialCentre, onCentreChange, reduceMotion, printing });
  const { scrollRef, labelWidth, trackWidth, rangeStart, pxPerDay, view } = calendar;
  // TL-FR-35: in the long zooms, a band under the dates counts unfinished work per period.
  const showBusy = busyOn && calendar.base !== 'day';

  // TL-FR-34: bring the focused dream into view once, on first open.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !focusKey) return;
    const index = items.findIndex((item) => item.key === focusKey);
    if (index > 0) element.scrollTop = Math.max(0, (index - 1) * rowHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After a keyboard move, focus the target bar once it is drawn.
  useEffect(() => {
    if (!pendingFocus) return;
    const bar = scrollRef.current?.querySelector<HTMLElement>(`[data-row-key="${pendingFocus}"] .vm-timeline__bar`);
    if (bar) {
      bar.focus({ preventScroll: true });
      setPendingFocus(null);
    }
  });

  // TL-FR-37: with many rows, draw only those on screen.
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(800);
  const windowed = items.length > WINDOW_FROM && !printing;

  function onScroll() {
    calendar.onScroll();
    const element = scrollRef.current;
    if (!element || !windowed) return;
    // The window keeps 10 rows above and 20 below the screen, so it only needs
    // drawing again every few rows; React skips the render when unchanged.
    const step = 5 * rowHeight;
    setScrollTop(Math.floor(element.scrollTop / step) * step);
    setViewportHeight(element.clientHeight);
  }

  const from = windowed ? Math.min(Math.max(0, items.length - 1), Math.max(0, Math.floor(scrollTop / rowHeight) - 10)) : 0;
  const to = windowed ? Math.min(items.length, from + Math.ceil(viewportHeight / rowHeight) + 20) : items.length;

  function changeZoom(next: TimelineZoom) {
    if (next === zoom) return;
    calendar.keepPlace();
    setZoom(next);
  }

  /** FR-124-08: the days are read out after Previous and Next, not while scrolling. */
  function page(direction: -1 | 1, smooth = true) {
    const days = calendar.step(direction, smooth);
    if (days) setPaged(daysInViewText(days.first, days.last));
  }

  function toggleMoveDates() {
    setMoveDatesOn(!moveDatesOn);
    shiftApi.setShift(null);
  }

  /** Scrolls a row between the header and the end of the box, and its bar into the days in view. */
  function bringIntoView(key: string, smooth = false) {
    const element = scrollRef.current;
    const index = items.findIndex((item) => item.key === key);
    const item = items[index];
    if (!element || item?.type !== 'row') return;
    const position = index * rowHeight;
    const visible = element.clientHeight - headerHeight(showBusy);
    if (position < element.scrollTop || position + rowHeight > element.scrollTop + visible) {
      element.scrollTop = Math.max(0, position - visible / 2);
      setScrollTop(element.scrollTop);
      setViewportHeight(element.clientHeight);
    }
    if (calendar.sideOf(item.row)) calendar.showSpan(item.row, smooth);
  }

  // --- Find ---
  const matchKeys = useMemo(() => (find.trim() ? rows.filter((row) => rowMatchesFind(row, find)).map((row) => row.key) : []), [rows, find]);
  const [match, setMatch] = useState<{ find: string; index: number }>({ find: '', index: -1 });
  const matchIndex = match.find === find ? match.index : -1;

  /** FR-47-03: Enter / Shift+Enter in Find moves to the next or previous match. */
  function jump(direction: 1 | -1) {
    if (matchKeys.length === 0) return;
    const start = matchIndex === -1 && direction === -1 ? 0 : matchIndex;
    const next = (start + direction + matchKeys.length) % matchKeys.length;
    setMatch({ find, index: next });
    bringIntoView(matchKeys[next]);
  }

  // --- Words ---
  const statusLabel = useCallback((row: TimelineRow) => {
    const labels: Record<string, string> = row.kind === 'dream' ? dreamStatusLabels : workStatusLabels;
    return t(labels[row.status] ?? row.status);
  }, [t]);

  const markerText = useCallback((marker: TimelineMarker) => {
    const date = barDay(marker.day);
    if (marker.type === 'commitment') return t('Commitment start: {date}', { date });
    if (marker.type === 'milestone') return t('Milestone on {date}: {title}', { date, title: marker.label });
    if (marker.type === 'review') {
      return t('{type} review on {date}', { type: t(reviewTypeLabels[marker.label as keyof typeof reviewTypeLabels] ?? marker.label), date });
    }
    return marker.label ? t('Follow up on {date}: {subject}', { date, subject: marker.label }) : t('Follow up on {date}', { date });
  }, [t]);

  /** Saves one change; a refusal puts the bar back and says why (TL-FR-40). */
  async function save(change: DateChange, key: string) {
    if (!onReschedule) return;
    setSavingKey(key);
    setRescheduleError('');
    try {
      await onReschedule(change);
    } catch (error) {
      setRescheduleError(error instanceof Error ? error.message : t('That date could not be saved.'));
    } finally {
      setSavingKey(null);
    }
  }

  /** Children of a step or goal that would move with it (FR-49-10). */
  function childCounts(row: TimelineRow) {
    const live = timeline.rows.filter((item) => !item.archived);
    if (row.kind === 'step') return { steps: 0, tasks: live.filter((item) => item.parentKey === row.key).length };
    const stepKeys = new Set(live.filter((item) => item.parentKey === row.key && item.kind === 'step').map((item) => item.key));
    return { steps: stepKeys.size, tasks: live.filter((item) => item.parentKey !== null && stepKeys.has(item.parentKey)).length };
  }

  async function commitShift(row: TimelineRow, current: Shift) {
    const { delta, mode } = current;
    if (row.kind === 'task') {
      const start = mode === 'end' ? row.start : mode === 'start' ? Math.min(row.start + delta, row.end) : row.start + delta;
      const end = mode === 'start' ? row.end : mode === 'end' ? Math.max(row.end + delta, row.start) : row.end + delta;
      // A task without its own start keeps none, unless its start is what was dragged.
      const keepsNoStart = row.startWorkedOut !== null && mode !== 'start';
      await save({ kind: 'task', id: row.id, startDate: keepsNoStart ? null : fromDay(start), dueDate: fromDay(end) }, row.key);
    } else if (row.kind === 'step' || row.kind === 'goal') {
      if (mode === 'start') {
        await save({ kind: row.kind, id: row.id, startDate: fromDay(Math.min(row.start + delta, row.end)) }, row.key);
        return;
      }
      if (mode === 'end') {
        await save({ kind: row.kind, id: row.id, targetDate: fromDay(Math.max(row.end + delta, row.start)) }, row.key);
        return;
      }
      const counts = childCounts(row);
      if (counts.steps + counts.tasks > 0) setMoveWhole({ row, days: delta, ...counts });
      else await save({ kind: 'shift', target: row.kind, id: row.id, days: delta, withChildren: false }, row.key);
    }
  }

  const shiftApi = useBarShift({ enabled: moveDates, pxPerDay, onCommit: commitShift });

  /** Moves keyboard focus to another row's bar, scrolling it into the drawn window first. */
  function focusRowAt(index: number) {
    const target = rows[Math.max(0, Math.min(rows.length - 1, index))];
    if (!target || !scrollRef.current) return;
    bringIntoView(target.key);
    setPendingFocus(target.key);
  }

  // TL-FR-29: up and down move between rows, left and right fold and unfold,
  // Home and End jump to the ends, Page Up and Page Down move the calendar.
  function onBarKey(event: KeyboardEvent<HTMLElement>, row: TimelineRow) {
    if (shiftApi.onKey(event, row)) return;
    const index = rows.findIndex((item) => item.key === row.key);
    const parent = rows.findIndex((item) => item.key === row.parentKey);
    const isOpen = row.hasChildren && expanded.has(row.key);
    const moves: Partial<Record<string, () => void>> = {
      ArrowRight: row.hasChildren && !isOpen ? () => toggle(row.key) : undefined,
      ArrowLeft: isOpen ? () => toggle(row.key) : parent === -1 ? undefined : () => focusRowAt(parent),
      ArrowDown: () => focusRowAt(index + 1),
      ArrowUp: () => focusRowAt(index - 1),
      Home: () => focusRowAt(0),
      End: () => focusRowAt(rows.length - 1),
      PageDown: () => page(1, false),
      PageUp: () => page(-1, false),
    };
    const move = event.shiftKey ? undefined : moves[event.key];
    if (!move) return;
    move();
    event.preventDefault();
  }

  /** FR-49-16: T today, + and - zoom, M Move dates, F the quick filters. V124: / goes to Find. */
  function onTimelineKey(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || typingIn(event.target) || !singleKeysOn()) return;
    const key = event.key.toLowerCase();
    if (key === 't' && showsCalendar) calendar.goToToday();
    else if ((key === '+' || key === '=') && showsCalendar) changeZoom(zoomStep(zoom, 1));
    else if ((key === '-' || key === '_') && showsCalendar) changeZoom(zoomStep(zoom, -1));
    else if (key === 'm' && canMoveDates && showsCalendar) toggleMoveDates();
    else if (key === 'f') quickRef.current?.querySelector('button')?.focus();
    else if (key === '/') findRef.current?.focus();
    else return;
    event.preventDefault();
  }

  // --- Rows ---
  const place = useMemo(() => ({ labelWidth, trackWidth, rangeStart, pxPerDay, rowHeight }), [labelWidth, trackWidth, rangeStart, pxPerDay, rowHeight]);
  const calls = useLatestCallbacks({
    toggle,
    tick: (row: TimelineRow, done: boolean) => work?.ticks.tick(row.id, done),
    open: (row: TimelineRow) => onOpen(row),
    show: (row: TimelineRow) => { bringIntoView(row.key, true); setPendingFocus(row.key); },
    barClick: (row: TimelineRow) => { if (!shiftApi.consumeClick() && !readOnly) onOpen(row); },
    barKey: onBarKey,
    barPointerDown: shiftApi.onPointerDown,
    barPointerMove: shiftApi.onPointerMove,
    barPointerUp: shiftApi.onPointerUp,
    barPointerCancel: () => shiftApi.setShift(null),
    add: (row: TimelineRow) => onQuickAdd?.(row),
    archive: (row: TimelineRow) => onArchive?.(row),
    restore: (row: TimelineRow) => onRestore?.(row),
  });
  const [canAdd, canArchive, canRestore] = [Boolean(onQuickAdd), Boolean(onArchive), Boolean(onRestore)];
  const actions = useMemo<RowActions | undefined>(() => (readOnly || !(canAdd || canArchive || canRestore || onMoveDates) ? undefined : {
    onAdd: canAdd ? calls.add : undefined, onEdit: calls.open, onArchive: canArchive ? calls.archive : undefined, onRestore: canRestore ? calls.restore : undefined,
    onMoveDates,
  }), [readOnly, canAdd, canArchive, canRestore, onMoveDates, calls]);
  const renderActions = actions ? (row: TimelineRow) => <TimelineRowMenu row={row} actions={actions} /> : undefined;
  const canChangeDates = Boolean(onReschedule) && !readOnly;

  /** FR-124-22: the circle shows what is being saved, then what was. */
  function tickedOf(row: TimelineRow) {
    if (!work || row.kind !== 'task' || row.archived) return null;
    return work.ticks.ticking.get(row.id) ?? row.status === 'COMPLETED';
  }

  function renderRow(row: TimelineRow) {
    const span = shiftedSpan(row, shiftApi.shift);
    return (
      <TimelineRowView
        key={row.key} row={row} place={place} calls={calls} actions={actions} readOnly={readOnly} open={expanded.has(row.key)} find={find}
        current={matchKeys[matchIndex] === row.key} ticked={tickedOf(row)}
        markers={row.kind === 'dream' ? markersByDream.get(row.dreamId) ?? NO_MARKERS : NO_MARKERS} markerText={markerText} statusLabel={statusLabel}
        side={calendar.sideOf(span)} movable={shiftApi.movable(row)} shift={shiftApi.shift?.key === row.key ? shiftApi.shift : null}
        spanStart={span.start} spanEnd={span.end} saving={savingKey === row.key}
      />
    );
  }

  return (
    <div
      className={`vm-timeline vm-timeline--${density}${calendar.divider.resizing ? ' vm-timeline--resizing' : ''}`}
      style={{ '--vm-label-width': `${labelWidth}px` } as CSSProperties}
      role="presentation"
      onKeyDown={onTimelineKey}
    >
      <p className="vm-timeline__print-only">{t('Printed on {date}', { date: barDay(todayDay()) })}</p>
      <TimelineFilterRow
        extra={isPhone && <DateProblemsButton count={problems.length} open={problemsOpen} onToggle={() => setProblemsOpen(!problemsOpen)} />}
        isPhone={isPhone} find={find} onFindChange={setFind} findRef={findRef} matchCount={matchKeys.length} matchIndex={matchIndex} onJump={jump}
        quick={quick} onToggleQuick={toggleQuick} quickRef={quickRef} filters={filters}
        view={{
          density, onDensity: onDensityChange ?? setOwnDensity, markerTypes: markerTypesPresent, hiddenMarkers,
          onToggleMarker: (type) => setHiddenMarkers(hiddenMarkers.includes(type) ? hiddenMarkers.filter((item) => item !== type) : [...hiddenMarkers, type]),
          calendar: showsCalendar, busyOn, onToggleBusy: () => setBusyOn(!busyOn), legendOpen, onToggleLegend: () => setLegendOpen(!legendOpen),
          keysOpen, onToggleKeys: () => setKeysOpen(!keysOpen), printable,
        }}
      />
      <span role="status" className="sr-only">{find.trim() ? t('{count} match(es)', { count: matchKeys.length }) : ''}</span>
      <span role="status" className="sr-only" data-paged>{paged}</span>
      {keysOpen && <TimelineKeys onClose={() => setKeysOpen(false)} />}
      {(legendOpen || printing) && <TimelineLegend showBusy={showBusy} />}
      {!isPhone && (
        <TimelineToolbar
          calendar={showsCalendar} zoom={zoom} onZoom={changeZoom} onStep={page} onToday={calendar.goToToday}
          daysInView={view ? daysInViewText(view.first, view.last) : ''} asTable={asTable} onAsTableChange={setAsTable}
          canMoveDates={canMoveDates} moveDates={moveDates} onToggleMoveDates={toggleMoveDates} onFold={fold}
          problemCount={problems.length} problemsOpen={problemsOpen} onToggleProblems={() => setProblemsOpen(!problemsOpen)}
        />
      )}
      {moveDates && <MoveDatesBar onDone={toggleMoveDates} />}
      {problemsOpen && problems.length > 0 && (
        <DateProblemsPanel problems={problems} today={today} readOnly={readOnly} onOpen={onOpen}
          onFix={canChangeDates ? onReschedule : undefined} onMoveDates={onMoveDates} />
      )}
      {!isPhone && (
        <UndatedBanner undated={timeline.undated} readOnly={readOnly} onOpen={onOpen}
          onSetDate={canChangeDates ? (item, date) => onReschedule!({ kind: item.kind as 'dream' | 'goal' | 'step', id: item.id, targetDate: date }) : undefined} />
      )}
      {rescheduleError && <Alert severity="error" onClose={() => setRescheduleError('')}>{rescheduleError}</Alert>}
      {work?.ticks.failed && (
        <Alert severity="error" onClose={work.ticks.dismiss}
          action={<Button variant="text" onClick={work.ticks.failed.retry}>{t('Try again')}</Button>}>{work.ticks.failed.message}</Alert>
      )}
      {nothingMatches && (
        <div className="vm-nothing" role="status">
          <span>{t('Nothing matches these filters.')}</span>
          <Button variant="secondary" onClick={clearFilters}>{t('Clear filters')}</Button>
        </div>
      )}
      {isPhone && (
        <TimelineAgenda rows={filtered} markers={shownMarkers} markerText={markerText} today={today} onOpen={onOpen}
          renderActions={renderActions} undated={timeline.undated} work={work} readOnly={readOnly}
          onSetDate={canChangeDates ? (item, date) => onReschedule!({ kind: item.kind as 'dream' | 'goal' | 'step', id: item.id, targetDate: date }) : undefined} />
      )}
      {!isPhone && asTable && (
        <TimelineTable rows={rows} caption={label} expanded={expanded} onToggle={toggle} find={find} currentKey={matchKeys[matchIndex]}
          readOnly={readOnly} onOpen={onOpen} renderActions={renderActions} work={work} />
      )}
      {showsCalendar && (
        <>
          <TimelineCalendar
            calendar={calendar} label={label} corner={manyDreams ? t('Dreams, goals, steps and tasks') : t('Goals, steps and tasks')}
            today={today} rowHeight={rowHeight} showBusy={showBusy} counted={filtered} items={items} from={from} to={to}
            onScroll={onScroll} printing={printing} renderRow={renderRow}
          />
          <ColourLine />
        </>
      )}

      {work?.dialogs}
      {moveWhole && (
        <MoveWholeDialog
          move={moveWhole}
          onClose={() => setMoveWhole(null)}
          onMove={(withChildren) => {
            const { row, days } = moveWhole;
            setRescheduleError('');
            return Promise.resolve(onReschedule?.({ kind: 'shift', target: row.kind as 'step' | 'goal', id: row.id, days, withChildren }));
          }}
        />
      )}
    </div>
  );
}

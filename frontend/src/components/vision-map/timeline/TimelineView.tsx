import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { TimelineAgenda, TimelineTable } from '../TimelineAlternateViews';
import { Button } from '../../common/Button';
import { useThemeSettings } from '../../../context/ThemeModeContext';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { useStoredState } from '../../../hooks/useStoredState';
import { useI18n } from '../../../i18n/I18nContext';
import { statusColor, type StatusToken } from '../../../theme';
import { dreamStatusLabels, reviewTypeLabels, workStatusLabels } from '../../../utils/enumLabels';
import {
  MARKER_TYPES,
  busyCounts,
  filterTimelineRows,
  fromDay,
  todayDay,
  visibleRows,
  type DreamTimeline,
  type TimelineKind,
  type TimelineMarker,
  type TimelineMarkerType,
  type TimelineRow,
} from '../../../utils/timeline';
import type { QuickFilter } from '../tree/treeModel';
import { DateProblemsPanel } from './DateProblemsPanel';
import { findDateProblems } from './dateProblems';
import { MoveWholeDialog, type MoveWhole } from './MoveWholeDialog';
import { TimelineLegend } from './TimelineLegend';
import { TimelineRowMenu, TimelineRowView, type RowActions, type RowContext } from './TimelineRowView';
import { MoveDatesBar, TimelineKeys, TimelineToolbar, type TimelineFold } from './TimelineToolbar';
import {
  PAGE_DAYS, ROW_HEIGHT, dayToDate, endOfZoomUnit, headerCells, monthOf, scaleFor, startOfZoomUnit, weekEndDay, zoomStep,
  type TimelineZoom,
} from './timelineScale';
import { KIND_LABEL } from './timelineText';
import { UndatedBanner } from './UndatedBanner';
import { useBarShift, type Shift } from './useBarShift';
import { useLabelWidth } from './useLabelWidth';

/** What a bar or an undated item points at; enough to open it. */
export type TimelineTarget = { kind: TimelineKind; id: number; dreamId: number };

/** Rows above this many are drawn only when on screen (TL-FR-37). */
const WINDOW_FROM = 300;

/** FR-49-09: Move dates stays on for the rest of the session once chosen. */
const MOVE_DATES_KEY = 'vision-map:timeline-move-dates';

function readMoveDates() {
  try {
    return sessionStorage.getItem(MOVE_DATES_KEY) === 'on';
  } catch {
    return false;
  }
}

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
  /** The zoom when none is given (Q-49-6: This month for a dream, Month for every dream). */
  defaultZoom?: TimelineZoom;
  onZoomChange?: (next: TimelineZoom) => void;
  /** FR-49-04: Needs attention, Due this week and Hide completed. */
  quick?: QuickFilter[];
  onQuickChange?: (next: QuickFilter[]) => void;
  asTable?: boolean;
  onAsTableChange?: (next: boolean) => void;
  /** The day to centre on first open; defaults to today, or the plan's start. */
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
  /** TL-FR-38: offer Print in View options. */
  printable?: boolean;
  /** When given, dates can be changed: Move dates, the undated banner and Date problems fixes. */
  onReschedule?: (change: DateChange) => Promise<void>;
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

type ListItem = { type: 'group'; key: string; label: string } | { type: 'row'; key: string; row: TimelineRow };

/** Is a key press meant for a field rather than the timeline? */
function typingIn(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName);
}

/**
 * V16 (BRD 16.0.0): goals, steps and tasks on a calendar, shared by a
 * dream's Timeline and the Timeline tab. V49 (BRD 49.0.0): a calm toolbar,
 * quick filters, bars that explain themselves, the undated banner, Date
 * problems, Move dates, and keys.
 */
export function TimelineView({
  timeline, label, priorityFilter = '', statusFilter = '', initialExpanded, expanded: expandedProp, onExpandedChange,
  zoom: zoomProp, defaultZoom = 'month', onZoomChange, quick: quickProp, onQuickChange, asTable: asTableProp, onAsTableChange,
  initialCentre, onCentreChange, focusKey, onOpen, markers = [], hiddenMarkers: hiddenMarkersProp, onHiddenMarkersChange,
  printable = false, onReschedule, onQuickAdd, onArchive, onRestore, readOnly = false, today: todayOverride,
}: TimelineViewProps) {
  const { t, language } = useI18n();
  const { settings: themeSettings, resolvedMode } = useThemeSettings();
  const today = todayOverride ?? todayDay();
  const [ownZoom, setOwnZoom] = useState<TimelineZoom>(zoomProp ?? defaultZoom);
  const zoom = zoomProp ?? ownZoom;
  const [ownQuick, setOwnQuick] = useState<QuickFilter[]>([]);
  const quick = quickProp ?? ownQuick;
  const [ownExpanded, setOwnExpanded] = useState<Set<string>>(initialExpanded);
  const [ownHidden, setOwnHidden] = useState<TimelineMarkerType[]>([]);
  const hiddenMarkers = hiddenMarkersProp ?? ownHidden;
  const [ownAsTable, setOwnAsTable] = useState(false);
  const asTable = asTableProp ?? ownAsTable;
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
  // TL-FR-42: dates move only on request, and never by dragging on touch screens.
  const coarsePointer = useMediaQuery('(pointer: coarse)');
  const canMoveDates = Boolean(onReschedule) && !readOnly && !coarsePointer;
  const [moveDatesOn, setMoveDatesOn] = useState(readMoveDates);
  const moveDates = moveDatesOn && canMoveDates && !isPhone && !asTable;
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [rescheduleError, setRescheduleError] = useState('');
  const [moveWhole, setMoveWhole] = useState<MoveWhole | null>(null);
  const quickRef = useRef<HTMLDivElement>(null);
  // While printing, every row is drawn: windowing would leave the page half empty.
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => setPrinting(true);
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  const expanded = expandedProp ?? ownExpanded;
  const weekEnd = weekEndDay(today);
  const filtered = useMemo(
    () => filterTimelineRows(timeline.rows, {
      priority: priorityFilter,
      status: statusFilter,
      showCompleted: !quick.includes('hideCompleted'),
      attention: quick.includes('attention'),
      dueThisWeek: quick.includes('week') ? { today, weekEnd } : undefined,
    }),
    [timeline.rows, priorityFilter, statusFilter, quick, today, weekEnd],
  );
  const rows = useMemo(() => visibleRows(filtered, expanded), [filtered, expanded]);
  const dreamCount = timeline.rows.filter((row) => row.kind === 'dream').length;
  const nothingMatches = quick.length > 0 && timeline.rows.some((row) => row.kind !== 'dream')
    && !filtered.some((row) => row.kind !== 'dream');
  const problems = useMemo(() => findDateProblems(timeline.rows), [timeline.rows]);

  function setExpanded(next: Set<string>) {
    setOwnExpanded(next);
    onExpandedChange?.(next);
  }

  function setZoom(next: TimelineZoom) {
    setOwnZoom(next);
    onZoomChange?.(next);
  }

  function setQuick(next: QuickFilter[]) {
    setOwnQuick(next);
    onQuickChange?.(next);
  }

  function setAsTable(next: boolean) {
    setOwnAsTable(next);
    onAsTableChange?.(next);
  }

  function toggleQuick(filter: QuickFilter) {
    setQuick(quick.includes(filter) ? quick.filter((item) => item !== filter) : [...quick, filter]);
  }

  function toggleMarker(type: TimelineMarkerType) {
    const next = hiddenMarkers.includes(type) ? hiddenMarkers.filter((item) => item !== type) : [...hiddenMarkers, type];
    setOwnHidden(next);
    onHiddenMarkersChange?.(next);
  }

  function toggleMoveDates() {
    const next = !moveDatesOn;
    setMoveDatesOn(next);
    shiftApi.setShift(null);
    try {
      sessionStorage.setItem(MOVE_DATES_KEY, next ? 'on' : 'off');
    } catch {
      // Session storage unavailable: the choice lasts until the page closes.
    }
  }

  const markerTypesPresent = MARKER_TYPES.filter((type) => markers.some((marker) => marker.type === type));
  const shownMarkers = markers.filter((marker) => !hiddenMarkers.includes(marker.type));
  const markersByDream = new Map<number, TimelineMarker[]>();
  for (const marker of shownMarkers) {
    markersByDream.set(marker.dreamId, [...(markersByDream.get(marker.dreamId) ?? []), marker]);
  }

  // Group headers go in front of the first row of each vision area (TL-FR-33).
  const items = useMemo(() => {
    const list: ListItem[] = [];
    let lastGroup: string | undefined;
    for (const row of rows) {
      if (row.groupKey && row.groupKey !== lastGroup) {
        list.push({ type: 'group', key: row.groupKey, label: row.groupLabel ?? '' });
      }
      lastGroup = row.groupKey;
      list.push({ type: 'row', key: row.key, row });
    }
    return list;
  }, [rows]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const { labelWidth, resizing, onResizerPointerDown, onResizerKeyDown, resetLabelWidth } = useLabelWidth(viewportWidth);

  const canShowGrid = timeline.rows.length > 0 && !isPhone && !asTable;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      setViewportWidth(0);
      return;
    }
    const update = () => {
      setViewportWidth((current) => (current === element.clientWidth ? current : element.clientWidth));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [canShowGrid]);

  // The calendar always covers every bar, today, and at least the visible box width.
  const firstBar = timeline.rows.length ? Math.min(...timeline.rows.map((row) => row.start)) : today;
  const lastBar = timeline.rows.length ? Math.max(...timeline.rows.map((row) => row.end)) : today;
  const visibleTrack = Math.max(0, viewportWidth - labelWidth);
  const scale = scaleFor(zoom, visibleTrack, { start: firstBar, end: lastBar }, today);
  const { pxPerDay, base } = scale;
  const fitting = zoom === 'fit' && visibleTrack > 0;
  const rangeStart = fitting ? firstBar - scale.padding : startOfZoomUnit(Math.min(firstBar, today) - scale.padding, base);
  const naturalEnd = (fitting ? lastBar : Math.max(lastBar, today)) + scale.padding;
  const minDaysForViewport = visibleTrack > 0 ? Math.ceil(visibleTrack / pxPerDay) : 0;
  const rawEnd = Math.max(naturalEnd, rangeStart + minDaysForViewport - 1);
  const rangeEnd = fitting ? rawEnd : endOfZoomUnit(rawEnd, base);
  const trackWidth = Math.ceil((rangeEnd - rangeStart + 1) * pxPerDay);
  const locale = language === 'km' ? 'km-KH' : 'en-GB';
  const header = useMemo(() => headerCells(rangeStart, rangeEnd, base, locale), [rangeStart, rangeEnd, base, locale]);

  // TL-FR-24 and TL-FR-23: open on today (or the plan's start when today is
  // outside the plan) and keep the same day centred when the zoom changes.
  // This month starts at the month's first day; Fit plan starts at the left.
  const centreDay = useRef<number>(initialCentre ?? (today >= firstBar && today <= lastBar ? today : firstBar));
  const hasViewportWidth = viewportWidth > 0;
  useLayoutEffect(() => {
    alignView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, hasViewportWidth, canShowGrid, zoom === 'thisMonth' || zoom === 'fit' ? pxPerDay : 0]);

  // TL-FR-34: bring the focused dream into view once, on first open.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !focusKey) return;
    const index = items.findIndex((item) => item.key === focusKey);
    if (index > 0) element.scrollTop = Math.max(0, (index - 1) * ROW_HEIGHT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After a keyboard move, focus the target bar once it is drawn.
  useEffect(() => {
    if (!pendingFocus) return;
    const bar = scrollRef.current?.querySelector<HTMLButtonElement>(`[data-row-key="${pendingFocus}"] .vm-timeline__bar`);
    if (bar) {
      bar.focus();
      setPendingFocus(null);
    }
  });

  // TL-FR-37: with many rows, draw only those on screen. The scroll position
  // is tracked for that, and reported (debounced) as the centred day.
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(800);
  const centreTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(centreTimer.current), []);

  function onScroll() {
    const element = scrollRef.current;
    if (!element) return;
    if (items.length > WINDOW_FROM) {
      // The window keeps 10 rows above and 20 below the screen, so it only
      // needs redrawing every few rows; React skips the render when unchanged.
      const step = 5 * ROW_HEIGHT;
      setScrollTop(Math.floor(element.scrollTop / step) * step);
      setViewportHeight(element.clientHeight);
    }
    if (onCentreChange) {
      window.clearTimeout(centreTimer.current);
      centreTimer.current = window.setTimeout(() => onCentreChange(currentCentre()), 400);
    }
  }

  const windowed = items.length > WINDOW_FROM && !printing;
  const firstIndex = windowed ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 10) : 0;
  const lastIndex = windowed ? Math.min(items.length, firstIndex + Math.ceil(viewportHeight / ROW_HEIGHT) + 20) : items.length;
  const shownItems = items.slice(firstIndex, lastIndex);

  function scrollHorizontally(targetLeft: number, smooth = false) {
    const element = scrollRef.current;
    if (!element) return;
    const left = Math.max(0, targetLeft);
    if (smooth && !reduceMotion && typeof element.scrollTo === 'function') {
      element.scrollTo({ left, behavior: 'smooth' });
    } else {
      element.scrollLeft = left;
    }
  }

  function scrollToDay(day: number, smooth = false) {
    const element = scrollRef.current;
    if (!element) return;
    const track = Math.max(0, element.clientWidth - labelWidth);
    scrollHorizontally((day - rangeStart) * pxPerDay - track / 2, smooth);
  }

  function alignView(smooth = false) {
    if (zoom === 'thisMonth' && hasViewportWidth) scrollHorizontally((monthOf(today).start - rangeStart) * pxPerDay, smooth);
    else if (fitting) scrollHorizontally(0, smooth);
    else scrollToDay(centreDay.current, smooth);
  }

  function goToToday() {
    if (zoom === 'thisMonth' || zoom === 'fit') alignView(true);
    else scrollToDay(today, true);
  }

  function stepCalendar(direction: -1 | 1) {
    const element = scrollRef.current;
    if (!element) return;
    scrollHorizontally(element.scrollLeft + direction * PAGE_DAYS[base] * pxPerDay, true);
  }

  function currentCentre() {
    const element = scrollRef.current;
    if (!element) return centreDay.current;
    const track = Math.max(0, element.clientWidth - labelWidth);
    if (track === 0) return centreDay.current;
    const naturalWidth = Math.ceil((naturalEnd - rangeStart + 1) * pxPerDay);
    if (element.scrollLeft === 0 && naturalWidth <= track) {
      return today >= firstBar && today <= lastBar ? today : Math.round((firstBar + lastBar) / 2);
    }
    const day = Math.round(rangeStart + (element.scrollLeft + track / 2) / pxPerDay);
    return Math.max(rangeStart, Math.min(rangeEnd, day));
  }

  function changeZoom(next: TimelineZoom) {
    if (next === zoom) return;
    centreDay.current = currentCentre();
    // Only the zoom is reported here: two URL writes in one go would race,
    // and the centred day is reported by the scroll that follows.
    setZoom(next);
  }

  function toggle(key: string) {
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpanded(next);
  }

  function fold(choice: TimelineFold) {
    if (choice === 'expandAll') setExpanded(new Set(timeline.rows.filter((row) => row.hasChildren).map((row) => row.key)));
    else setExpanded(new Set(dreamCount === 1 ? timeline.rows.filter((row) => row.kind === 'dream').map((row) => row.key) : []));
  }

  function statusHue(status: string) {
    return statusColor(status as StatusToken, resolvedMode, themeSettings.highContrast);
  }

  function statusLabel(row: TimelineRow) {
    const labels: Record<string, string> = row.kind === 'dream' ? dreamStatusLabels : workStatusLabels;
    return t(labels[row.status] ?? row.status);
  }

  function formatDay(day: number) {
    return dayToDate(day).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function markerText(marker: TimelineMarker) {
    const date = formatDay(marker.day);
    if (marker.type === 'commitment') return t('Commitment start: {date}', { date });
    if (marker.type === 'milestone') return t('Milestone on {date}: {title}', { date, title: marker.label });
    if (marker.type === 'review') {
      return t('{type} review on {date}', { type: t(reviewTypeLabels[marker.label as keyof typeof reviewTypeLabels] ?? marker.label), date });
    }
    return marker.label ? t('Follow up on {date}: {subject}', { date, subject: marker.label }) : t('Follow up on {date}', { date });
  }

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
      if (mode !== 'move') {
        await save({ kind: row.kind, id: row.id, targetDate: fromDay(Math.max(row.end + delta, row.start)) }, row.key);
        return;
      }
      const counts = childCounts(row);
      if (counts.steps + counts.tasks > 0) setMoveWhole({ row, days: delta, ...counts });
      else await save({ kind: 'shift', target: row.kind, id: row.id, days: delta, withChildren: false }, row.key);
    }
  }

  const shiftApi = useBarShift({ enabled: moveDates, pxPerDay, onCommit: commitShift });

  function onBarClick(row: TimelineRow) {
    if (shiftApi.consumeClick()) return;
    if (!readOnly) onOpen(row);
  }

  /** Moves keyboard focus to another row's bar, scrolling it into the drawn window first. */
  function focusRowAt(index: number) {
    const rowItems = items.filter((item): item is Extract<ListItem, { type: 'row' }> => item.type === 'row');
    const target = rowItems[Math.max(0, Math.min(rowItems.length - 1, index))];
    const element = scrollRef.current;
    if (!target || !element) return;
    const position = items.findIndex((item) => item.key === target.key) * ROW_HEIGHT;
    const visible = element.clientHeight - headerHeight;
    if (position < element.scrollTop || position + ROW_HEIGHT > element.scrollTop + visible) {
      element.scrollTop = Math.max(0, position - visible / 2);
      setScrollTop(element.scrollTop);
      setViewportHeight(element.clientHeight);
    }
    setPendingFocus(target.key);
  }

  // TL-FR-29: up and down move between rows, left and right fold and unfold,
  // Home and End jump to the ends, Page Up and Page Down move the calendar.
  function onBarKey(event: KeyboardEvent<HTMLElement>, row: TimelineRow) {
    if (shiftApi.onKey(event, row)) return;
    const rowKeys = items.filter((item) => item.type === 'row').map((item) => item.key);
    const index = rowKeys.indexOf(row.key);
    const element = scrollRef.current;
    if (event.key === 'ArrowRight' && row.hasChildren && !expanded.has(row.key)) {
      toggle(row.key);
    } else if (event.key === 'ArrowLeft' && row.hasChildren && expanded.has(row.key)) {
      toggle(row.key);
    } else if (event.key === 'ArrowLeft' && row.parentKey && rowKeys.includes(row.parentKey)) {
      focusRowAt(rowKeys.indexOf(row.parentKey));
    } else if (event.key === 'ArrowDown') {
      focusRowAt(index + 1);
    } else if (event.key === 'ArrowUp') {
      focusRowAt(index - 1);
    } else if (event.key === 'Home') {
      focusRowAt(0);
    } else if (event.key === 'End') {
      focusRowAt(rowKeys.length - 1);
    } else if ((event.key === 'PageDown' || event.key === 'PageUp') && element) {
      element.scrollLeft += (event.key === 'PageDown' ? 1 : -1) * PAGE_DAYS[base] * pxPerDay;
    } else {
      return;
    }
    event.preventDefault();
  }

  /** FR-49-16: T today, + and - zoom, M Move dates, F the quick filters. */
  function onTimelineKey(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || typingIn(event.target)) return;
    const key = event.key.toLowerCase();
    if (key === 't' && canShowGrid) goToToday();
    else if ((key === '+' || key === '=') && canShowGrid) changeZoom(zoomStep(zoom, 1));
    else if ((key === '-' || key === '_') && canShowGrid) changeZoom(zoomStep(zoom, -1));
    else if (key === 'm' && canMoveDates && canShowGrid) toggleMoveDates();
    else if (key === 'f') quickRef.current?.querySelector('button')?.focus();
    else return;
    event.preventDefault();
  }

  const todayLeft = (today - rangeStart) * pxPerDay;
  // TL-FR-35: in the long zooms, a band under the dates counts unfinished work per period.
  const showBusy = busyOn && (base === 'quarter' || base === 'year');
  const busy = useMemo(() => (showBusy ? busyCounts(filtered, header.bottom) : []), [showBusy, filtered, header.bottom]);
  const busiest = Math.max(1, ...busy);

  // TL-NFR-01: the date header can hold hundreds of cells (every day at Week
  // zoom). They are plain elements with inline positions, built once per zoom,
  // so scrolling never restyles or rebuilds them.
  const dateCells = useMemo(() => [header.top, header.bottom].flatMap((cells, level) => cells.map((cell) => (
    <div
      key={cell.key}
      className={`vm-timeline__date vm-timeline__date--${level === 0 ? 'top' : 'bottom'}`}
      style={{ top: level * 24, left: (cell.start - rangeStart) * pxPerDay, width: cell.days * pxPerDay }}
    >
      {cell.days * pxPerDay >= 18 ? cell.label : ''}
    </div>
  ))), [header, rangeStart, pxPerDay]);

  const gridCells = useMemo(() => {
    const bottom = header.bottom.map((cell) => {
      const dayOfWeek = base === 'week' ? dayToDate(cell.start).getDay() : -1;
      const weekend = dayOfWeek === 0 || dayOfWeek === 6;
      const weekStart = dayOfWeek === 1;
      return (
        <div
          key={`grid-${cell.key}`}
          className={`vm-timeline__grid-tick${weekend ? ' vm-timeline__grid-tick--weekend' : ''}${weekStart ? ' vm-timeline__grid-tick--major' : ''}`}
          style={{ left: (cell.start - rangeStart) * pxPerDay, width: cell.days * pxPerDay }}
        />
      );
    });
    const top = header.top.map((cell) => (
      <div key={`grid-top-${cell.key}`} className="vm-timeline__grid-major" style={{ left: (cell.start - rangeStart) * pxPerDay }} />
    ));
    return [...bottom, ...top];
  }, [header, rangeStart, pxPerDay, base]);

  const busyCells = useMemo(() => (showBusy ? header.bottom.map((cell, index) => (
    <div
      key={`busy-${cell.key}`}
      className="vm-timeline__busy"
      title={t('{count} unfinished in this period', { count: busy[index] })}
      style={{
        left: (cell.start - rangeStart) * pxPerDay,
        width: cell.days * pxPerDay,
        background: busy[index] ? `color-mix(in srgb, var(--progress-mid) ${Math.round(12 + (busy[index] / busiest) * 58)}%, transparent)` : 'transparent',
      }}
    >
      {busy[index] && cell.days * pxPerDay >= 18 ? busy[index] : ''}
    </div>
  )) : null), [showBusy, header.bottom, busy, busiest, rangeStart, pxPerDay, t]);
  const headerHeight = showBusy ? 70 : 48;

  const actions: RowActions | undefined = !readOnly && (onQuickAdd || onArchive || onRestore)
    ? { onAdd: onQuickAdd, onEdit: onOpen, onArchive, onRestore }
    : undefined;
  const renderActions = actions ? (row: TimelineRow) => <TimelineRowMenu row={row} actions={actions} /> : undefined;
  const canChangeDates = Boolean(onReschedule) && !readOnly;
  const rowContext: Omit<RowContext, 'markers'> = {
    labelWidth, trackWidth, rangeStart, pxPerDay, readOnly, expanded, onToggle: toggle, onOpen, onQuickAdd, actions,
    statusHue, statusLabel, formatDay, markerText, shift: shiftApi.shift, shifted: shiftApi.shifted, movable: shiftApi.movable, savingKey,
    onBarClick, onBarKey, onBarPointerDown: shiftApi.onPointerDown, onBarPointerMove: shiftApi.onPointerMove,
    onBarPointerUp: shiftApi.onPointerUp, onBarPointerCancel: () => shiftApi.setShift(null),
  };

  return (
    <Box className={`vm-timeline${resizing ? ' vm-timeline--resizing' : ''}`} onKeyDown={onTimelineKey}
      sx={{ display: 'grid', gap: 1.5, minWidth: 0, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <Typography className="vm-timeline__print-only" variant="caption">
        {t('Printed on {date}', { date: formatDay(todayDay()) })}
      </Typography>
      <TimelineToolbar
        isPhone={isPhone} readOnly={readOnly} zoom={zoom} onZoom={changeZoom} onStep={stepCalendar} onToday={goToToday}
        asTable={asTable} onAsTableChange={setAsTable} quick={quick} onToggleQuick={toggleQuick} quickRef={quickRef}
        canMoveDates={canMoveDates} moveDates={moveDates} onToggleMoveDates={toggleMoveDates} onFold={fold}
        markerTypes={markerTypesPresent} hiddenMarkers={hiddenMarkers} onToggleMarker={toggleMarker}
        busyOn={busyOn} onToggleBusy={() => setBusyOn(!busyOn)} legendOpen={legendOpen} onToggleLegend={() => setLegendOpen((open) => !open)}
        printable={printable} keysOpen={keysOpen} onToggleKeys={() => setKeysOpen((open) => !open)}
        problemCount={problems.length} problemsOpen={problemsOpen} onToggleProblems={() => setProblemsOpen((open) => !open)}
      />
      {moveDates && <MoveDatesBar onDone={toggleMoveDates} />}
      {keysOpen && <TimelineKeys onClose={() => setKeysOpen(false)} />}

      <Collapse in={legendOpen || printing} unmountOnExit timeout={reduceMotion ? 0 : 'auto'}>
        <TimelineLegend blockedColour={statusHue('BLOCKED')} showBusy={showBusy} />
      </Collapse>

      {problemsOpen && problems.length > 0 && (
        <DateProblemsPanel problems={problems} today={today} readOnly={readOnly} onOpen={onOpen}
          onFix={canChangeDates ? onReschedule : undefined} />
      )}

      {!isPhone && (
        <UndatedBanner undated={timeline.undated} readOnly={readOnly} onOpen={onOpen}
          onSetDate={canChangeDates ? (item, date) => onReschedule!({ kind: item.kind as 'dream' | 'goal' | 'step', id: item.id, targetDate: date }) : undefined} />
      )}

      {rescheduleError && (
        <Alert severity="error" onClose={() => setRescheduleError('')}>{rescheduleError}</Alert>
      )}
      {nothingMatches && (
        <Box className="vm-nothing" role="status">
          <span>{t('Nothing matches these filters.')}</span>
          <Button variant="secondary" onClick={() => setQuick([])}>{t('Clear filters')}</Button>
        </Box>
      )}
      {canShowGrid && !readOnly && !moveDates && (
        <Typography className="vm-timeline__toolbar" variant="caption" color="text.secondary">{t('Select a bar to open it.')}</Typography>
      )}
      {isPhone && (
        <TimelineAgenda
          rows={filtered}
          markers={shownMarkers}
          markerText={markerText}
          today={today}
          statusLabel={statusLabel}
          onOpen={onOpen}
          renderActions={renderActions}
          undated={timeline.undated}
        />
      )}
      {!isPhone && asTable && (
        <TimelineTable
          rows={filtered}
          caption={label}
          kindLabel={(kind) => t(KIND_LABEL[kind])}
          statusLabel={statusLabel}
          formatDay={formatDay}
          onOpen={onOpen}
          renderActions={renderActions}
        />
      )}
      {canShowGrid && (
        <Box
          ref={scrollRef}
          role="region"
          aria-label={label}
          onScroll={onScroll}
          className="vm-timeline__scroll"
          sx={{ overflow: 'auto', maxHeight: '70vh', border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', bgcolor: 'var(--style-card-bg)', position: 'relative' }}
        >
          <Box sx={{ width: labelWidth + trackWidth, minWidth: '100%', position: 'relative' }}>
            {/* Header: sticky to the top, with a sticky corner on the left. */}
            <Box sx={{ display: 'flex', position: 'sticky', top: 0, zIndex: 3, bgcolor: 'var(--style-card-bg)', borderBottom: 1, borderColor: 'divider' }}>
              <Box sx={{ width: labelWidth, flex: 'none', position: 'sticky', left: 0, zIndex: 4, bgcolor: 'var(--style-card-bg)', borderRight: 1, borderColor: 'divider', height: headerHeight, display: 'grid', gridTemplateRows: showBusy ? '48px 22px' : '48px' }}>
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'end', px: 1.5, pb: 0.5 }}>
                  {dreamCount > 1 ? t('Dreams, goals, steps and tasks') : t('Goals, steps and tasks')}
                </Typography>
                {showBusy && (
                  <Typography variant="caption" color="text.secondary" sx={{ px: 1.5, lineHeight: '22px', borderTop: 1, borderColor: 'divider' }}>
                    {t('Busy (unfinished work)')}
                  </Typography>
                )}
              </Box>
              <Box sx={{ position: 'relative', minWidth: trackWidth, flexGrow: 1, height: headerHeight }}>
                {dateCells}
                {busyCells}
                {today >= rangeStart && today <= rangeEnd && (
                  <Box className="vm-timeline__today-label" sx={{ left: todayLeft + 3 }}>{t('Today')}</Box>
                )}
              </Box>
            </Box>

            {/* Full-height draggable divider between the sticky title column and schedule track. */}
            <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
              <Box sx={{ position: 'sticky', left: 0, width: labelWidth, height: '100%', pointerEvents: 'none' }}>
                <button
                  type="button"
                  aria-label={t('Resize title column')}
                  title={t('Drag to resize title column (double-click to reset)')}
                  className="vm-timeline__resizer"
                  onPointerDown={onResizerPointerDown}
                  onKeyDown={onResizerKeyDown}
                  onDoubleClick={resetLabelWidth}
                />
              </Box>
            </Box>

            {/* Vertical gridlines and weekend shading behind all rows. */}
            <Box
              aria-hidden="true"
              className="vm-timeline__grid"
              sx={{ position: 'absolute', top: headerHeight, bottom: 0, left: labelWidth, right: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}
            >
              {gridCells}
            </Box>

            {/* Today line across every row (TL-FR-12), in the accent colour (FR-49-06). */}
            {today >= rangeStart && today <= rangeEnd && (
              <Box aria-hidden="true" className="vm-timeline__today-line" sx={{ top: headerHeight, left: labelWidth + todayLeft }} />
            )}

            {windowed && <Box sx={{ height: firstIndex * ROW_HEIGHT }} />}
            {shownItems.map((item) => (item.type === 'group' ? (
              <Box
                key={item.key}
                role="heading"
                aria-level={3}
                sx={{ display: 'flex', height: ROW_HEIGHT, alignItems: 'center', borderBottom: 1, borderColor: 'divider', bgcolor: 'action.hover' }}
              >
                <Typography
                  variant="overline"
                  sx={{ position: 'sticky', left: 0, px: 1.5, color: 'text.secondary', letterSpacing: '0.05em', lineHeight: `${ROW_HEIGHT}px` }}
                >
                  {item.label}
                </Typography>
              </Box>
            ) : (
              <TimelineRowView
                key={item.key}
                row={item.row}
                ctx={{ ...rowContext, markers: item.row.kind === 'dream' ? (markersByDream.get(item.row.dreamId) ?? []) : [] }}
              />
            )))}
            {windowed && <Box sx={{ height: (items.length - lastIndex) * ROW_HEIGHT }} />}
          </Box>
        </Box>
      )}

      {moveWhole && (
        <MoveWholeDialog
          move={moveWhole}
          onClose={() => setMoveWhole(null)}
          onMove={(withChildren) => {
            const { row, days } = moveWhole;
            setMoveWhole(null);
            void save({ kind: 'shift', target: row.kind as 'step' | 'goal', id: row.id, days, withChildren }, row.key);
          }}
        />
      )}
    </Box>
  );
}


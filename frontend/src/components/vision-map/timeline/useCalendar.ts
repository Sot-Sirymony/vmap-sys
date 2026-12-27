import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TimelineRow } from '../../../utils/timeline';
import { endOfRange, scaleFor, startOfRange, type HeaderBase, type TimelineZoom } from './timelineScale';
import { useLabelWidth } from './useLabelWidth';

/** The first and the last whole day in view. */
export type DaysInView = { first: number; last: number };

/** What the next drawing keeps in place: today at a third, or one day in the middle. */
type Anchor = { kind: 'today' } | { kind: 'centre'; day: number };

type Options = {
  rows: TimelineRow[];
  zoom: TimelineZoom;
  today: number;
  /** The calendar is on the page (not the Table, not a phone). */
  shown: boolean;
  /** The day to centre on first open; today at a third of the width when there is none (FR-124-10). */
  initialCentre?: number | null;
  /** Told the day in the middle after scrolling stops (TL-FR-36). */
  onCentreChange?: (day: number) => void;
  reduceMotion: boolean;
  /** NFR-124-07: on paper nothing scrolls, so the whole plan is drawn over the width of a page. */
  printing?: boolean;
};

/** The width of the calendar on a landscape A4 page, in CSS pixels. */
const PAPER_WIDTH = 1000;

/** The day that stands at the left edge when today is at a third of the width; a whole week or month in the long zooms. */
export function startWithToday(today: number, daysShown: number, base: HeaderBase) {
  return startOfRange(today - Math.floor(daysShown / 3), base);
}

/**
 * The days, the width and the place of the calendar. V124 (FR-124-08 to
 * FR-124-10): a zoom fills the width with its period, Previous and Next move
 * by it, and the days in view follow the scrolling. The day at the left edge
 * is kept when the box or the plan changes, so nothing jumps (NFR-124-05).
 */
export function useCalendar({ rows, zoom: chosenZoom, today, shown, initialCentre, onCentreChange, reduceMotion, printing = false }: Options) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [screenWidth, setViewportWidth] = useState(0);
  const viewportWidth = printing ? PAPER_WIDTH : screenWidth;
  const zoom = printing ? 'fit' : chosenZoom;
  const { labelWidth, ...divider } = useLabelWidth(viewportWidth);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      setViewportWidth(0);
      return;
    }
    const update = () => setViewportWidth((current) => (current === element.clientWidth ? current : element.clientWidth));
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [shown]);

  // The calendar covers every bar and today, with room to put today at a third.
  const [firstBar, lastBar] = useMemo(() => rows.reduce(
    ([first, last], row) => [Math.min(first, row.start), Math.max(last, row.end)],
    rows.length ? [rows[0].start, rows[0].end] : [today, today],
  ), [rows, today]);
  const track = Math.max(0, viewportWidth - labelWidth);
  const ready = track > 0;
  const { pxPerDay, base, page, padding, daysShown } = scaleFor(zoom, track, { start: firstBar, end: lastBar });
  const fit = zoom === 'fit';
  const rangeStart = fit ? firstBar - padding : startOfRange(Math.min(firstBar, today) - padding, base);
  const rangeEnd = fit
    ? Math.max(lastBar + padding, rangeStart + daysShown - 1)
    : endOfRange(Math.max(lastBar, today) + padding, base);
  const trackWidth = Math.ceil((rangeEnd - rangeStart + 1) * pxPerDay);

  const [view, setView] = useState<DaysInView | null>(null);
  /** The day at the left edge, with its part of a day. */
  const leftDay = useRef(rangeStart);
  const anchor = useRef<Anchor | null>(initialCentre ? { kind: 'centre', day: initialCentre } : { kind: 'today' });

  function readView() {
    const element = scrollRef.current;
    if (!element || !ready || printing) return;
    leftDay.current = rangeStart + element.scrollLeft / pxPerDay;
    const first = Math.round(leftDay.current);
    const last = Math.min(rangeEnd, first + daysShown - 1);
    setView((current) => (current?.first === first && current.last === last ? current : { first, last }));
  }

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !shown) return;
    if (printing) {
      // The day at the left edge is kept, and comes back after printing.
      element.scrollLeft = 0;
      return;
    }
    const kept = anchor.current;
    if (kept) {
      if (fit) leftDay.current = rangeStart;
      else if (kept.kind === 'today') leftDay.current = startWithToday(today, daysShown, base);
      else leftDay.current = Math.round(kept.day - daysShown / 2);
      // Before the box has a width the place is only a guess, so it is worked out again.
      if (ready) anchor.current = null;
    }
    element.scrollLeft = Math.max(0, (leftDay.current - rangeStart) * pxPerDay);
    readView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, shown, ready, pxPerDay, rangeStart, rangeEnd, printing]);

  const centreTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(centreTimer.current), []);

  const centreDay = () => Math.max(rangeStart, Math.min(rangeEnd, Math.round(leftDay.current + daysShown / 2)));

  function onScroll() {
    readView();
    if (onCentreChange) {
      window.clearTimeout(centreTimer.current);
      centreTimer.current = window.setTimeout(() => onCentreChange(centreDay()), 400);
    }
  }

  /** Puts a day at the left edge. */
  function showFrom(day: number, smooth: boolean) {
    const element = scrollRef.current;
    if (!element) return;
    const left = Math.max(0, (day - rangeStart) * pxPerDay);
    if (smooth && !reduceMotion && typeof element.scrollTo === 'function') element.scrollTo({ left, behavior: 'smooth' });
    else {
      element.scrollLeft = left;
      readView();
    }
  }

  /** Previous and Next: one period (the days it leads to), from a whole month where the columns are months. */
  function step(direction: -1 | 1, smooth = true): DaysInView | null {
    const element = scrollRef.current;
    if (!element) return null;
    const from = Math.round(rangeStart + element.scrollLeft / pxPerDay) + direction * page;
    const wanted = base === 'month' && !fit ? startOfRange(from + 7, 'month') : from;
    const first = Math.max(rangeStart, Math.min(rangeEnd - daysShown + 1, wanted));
    showFrom(first, smooth);
    return { first, last: first + daysShown - 1 };
  }

  function goToToday() {
    if (fit && today >= rangeStart && today < rangeStart + daysShown) showFrom(rangeStart, true);
    else showFrom(startWithToday(today, daysShown, base), true);
  }

  /** Called before the zoom changes: today keeps its place when it is in view, else the day in the middle does. */
  function keepPlace() {
    const seesToday = view === null || (today >= view.first && today <= view.last);
    anchor.current = seesToday ? { kind: 'today' } : { kind: 'centre', day: centreDay() };
  }

  /** On which side of the days in view a bar lies, or null when a part of it shows (FR-124-19). */
  function sideOf(span: { start: number; end: number }): 'before' | 'after' | null {
    if (!view) return null;
    if (span.end < view.first) return 'before';
    return span.start > view.last ? 'after' : null;
  }

  /** Brings a bar into view: its start, or the end of one that is longer than the days shown. */
  function showSpan(span: { start: number; end: number }, smooth: boolean) {
    const long = span.end - span.start + 1 > daysShown;
    const before = sideOf(span) === 'before';
    showFrom(before && long ? span.end - Math.floor(daysShown * 0.75) : span.start - Math.floor(daysShown / 4), smooth);
  }

  return {
    scrollRef, labelWidth, divider, trackWidth, rangeStart, rangeEnd, pxPerDay, base, daysShown, view: printing ? { first: rangeStart, last: rangeEnd } : view,
    onScroll, step, goToToday, keepPlace, sideOf, showSpan,
  };
}

export type Calendar = ReturnType<typeof useCalendar>;

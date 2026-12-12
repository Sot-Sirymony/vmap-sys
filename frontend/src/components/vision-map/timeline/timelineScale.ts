import { fromDay } from '../../../utils/timeline';

/**
 * The Timeline's zoom levels (TL-FR-23). V49 (FR-49-03) adds This month (the
 * current month fills the width) and Fit plan (everything shown fits).
 */
export type TimelineZoom = 'thisMonth' | 'week' | 'month' | 'quarter' | 'year' | 'fit';
export const ZOOMS: TimelineZoom[] = ['thisMonth', 'week', 'month', 'quarter', 'year', 'fit'];
export const ZOOM_LABELS: Record<TimelineZoom, string> = {
  thisMonth: 'This month',
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
  fit: 'Fit plan',
};

/** The fixed scales; This month and Fit plan pick their own and borrow the nearest one's header. */
export type FixedZoom = 'week' | 'month' | 'quarter' | 'year';
/** Pixels per day at each fixed zoom (TL-FR-23). */
export const PX_PER_DAY: Record<FixedZoom, number> = { week: 34, month: 6, quarter: 3.2, year: 1.2 };
/** Empty days kept before the first bar and after the last one. */
export const PADDING_DAYS: Record<FixedZoom, number> = { week: 7, month: 14, quarter: 31, year: 62 };
/** Days one Page Up / Page Down (or ‹ ›) moves at each zoom. */
export const PAGE_DAYS: Record<FixedZoom, number> = { week: 7, month: 30, quarter: 91, year: 365 };

/** FR-49-16: + and - step through these, wide to narrow. */
const ZOOM_IN_ORDER: FixedZoom[] = ['year', 'quarter', 'month', 'week'];

export const ROW_HEIGHT = 36;
export const BAR_HEIGHT = 20;

const DAY_MS = 86_400_000;

/** A day number as a local Date, for display only. */
export function dayToDate(day: number) {
  const [year, month, date] = fromDay(day).split('-').map(Number);
  return new Date(year, month - 1, date);
}

const utcDay = (year: number, month: number, date: number) => Math.round(Date.UTC(year, month, date) / DAY_MS);

/** The first and last day of the month that holds `day`. */
export function monthOf(day: number) {
  const date = dayToDate(day);
  return { start: utcDay(date.getFullYear(), date.getMonth(), 1), end: utcDay(date.getFullYear(), date.getMonth() + 1, 0) };
}

/** The fixed zoom whose header and paging suit a scale. */
export function baseZoom(pxPerDay: number): FixedZoom {
  if (pxPerDay >= 18) return 'week';
  if (pxPerDay >= 4.5) return 'month';
  if (pxPerDay >= 2) return 'quarter';
  return 'year';
}

export type Scale = { pxPerDay: number; base: FixedZoom; padding: number };

/**
 * The pixels a day takes at a zoom. This month fills the visible track with
 * today's month; Fit plan fills it with the whole span (FR-49-03). Before the
 * track has a width (first paint, tests), they fall back to Month.
 */
export function scaleFor(zoom: TimelineZoom, visibleTrack: number, span: { start: number; end: number }, today: number): Scale {
  if (zoom === 'thisMonth' || zoom === 'fit') {
    if (visibleTrack <= 0) return { pxPerDay: PX_PER_DAY.month, base: 'month', padding: PADDING_DAYS.month };
    const days = zoom === 'thisMonth' ? monthOf(today).end - monthOf(today).start + 1 : Math.max(7, span.end - span.start + 1 + 4);
    const pxPerDay = Math.max(0.2, visibleTrack / days);
    return { pxPerDay, base: baseZoom(pxPerDay), padding: zoom === 'fit' ? 2 : PADDING_DAYS[baseZoom(pxPerDay)] };
  }
  return { pxPerDay: PX_PER_DAY[zoom], base: zoom, padding: PADDING_DAYS[zoom] };
}

/** FR-49-16: one step in (+) or out (-) from a zoom. */
export function zoomStep(zoom: TimelineZoom, direction: 1 | -1): FixedZoom {
  const current: FixedZoom = zoom === 'thisMonth' ? 'month' : zoom === 'fit' ? 'quarter' : zoom;
  const index = ZOOM_IN_ORDER.indexOf(current) + direction;
  return ZOOM_IN_ORDER[Math.max(0, Math.min(ZOOM_IN_ORDER.length - 1, index))];
}

export function startOfZoomUnit(day: number, zoom: FixedZoom) {
  const date = dayToDate(day);
  if (zoom === 'week' || zoom === 'month') {
    return utcDay(date.getFullYear(), date.getMonth(), 1);
  }
  return utcDay(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3, 1);
}

/** Completes the trailing month or quarter so the final header column is never cut off mid-unit. */
export function endOfZoomUnit(day: number, zoom: FixedZoom) {
  const date = dayToDate(day);
  if (zoom === 'week') return day;
  if (zoom === 'month' || zoom === 'quarter') {
    return utcDay(date.getFullYear(), date.getMonth() + 1, 0);
  }
  return utcDay(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 0);
}

export type HeaderCell = { key: string; start: number; days: number; label: string };

/** The two header rows for a zoom: a wide unit on top, ticks below. */
export function headerCells(rangeStart: number, rangeEnd: number, zoom: FixedZoom, locale: string) {
  const top: HeaderCell[] = [];
  const bottom: HeaderCell[] = [];
  const format = (day: number, options: Intl.DateTimeFormatOptions) => dayToDate(day).toLocaleDateString(locale, options);
  const pushUnits = (target: HeaderCell[], unit: 'day' | 'week' | 'month' | 'quarter' | 'year', label: (day: number, days: number) => string) => {
    let cursor = rangeStart;
    while (cursor <= rangeEnd) {
      const date = dayToDate(cursor);
      let next: number;
      if (unit === 'day') next = cursor + 1;
      else if (unit === 'week') next = cursor + (((8 - date.getDay()) % 7) || 7);
      else if (unit === 'month') next = utcDay(date.getFullYear(), date.getMonth() + 1, 1);
      else if (unit === 'quarter') next = utcDay(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 1);
      else next = utcDay(date.getFullYear() + 1, 0, 1);
      const end = Math.min(next, rangeEnd + 1);
      const spanDays = end - cursor;
      target.push({ key: `${unit}-${cursor}`, start: cursor, days: spanDays, label: label(cursor, spanDays) });
      cursor = next;
    }
  };
  if (zoom === 'week') {
    pushUnits(top, 'month', (day) => format(day, { month: 'long', year: 'numeric' }));
    pushUnits(bottom, 'day', (day) => `${format(day, { weekday: 'narrow' })} ${dayToDate(day).getDate()}`);
  } else if (zoom === 'month') {
    pushUnits(top, 'month', (day) => format(day, { month: 'long', year: 'numeric' }));
    pushUnits(bottom, 'week', (day, days) => {
      const startDate = dayToDate(day).getDate();
      return days >= 5 ? `${startDate}–${dayToDate(day + days - 1).getDate()}` : String(startDate);
    });
  } else if (zoom === 'quarter') {
    pushUnits(top, 'quarter', (day) => {
      const date = dayToDate(day);
      return `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
    });
    pushUnits(bottom, 'month', (day) => format(day, { month: 'short' }));
  } else {
    pushUnits(top, 'year', (day) => format(day, { year: 'numeric' }));
    pushUnits(bottom, 'quarter', (day) => `Q${Math.floor(dayToDate(day).getMonth() / 3) + 1}`);
  }
  return { top, bottom };
}

/** A-03 (BRD 47): the coming Sunday as a day number (today when today is Sunday). */
export function weekEndDay(today: number) {
  return today + ((7 - dayToDate(today).getDay()) % 7);
}

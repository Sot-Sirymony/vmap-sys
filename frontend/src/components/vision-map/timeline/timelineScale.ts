import { currentLanguage } from '../../../i18n/translate';
import { dayOfMonth, monthName, weekdayName } from '../../../i18n/formatDate';
import { fromDay } from '../../../utils/timeline';

/**
 * The Timeline's zoom levels. V124 (FR-124-09): each one is the number of days
 * that fill the width of the calendar, so its name says what is seen. Fit plan
 * fills it with everything shown.
 */
export type TimelineZoom = '7d' | '14d' | '1m' | '3m' | '12m' | 'fit';
export const ZOOMS: TimelineZoom[] = ['7d', '14d', '1m', '3m', '12m', 'fit'];
export const DEFAULT_ZOOM: TimelineZoom = '14d';
export const ZOOM_LABELS: Record<TimelineZoom, string> = {
  '7d': 'Week',
  '14d': '2 weeks',
  '1m': 'Month',
  '3m': 'Quarter',
  '12m': 'Year',
  fit: 'Fit plan',
};

/** The days each zoom shows, and that Previous and Next move by. */
export const ZOOM_DAYS: Record<Exclude<TimelineZoom, 'fit'>, number> = { '7d': 7, '14d': 14, '1m': 30, '3m': 91, '12m': 365 };

const ZOOM_BASE: Partial<Record<TimelineZoom, HeaderBase>> = { '3m': 'week', '12m': 'month' };

/** FR-124-09: in Week and 2 weeks a day is at least this wide; if they do not fit, the calendar scrolls. */
const MIN_DAY_WIDTH = 48;

/**
 * FR-124-10: the names used before V124 showed other periods (measured on a
 * laptop: Week 25 days, Month 140, Quarter 263, Year 702). An old link or a
 * saved view opens on the zoom nearest to what it showed.
 */
const OLD_ZOOMS: Record<string, TimelineZoom> = { thisMonth: '1m', week: '1m', month: '3m', quarter: '12m', year: '12m' };

/** A zoom from an address or from this browser; null when it is neither a new nor an old one. */
export function readZoom(value: string | null | undefined): TimelineZoom | null {
  if (!value) return null;
  if (ZOOMS.includes(value as TimelineZoom)) return value as TimelineZoom;
  return Object.hasOwn(OLD_ZOOMS, value) ? OLD_ZOOMS[value] : null;
}

/** Row heights of the two densities, and the bar in both (FR-124-15). */
export const ROW_HEIGHTS = { standard: 42, compact: 34 } as const;
/** The least height of a row on a touch screen (NFR-124-03). */
export const TOUCH_ROW = 46;
export const BAR_HEIGHT = 25;

const DAY_MS = 86_400_000;

/** A day number as a local Date, for display only. */
export function dayToDate(day: number) {
  const [year, month, date] = fromDay(day).split('-').map(Number);
  return new Date(year, month - 1, date);
}

const utcDay = (year: number, month: number, date: number) => Math.round(Date.UTC(year, month, date) / DAY_MS);

/** What one column of the calendar is: a day, a week, a month or a quarter. */
export type HeaderBase = 'day' | 'week' | 'month' | 'quarter';

export type Scale = {
  pxPerDay: number;
  base: HeaderBase;
  /** The days Previous and Next move by. */
  page: number;
  /** Empty days kept before the first bar and after the last one, so today can stand at a third of the width. */
  padding: number;
  /** The whole days that stand in the width of the calendar. */
  daysShown: number;
};

function baseFor(pxPerDay: number): HeaderBase {
  if (pxPerDay >= 18) return 'day';
  if (pxPerDay >= 5) return 'week';
  if (pxPerDay >= 1) return 'month';
  return 'quarter';
}

/** The track assumed before the calendar has a width (first paint, tests): a day is then MIN_DAY_WIDTH wide in 2 weeks. */
const ASSUMED_TRACK = MIN_DAY_WIDTH * 14;

/** The pixels a day takes at a zoom, and what its header shows. */
export function scaleFor(zoom: TimelineZoom, visibleTrack: number, span: { start: number; end: number }): Scale {
  const track = visibleTrack > 0 ? visibleTrack : ASSUMED_TRACK;
  if (zoom === 'fit') {
    const days = Math.max(7, span.end - span.start + 1 + 4);
    const pxPerDay = Math.max(0.2, track / days);
    return { pxPerDay, base: baseFor(pxPerDay), page: days, padding: 2, daysShown: Math.floor(track / pxPerDay) };
  }
  const days = ZOOM_DAYS[zoom];
  const fits = track / days;
  const pxPerDay = zoom === '7d' || zoom === '14d' ? Math.max(MIN_DAY_WIDTH, fits) : fits;
  return { pxPerDay, base: ZOOM_BASE[zoom] ?? 'day', page: days, padding: 2 * days, daysShown: Math.min(days, Math.floor(track / pxPerDay + 0.01)) };
}

/** FR-49-16: one step in (+) or out (-) from a zoom. */
export function zoomStep(zoom: TimelineZoom, direction: 1 | -1): TimelineZoom {
  const steps: TimelineZoom[] = ['12m', '3m', '1m', '14d', '7d'];
  const from = zoom === 'fit' ? steps.indexOf('12m') : steps.indexOf(zoom);
  return steps[Math.max(0, Math.min(steps.length - 1, from + direction))];
}

/** The first day of the calendar: a whole week, month or year, so its first column is never cut. */
export function startOfRange(day: number, base: HeaderBase) {
  const date = dayToDate(day);
  if (base === 'day') return day;
  if (base === 'week') return day - ((date.getDay() + 6) % 7);
  if (base === 'month') return utcDay(date.getFullYear(), date.getMonth(), 1);
  return utcDay(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3, 1);
}

export function endOfRange(day: number, base: HeaderBase) {
  const date = dayToDate(day);
  if (base === 'day') return day;
  if (base === 'week') return day + ((7 - date.getDay()) % 7);
  if (base === 'month') return utcDay(date.getFullYear(), date.getMonth() + 1, 0);
  return utcDay(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 0);
}

export type HeaderCell = { key: string; start: number; days: number; label: string };

/**
 * About how wide a label is, to leave out the ones that do not fit instead of
 * cutting them (FR-124-12). Khmer vowels and signs stand over or under a
 * letter and take no width of their own.
 */
export function labelWidth(text: string): number {
  if (currentLanguage() === 'km') {
    const plain = text.replace(/[^\x20-\x7E–]/g, '').length;
    const letters = [...text.replace(/[\x20-\x7E–]|\p{Mn}/gu, '')].length;
    return plain * 7.4 + letters * 10.5;
  }
  return text.length * 7.4;
}

const LABEL_PADDING = 8;
const fitting = (labels: string[], width: number) => labels.find((label) => labelWidth(label) + LABEL_PADDING <= width) ?? '';

type Unit = 'day' | 'week' | 'month' | 'quarter' | 'year';

/** The first day after the unit that holds `day`. */
function nextUnit(day: number, unit: Unit): number {
  const date = dayToDate(day);
  if (unit === 'day') return day + 1;
  if (unit === 'week') return day + (((8 - date.getDay()) % 7) || 7);
  if (unit === 'month') return utcDay(date.getFullYear(), date.getMonth() + 1, 1);
  if (unit === 'quarter') return utcDay(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3 + 3, 1);
  return utcDay(date.getFullYear() + 1, 0, 1);
}

function unitCells(range: { start: number; end: number }, unit: Unit, label: (day: number, days: number) => string): HeaderCell[] {
  const cells: HeaderCell[] = [];
  let cursor = range.start;
  while (cursor <= range.end) {
    const next = Math.min(nextUnit(cursor, unit), range.end + 1);
    cells.push({ key: `${unit}-${cursor}`, start: cursor, days: next - cursor, label: label(cursor, next - cursor) });
    cursor = next;
  }
  return cells;
}

/**
 * Weekday above and date below. On the first of a month its name stands with
 * the date where that fits; if not, it stands above and takes the place of as
 * many weekdays as it needs, so no label covers another.
 */
function dayCells(range: { start: number; end: number }, pxPerDay: number): { top: HeaderCell[]; bottom: HeaderCell[] } {
  const besideDate = (date: Date) => date.getDate() === 1 && labelWidth(monthDay(date)) + LABEL_PADDING <= pxPerDay;
  const top: HeaderCell[] = [];
  let taken = range.start;
  for (let day = range.start; day <= range.end; day += 1) {
    if (day < taken) continue;
    const date = dayToDate(day);
    const month = monthName(date, 'short');
    const monthAbove = date.getDate() === 1 && !besideDate(date);
    const days = monthAbove ? Math.min(Math.ceil((labelWidth(month) + LABEL_PADDING) / pxPerDay), range.end - day + 1) : 1;
    top.push({
      key: `top-${day}`, start: day, days,
      label: monthAbove ? month : fitting([weekdayName(date, 'short'), weekdayName(date, 'narrow')], pxPerDay),
    });
    taken = day + days;
  }
  const bottom = unitCells(range, 'day', (day) => {
    const date = dayToDate(day);
    return besideDate(date) ? monthDay(date) : dayOfMonth(date);
  });
  return { top, bottom };
}

const monthDay = (date: Date) => (currentLanguage() === 'km' ? `${dayOfMonth(date)} ${monthName(date, 'short')}` : `${monthName(date, 'short')} ${dayOfMonth(date)}`);
const quarterName = (date: Date) => `Q${Math.floor(date.getMonth() / 3) + 1}`;

/** FR-124-12: the two header rows: the weekday or the period above, the date or its parts below. */
export function headerCells(range: { start: number; end: number }, base: HeaderBase, pxPerDay: number) {
  if (base === 'day') return dayCells(range, pxPerDay);
  const year = (date: Date) => String(date.getFullYear());
  if (base === 'week') {
    return {
      top: unitCells(range, 'month', (day, days) => {
        const date = dayToDate(day);
        return fitting([`${monthName(date, 'long')} ${year(date)}`, monthName(date, 'short')], days * pxPerDay);
      }),
      bottom: unitCells(range, 'week', (day, days) => {
        const first = dayOfMonth(dayToDate(day));
        return fitting([`${first}–${dayOfMonth(dayToDate(day + days - 1))}`, first], days * pxPerDay);
      }),
    };
  }
  return {
    top: unitCells(range, 'year', (day, days) => fitting([year(dayToDate(day))], days * pxPerDay)),
    bottom: base === 'month'
      ? unitCells(range, 'month', (day, days) => fitting([monthName(dayToDate(day), 'short'), String(dayToDate(day).getMonth() + 1)], days * pxPerDay))
      : unitCells(range, 'quarter', (day, days) => fitting([quarterName(dayToDate(day))], days * pxPerDay)),
  };
}

/** A-03 (BRD 47): the coming Sunday as a day number (today when today is Sunday). */
export function weekEndDay(today: number) {
  return today + ((7 - dayToDate(today).getDay()) % 7);
}

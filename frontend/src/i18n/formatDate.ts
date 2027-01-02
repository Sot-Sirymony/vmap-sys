import { currentLanguage, type Language } from './translate';
import { personNow } from '../utils/localDate';

const KM_WEEKDAYS = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
const KM_MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

/**
 * `weekday: 'short'` gives "Fri, Dec 20" (V49, FR-49-11).
 * V102 (FR-102-25): without `year` the year shows only when it is not the present one; `year: true` always shows it, `false` never.
 */
type DateParts = { weekday?: boolean | 'short'; year?: boolean; /** V118: for a page in another language than this browser's. */ language?: Language };

/**
 * NFR-03: a date in the current language. Browsers often ship without Khmer
 * date names (Chrome falls back to English), so Khmer is built here instead
 * of relying on toLocaleDateString('km-KH').
 */
export function formatDate(date: Date, { weekday = false, year = date.getFullYear() !== personNow().getFullYear(), language = currentLanguage() }: DateParts = {}) {
  if (language === 'km') {
    const parts = [`${date.getDate()}`, KM_MONTHS[date.getMonth()]];
    if (year) {
      parts.push(`${date.getFullYear()}`);
    }
    return (weekday ? `ថ្ងៃ${KM_WEEKDAYS[date.getDay()]} ` : '') + parts.join(' ');
  }
  // A date that is none reads "Invalid Date", as toLocaleDateString did; a formatter would throw.
  return Number.isNaN(date.getTime()) ? String(date) : englishFormat(weekday, year).format(date);
}

// V158 (FR-158-03): toLocaleDateString builds a new formatter on every call, which a list of dates pays for each time
// it is drawn. One formatter of each form is made and kept.
const formats = new Map<string, Intl.DateTimeFormat>();

function englishFormat(weekday: DateParts['weekday'], year: boolean) {
  const form = `${weekday}|${year}`;
  let format = formats.get(form);
  if (!format) {
    const long = weekday === 'short' ? 'short' : 'long';
    format = new Intl.DateTimeFormat('en-US', {
      month: weekday === true ? 'long' : 'short',
      day: 'numeric',
      ...(weekday ? { weekday: long } : {}),
      ...(year ? { year: 'numeric' } : {}),
    });
    formats.set(form, format);
  }
  return format;
}

/** V102 (FR-102-25): the short form from an ISO date or time, "2026-12-20" or "2026-12-20T08:00:00Z". */
export function shortDate(iso: string) {
  return formatDate(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso));
}

/** V114 (FR-114-12): "10:15", the same in both languages. */
export function formatTime(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** V108 (FR-108-25): "Dec 24, 2026, 10:15", always with the year. */
export function formatDateTime(date: Date) {
  return `${formatDate(date, { year: true })}, ${formatTime(date)}`;
}

/**
 * V125 (FR-125-21): two ISO dates as one range with the year once: "Dec 1 – 27, 2026", "Nov 3 – Dec 2, 2026". Khmer puts the
 * day first. A range over New Year names both years; one day is one date.
 */
export function formatDateRange(from: string, to: string) {
  const [first, last] = [from, to].map((iso) => new Date(`${iso}T00:00:00`));
  const end = formatDate(last, { year: true });
  if (from === to) return end;
  if (first.getFullYear() !== last.getFullYear()) return `${formatDate(first, { year: true })} – ${end}`;
  if (first.getMonth() !== last.getMonth()) return `${formatDate(first, { year: false })} – ${end}`;
  return currentLanguage() === 'km' ? `${first.getDate()} – ${end}`
    : `${formatDate(first, { year: false })} – ${last.getDate()}, ${last.getFullYear()}`;
}

/** V31 v1 step 3: a month and year, such as "Apr 2027" or "មេសា 2027". */
export function formatMonth(date: Date) {
  if (currentLanguage() === 'km') {
    return `${KM_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/* V124 (FR-124-12): the parts of a date for the header of the Timeline, in the current language. */

const KM_WEEKDAYS_SHORT = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហ', 'សុក្រ', 'សៅរ៍'];
const KM_WEEKDAYS_NARROW = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];

export function weekdayName(date: Date, form: 'short' | 'narrow') {
  if (currentLanguage() === 'km') {
    return (form === 'short' ? KM_WEEKDAYS_SHORT : KM_WEEKDAYS_NARROW)[date.getDay()];
  }
  return date.toLocaleDateString('en-US', { weekday: form });
}

export function monthName(date: Date, form: 'long' | 'short') {
  return currentLanguage() === 'km' ? KM_MONTHS[date.getMonth()] : date.toLocaleDateString('en-US', { month: form });
}

export const dayOfMonth = (date: Date) => String(date.getDate());

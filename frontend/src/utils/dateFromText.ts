import { localDateIso, personNow } from './localDate';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** A day of a month, this year, or next year when it has already passed. */
function nextDayOfMonth(day: number, month: number, today: Date): Date | null {
  if (day < 1 || day > 31) return null;
  let date = new Date(today.getFullYear(), month, day);
  if (date.getMonth() !== month) return null;
  if (date < today) {
    date = new Date(today.getFullYear() + 1, month, day);
  }
  return date;
}

/**
 * V44 (FR-16): the date stated in an agreed point, if there is one, e.g.
 * "Send the draft by 20 Dec", "call on Friday", "tomorrow", "in 5 days",
 * "next week", "2026-12-20" or "20/12/2026". English words only; the user can
 * always set or change the date by hand. Returns yyyy-MM-dd, or null.
 */
export function dateFromText(text: string, now = personNow()): string | null {
  const today = startOfDay(now);
  const lower = text.toLowerCase();

  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(lower);
  if (iso) {
    const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return date.getMonth() === Number(iso[2]) - 1 ? localDateIso(date) : null;
  }
  const numeric = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(lower);
  if (numeric) {
    const date = new Date(Number(numeric[3]), Number(numeric[2]) - 1, Number(numeric[1]));
    return date.getMonth() === Number(numeric[2]) - 1 ? localDateIso(date) : null;
  }
  if (/\btoday\b/.test(lower)) return localDateIso(today);
  if (/\btomorrow\b/.test(lower)) return localDateIso(addDays(today, 1));
  const inDays = /\bin (\d{1,3}) days?\b/.exec(lower);
  if (inDays) return localDateIso(addDays(today, Number(inDays[1])));
  const inWeeks = /\bin (\d{1,2}) weeks?\b/.exec(lower);
  if (inWeeks) return localDateIso(addDays(today, Number(inWeeks[1]) * 7));
  if (/\bnext week\b/.test(lower)) return localDateIso(addDays(today, 7));

  const dayMonth = /\b(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/.exec(lower);
  if (dayMonth) {
    const date = nextDayOfMonth(Number(dayMonth[1]), MONTHS.indexOf(dayMonth[2]), today);
    return date ? localDateIso(date) : null;
  }
  const monthDay = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?\b/.exec(lower);
  if (monthDay) {
    const date = nextDayOfMonth(Number(monthDay[2]), MONTHS.indexOf(monthDay[1]), today);
    return date ? localDateIso(date) : null;
  }
  const weekday = WEEKDAYS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(lower));
  if (weekday >= 0) {
    const ahead = (weekday - today.getDay() + 7) % 7 || 7;
    return localDateIso(addDays(today, ahead));
  }
  return null;
}

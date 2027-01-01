/**
 * V111 (FR-111-01, BR-111-1): the person's saved time zone decides which day it
 * is on every page, not the browser's. Every sign-in and session renewal brings
 * it, before the first page asks. Without one, the browser's day counts.
 */
let zone: string | null = null;
const listeners = new Set<() => void>();

export function browserZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
}

/** Asking the browser for its zone is slow, and a page asks for "today" once per row, so the answer is kept for a second. */
const ZONE_KEPT_MS = 1000;
let deviceZone = { name: '', readAt: Number.NEGATIVE_INFINITY };

function recentBrowserZone(): string {
  const now = Date.now();
  if (Math.abs(now - deviceZone.readAt) >= ZONE_KEPT_MS) deviceZone = { name: browserZone(), readAt: now };
  return deviceZone.name;
}

export const personZone = () => zone;

export function setPersonZone(next: string | null | undefined) {
  if ((next ?? null) === zone) return;
  zone = next ?? null;
  deviceZone.readAt = Number.NEGATIVE_INFINITY;
  listeners.forEach((listener) => listener());
}

export function subscribePersonZone(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** One formatter for a zone: making one takes far longer than using it. */
let clock: { timeZone: string; format: Intl.DateTimeFormat } | null = null;

function clockOf(timeZone: string): Intl.DateTimeFormat {
  if (clock?.timeZone !== timeZone) {
    clock = {
      timeZone,
      format: new Intl.DateTimeFormat('en-US', {
        timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
      }),
    };
  }
  return clock.format;
}

/**
 * A moment as the wall clock of a zone: a Date whose own getters (getDate,
 * getHours) give that zone's day and time. An unknown zone leaves it as it is.
 */
export function inZone(moment: Date, timeZone: string): Date {
  try {
    const parts = Object.fromEntries(clockOf(timeZone).formatToParts(moment).map(({ type, value }) => [type, Number(value)]));
    return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  } catch {
    return moment;
  }
}

/** Now, or another moment, on the person's own clock. For days and hours only, never for a duration. */
export function personNow(moment: Date = new Date()): Date {
  return zone && zone !== recentBrowserZone() ? inZone(moment, zone) : moment;
}

/** A calendar day as YYYY-MM-DD; the person's own today when left out. toISOString() would give the UTC day. */
export function localDateIso(date: Date = personNow()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The person's own day of a saved moment, such as createdAt. */
export function dayOfMoment(moment: string): string {
  return localDateIso(personNow(new Date(moment)));
}

import { shortDate } from '../i18n/formatDate';

/**
 * V104 (FR-104-40, S-5): the coach and admin pages show dates in the one short form of V102
 * (FR-102-25), so there is a single form in the app. Nothing for a missing date.
 */
export function adminDate(value: string | null | undefined): string {
  if (!value) return '';
  return Number.isNaN(Date.parse(value)) ? value : shortDate(value);
}

/** The same date with the time of day, for a log. */
export function adminDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${adminDate(value)}, ${time}`;
}

import { formatDate } from '../i18n/formatDate';
import { currentLanguage } from '../i18n/translate';
import { formatDay } from './formatDay';

/**
 * V104 (FR-104-40, S-5): the one short form of a date on the coach and admin pages, such as "24 Dec 2026",
 * in the chosen language. A date alone is read as that day everywhere; a moment is shown in local time.
 */
export function adminDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  if (currentLanguage() === 'km') return formatDate(date, { year: true });
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return formatDay(`${date.getFullYear()}-${month}-${day}`);
}

/** The same date with the time of day, for a log. */
export function adminDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${adminDate(value)}, ${time}`;
}

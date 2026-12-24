/**
 * V98 (FR-98-07, FR-98-11): which values a filter in the page address may have. A value that is
 * not known (a typing mistake, an old bookmark, a record that is gone) is left out, so the list
 * opens without that filter and without an error.
 */
export type FilterRule = (value: string) => boolean;

export const isFlag: FilterRule = (value) => value === 'true';

export const isText: FilterRule = (value) => value.trim() !== '';

export const isLetter: FilterRule = (value) => /^[A-Z]$/.test(value);

/** A real day as yyyy-MM-dd; 2026-02-31 is not one. */
export const isDate: FilterRule = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value);
};

/** One of the names of an enum, given as its labels, or one of a list. */
export function oneOf(known: Record<string, unknown> | string[]): FilterRule {
  const names = new Set(Array.isArray(known) ? known : Object.keys(known));
  return (value) => names.has(value);
}

/** The id of one of these records. While none is loaded, every number may still be one. */
export function idOf(records: { id: number }[]): FilterRule {
  const known = new Set(records.map((record) => record.id));
  return (value) => /^\d+$/.test(value) && (known.size === 0 || known.has(Number(value)));
}

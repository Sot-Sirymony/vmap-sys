/** The Dashboard's column grid: 1 column on a phone, 2 on a tablet (V89, FR-89-24), 8 and 12 from 900 and 1200 px. */
export const zoneGrid = {
  display: 'grid',
  // BRD 26 §3.4: grid gaps follow the style (Classic is tighter).
  gap: { xs: 'var(--style-gap-sm)', md: 'var(--style-gap-md)', lg: 'var(--style-gap-lg)' },
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(8, minmax(0, 1fr))', lg: 'repeat(12, minmax(0, 1fr))' },
  alignItems: 'start',
} as const;

const columns = (value: number | string) => (typeof value === 'number' ? `span ${value}` : value);

/** How many columns a card takes: from 900 px, from 1200 px, and on a tablet (both columns unless told otherwise). */
export const span = (md: number | string, lg: number | string, sm: 1 | 2 = 2) => ({
  gridColumn: { xs: '1 / -1', sm: columns(sm), md: columns(md), lg: columns(lg) },
});

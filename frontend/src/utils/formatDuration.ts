import { tr } from '../i18n/translate';

/** V67 (UX-04): durations as "2 h 15 min"; under an hour "45 min"; nothing as "0 min". */
export function formatMinutes(minutes: number | null | undefined): string {
  const total = Math.max(0, Math.round(minutes ?? 0));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return tr('{minutes} min', { minutes: rest });
  if (rest === 0) return tr('{hours} h', { hours });
  return tr('{hours} h {minutes} min', { hours, minutes: rest });
}

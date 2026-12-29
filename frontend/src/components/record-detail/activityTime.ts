import { tr } from '../../i18n/translate';
import { formatDate, formatDateTime } from '../../i18n/formatDate';

export function relativeInstant(iso?: string): string {
  if (!iso) {
    return '';
  }
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return tr('just now');
  if (minutes < 60) return minutes === 1 ? tr('1 minute ago') : tr('{count} minutes ago', { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? tr('1 hour ago') : tr('{count} hours ago', { count: hours });
  const days = Math.round(hours / 24);
  if (days < 30) return days === 1 ? tr('1 day ago') : tr('{count} days ago', { count: days });
  return formatDate(new Date(iso));
}

export function exactTime(iso: string): string {
  return formatDateTime(new Date(iso));
}

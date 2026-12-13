import { tr } from '../i18n/translate';
import type { ReportSharing, SavedReport } from '../types/vision';

/** V51 FR-51-03: the Shared column's filter values. */
export type SharedFilter = 'ANY' | 'LINK' | 'COACH' | 'NONE';

/**
 * V51 FR-51-03, AC-51-03: "Link · 3 views", "Coach", "Link and coach · 3 views" or "Not shared". Only open links count;
 * an expired or stopped one does not.
 */
export function sharingText(sharing: ReportSharing | null | undefined) {
  const link = (sharing?.openLinks ?? 0) > 0;
  const coach = Boolean(sharing?.coach);
  const views = tr('{count} view(s)', { count: sharing?.views ?? 0 });
  if (link && coach) return `${tr('Link and coach')} · ${views}`;
  if (link) return `${tr('Link')} · ${views}`;
  return coach ? tr('Coach') : tr('Not shared');
}

/** Whether a report matches the Shared filter. */
export function matchesShared(report: SavedReport, filter: SharedFilter) {
  const link = (report.sharing?.openLinks ?? 0) > 0;
  const coach = Boolean(report.sharing?.coach);
  if (filter === 'LINK') return link;
  if (filter === 'COACH') return coach;
  if (filter === 'NONE') return !link && !coach;
  return true;
}

/** V51 FR-51-14: one sentence on who can see a final report now. */
export function whoCanSeeText(openLinks: number, coach: boolean) {
  if (openLinks > 0 && coach) return tr('Anyone with one of your {count} open link(s), and your coach.', { count: openLinks });
  if (openLinks > 0) return tr('Anyone with one of your {count} open link(s).', { count: openLinks });
  return coach ? tr('Your coach.') : tr('Only you.');
}

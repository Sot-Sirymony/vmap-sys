import type { Dream } from '../../types/vision';
import { addDaysIso, daysBetween } from '../today/todayModel';
import { localDateIso } from '../../utils/localDate';

/** V112 (FR-112-33): a paused dream has just become active again. */
export const DREAM_RESUMED = 'vm:dream-resumed';

export type ResumedDream = { id: number; title: string; days: number; toDate: string };

/**
 * Asks once, at the save that ends a pause, whether the open dates should move
 * by the length of the pause. The length is counted from the dream's last
 * change, which is when it was paused unless it was edited since.
 */
export function announceResume(before: Dream | undefined, after: { status?: string } | undefined | null) {
  if (before?.status !== 'PAUSED' || after?.status !== 'ACTIVE' || !before.updatedAt || !before.targetDate) return;
  const days = daysBetween(localDateIso(new Date(before.updatedAt)), localDateIso());
  if (days < 1) return;
  const detail: ResumedDream = { id: before.id, title: before.title, days, toDate: addDaysIso(before.targetDate, days) };
  window.dispatchEvent(new CustomEvent<ResumedDream>(DREAM_RESUMED, { detail }));
}

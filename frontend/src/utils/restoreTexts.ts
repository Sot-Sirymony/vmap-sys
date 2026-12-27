import type { RestoreResult } from '../api/archiveApi';
import { tr } from '../i18n/translate';
import type { PlanKind } from './archiveTexts';
import { listCounts, sentenceCounts, totalOf, type Counts } from './plural';

/**
 * V102 (FR-102-28): the texts of ArchiveContext, which every page loads, the sign-in page too. The questions that ask
 * the server first are in archiveTexts.ts, so that the sign-in page does not load their APIs (NFR-100-01).
 */

/** "Restored: 1 goal, 2 steps, 6 tasks." and what of it is still archived (FR-102-04, FR-102-05). */
export function restoredMessage(result: RestoreResult): string {
  if (totalOf(result.restored) === 0) {
    return tr('Nothing to restore. It is not archived any more.');
  }
  const message = tr('Restored: {records}.', { records: listCounts(result.restored) });
  return totalOf(result.stillArchived) === 0 ? message
    : `${message} ${tr('Archived with it and still archived: {records}.', { records: listCounts(result.stillArchived) })}`;
}

/** "2 steps and 6 tasks under this goal are archived too. Restore them as well?" (D-102-3) */
export function olderQuestion(kind: PlanKind | null, below: Counts): string {
  const records = sentenceCounts(below);
  if (kind === null) {
    return tr('{records} under these records are archived too. Restore them as well?', { records });
  }
  const one = totalOf(below) === 1;
  return {
    VISION_AREA: one ? tr('{records} under this vision area is archived too. Restore it as well?', { records })
      : tr('{records} under this vision area are archived too. Restore them as well?', { records }),
    DREAM: one ? tr('{records} under this dream is archived too. Restore it as well?', { records })
      : tr('{records} under this dream are archived too. Restore them as well?', { records }),
    GOAL: one ? tr('{records} under this goal is archived too. Restore it as well?', { records })
      : tr('{records} under this goal are archived too. Restore them as well?', { records }),
    STEP: one ? tr('{records} under this step is archived too. Restore it as well?', { records })
      : tr('{records} under this step are archived too. Restore them as well?', { records }),
    TASK: '',
  }[kind];
}

export const ONLY_THIS: Record<PlanKind, string> = {
  VISION_AREA: 'Only the vision area', DREAM: 'Only the dream', GOAL: 'Only the goal', STEP: 'Only the step', TASK: 'Only the task',
};

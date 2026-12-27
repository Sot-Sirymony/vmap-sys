import { getRestoreImpact, type ArchivedKind, type RestoreResult } from '../api/archiveApi';
import { getDreamArchiveImpact } from '../api/dreamApi';
import { getGoalArchiveImpact } from '../api/goalApi';
import { getStepArchiveImpact } from '../api/stepApi';
import { getVisionAreaArchiveImpact } from '../api/visionAreaApi';
import { tr } from '../i18n/translate';
import { linksStopWords } from './sharedItems';
import { addCounts, listCounts, sentenceCounts, totalOf, type Counts } from './plural';

/** V102 (FR-102-28): the texts about archiving, restoring and deleting, one copy for every page. */

export type PlanKind = Exclude<ArchivedKind, 'PARTNER'>;
export type RowKind = 'dream' | 'goal' | 'step' | 'task';

export const PLAN_KIND: Record<RowKind, PlanKind> = { dream: 'DREAM', goal: 'GOAL', step: 'STEP', task: 'TASK' };

const IMPACT: Record<Exclude<PlanKind, 'TASK'>, (token: string, id: number) => Promise<Counts>> = {
  VISION_AREA: (token, id) => getVisionAreaArchiveImpact(token, id),
  DREAM: (token, id) => getDreamArchiveImpact(token, id),
  GOAL: (token, id) => getGoalArchiveImpact(token, id),
  STEP: (token, id) => getStepArchiveImpact(token, id),
};

/** The question before archiving, with the numbers of what goes with the record (FR-102-09). */
export async function archiveQuestion(token: string, kind: PlanKind, record: { id: number; title: string }): Promise<string> {
  const plain = tr('Archive "{title}"? You can bring it back later with "Show archived".', { title: record.title });
  if (kind === 'TASK') {
    return plain;
  }
  const links = kind === 'DREAM' ? linksStopWords(token, [record.id]) : Promise.resolve('');
  const withLinks = async (question: string) => [question, await links].filter(Boolean).join(' ');
  try {
    const { dreams, goals, steps, tasks } = await IMPACT[kind](token, record.id);
    const counts = { dreams, goals, steps, tasks };
    return withLinks(totalOf(counts) === 0 ? plain
      : tr('Archiving "{title}" also archives {records}. Everything can be restored later with "Show archived".',
        { title: record.title, records: sentenceCounts(counts) }));
  } catch {
    return withLinks(plain);
  }
}

/** The question before deleting for good: the name, and all that goes with it (FR-102-10). */
export async function deleteQuestion(token: string, kind: PlanKind, record: { id: number; title: string }): Promise<string> {
  const plain = tr('Delete "{title}" for good? This cannot be undone.', { title: record.title });
  if (kind === 'TASK') {
    return plain;
  }
  try {
    const { everythingBelow } = await getRestoreImpact(token, kind, record.id);
    return totalOf(everythingBelow) === 0 ? plain
      : tr('Delete "{title}" for good? {records} under it are deleted too, archived ones included. This cannot be undone.',
        { title: record.title, records: sentenceCounts(everythingBelow) });
  } catch {
    return tr('Delete "{title}" and everything under it for good? This cannot be undone.', { title: record.title });
  }
}

/** The same numbers for several records that do not stand under each other. */
export async function deleteManyDetail(token: string, items: { kind: PlanKind; id: number }[]): Promise<string> {
  const below = addCounts(await Promise.all(items.filter((item) => item.kind !== 'TASK')
    .map(async (item) => (await getRestoreImpact(token, item.kind, item.id)).everythingBelow)));
  return totalOf(below) === 0 ? ''
    : tr('Under them, {records} are deleted too, archived ones included.', { records: sentenceCounts(below) });
}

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

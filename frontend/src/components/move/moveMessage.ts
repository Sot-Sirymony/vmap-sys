import type { PlanMoveResult } from '../../api/planMoveApi';
import { shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';

/** FR-115-06: the change of a parent's percentage that is worth a line. */
const WORTH_SAYING = 10;

const PLACE: Record<string, string> = {
  GOAL: 'Moved to "{title}", as goal {position} of {count}.',
  STEP: 'Moved to "{title}", as step {position} of {count}.',
  TASK: 'Moved to "{title}", as task {position} of {count}.',
};

const PARENT: Record<string, string> = { GOAL: 'DREAM', STEP: 'GOAL', TASK: 'STEP' };

/** FR-115-05 and FR-115-06: the new place, then one line for each thing that changed with it. */
export function moveMessage(moved: PlanMoveResult): string {
  const lines = [tr(PLACE[moved.kind], { title: moved.parentTitle, position: moved.position, count: moved.count })];
  for (const link of moved.removedLinks) {
    lines.push(tr('"{title}" no longer starts after "{after}".', { title: link.title, after: link.afterTitle }));
  }
  if (moved.later) {
    lines.push(tr('It ends on {date}, later than "{title}" ({parentDate}). Its dates stay.', {
      date: shortDate(moved.later.date), title: moved.parentTitle, parentDate: shortDate(moved.later.parentDate),
    }));
  }
  for (const parent of moved.parents) {
    if (parent.kind === PARENT[moved.kind] && Math.abs(parent.progressAfter - parent.progressBefore) >= WORTH_SAYING) {
      lines.push(tr('"{title}" went from {before}% to {after}%.', {
        title: parent.title, before: Math.round(parent.progressBefore), after: Math.round(parent.progressAfter),
      }));
    }
    if (parent.reopened) lines.push(tr('"{title}" is open again.', { title: parent.title }));
  }
  return lines.join('\n');
}

import { tr } from '../i18n/translate';
import type { HiddenBy, PlanRecordKind, VisibilityResult } from '../types/vision';

export type Hideable = { hidden?: boolean; hiddenBy?: HiddenBy | null };

/** V102.1 (FR-102.1-07): in view when neither the record nor anything above it is hidden. */
export function isInView(record: Hideable): boolean {
  return !record.hiddenBy && !record.hidden;
}

/** For pickers: the records in view, and the one already chosen even when it is hidden. */
export function offered<T extends Hideable & { id: number }>(records: T[], chosen?: number | string | null): T[] {
  return records.filter((record) => isInView(record) || String(record.id) === String(chosen ?? ''));
}

const KIND_WORDS: Record<PlanRecordKind, string> = {
  VISION_AREA: 'vision area', DREAM: 'dream', GOAL: 'goal', STEP: 'step', TASK: 'task',
};

export function kindWord(kind: PlanRecordKind): string {
  return tr(KIND_WORDS[kind]);
}

function counted(count: number, one: string, many: string): string {
  return tr(count === 1 ? one : many, { count });
}

/** FR-102.1-03: "2 steps and 6 tasks", leaving out what there is none of. */
function under(result: VisibilityResult): string {
  const parts = [
    result.dreams > 0 ? counted(result.dreams, '1 dream', '{count} dreams') : '',
    result.goals > 0 ? counted(result.goals, '1 goal', '{count} goals') : '',
    result.steps > 0 ? counted(result.steps, '1 step', '{count} steps') : '',
    result.tasks > 0 ? counted(result.tasks, '1 task', '{count} tasks') : '',
  ].filter(Boolean);
  if (parts.length < 2) return parts.join('');
  return tr('{list} and {last}', { list: parts.slice(0, -1).join(', '), last: parts[parts.length - 1] });
}

export function visibilityMessage(kind: PlanRecordKind, result: VisibilityResult): string {
  const rest = under(result);
  const total = result.dreams + result.goals + result.steps + result.tasks;
  const first = tr(result.hidden ? 'Hidden: 1 {kind}.' : 'Shown: 1 {kind}.', { kind: kindWord(kind) });
  if (!rest) return first;
  let second: string;
  if (result.hidden) {
    second = tr(total === 1 ? '{items} under it is hidden too.' : '{items} under it are hidden too.', { items: rest });
  } else {
    second = tr(total === 1 ? '{items} under it is shown again.' : '{items} under it are shown again.', { items: rest });
  }
  return `${first} ${second}`;
}

/** FR-102.1-11: after saving something that is out of view. */
export function hiddenAfterSaving(hiddenBy: HiddenBy): string {
  return tr('Saved. It is hidden with {kind} {code}.', { kind: kindWord(hiddenBy.kind), code: hiddenBy.code });
}

/** V102.1: a list of suggestions leaves hidden records out (FR-102.1-20). */
export function inViewOnly<T extends Hideable>(records: T[]): T[] {
  return Array.isArray(records) ? records.filter(isInView) : records;
}

import { tr } from '../../i18n/translate';
import type { DashboardSummary } from '../../types/vision';

/** V102 (FR-102-14, BR-102-3): green words need that no goal is off track and no critical obstacle is open anywhere. */
export function isCalm(summary: DashboardSummary | null): boolean {
  const signals = summary?.signals;
  return !signals || (signals.goalsOffTrack === 0 && signals.criticalObstacles.length === 0);
}

/** V102 (FR-102-13): blocked tasks and blocked steps together. */
export function blockedCount(summary: DashboardSummary | null): number {
  return summary?.signals?.blocked ?? summary?.blockedTasks ?? 0;
}

export type Rule = { term: string; meaning: string };

/** V102 (FR-102-15): the rule behind each main figure, in one sentence. */
export function mainRules(): Rule[] {
  return [
    { term: tr('Overall progress'), meaning: tr('The average progress of your goals.') },
    { term: tr('Due'), meaning: tr('Tasks with a due date in the chosen period.') },
    { term: tr('Late'), meaning: tr('Tasks past their due date that are not completed.') },
    { term: tr('Blocked'), meaning: tr('Tasks with the status Blocked, and steps with an open critical obstacle on them or on one of their tasks.') },
    { term: tr('Off track'), meaning: tr('A goal that is past its target date, or has a blocked task or an open critical obstacle.') },
  ];
}

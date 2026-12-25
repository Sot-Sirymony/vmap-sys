import { tr } from '../../i18n/translate';
import type { DashboardAttention, DashboardSignals, DashboardSummary } from '../../types/vision';

/** V102 (FR-102-14, BR-102-3): green words need that no goal is off track and no critical obstacle is open anywhere, also on a hidden record (V102.1). */
export function isCalm(summary: DashboardSummary | null): boolean {
  const signals = summary?.signals;
  return !signals || (signals.goalsOffTrack === 0 && signals.criticalObstacles.length === 0 && !signals.hiddenCriticalObstacles);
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

/** V102.1: how many of the blocked steps and tasks are hidden: counted, but not in the lists. */
export function hiddenBlocked(signals: DashboardSignals): number {
  return signals.blocked - signals.blockedSteps.length - signals.blockedTasks.length;
}

/** V102.1 (BRD 6.4): blocked tasks and critical obstacles on hidden records: said as a number, never named. */
export function hiddenTrouble(attention: DashboardAttention | undefined, signals?: DashboardSignals): number {
  return Math.max(attention?.hiddenNeedingAttention ?? 0, signals?.hiddenCriticalObstacles ?? 0);
}

/** V102.1: "1 more in hidden items", or null when there are none. */
export function hiddenText(count: number): string | null {
  if (count <= 0) return null;
  return tr(count === 1 ? '1 more in hidden items' : '{count} more in hidden items', { count });
}

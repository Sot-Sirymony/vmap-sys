import type { Dream, Goal } from '../types/vision';
import { isOverdue } from './overdue';

/** V95: what is happening in one vision area, worked out from its dreams and goals. */
export type AreaNumbers = {
  /** Live dreams: not archived (FR-95-11). */
  dreams: number;
  /** Live goals of those dreams. */
  goals: number;
  /** The average progress of the live goals as a whole percent; null without goals (FR-95-07). */
  progress: number | null;
  /** The earliest target date of the open dreams, late ones included (FR-95-08). */
  nextTarget?: string;
  /** Open dreams with a target date before today (FR-95-13). */
  overdueDreams: number;
};

/** The numbers of an area with nothing under it. */
export const NO_AREA_NUMBERS: AreaNumbers = { dreams: 0, goals: 0, progress: null, overdueDreams: 0 };

/**
 * FR-95-11 to FR-95-13: the numbers of every area that has a live dream, by area id, in one pass
 * over the two lists. Progress follows `DashboardService.averageGoalProgress`: the plain average of
 * the live goals' progress, rounded half up to a whole percent (D-95-2, BR-95-1).
 * A goal counts for the area of its dream, as on the Dashboard; `goal.visionAreaId` is
 * a separate label (V66) and is not used.
 */
export function areaSummary(dreams: Dream[], goals: Goal[]): Map<number, AreaNumbers> {
  const areas = new Map<number, AreaNumbers>();
  const areaOfDream = new Map<number, number>();
  // Progress is summed in hundredths, so 2 decimals add up exactly like the server's decimals.
  const hundredths = new Map<number, number>();

  for (const dream of dreams) {
    if (dream.archived) continue;
    areaOfDream.set(dream.id, dream.visionAreaId);
    let area = areas.get(dream.visionAreaId);
    if (!area) {
      area = { ...NO_AREA_NUMBERS };
      areas.set(dream.visionAreaId, area);
    }
    area.dreams += 1;
    if (isOverdue(dream.targetDate, dream.status)) area.overdueDreams += 1;
    if (dream.status !== 'COMPLETED' && dream.targetDate && (!area.nextTarget || dream.targetDate < area.nextTarget)) {
      area.nextTarget = dream.targetDate;
    }
  }

  for (const goal of goals) {
    const areaId = areaOfDream.get(goal.dreamId);
    const area = areaId === undefined ? undefined : areas.get(areaId);
    if (goal.archived || areaId === undefined || !area) continue;
    area.goals += 1;
    hundredths.set(areaId, (hundredths.get(areaId) ?? 0) + Math.round(Number(goal.progressPercent) * 100));
  }
  for (const [areaId, sum] of hundredths) {
    const area = areas.get(areaId);
    if (area) area.progress = Math.round(sum / (area.goals * 100));
  }
  return areas;
}

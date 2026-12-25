import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { GrowthDashboard } from '../../types/growth';

export type GrowthWeek = { week: string; days: number; diligence: number | null; steps: number | null; tasks: number | null };

/** V67 (GW-FR-12): 12 weeks, the current week last and labelled "This week"; nothing to measure is a gap. */
export function growthWeeks(growth: GrowthDashboard): GrowthWeek[] {
  return growth.weeks.map((point, index) => ({
    week: index === growth.weeks.length - 1 ? tr('This week') : formatDate(new Date(`${point.weekStart}T00:00:00`), { year: false }),
    days: point.completeDays ?? 0,
    diligence: point.taskDiligencePercent ?? null,
    steps: point.stepsDonePercent ?? null,
    tasks: point.tasksDonePercent ?? null,
  }));
}

/** Is there anything to draw in the Progress chart? An empty 12 weeks drew bare axes. */
export const hasProgress = (weeks: GrowthWeek[]) => weeks.some((point) => point.diligence != null || point.steps != null || point.tasks != null);

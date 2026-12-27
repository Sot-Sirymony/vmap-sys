import type { ReportFilter } from '../api/reportApi';
import { copySavedReport, createSavedReport, listSavedReports, saveReportSections } from '../api/savedReportApi';
import type { ReportReminderStatus, SavedReport } from '../types/vision';
import { personNow } from './localDate';

/** V50 FR-50-09: a report opens with the four-step panel when its link carries this. */
export const PREPARE_PARAM = 'prepare';

/** Where a report being prepared opens. */
export function preparePath(report: SavedReport) {
  return `/vision-map/reports/${report.id}?${PREPARE_PARAM}=1`;
}

/** The newest report the user made, archived ones included; null for none. */
export function lastReport(reports: SavedReport[]): SavedReport | null {
  return [...reports].sort((first, second) => second.createdAt.localeCompare(first.createdAt))[0] ?? null;
}

/**
 * V50 FR-50-09, FR-50-12: a report in progress for the scope the user is
 * looking at, starting from the last report's sections and file language. The
 * comparison is the one chosen, or (left empty) the latest final report on the
 * same scope, as the server picks for a report in progress (RM-FR-32).
 */
export async function prepareReport(token: string, filter: ReportFilter, language: string): Promise<SavedReport> {
  const last = lastReport(await listSavedReports(token, true).catch(() => []));
  const created = await createSavedReport(token, { ...filter, language: last?.language ?? language, compareToReportId: filter.compareTo });
  const sections = last?.sections ?? [];
  if (sections.length && sections.join(',') !== created.sections.join(',')) {
    // A failure only means the sections start as all of them.
    await saveReportSections(token, created.id, sections).catch(() => undefined);
  }
  return created;
}

const sameChoices = (first: readonly string[] = [], second: readonly string[] = []) =>
  [...first].sort((a, b) => a.localeCompare(b)).join(',') === [...second].sort((a, b) => a.localeCompare(b)).join(',');

/**
 * V125 FR-125-29: the newest report in progress with exactly this scope, period and these filters, so a second press goes on
 * with it instead of leaving a copy behind. The comparison may differ: it can be changed in the report.
 */
export function reportInProgress(reports: SavedReport[], filter: ReportFilter): SavedReport | null {
  const kind = filter.dreamId ? 'DREAM' : filter.areaId ? 'AREA' : 'ALL';
  const period = filter.period ?? 'THIS_MONTH';
  return lastReport(reports.filter((report) => report.status === 'DRAFT' && !report.archived
    && report.scopeKind === kind
    && (kind !== 'DREAM' || report.dreamId === filter.dreamId)
    && (kind !== 'AREA' || report.areaId === filter.areaId)
    && report.periodKind === period
    && (period !== 'CUSTOM' || (report.periodFrom === filter.from && report.periodTo === filter.to))
    && sameChoices(report.filters?.priorities, filter.priorities)
    && sameChoices(report.filters?.healths, filter.healths)
    && (report.filters?.owner ?? '') === (filter.owner ?? '')
    && (report.filters?.includeCompleted ?? true) === (filter.includeCompleted ?? true)));
}

/**
 * V50 FR-50-13: "Prepare this month's report" from the reminder: a copy of
 * the latest final report for the next period (same scope, period length,
 * sections, language, compared with it, RM-FR-21), or the first report
 * (all dreams, this month) when there is none yet.
 */
export function prepareFromReminder(token: string, status: ReportReminderStatus, language: string): Promise<SavedReport> {
  return status.latestFinalId ? copySavedReport(token, status.latestFinalId) : prepareReport(token, {}, language);
}

/** V50 FR-50-13: "Not this time" hides the reminder until the next period. */
export function reminderPeriodKey(cadence: ReportReminderStatus['cadence'], today = personNow()) {
  if (cadence === 'MONTHLY') return `${today.getFullYear()}-${today.getMonth() + 1}`;
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return `${monday.getFullYear()}-${monday.getMonth() + 1}-${monday.getDate()}`;
}

import { tr } from '../../i18n/translate';
import type { Goal, TaskItem, VisionStep } from '../../types/vision';
import { priorityLabels, workStatusLabels } from '../../utils/enumLabels';

type AnyRecord = Partial<TaskItem & VisionStep & Goal>;

/** V135 (FR-135-09): what Copy details and Export as JSON give: the record's own fields, without ids or account data. */
export function recordSheet(kind: 'task' | 'step' | 'goal', record: AnyRecord, path: (string | undefined)[]) {
  return {
    kind, code: record.code, title: record.title, path: path.filter(Boolean), status: record.status, priority: record.priority,
    owner: record.owner, startDate: record.startDate ?? undefined,
    [kind === 'task' ? 'dueDate' : 'targetDate']: (kind === 'task' ? record.dueDate : record.targetDate) ?? undefined,
    progressPercent: Math.round(Number(record.progressPercent ?? 0)), description: record.description || undefined,
    nextAction: record.nextAction || undefined, blockerReason: record.blockerReason || undefined,
    successCriteria: record.successCriteria || undefined, whatIsMissing: record.resources || undefined,
  };
}

export function recordText(sheet: ReturnType<typeof recordSheet>) {
  const dates = sheet as { dueDate?: string; targetDate?: string };
  const lines: [string, string | undefined][] = [
    [tr('Status'), sheet.status && workStatusLabels[sheet.status]],
    [tr('Priority'), sheet.priority && priorityLabels[sheet.priority]],
    [tr('Owner'), sheet.owner],
    [tr('Start date'), sheet.startDate],
    [sheet.kind === 'task' ? tr('Due date') : tr('Target date'), dates.dueDate ?? dates.targetDate],
    [tr('Progress'), `${sheet.progressPercent}%`],
    [tr('Description'), sheet.description],
    [tr('Next action'), sheet.nextAction],
    [tr('Blocker reason'), sheet.blockerReason],
    [tr("How you'll know it's done"), sheet.successCriteria],
    [tr('What is missing, and who or what could supply it?'), sheet.whatIsMissing],
  ];
  return [`${sheet.code} ${sheet.title}`, sheet.path.join(' / '), ...lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)]
    .filter(Boolean).join('\n');
}

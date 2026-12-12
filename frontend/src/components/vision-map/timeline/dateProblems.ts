import type { TimelineRow } from '../../../utils/timeline';
import { overrunDays } from './timelineText';

/**
 * FR-49-08: the three date rules the Date problems panel checks. They read
 * the rows `utils/timeline.ts` built, so they use the same worked-out dates
 * and the same "late" rule as the bars (NFR-49-03).
 *
 * - late: ends before today, not completed (BR-9; only an entered end date)
 * - after-parent: ends after the goal, step or dream it belongs to
 * - out-of-order: a step ends before the step numbered before it
 */
export type DateProblemKind = 'late' | 'after-parent' | 'out-of-order';
export const DATE_PROBLEM_KINDS: DateProblemKind[] = ['late', 'after-parent', 'out-of-order'];

export type DateProblem = {
  key: string;
  kind: DateProblemKind;
  row: TimelineRow;
  /** Days late, past the parent, or before the previous step. */
  days: number;
  /** after-parent: the parent; out-of-order: the previous step. */
  other?: TimelineRow;
  /** The day a "Move to" fix sets as the row's end, when the rule suggests one. */
  suggestedEnd?: number;
};

export function findDateProblems(rows: TimelineRow[]): DateProblem[] {
  const live = rows.filter((row) => !row.archived);
  const byKey = new Map(live.map((row) => [row.key, row]));
  const problems: DateProblem[] = [];
  for (const row of live) {
    if (row.overdueDays > 0) {
      problems.push({ key: `late-${row.key}`, kind: 'late', row, days: row.overdueDays });
    }
    const parent = row.parentKey ? byKey.get(row.parentKey) : undefined;
    if (row.overrunFrom !== null && parent && row.status !== 'COMPLETED') {
      problems.push({ key: `parent-${row.key}`, kind: 'after-parent', row, days: overrunDays(row), other: parent, suggestedEnd: row.overrunFrom - 1 });
    }
  }
  // Steps come in sequence-number order under their goal; only entered end dates are compared.
  let previous: TimelineRow | undefined;
  for (const row of live) {
    if (row.kind !== 'step') continue;
    if (previous && previous.parentKey === row.parentKey && !previous.endWorkedOut && !row.endWorkedOut
      && row.end < previous.end && row.status !== 'COMPLETED') {
      problems.push({ key: `order-${row.key}`, kind: 'out-of-order', row, days: previous.end - row.end, other: previous, suggestedEnd: previous.end });
    }
    previous = row;
  }
  return problems;
}

/** The problems grouped by rule, in panel order, with empty groups left out (R-04). */
export function groupDateProblems(problems: DateProblem[]) {
  return DATE_PROBLEM_KINDS
    .map((kind) => ({ kind, items: problems.filter((problem) => problem.kind === kind) }))
    .filter((group) => group.items.length > 0);
}

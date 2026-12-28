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
 * - before-parent (V112): starts before the start of what it belongs to
 * - before-wait (V112): a step starts before the step it starts after has ended
 */
export type DateProblemKind = 'late' | 'after-parent' | 'out-of-order' | 'before-parent' | 'before-wait';
export const DATE_PROBLEM_KINDS: DateProblemKind[] = ['late', 'after-parent', 'out-of-order', 'before-parent', 'before-wait'];

export type DateProblem = {
  key: string;
  kind: DateProblemKind;
  row: TimelineRow;
  /** Days late, past the parent, before the previous step, or too early a start. */
  days: number;
  /** after-parent: the parent; out-of-order: the previous step. */
  other?: TimelineRow;
  /** The day a "Move to" fix sets as the row's end, when the rule suggests one. */
  suggestedEnd?: number;
  /** V112 (FR-112-28): the day a fix may set as the row's start. */
  suggestedStart?: number;
  /** V112 (FR-112-28): what the row and `other` belong to, and the latest end under the row. */
  parent?: TimelineRow;
  otherParent?: TimelineRow;
  latestChildEnd?: number;
};

export function findDateProblems(rows: TimelineRow[]): DateProblem[] {
  const live = rows.filter((row) => !row.archived);
  const byKey = new Map(live.map((row) => [row.key, row]));
  const latestChildEnd = new Map<string, number>();
  for (const row of live) {
    for (let key = row.parentKey; key; key = byKey.get(key)?.parentKey ?? null) {
      latestChildEnd.set(key, Math.max(row.end, latestChildEnd.get(key) ?? row.end));
    }
  }
  const parentOf = (row?: TimelineRow) => (row?.parentKey ? byKey.get(row.parentKey) : undefined);
  const problems: DateProblem[] = [];
  const add = (problem: DateProblem) => problems.push({
    ...problem, parent: parentOf(problem.row), otherParent: parentOf(problem.other), latestChildEnd: latestChildEnd.get(problem.row.key),
  });
  for (const row of live) {
    if (row.overdueDays > 0) {
      add({ key: `late-${row.key}`, kind: 'late', row, days: row.overdueDays });
    }
    const parent = parentOf(row);
    if (row.overrunFrom !== null && parent && row.status !== 'COMPLETED') {
      add({ key: `parent-${row.key}`, kind: 'after-parent', row, days: overrunDays(row), other: parent, suggestedEnd: row.overrunFrom - 1 });
    }
    // V112 (FR-112-26): only entered dates are compared.
    if (row.status === 'COMPLETED' || row.startWorkedOut) continue;
    if (parent && !parent.startWorkedOut && row.start < parent.start) {
      add({ key: `early-${row.key}`, kind: 'before-parent', row, days: parent.start - row.start, other: parent,
        ...(parent.start <= row.end ? { suggestedStart: parent.start } : {}) });
    }
    const awaited = row.startsAfterKey ? byKey.get(row.startsAfterKey) : undefined;
    if (awaited && !awaited.endWorkedOut && row.start < awaited.end) {
      add({ key: `wait-${row.key}`, kind: 'before-wait', row, days: awaited.end - row.start, other: awaited,
        ...(awaited.end <= row.end ? { suggestedStart: awaited.end } : {}) });
    }
  }
  // Steps come in sequence-number order under their goal; only entered end dates are compared.
  let previous: TimelineRow | undefined;
  for (const row of live) {
    if (row.kind !== 'step') continue;
    if (previous && previous.parentKey === row.parentKey && !previous.endWorkedOut && !row.endWorkedOut
      && row.end < previous.end && row.status !== 'COMPLETED') {
      add({ key: `order-${row.key}`, kind: 'out-of-order', row, days: previous.end - row.end, other: previous, suggestedEnd: previous.end });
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

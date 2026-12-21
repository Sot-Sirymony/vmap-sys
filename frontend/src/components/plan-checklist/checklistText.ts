import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { PlanRowState, PlanStatusStage, PlanSummary } from '../../types/vision';

/** V54 (FR-54-04): the core rows decide "plan ready"; the others make it stronger. */
export const CORE_KEYS = ['STATEMENT', 'GOALS', 'STEPS', 'DATES'] as const;
export const EXTRA_KEYS = ['STRENGTHS', 'INNER', 'RESOURCES', 'PEOPLE'] as const;
export const NOTHING_NEEDED_ROWS = new Set(['RESOURCES', 'PEOPLE']);

/** What each row checks (FR-54-06: Dates, no longer "Owners and dates"). */
export const ROW_NAMES: Record<string, string> = {
  STATEMENT: 'Dream statement',
  STRENGTHS: 'Strengths and gaps',
  INNER: 'Inner blockers',
  GOALS: 'Goals',
  STEPS: 'Steps',
  DATES: 'Dates',
  RESOURCES: 'Resources needed',
  PEOPLE: 'People',
};

export function groupOf(stage: PlanStatusStage): 'CORE' | 'EXTRA' {
  return stage.group ?? ((CORE_KEYS as readonly string[]).includes(stage.key) ? 'CORE' : 'EXTRA');
}

export function stateOf(stage: PlanStatusStage): PlanRowState {
  return stage.state ?? (stage.done ? 'DONE' : 'TODO');
}

/** The rows of one group, in the V54 order, whatever order the server sends. */
export function rowsOf(stages: PlanStatusStage[], group: 'CORE' | 'EXTRA'): PlanStatusStage[] {
  const order: readonly string[] = group === 'CORE' ? CORE_KEYS : EXTRA_KEYS;
  return stages.filter((stage) => groupOf(stage) === group)
    .sort((left, right) => order.indexOf(left.key) - order.indexOf(right.key));
}

function plural(count: number, one: string, many: string) {
  return tr(count === 1 ? one : many, { count });
}

/**
 * V54 (FR-54-10): the row's one-line detail, written here from the server's
 * numbers so every word is in the user's language. Falls back to the
 * server's English detail for an older server.
 */
export function rowDetail(stage: PlanStatusStage): string {
  const numbers = stage.numbers;
  const state = stateOf(stage);
  if (state === 'NOTHING_NEEDED') {
    const on = stage.nothingNeededOn ? formatDate(new Date(`${stage.nothingNeededOn}T00:00:00`), { year: true }) : '';
    return on ? tr('Nothing needed for now · {date}', { date: on }) : tr('Nothing needed for now');
  }
  if (!numbers && !['STATEMENT', 'RESOURCES', 'PEOPLE'].includes(stage.key)) {
    return tr(stage.detail);
  }
  const done = state === 'DONE';
  const count = (key: string) => numbers?.[key] ?? 0;
  switch (stage.key) {
    case 'STATEMENT':
      // V56 (Q-56-6): the shared clarity check, as the row's detail; the row's state is unchanged.
      if (done && count('unclearParts') > 0) {
        return plural(count('unclearParts'), 'Written. {count} part could still be clearer.', 'Written. {count} parts could still be clearer.');
      }
      return tr(done ? 'Why it matters and what success looks like are written.' : 'Write why it matters and what success looks like.');
    case 'STRENGTHS':
      if (done) return tr('What you bring and what you lack are written, and every important gap is covered.');
      if (count('uncoveredGaps') > 0) {
        return plural(count('uncoveredGaps'), '{count} important gap still without a way to cover it.',
          '{count} important gaps still without a way to cover it.');
      }
      // V79 (FR-79-04): an important item still without a real example keeps the stage open.
      if (count('missingExamples') > 0) {
        return plural(count('missingExamples'), '{count} important item still without a real example.',
          '{count} important items still without a real example.');
      }
      return tr(count('started') > 0 ? 'Add at least one strength and one weakness.'
        : 'Take an honest look at what you bring and what you lack for this dream.');
    case 'INNER':
      return done ? plural(count('innerBlockers'), '{count} inner blocker named.', '{count} inner blockers named.')
        : tr('Name what might hold you back inside, with one short practice.');
    case 'GOALS':
      return done ? plural(count('goals'), '{count} goal in place.', '{count} goals in place.') : tr('Add the major results this dream needs.');
    case 'STEPS':
      if (done) return plural(count('steps'), '{count} step in place.', '{count} steps in place.');
      return count('goals') > 0
        ? plural(count('goalsWithoutSteps'), '{count} goal still without steps.', '{count} goals still without steps.')
        : tr('Add goals first.');
    case 'DATES':
      if (done) return tr('Every step has a date.');
      return count('undatedSteps') > 0
        ? plural(count('undatedSteps'), '{count} step still without a date.', '{count} steps still without a date.')
        : tr('Add steps first.');
    case 'RESOURCES':
      return tr(done ? 'What is missing has been recorded.' : 'Record what is missing as an obstacle on this dream.');
    case 'PEOPLE':
      return tr(done ? 'A partner is linked to this dream or one of its goals.' : 'Link a partner or mentor to this dream or one of its goals.');
    default:
      return tr(stage.detail);
  }
}

/** How many missing items there are in all, for "and {n} more" (FR-54-07). */
export function missingTotal(stage: PlanStatusStage): number {
  if (stage.key === 'STEPS') return stage.numbers?.goalsWithoutSteps ?? stage.missing?.length ?? 0;
  if (stage.key === 'DATES') return stage.numbers?.undatedSteps ?? stage.missing?.length ?? 0;
  return stage.missing?.length ?? 0;
}

/** FR-54-02: "Core 3 of 4" or "Core plan ready". */
export function coreLabel(summary: Pick<PlanSummary, 'coreDone' | 'coreTotal' | 'planReady'>): string {
  return summary.planReady ? tr('Core plan ready') : tr('Core {done} of {total}', { done: summary.coreDone, total: summary.coreTotal });
}

/**
 * FR-54-02: without ?dreamId, the dream changed most recently whose core
 * plan is not complete; else the first dream.
 */
export function dreamThatNeedsWork(summaries: PlanSummary[]): number | undefined {
  const open = summaries.filter((summary) => !summary.planReady)
    .sort((left, right) => (right.updatedAt ?? '').localeCompare(left.updatedAt ?? ''));
  return open[0]?.dreamId ?? summaries[0]?.dreamId;
}

/** FR-54-16 (the BRD 51 FR-51-16 rule): "{dream title}_plan_{yyyy-mm-dd}.pdf", any script kept. */
export function planPdfName(title: string, isoDate: string): string {
  let safe = title.normalize('NFC').trim().replace(/\s+/g, '_').replace(/[^\p{L}\p{M}\p{N}_-]/gu, '').replace(/_+/g, '_');
  const points = Array.from(safe);
  if (points.length > 80) safe = points.slice(0, 80).join('');
  if (!safe.replace(/[_-]/g, '')) safe = 'dream';
  return `${safe}_plan_${isoDate}.pdf`;
}

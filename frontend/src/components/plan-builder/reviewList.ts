import type { AcceptedItem, DraftIssue, Dream, PlanDraftContent, PlanRule } from '../../types/vision';
import { tr } from '../../i18n/translate';
import { type Problem, locateKey, problemFromIssue } from './problems';

/** V76 (FR-76-45, FR-76-49, FR-76-50): the one Before you add list, worked out from the draft and the last check. */

/** V31 (section 5.1): what each rule checks, in plain words. */
export const RULE_NAMES: Record<PlanRule, string> = {
  'R-01': 'Every item is in the right place',
  'R-02': 'The dream and goals are clear and measurable',
  'R-03': 'Steps and tasks are complete',
  'R-04': 'Dates fit together',
  'R-05': 'Blockers are in the right place',
  'R-06': 'Gaps point to the right kind of helper',
  'R-07': 'Every suggested detail is confirmed by you',
  'R-08': 'The check is up to date',
};

/** The items the user chose to keep, each with what it looked like then. */
export type Kept = Record<string, string>;

export type Place = { key: string; title: string; items: Problem[] };

/**
 * What a kept item looked like: its problem and its own fields, without what
 * is under it. When either changes, the choice to keep it no longer counts.
 */
export function fingerprint(content: PlanDraftContent, problem: Problem, dream?: Dream): string {
  const key = problem.issue?.itemKey;
  // An item about the dream itself is read from the dream.
  let item: unknown = dream && [dream.title, dream.whyImportant, dream.successDefinition, dream.targetDate, dream.priority];
  for (const goal of content.goals) {
    if (goal.key === key) {
      item = { ...goal, steps: undefined };
    }
    for (const step of goal.steps) {
      if (step.key === key) {
        item = { ...step, tasks: undefined };
      }
      item = step.tasks.find((task) => task.key === key) ?? item;
    }
  }
  return `${problem.message}|${JSON.stringify(item)}`;
}

export function isKept(content: PlanDraftContent, kept: Kept, problem: Problem, dream?: Dream) {
  return kept[problem.id] === fingerprint(content, problem, dream);
}

/** FR-76-50: the kept items as the server reads them. */
export function acceptedItems(content: PlanDraftContent, kept: Kept, problems: Problem[], dream?: Dream): AcceptedItem[] {
  return problems.filter((problem) => problem.level === 'warning' && isKept(content, kept, problem, dream))
    .map((problem) => problem.issue).filter((issue): issue is DraftIssue & { rule: PlanRule } => !!issue?.rule)
    .map((issue) => ({ rule: issue.rule, kind: issue.kind, itemKey: issue.itemKey ?? null }));
}

/** FR-76-45: an AI review item sits with the ideas and never blocks (BR-76-06). */
export function aiProblems(content: PlanDraftContent, issues: DraftIssue[]): Problem[] {
  return issues.map((issue) => ({ ...problemFromIssue(content, issue), id: aiId(issue), level: 'info' as const }));
}

export const aiId = (issue: DraftIssue) => `ai:${issue.kind}:${issue.itemKey}`;

/** FR-76-45: items by place: the dream, then each goal, then each of its steps, in the draft's own order. */
export function byPlace(content: PlanDraftContent, dreamTitle: string, problems: Problem[]): Place[] {
  const places = new Map<string, Place>([['dream', { key: 'dream', title: tr('Dream: {title}', { title: dreamTitle }), items: [] }]]);
  for (const goal of content.goals) {
    const goalTitle = goal.title.trim() || tr('Untitled');
    places.set(goal.key, { key: goal.key, title: tr('Goal: {title}', { title: goalTitle }), items: [] });
    for (const step of goal.steps) {
      places.set(step.key, { key: step.key, title: `${goalTitle} › ${step.title.trim() || tr('Untitled')}`, items: [] });
    }
  }
  for (const problem of problems) {
    const where = locateKey(content, problem.issue?.itemKey ?? problem.target.itemKey);
    const fallback = locateKey(content, problem.target.itemKey);
    const key = where.stepKey ?? fallback.stepKey ?? where.goalKey ?? problem.target.goalKey ?? 'dream';
    (places.get(key) ?? places.get('dream'))?.items.push(problem);
  }
  return [...places.values()].filter((place) => place.items.length > 0);
}

/** FR-76-49: why Add plan can't be pressed yet, and the part of the page it is about. */
export type AddState = { ready: boolean; reason: string; target?: 'pb-needs-fixing' | 'pb-your-call' };

export function addState({ total, busy, error, current, fixing, calls }: {
  total: number; busy: boolean; error: boolean; current: boolean; fixing: number; calls: number;
}): AddState {
  if (total === 0) {
    return { ready: false, reason: tr('Nothing new to add') };
  }
  if (error) {
    return { ready: false, reason: tr('Could not check your plan.') };
  }
  if (!current) {
    return { ready: false, reason: tr('Checking…') };
  }
  if (fixing > 0) {
    return { ready: false, target: 'pb-needs-fixing', reason: fixing === 1 ? tr('1 item needs fixing') : tr('{count} items need fixing', { count: fixing }) };
  }
  if (calls > 0) {
    return { ready: false, target: 'pb-your-call', reason: calls === 1 ? tr('1 item needs your call') : tr('{count} items need your call', { count: calls }) };
  }
  return { ready: !busy, reason: '' };
}

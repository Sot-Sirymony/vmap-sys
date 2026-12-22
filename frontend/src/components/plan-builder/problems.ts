import type { DraftIssue, Dream, PlanDraftContent, VisionStep } from '../../types/vision';
import { formatDate } from '../../i18n/formatDate';
import { type BuilderStage, STAGES, acceptedGaps, isAfterStep, missingDreamParts } from './draftModel';

/**
 * V53 (FR-53-02, FR-53-05, FR-53-06, BR-53-15): what still needs fixing in
 * the draft, where it is, and how each stage stands. Everything here is
 * worked out from the draft and the server's last rule check (R-01 to R-08);
 * nothing is kept by hand. Hiding a problem changes only what is shown, never
 * what Add plan checks (NFR-53-04).
 */

/** The field Show me focuses. Each matches an element id made by fieldId. */
export type FixField =
  | 'title' | 'owner' | 'date' | 'success' | 'reason' | 'priority' | 'approve' | 'add' | 'gap' | 'resources'
  | 'addhelper' | 'role' | 'link' | 'conflict' | 'hours' | 'dream' | 'inner' | 'details' | 'why' | 'after';

/** Fields that sit under a step's More details (FR-53-11). */
export const DETAIL_FIELDS: FixField[] = ['priority', 'after'];

export type FixTarget = {
  stage: BuilderStage;
  /** The goal to show in Steps and Tasks (FR-53-10). */
  goalKey?: string;
  /** The goal, step, task, helper or risk the field belongs to. */
  itemKey?: string;
  field?: FixField;
};

export type Problem = {
  id: string;
  /** error: must be fixed to add. warning: worth a look (accept or fix). info: advice. */
  level: 'error' | 'warning' | 'info';
  stage: BuilderStage;
  /** English text for tr(), with {values}. */
  message: string;
  values: Record<string, string | number>;
  /** The item's title, shown before the message. */
  title?: string | null;
  target: FixTarget;
  /** The server rule issue this came from, if any. */
  issue?: DraftIssue;
};

/** The id of a field Show me can focus. */
export function fieldId(itemKey: string | undefined, field: FixField | undefined) {
  return `pb-${itemKey ?? 'stage'}-${field ?? 'top'}`;
}

/** Field checks made on the device, so the list updates as the user types. The server checks the same again. */
const LOCAL_KINDS = new Set(['MISSING_TITLE', 'MISSING_OWNER', 'MISSING_DATE', 'BLOCKED_NO_REASON', 'GAP_NO_NOTE', 'TASK_AFTER_STEP']);

/** Where a key sits in the draft: the goal, and what kind of item it is. */
export function locateKey(content: PlanDraftContent, key: string | null | undefined):
  { goalKey?: string; kind: 'GOAL' | 'STEP' | 'TASK' | 'HELPER' | 'RISK' | null; stepKey?: string } {
  if (!key) {
    return { kind: null };
  }
  for (const goal of content.goals) {
    if (goal.key === key) {
      return { goalKey: goal.key, kind: 'GOAL' };
    }
    for (const step of goal.steps) {
      if (step.key === key) {
        return { goalKey: goal.key, kind: 'STEP', stepKey: step.key };
      }
      if ((step.gaps ?? []).some((gap) => gap.key === key)) {
        return { goalKey: goal.key, kind: 'STEP', stepKey: step.key };
      }
      if (step.tasks.some((task) => task.key === key || task.gap?.key === key)) {
        return { goalKey: goal.key, kind: 'TASK', stepKey: step.key };
      }
    }
  }
  const helper = (content.helpers ?? []).find((item) => item.key === key);
  if (helper) {
    return { ...linkedGoal(content, helper.linkKey), kind: 'HELPER' };
  }
  const risk = (content.risks ?? []).find((item) => item.key === key);
  if (risk) {
    return { ...linkedGoal(content, risk.linkKey), kind: 'RISK' };
  }
  return { kind: null };
}

/** The goal (and step) a helper or risk is tied to. A risk may point at "newstep:{goalKey}". */
function linkedGoal(content: PlanDraftContent, linkKey?: string | null): { goalKey?: string; stepKey?: string } {
  if (!linkKey) {
    return {};
  }
  const key = linkKey.startsWith('newstep:') ? linkKey.slice('newstep:'.length) : linkKey;
  for (const goal of content.goals) {
    if (goal.key === key) {
      return { goalKey: goal.key };
    }
    if (goal.steps.some((step) => step.key === key)) {
      return { goalKey: goal.key, stepKey: key };
    }
  }
  return {};
}

/** V53 (FR-53-05): the field checks on new items, worked out at once on the device. */
export function localProblems(content: PlanDraftContent): Problem[] {
  const out: Problem[] = [];
  const add = (stage: BuilderStage, message: string, title: string | null, target: Omit<FixTarget, 'stage'>, values = {}) =>
    out.push({ id: `local:${target.itemKey}:${target.field}`, level: 'error', stage, message, values, title, target: { stage, ...target } });
  for (const goal of content.goals) {
    if (goal.existingId == null && !goal.title.trim()) {
      add('GOALS', 'This goal has no title.', null, { goalKey: goal.key, itemKey: goal.key, field: 'title' });
    }
    for (const step of goal.steps) {
      const stepTitle = step.title.trim() || null;
      if (step.existingId == null) {
        if (!step.title.trim()) {
          add('STEPS', 'This step has no title.', null, { goalKey: goal.key, itemKey: step.key, field: 'title' });
        }
        if (!step.owner.trim()) {
          add('STEPS', 'This step has no owner.', stepTitle, { goalKey: goal.key, itemKey: step.key, field: 'owner' });
        }
        // V53 (FR-53-07, Q-53-5): a step's date is asked for on When, not before.
        if (!step.targetDate) {
          add('WHEN', 'This step has no date.', stepTitle, { goalKey: goal.key, itemKey: step.key, field: 'date' });
        }
      }
      // V76 (FR-76-06): a gap says what exactly is missing; it becomes the obstacle's title.
      for (const gap of acceptedGaps(step)) {
        if (!gap.note.trim()) {
          add('STEPS', 'A gap on this step does not say what is missing.', stepTitle, { goalKey: goal.key, itemKey: gap.key, field: 'gap' });
        }
      }
      for (const task of step.tasks) {
        const taskTitle = task.title.trim() || null;
        if (!task.title.trim()) {
          add('TASKS', 'This task has no title.', null, { goalKey: goal.key, itemKey: task.key, field: 'title' });
        }
        if (!task.owner.trim()) {
          add('TASKS', 'This task has no owner.', taskTitle, { goalKey: goal.key, itemKey: task.key, field: 'owner' });
        }
        if (!task.dueDate) {
          add('WHEN', 'This task has no date.', taskTitle, { goalKey: goal.key, itemKey: task.key, field: 'date' });
        }
        // V76 (FR-76-22): a Must at once, as on the server. A saved step's own date is the server's to check.
        if (step.existingId == null && isAfterStep(task, step.targetDate)) {
          add('WHEN', "This task is due after its step's date ({date}).", taskTitle, { goalKey: goal.key, itemKey: task.key, field: 'conflict' },
            { date: formatDate(new Date(`${step.targetDate}T00:00:00`), { year: true }) });
        }
        if (task.gap && !task.gap.note.trim()) {
          add('TASKS', "This task can't start yet but does not say why.", taskTitle, { goalKey: goal.key, itemKey: task.key, field: 'gap' });
        }
      }
    }
  }
  for (const helper of content.helpers ?? []) {
    if (helper.partnerId == null && !(helper.name ?? '').trim() && !helper.role.trim()) {
      add('STEPS', 'A new helper needs a name or a role.', null, { ...linkedGoal(content, helper.linkKey), itemKey: helper.key, field: 'role' });
    }
  }
  for (const risk of content.risks ?? []) {
    if (!risk.title.trim()) {
      add('STEPS', 'A risk needs a title.', null, { ...linkedGoal(content, risk.linkKey), itemKey: risk.key, field: 'title' });
    }
  }
  return out;
}

const KIND_FIELD: Record<string, FixField> = {
  MISSING_TITLE: 'title', MISSING_OWNER: 'owner', GOAL_NO_MEASURE: 'success', GOAL_NO_DATE: 'date', GOAL_NOT_APPROVED: 'approve',
  NO_STEPS: 'add', COMPLEX_NO_TASKS: 'add', TASK_NO_PRIORITY: 'priority', BLOCKED_NO_REASON: 'gap', GAP_NO_KIND: 'gap',
  GAP_NO_HELPER: 'gap', MISSING_RESOURCE: 'resources', WAITS_IN_LOOP: 'after', RISK_NOT_ON_STEP: 'link', AI_UNCHANGED: 'approve',
  INNER_SKIPPED: 'inner',
};

/** The stage that holds the field a server rule issue is about. */
export function issueStage(content: PlanDraftContent, issue: DraftIssue): BuilderStage {
  // V57 (D-57-1): R-05 belongs to the Inner blockers step.
  if (issue.kind === 'INNER_SKIPPED') {
    return 'INNER';
  }
  if (issue.itemType === 'DREAM') {
    return 'DREAM';
  }
  if (issue.kind === 'WAITS_IN_LOOP') {
    return 'STEPS';
  }
  if (issue.rule === 'R-04' && issue.kind !== 'GOAL_NO_DATE') {
    return 'WHEN';
  }
  if (issue.kind === 'NO_STEPS') {
    return 'STEPS';
  }
  if (issue.kind === 'COMPLEX_NO_TASKS') {
    return 'TASKS';
  }
  const kind = issue.itemType ?? locateKey(content, issue.itemKey).kind;
  switch (kind) {
    case 'GOAL':
      return 'GOALS';
    case 'STEP':
    case 'RISK':
    case 'HELPER':
      return 'STEPS';
    case 'TASK':
      return 'TASKS';
    default:
      return issue.kind === 'TOO_MANY_GOALS' ? 'GOALS' : 'REVIEW';
  }
}

/** V56 (FR-56-04): Show me on a dream check opens the part of the dream card it is about. */
const DREAM_KIND_FIELD: Record<string, FixField> = {
  DREAM_NO_TITLE: 'title', DREAM_VAGUE_TITLE: 'title', DREAM_NO_WHY: 'why', DREAM_SHORT_WHY: 'why',
  DREAM_NO_SUCCESS: 'success', DREAM_SUCCESS_NOT_MEASURABLE: 'success', DREAM_NO_DATE: 'date', DREAM_DATE_PASSED: 'date',
  DREAM_NO_PRIORITY: 'priority',
};

/** V76: the first gap of the step a gap issue is about. */
function gapFor(content: PlanDraftContent, issue: DraftIssue) {
  const step = content.goals.flatMap((goal) => goal.steps).find((item) => item.key === issue.itemKey);
  return step && acceptedGaps(step).find((gap) => (issue.kind === 'GAP_NO_KIND' ? !gap.kind : !(gap.helpers ?? []).length));
}

/** V53 (FR-53-05): a server rule issue as a problem with a place to go. */
export function problemFromIssue(content: PlanDraftContent, issue: DraftIssue): Problem {
  const stage = issueStage(content, issue);
  const where = locateKey(content, issue.itemKey);
  let field: FixField | undefined = KIND_FIELD[issue.kind];
  let itemKey: string | undefined = issue.itemKey ?? undefined;
  if (issue.itemType === 'DREAM') {
    field = issue.kind === 'INNER_SKIPPED' ? 'inner' : DREAM_KIND_FIELD[issue.kind] ?? 'dream';
    itemKey = 'dream';
  } else if (stage === 'WHEN') {
    field = 'conflict';
  }
  // V76: an issue about a gap opens that gap.
  if (issue.itemType !== 'TASK' && (issue.kind === 'GAP_NO_KIND' || issue.kind === 'GAP_NO_HELPER')) {
    const gap = gapFor(content, issue);
    itemKey = gap?.key ?? itemKey;
    field = gap ? 'gap' : 'resources';
  }
  const level = issue.level === 'MUST' ? 'error' : issue.level === 'SHOULD' ? 'warning' : 'info';
  return {
    id: `rule:${issue.rule ?? ''}:${issue.kind}:${issue.itemKey ?? ''}`,
    level,
    stage,
    message: issue.problem,
    values: {},
    title: issue.itemTitle,
    target: { stage, goalKey: where.goalKey, itemKey, field },
    issue,
  };
}

/**
 * V53 (FR-53-05): every problem in the draft, errors first, in stage order.
 * Field checks come from the device; the other rules from the server's last
 * check (issues), without the field checks the device already made.
 */
export function planProblems(content: PlanDraftContent, issues: DraftIssue[]): Problem[] {
  const rules = issues.filter((issue) => !issue.fromAi);
  const savedStep = new Set(content.goals.flatMap((goal) => goal.steps).filter((step) => step.existingId != null).map((step) => step.key));
  const local = (issue: DraftIssue) => LOCAL_KINDS.has(issue.kind) && !(issue.kind === 'TASK_AFTER_STEP' && savedStep.has(issue.parentKey ?? '')) && (issue.itemType === 'GOAL' || issue.itemType === 'STEP' || issue.itemType === 'TASK');
  const fromServer = rules.filter((issue) => !local(issue)).map((issue) => problemFromIssue(content, issue));
  // A field check the server made too keeps its rule and one-click fix (such as Make it mine).
  const byKey = new Map(rules.filter(local).map((issue) => [`${issue.itemKey}:${issue.kind}`, issue]));
  const kindOf: Partial<Record<FixField, string>> = { title: 'MISSING_TITLE', owner: 'MISSING_OWNER', date: 'MISSING_DATE', gap: 'BLOCKED_NO_REASON',
    conflict: 'TASK_AFTER_STEP' };
  const fromDevice = localProblems(content).map((problem) => {
    const kind = problem.target.field ? kindOf[problem.target.field] : undefined;
    const issue = kind ? byKey.get(`${problem.target.itemKey}:${kind}`) : undefined;
    return issue ? { ...problem, issue } : problem;
  });
  const order = (stage: BuilderStage) => STAGES.findIndex((item) => item.id === stage);
  const rank = { error: 0, warning: 1, info: 2 } as const;
  return [...fromDevice, ...fromServer]
    .sort((left, right) => rank[left.level] - rank[right.level] || order(left.stage) - order(right.stage));
}

/**
 * V53 (FR-53-06): a problem shows only for a stage the user has opened or
 * passed; Check and add shows them all.
 */
export function visibleProblems(problems: Problem[], furthest: number, current: BuilderStage): Problem[] {
  if (current === 'REVIEW') {
    return problems;
  }
  return problems.filter((problem) => STAGES.findIndex((item) => item.id === problem.stage) <= furthest);
}

export type StageMark = { state: 'done' | 'todo' | 'fix'; count: number; nothingNeeded?: boolean;
  /** V56 (Q-56-2): Your dream is done because the user chose Plan anyway, not because every part is clear. */
  plannedAnyway?: boolean;
  /** V57 (FR-57-01): the user chose Skip for now on Inner blockers. */
  skipped?: boolean };

/**
 * V53 (FR-53-02): Done, To do or "{n} to fix" for each stage, from the same
 * rules the check uses. A stage with nothing needed counts as done.
 */
export function stageMarks(content: PlanDraftContent, dream: Dream, existingSteps: VisionStep[], shown: Problem[],
  dreamClear?: boolean): Record<BuilderStage, StageMark> {
  const errors = (stage: BuilderStage) => shown.filter((problem) => problem.stage === stage && problem.level === 'error').length;
  const goals = content.goals.filter((goal) => goal.existingId != null || goal.title.trim());
  const savedSteps = (goalId?: number | null) => goalId != null && existingSteps.some((step) => step.goalId === goalId && !step.archived);
  const complexNew = content.goals.flatMap((goal) => goal.steps.filter((step) => step.existingId == null && step.complex));
  const newWork = content.goals.flatMap((goal) => goal.steps.filter((step) => step.existingId == null));
  const newTasks = content.goals.flatMap((goal) => goal.steps.flatMap((step) => step.tasks));
  const done: Record<BuilderStage, { done: boolean; nothingNeeded?: boolean }> = {
    // V56 (FR-56-06, FR-56-16): done when the server's clarity check finds all four parts clear, or after Plan anyway.
    DREAM: { done: (dreamClear ?? missingDreamParts(dream).length === 0) || !!content.dreamPlannedAnyway },
    // V57 (FR-57-01): Done once the user chose Continue (Looked); Skipped is shown as its own mark.
    INNER: { done: content.innerBlockers === 'READY' },
    GOALS: { done: goals.length > 0 },
    STEPS: { done: goals.length > 0 && goals.every((goal) => goal.steps.length > 0 || savedSteps(goal.existingId)) },
    TASKS: complexNew.length === 0
      ? { done: true, nothingNeeded: true }
      : { done: complexNew.every((step) => step.tasks.length > 0) },
    WHEN: {
      done: content.reviewRhythm != null && newWork.every((step) => !!step.targetDate) && newTasks.every((task) => !!task.dueDate),
    },
    REVIEW: { done: false },
  };
  const marks = {} as Record<BuilderStage, StageMark>;
  for (const { id } of STAGES) {
    const count = errors(id);
    marks[id] = count > 0
      ? { state: 'fix', count }
      : { state: done[id].done ? 'done' : 'todo', count: 0, nothingNeeded: done[id].nothingNeeded };
  }
  if (marks.INNER.state === 'todo' && content.innerBlockers === 'SKIPPED') {
    marks.INNER = { ...marks.INNER, skipped: true };
  }
  if (marks.DREAM.state === 'done' && content.dreamPlannedAnyway && !(dreamClear ?? missingDreamParts(dream).length === 0)) {
    marks.DREAM = { ...marks.DREAM, plannedAnyway: true };
  }
  return marks;
}

/** V53 (FR-53-10): how many problems a goal has on a stage, for the goal switcher. */
export function goalProblemCount(shown: Problem[], stage: BuilderStage, goalKey: string) {
  return shown.filter((problem) => problem.level === 'error' && problem.stage === stage && problem.target.goalKey === goalKey).length;
}

import type { DraftGoal, DraftStep, DraftTask, PlanDraftContent, TaskItem, VisionStep } from '../../types/vision';
import { byStepOrder } from '../../utils/taskOrder';
import { MAX_STEP_TASKS, emptyTask, ensureStepContainer, mapStep } from './draftCore';
import { type ItemPath, splitItem } from './draftArrange';

/**
 * V76 Phase 2 (FR-76-16 to FR-76-28): the Tasks step of Build my plan. Which
 * steps need tasks, breaking a step into tasks, quick add, and the hints on a
 * task, as pure functions of the draft.
 */

/** FR-76-19: the most lines one paste adds. */
export const MAX_PASTE = 20;
const MAX_TITLE = 220;
/** FR-76-24: a task longer than this may be two. */
const LONG_TASK_HOURS = 4;

/** A step of the plan or the draft, as the Tasks step shows it. id stays the same once the step gets a place in the draft. */
export type StepRow = {
  id: string;
  goal: DraftGoal;
  title: string;
  /** Its key in the draft, if it has a place there. */
  stepKey?: string;
  existing?: VisionStep;
  draft?: DraftStep;
  complex: boolean;
  savedTasks: TaskItem[];
  /** New tasks and tasks already in the plan. */
  count: number;
  targetDate?: string | null;
  estimatedHours?: number | null;
};

export const rowId = (row: { existing?: VisionStep; stepKey?: string }) => (row.existing ? `e${row.existing.id}` : row.stepKey ?? '');

export const needsTasks = (row: StepRow) => row.complex && row.count === 0;

/** FR-76-16: a goal's steps: complex without tasks first, then complex with tasks, then simple. */
export function stepRows(goal: DraftGoal, planSteps: VisionStep[], planTasks: TaskItem[]): StepRow[] {
  const saved = goal.existingId == null ? [] : planSteps.filter((step) => step.goalId === goal.existingId && !step.archived)
    .sort((left, right) => left.sequenceNumber - right.sequenceNumber || left.id - right.id);
  const rows = [
    ...saved.map((existing): StepRow => {
      const draft = goal.steps.find((step) => step.existingId === existing.id);
      const savedTasks = planTasks.filter((task) => task.stepId === existing.id && !task.archived).sort(byStepOrder);
      const fresh = draft?.tasks.length ?? 0;
      return { id: `e${existing.id}`, goal, title: existing.title, stepKey: draft?.key, existing, draft, savedTasks, count: savedTasks.length + fresh,
        complex: existing.complex || !!draft?.makeComplex || fresh > 0, targetDate: existing.targetDate, estimatedHours: existing.estimatedHours };
    }),
    ...goal.steps.filter((step) => step.existingId == null).map((draft): StepRow => ({ id: draft.key, goal, title: draft.title, stepKey: draft.key,
      draft, savedTasks: [], count: draft.tasks.length, complex: draft.complex, targetDate: draft.targetDate, estimatedHours: draft.estimatedHours })),
  ];
  const rank = (row: StepRow) => (needsTasks(row) ? 0 : row.complex ? 1 : 2);
  return rows.map((row, index) => ({ row, index })).sort((left, right) => rank(left.row) - rank(right.row) || left.index - right.index)
    .map(({ row }) => row);
}

/**
 * FR-76-17: marks a step as needing several tasks. A step already in the plan
 * records the change, made only when the plan is added (D-76-5). The step
 * itself is not edited, so a suggested step still waits for approval.
 */
export function setNeedsTasks(content: PlanDraftContent, goalKey: string, step: { key?: string; existing?: VisionStep }, on: boolean): PlanDraftContent {
  if (step.existing) {
    const [next, key] = ensureStepContainer(content, goalKey, step.existing);
    return mapStep(next, goalKey, key, (item) => ({ ...item, makeComplex: on }));
  }
  return mapStep(content, goalKey, step.key ?? '', (item) => ({ ...item, complex: on }));
}

/** FR-76-19: one task per non-empty line, at most 20 a time and as many as the step has room for. */
export function tasksFromLines(text: string, room = MAX_STEP_TASKS): { tasks: DraftTask[]; left: number } {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const taken = lines.slice(0, Math.max(0, Math.min(MAX_PASTE, room)));
  return { tasks: taken.map((line) => ({ ...emptyTask(), title: line.slice(0, MAX_TITLE) })), left: lines.length - taken.length };
}

/** FR-76-22: ISO dates compare as text. */
export function isAfterStep(task: DraftTask, stepDate?: string | null) {
  return !!task.dueDate && !!stepDate && task.dueDate > stepDate;
}

/** FR-76-23: the hours of a step's new and saved tasks, to two decimals. */
export function taskHours(row: Pick<StepRow, 'draft' | 'savedTasks'>) {
  const hours = [...(row.draft?.tasks ?? []), ...row.savedTasks].reduce((sum, task) => sum + (Number(task.estimatedHours) || 0), 0);
  return Math.round(hours * 100) / 100;
}

/** FR-76-23: the two differ by more than a quarter of the step's estimate. */
export function hoursDiffer(total: number, estimate?: number | null) {
  return total > 0 && !!estimate && Math.abs(total - estimate) > estimate / 4;
}

// ---------- FR-76-24: a task that may be two ----------

const EN_ACTIONS = new Set(['add', 'apply', 'arrange', 'ask', 'book', 'build', 'buy', 'call', 'check', 'choose', 'clean', 'collect', 'compare',
  'contact', 'cook', 'create', 'decide', 'design', 'download', 'draft', 'edit', 'email', 'fill', 'film', 'find', 'finish', 'fix', 'get', 'go',
  'install', 'invite', 'learn', 'list', 'make', 'meet', 'order', 'organise', 'organize', 'pay', 'plan', 'practise', 'practice', 'prepare', 'print',
  'publish', 'read', 'record', 'register', 'research', 'review', 'save', 'schedule', 'search', 'sell', 'send', 'set', 'share', 'sign', 'start',
  'submit', 'take', 'talk', 'test', 'update', 'visit', 'watch', 'write']);

/** Draft list, for the Khmer reviewer to correct (docs/km-review-v76.csv). */
const KM_ACTIONS = ['សរសេរ', 'ទិញ', 'ហៅ', 'ទូរស័ព្ទ', 'ផ្ញើ', 'សួរ', 'ស្វែងរក', 'រៀបចំ', 'ពិនិត្យ', 'ជួប', 'អាន', 'រៀន', 'បង្កើត', 'ធ្វើ', 'កក់', 'បង់',
  'ទៅ', 'ជ្រើសរើស', 'ប្រមូល', 'ចុះឈ្មោះ', 'បោះពុម្ព', 'កែ'];

const firstWord = (text: string) => (/^[\p{L}]+/u.exec(text.trim())?.[0] ?? '').toLowerCase();
const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The two actions a title joins with "and" ("Call the bank and book a visit"), or null. */
export function twoActions(title: string): [string, string] | null {
  for (const match of title.matchAll(/\s+(?:and then|and)\s+/giu)) {
    const [left, right] = [title.slice(0, match.index).trim(), title.slice(match.index + match[0].length).trim()];
    if (EN_ACTIONS.has(firstWord(left)) && EN_ACTIONS.has(firstWord(right))) {
      return [left, upperFirst(right)];
    }
  }
  for (const match of title.matchAll(/ហើយនិង|រួចហើយ|ហើយ|និង/gu)) {
    const [left, right] = [title.slice(0, match.index).trim(), title.slice(match.index + match[0].length).trim()];
    if ([left, right].every((part) => KM_ACTIONS.some((action) => part.startsWith(action)))) {
      return [left, right];
    }
  }
  return null;
}

export function mayBeTwo(task: DraftTask) {
  return !task.oneTask && ((task.estimatedHours ?? 0) > LONG_TASK_HOURS || twoActions(task.title) !== null);
}

/** Splits a task in two: by its two actions when the title joins them, and its hours shared between both. */
export function splitTask(content: PlanDraftContent, path: Required<ItemPath>): PlanDraftContent {
  const step = content.goals.find((goal) => goal.key === path.goalKey)?.steps.find((item) => item.key === path.stepKey);
  if (!step || step.tasks.length >= MAX_STEP_TASKS) {
    return content;
  }
  return mapStep(splitItem(content, path), path.goalKey, path.stepKey, (split) => {
    const at = split.tasks.findIndex((task) => task.key === path.taskKey);
    const [first, second] = [split.tasks[at], split.tasks[at + 1]];
    if (!first || !second) {
      return split;
    }
    const titles = twoActions(first.title);
    const half = first.estimatedHours ? Math.round(first.estimatedHours * 50) / 100 : null;
    const tasks = [...split.tasks];
    tasks[at] = { ...first, title: titles?.[0] ?? first.title, estimatedHours: half };
    tasks[at + 1] = { ...second, title: titles?.[1] ?? '', estimatedHours: half };
    return { ...split, tasks };
  });
}

/** Undo of Remove: the task goes back where it was. */
export function restoreTask(content: PlanDraftContent, goalKey: string, stepKey: string, task: DraftTask, index: number): PlanDraftContent {
  return mapStep(content, goalKey, stepKey, (step) => {
    if (step.tasks.some((item) => item.key === task.key)) {
      return step;
    }
    const tasks = [...step.tasks];
    tasks.splice(Math.min(index, tasks.length), 0, task);
    return { ...step, tasks };
  });
}

/** FR-76-21: the owners already named in this draft, each once, without Me. */
export function ownersUsed(content: PlanDraftContent): string[] {
  const names = new Map<string, string>();
  for (const owner of content.goals.flatMap((goal) => goal.steps.flatMap((step) => [step.owner, ...step.tasks.map((task) => task.owner)]))) {
    const name = (owner ?? '').trim();
    if (name && name.toLowerCase() !== 'me' && !names.has(name.toLowerCase())) {
      names.set(name.toLowerCase(), name);
    }
  }
  return [...names.values()];
}

import type { DraftGap, DraftGoal, DraftStep, DraftTask, Dream, Goal, GoalSuggestion, PlanClarification, ReviewRhythmChoice, PlanDraftContent, PlanStage, StepSuggestion, TaskSuggestion, VisionStep } from '../../types/vision';

/**
 * V11 Phase 2: the Build my plan draft, kept as plain data so every change is a
 * pure function (easy to test and to save as-is). Items with existingId stand
 * for goals and steps already in the plan; they are shown, never changed.
 */

/**
 * A change to the draft: the new draft, or a function of the current one. AI
 * answers arrive later, so they use the function form and never overwrite
 * edits made while the participant was waiting.
 */
export type DraftUpdate = PlanDraftContent | ((current: PlanDraftContent) => PlanDraftContent);

/** V53 (FR-53-01): the stages of Build my plan. V57 (D-57-1): seven, with Inner blockers as step 2. */
export type BuilderStage = 'DREAM' | 'INNER' | 'GOALS' | 'STEPS' | 'TASKS' | 'WHEN' | 'REVIEW';

/**
 * V53 (FR-53-01, BR-53-05): six stages with plain names. Inner blockers are a
 * panel at the end of Your dream; dates, the week load and the review rhythm
 * are the three parts of When. Nothing they held is lost.
 */
export const STAGES: { id: BuilderStage; label: string }[] = [
  { id: 'DREAM', label: 'Your dream' },
  // V57 (D-57-1, FR-57-01): inner blockers are a short step of their own again (amends BRD 53 FR-53-07).
  { id: 'INNER', label: 'Inner blockers' },
  { id: 'GOALS', label: 'Goals' },
  { id: 'STEPS', label: 'Steps' },
  { id: 'TASKS', label: 'Tasks' },
  { id: 'WHEN', label: 'When' },
  { id: 'REVIEW', label: 'Check and add' },
];

/** The latest date in the plan: the dream's target date, or the latest new goal, step or task date. */
export function planEnd(content: PlanDraftContent, dreamDate?: string | null): string | null {
  const dates = [dreamDate ?? null];
  for (const goal of content.goals) {
    dates.push(goal.targetDate ?? null);
    for (const step of goal.steps) {
      dates.push(step.targetDate ?? null);
      step.tasks.forEach((task) => dates.push(task.dueDate ?? null));
    }
  }
  // ISO dates sort as text; an explicit compare keeps the order the same everywhere (Sonar S2871).
  return dates.filter((date): date is string => !!date).sort((left, right) => left.localeCompare(right)).at(-1) ?? null;
}

/** How long the plan is, in months; a year when nothing has a date yet. */
export function planMonths(content: PlanDraftContent, dreamDate: string | null | undefined, today: Date) {
  const end = planEnd(content, dreamDate);
  return end ? (new Date(`${end}T00:00:00`).getTime() - today.getTime()) / (30.44 * 86_400_000) : 12;
}

/**
 * V31 v1 step 3 (DC-FR-49): the suggested review rhythm for a plan's length:
 * up to 3 months, daily and weekly; up to 12 months, daily, weekly and monthly;
 * longer, weekly, monthly and quarterly. The weekly review is on Sunday and the
 * monthly one on the 1st until the participant chooses.
 */
export function defaultRhythm(content: PlanDraftContent, dreamDate: string | null | undefined, today: Date): ReviewRhythmChoice {
  const months = planMonths(content, dreamDate, today);
  if (months <= 3) {
    return { daily: true, weeklyDay: 'SUN', monthlyDay: null, quarterly: false };
  }
  if (months <= 12) {
    return { daily: true, weeklyDay: 'SUN', monthlyDay: 1, quarterly: false };
  }
  return { daily: false, weeklyDay: 'SUN', monthlyDay: 1, quarterly: true };
}

/**
 * V53 (FR-53-01): the stage that now holds an old stage's content. Drafts saved
 * before V53, and Plan checklist links (D-35-5), still open the right stage.
 */
export function currentStage(stage: PlanStage): BuilderStage {
  switch (stage) {
    case 'CLARIFY':
      return 'DREAM';
    case 'HELPERS':
      return 'STEPS';
    case 'DATES':
    case 'SCHEDULE':
      return 'WHEN';
    default:
      return stage;
  }
}

/** V76 (FR-76-03): the start of a "starts after" key that names a step already in the plan, as "saved:{id}". */
export const SAVED_STEP = 'saved:';

/** The most new tasks a step can hold in a draft; the server keeps the same limit. */
export const MAX_STEP_TASKS = 40;

let counter = 0;
export function newKey(prefix: string) {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter}`.slice(0, 40);
}

export function emptyGoal(): DraftGoal {
  // V31 R-07: a goal the participant writes is theirs, so it is approved.
  return { key: newKey('g'), title: '', priority: 'MEDIUM', moonshot: false, edited: false, steps: [], approved: true };
}

export function emptyStep(): DraftStep {
  return { key: newKey('s'), title: '', owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, tasks: [] };
}

export function emptyTask(): DraftTask {
  return { key: newKey('t'), title: '', owner: 'Me', priority: 'MEDIUM', status: 'NOT_STARTED' };
}

export function goalFromSuggestion(suggestion: GoalSuggestion, requestId?: number | null): DraftGoal {
  return {
    key: newKey('g'),
    title: suggestion.title,
    description: suggestion.description ?? null,
    successCriteria: suggestion.successCriteria ?? null,
    targetDate: suggestion.targetDate ?? null,
    priority: suggestion.priority,
    moonshot: suggestion.moonshot,
    requestId: requestId ?? null,
    edited: false,
    steps: [],
    // V58 (FR-58-06): the AI's reason is kept and shown.
    reason: suggestion.reason ?? null,
    // V31 R-07: the participant reads and approves each suggested goal.
    approved: false,
  };
}

/**
 * V76 (FR-76-02): what a suggested step needs, as suggested gaps: its resources, and the people it names as a gap of
 * kind Partner with that role as a helper idea. Each waits for approval like the step.
 */
function gapsFromSuggestion(suggestion: StepSuggestion, requestId?: number | null): DraftGap[] {
  const base = { couldStop: false, helpers: [], requestId: requestId ?? null, edited: false, approved: false };
  const gaps: DraftGap[] = [];
  const resources = suggestion.resources?.trim();
  if (resources) {
    gaps.push({ ...base, key: newKey('p'), kind: null, note: resources.slice(0, 200), description: resources.length > 200 ? resources : null });
  }
  const people = suggestion.people?.trim();
  if (people) {
    gaps.push({ ...base, key: newKey('p'), kind: 'PARTNER', note: people.slice(0, 200),
      ideas: [{ key: newKey('h'), kind: 'PERSON', name: people.slice(0, 180), role: people.slice(0, 120) }] });
  }
  return gaps;
}

export function stepFromSuggestion(suggestion: StepSuggestion, requestId?: number | null): DraftStep {
  return {
    key: newKey('s'),
    title: suggestion.title,
    description: suggestion.description ?? null,
    // V53 (FR-53-09): the server sends "Me" when Claude named no owner. V31 R-07: it leaves the owner
    // empty when Claude named a person, so the participant picks one.
    owner: suggestion.owner ?? '',
    targetDate: suggestion.targetDate ?? null,
    priority: suggestion.priority ?? 'MEDIUM',
    complex: suggestion.complex ?? false,
    estimatedHours: suggestion.estimatedHours ?? null,
    requestId: requestId ?? null,
    edited: false,
    tasks: [],
    reason: suggestion.reason ?? null,
    gaps: gapsFromSuggestion(suggestion, requestId),
  };
}

/** PB-FR-12: a set of suggested steps, with "starts after" turned from positions into draft keys. */
export function stepsFromSuggestions(suggestions: StepSuggestion[], requestId?: number | null): DraftStep[] {
  const steps = suggestions.map((suggestion) => stepFromSuggestion(suggestion, requestId));
  return steps.map((step, index) => {
    const after = suggestions[index].startsAfter;
    return after && after >= 1 && after <= index ? { ...step, startsAfterKey: steps[after - 1].key } : step;
  });
}

export function taskFromSuggestion(suggestion: TaskSuggestion, requestId?: number | null): DraftTask {
  return {
    key: newKey('t'),
    title: suggestion.title,
    // V31 R-07: empty when Claude named a person; V53 (FR-53-09): otherwise "Me", and Medium priority.
    owner: suggestion.owner ?? '',
    // V76 (FR-76-21): one tap says whose task it is.
    confirmOwner: !suggestion.owner,
    reason: suggestion.reason ?? null,
    dueDate: suggestion.dueDate ?? null,
    priority: suggestion.priority,
    estimatedHours: suggestion.estimatedHours ?? null,
    requestId: requestId ?? null,
    edited: false,
    status: 'NOT_STARTED',
  };
}

/**
 * PB-FR-03: the draft starts from the dream's plan. Every live goal of the dream
 * gets a container (so new steps can go under it); containers for goals that
 * were archived or moved since are dropped, with anything new inside them.
 * Existing goals come first, in their plan order, then new goals.
 */
export function syncWithPlan(content: PlanDraftContent, dreamId: number, goals: Goal[]): PlanDraftContent {
  // V58 (FR-58-11): the plan's goal order (sort order, then creation), as on the vision map.
  const live = goals.filter((goal) => goal.dreamId === dreamId && !goal.archived)
    .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id);
  const containers = new Map(content.goals.filter((goal) => goal.existingId != null).map((goal) => [goal.existingId as number, goal]));
  const existing = live.map((goal) => {
    const kept = containers.get(goal.id);
    return {
      ...(kept ?? { key: newKey('g'), priority: goal.priority, moonshot: false, edited: false, steps: [] }),
      existingId: goal.id,
      title: goal.title,
      targetDate: goal.targetDate ?? null,
    } as DraftGoal;
  });
  const fresh = content.goals.filter((goal) => goal.existingId == null);
  return { ...content, goals: [...existing, ...fresh] };
}

export function updateGoal(content: PlanDraftContent, goalKey: string, patch: Partial<DraftGoal>): PlanDraftContent {
  return {
    ...content,
    goals: content.goals.map((goal) => (goal.key === goalKey ? markEdited(goal, patch) : goal)),
  };
}

export function removeGoal(content: PlanDraftContent, goalKey: string): PlanDraftContent {
  return { ...content, goals: content.goals.filter((goal) => goal.key !== goalKey || goal.existingId != null) };
}

/** V58 (FR-58-13): Undo puts a removed goal back where it was, with its steps and tasks. */
export function restoreGoal(content: PlanDraftContent, goal: DraftGoal, index: number): PlanDraftContent {
  if (content.goals.some((item) => item.key === goal.key)) {
    return content;
  }
  const goals = [...content.goals];
  goals.splice(Math.min(Math.max(index, 0), goals.length), 0, goal);
  return { ...content, goals };
}

export function addGoals(content: PlanDraftContent, goals: DraftGoal[]): PlanDraftContent {
  return { ...content, goals: [...content.goals, ...goals] };
}

export function addSteps(content: PlanDraftContent, goalKey: string, steps: DraftStep[]): PlanDraftContent {
  return { ...content, goals: content.goals.map((goal) => (goal.key === goalKey ? { ...goal, steps: [...goal.steps, ...steps] } : goal)) };
}

export function updateStep(content: PlanDraftContent, goalKey: string, stepKey: string, patch: Partial<DraftStep>): PlanDraftContent {
  return {
    ...content,
    goals: content.goals.map((goal) => (goal.key !== goalKey ? goal : {
      ...goal,
      steps: goal.steps.map((step) => (step.key === stepKey ? markEdited(step, patch) : step)),
    })),
  };
}

export function removeStep(content: PlanDraftContent, goalKey: string, stepKey: string): PlanDraftContent {
  return {
    ...content,
    goals: content.goals.map((goal) => (goal.key !== goalKey ? goal : {
      ...goal,
      steps: forgetOrder(goal.steps.filter((step) => step.key !== stepKey), [stepKey]),
    })),
  };
}

/** A container for an existing step, so new tasks can go under it. Returns the step's key in the draft. */
export function ensureStepContainer(content: PlanDraftContent, goalKey: string, step: VisionStep): [PlanDraftContent, string] {
  const goal = content.goals.find((item) => item.key === goalKey);
  const found = goal?.steps.find((item) => item.existingId === step.id);
  if (!goal || found) {
    return [content, found?.key ?? ''];
  }
  const container: DraftStep = {
    key: newKey('s'), existingId: step.id, title: step.title, owner: step.owner, targetDate: step.targetDate ?? null,
    priority: step.priority, complex: step.complex, edited: false, tasks: [],
  };
  return [addSteps(content, goalKey, [container]), container.key];
}

export function addTask(content: PlanDraftContent, goalKey: string, stepKey: string, task: DraftTask): PlanDraftContent {
  return mapStep(content, goalKey, stepKey, (step) => ({ ...step, tasks: [...step.tasks, task] }));
}

export function updateTask(content: PlanDraftContent, goalKey: string, stepKey: string, taskKey: string,
  patch: Partial<DraftTask>): PlanDraftContent {
  return mapStep(content, goalKey, stepKey, (step) => ({
    ...step,
    tasks: step.tasks.map((task) => (task.key === taskKey
      ? markEdited({ ...task, edited: task.edited ?? false }, patch)
      : task)),
  }));
}

export function addTasks(content: PlanDraftContent, goalKey: string, stepKey: string, tasks: DraftTask[]): PlanDraftContent {
  return mapStep(content, goalKey, stepKey, (step) => ({ ...step, tasks: [...step.tasks, ...tasks] }));
}

/**
 * Adds tasks under a step, making a container first when the step is already
 * in the plan. Used inside a draft update, so it always sees the latest draft.
 */
export function addTasksToStep(content: PlanDraftContent, goalKey: string, step: { key?: string; existing?: VisionStep },
  tasks: DraftTask[]): PlanDraftContent {
  if (step.key) {
    return addTasks(content, goalKey, step.key, tasks);
  }
  const [next, key] = ensureStepContainer(content, goalKey, step.existing as VisionStep);
  return addTasks(next, goalKey, key, tasks);
}

export function replaceTasks(content: PlanDraftContent, goalKey: string, stepKey: string, replacedKeys: string[],
  fresh: DraftTask[]): PlanDraftContent {
  return mapStep(content, goalKey, stepKey, (step) => ({ ...step, tasks: swapIn(step.tasks, replacedKeys, fresh) }));
}

export function removeTask(content: PlanDraftContent, goalKey: string, stepKey: string, taskKey: string): PlanDraftContent {
  return mapStep(content, goalKey, stepKey, (step) => ({ ...step, tasks: step.tasks.filter((task) => task.key !== taskKey) }));
}

// ---------- V11 Phase 3: answers and refinement ----------

export const MAX_CLARIFICATIONS = 6;

/** PB-FR-09: answers are kept in the draft and sent with every later suggestion. */
export function addClarification(content: PlanDraftContent, item: PlanClarification): PlanDraftContent {
  return { ...content, clarifications: [...(content.clarifications ?? []), item].slice(-MAX_CLARIFICATIONS) };
}

/** V56 (FR-56-09): a note (an answer kept for later suggestions) changed in Your notes for the plan. */
export function editClarification(content: PlanDraftContent, index: number, answer: string): PlanDraftContent {
  return { ...content, clarifications: (content.clarifications ?? []).map((item, at) => (at === index ? { ...item, answer } : item)) };
}

/** V56 (FR-56-09): a note removed; later suggestions no longer use it. */
export function removeClarification(content: PlanDraftContent, index: number): PlanDraftContent {
  return { ...content, clarifications: (content.clarifications ?? []).filter((_item, at) => at !== index) };
}

/** PB-FR-20: an AI suggestion the participant has not edited or locked may be replaced by a refined set. */
export function isReplaceable(item: { requestId?: number | null; edited?: boolean; locked?: boolean; existingId?: number | null }) {
  return item.existingId == null && item.requestId != null && !item.edited && !item.locked;
}

/** The refined items take the place of the first replaced one; the rest of the replaced items go. */
function swapIn<T extends { key: string }>(items: T[], replacedKeys: string[], fresh: T[]): T[] {
  const replaced = new Set(replacedKeys);
  const at = items.findIndex((item) => replaced.has(item.key));
  const kept = items.filter((item) => !replaced.has(item.key));
  const position = at < 0 ? kept.length : items.slice(0, at).filter((item) => !replaced.has(item.key)).length;
  return [...kept.slice(0, position), ...fresh, ...kept.slice(position)];
}

export function replaceGoals(content: PlanDraftContent, replacedKeys: string[], fresh: DraftGoal[]): PlanDraftContent {
  return { ...content, goals: swapIn(content.goals, replacedKeys, fresh) };
}

export function replaceSteps(content: PlanDraftContent, goalKey: string, replacedKeys: string[], fresh: DraftStep[]): PlanDraftContent {
  return {
    ...content,
    goals: content.goals.map((goal) => (goal.key === goalKey
      ? { ...goal, steps: forgetOrder(swapIn(goal.steps, replacedKeys, fresh), replacedKeys) }
      : goal)),
  };
}

/** Everything Add plan would save. */
export function countNew(content: PlanDraftContent) {
  let goals = 0;
  let steps = 0;
  let tasks = 0;
  for (const goal of content.goals) {
    goals += goal.existingId == null ? 1 : 0;
    for (const step of goal.steps) {
      steps += step.existingId == null ? 1 : 0;
      tasks += step.tasks.length;
    }
  }
  // V76: accepted gaps, on new steps, on steps already in the plan and on tasks that can't start yet.
  const gaps = content.goals.flatMap((goal) => goal.steps.flatMap((step) => [...acceptedGaps(step), ...step.tasks.filter((task) => task.gap)])).length;
  const helpers = content.helpers?.length ?? 0;
  const risks = content.risks?.length ?? 0;
  return { goals, steps, tasks, gaps, helpers, risks, total: goals + steps + tasks + gaps + helpers + risks };
}

/** CLAUDE.md: a dream is clear enough to plan when it says why, what success looks like and when. */
export function missingDreamParts(dream: Dream) {
  return [
    !dream.whyImportant?.trim() ? 'Why it matters' : null,
    !dream.successDefinition?.trim() ? 'What success looks like' : null,
    !dream.targetDate ? 'Target date' : null,
  ].filter((part): part is string => part !== null);
}

// ---------- V11 Phase 8: reorder, merge and split before adding (PB-FR-22) ----------

function forgetOrder(steps: DraftStep[], goneKeys: string[]): DraftStep[] {
  return steps.map((step) => (step.startsAfterKey && goneKeys.includes(step.startsAfterKey) ? { ...step, startsAfterKey: null } : step));
}

export function mapStep(content: PlanDraftContent, goalKey: string, stepKey: string, change: (step: DraftStep) => DraftStep): PlanDraftContent {
  return {
    ...content,
    goals: content.goals.map((goal) => (goal.key !== goalKey ? goal : {
      ...goal,
      steps: goal.steps.map((step) => (step.key === stepKey ? change(step) : step)),
    })),
  };
}

/**
 * V53 (FR-53-08): approves suggested goals, steps and tasks as they are (R-07).
 * Items not named, and items that are not suggestions, are left alone.
 */
export function approveItems(content: PlanDraftContent, keys: string[]): PlanDraftContent {
  const chosen = new Set(keys);
  const approve = <T extends { key: string; requestId?: number | null }>(item: T): T =>
    (chosen.has(item.key) && item.requestId != null ? { ...item, approved: true } : item);
  return {
    ...content,
    goals: content.goals.map((goal) => approve({
      ...goal,
      steps: goal.steps.map((step) => approve({ ...step, tasks: step.tasks.map(approve) })),
    })),
  };
}

/** V76 (FR-76-09): a suggested gap counts only once the participant approved or edited it. */
export function acceptedGaps(step: DraftStep): DraftGap[] {
  return (step.gaps ?? []).filter((gap) => gap.requestId == null || !!gap.approved || !!gap.edited);
}

/** V53 (FR-53-08): a suggestion still waiting for the participant: from AI, not approved, not edited. */
export function awaitsApproval(item: { requestId?: number | null; approved?: boolean; edited?: boolean; existingId?: number | null }) {
  return item.existingId == null && item.requestId != null && !item.approved && !item.edited;
}

/** PB-FR-35: changing a field of an AI suggestion marks it edited. */
export function markEdited<T extends { requestId?: number | null; edited?: boolean }>(item: T, patch: Partial<T>): T {
  // Locking keeps an item as it is, and approving it (V31 R-07) confirms it as it is; neither is an edit.
  // V76: saying what a step needs, or whether the steps cover the goal, does not change the suggestion either.
  const changesContent = Object.keys(patch).some((field) => !['locked', 'approved', 'needsAnswer', 'gaps', 'gap', 'oneTask', 'coverAnswer'].includes(field));
  return { ...item, ...patch, edited: item.requestId && changesContent ? true : item.edited };
}

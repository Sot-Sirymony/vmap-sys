import type { AssistantChange, DraftFix, DraftGoal, DraftIssue, DraftRisk, DraftStep, DraftTask, Priority, PlanDraftContent } from '../../types/vision';
import { emptyStep, emptyTask, updateGoal, addSteps, updateStep, addTask, updateTask } from './draftCore';
import { emptyRisk, addHelpersAndRisks } from './draftHelpers';
import { openOldDraft } from './draftGaps';

/** One-click fixes and assistant changes applied to the draft (split from draftModel, V76). */

// ---------- V11 Phase 6: fixes and capacity ----------

/** Where a draft step or task lives, by key. */
function locate(content: PlanDraftContent, key: string) {
  for (const goal of content.goals) {
    for (const step of goal.steps) {
      if (step.key === key) {
        return { goal, step, task: undefined as DraftTask | undefined };
      }
      const task = step.tasks.find((item) => item.key === key);
      if (task) {
        return { goal, step, task };
      }
    }
  }
  return null;
}

/** PB-FR-29: the one-click fix of a rule issue, applied to the draft (nothing is saved). */
export function applyIssueFix(content: PlanDraftContent, issue: DraftIssue): PlanDraftContent {
  // V31: fixes on a new goal (approve it, or move its date) and a task's priority.
  const goal = content.goals.find((item) => item.key === issue.itemKey && item.existingId == null);
  if (goal) {
    if (issue.fixAction === 'APPROVE') {
      return updateGoal(content, goal.key, { approved: true });
    }
    return issue.fixAction === 'SET_DATE' && issue.fixValue ? updateGoal(content, goal.key, { targetDate: issue.fixValue }) : content;
  }
  const found = locate(content, issue.itemKey);
  if (!found) {
    return content;
  }
  const patch = issue.fixAction === 'SET_OWNER_ME' ? { owner: 'Me' }
    : issue.fixAction === 'SET_PRIORITY' && found.task ? { priority: (issue.fixValue ?? 'MEDIUM') as Priority }
    : issue.fixAction === 'SET_DATE' && issue.fixValue ? (found.task ? { dueDate: issue.fixValue } : { targetDate: issue.fixValue })
      : null;
  if (!patch) {
    return content;
  }
  return found.task
    ? updateTask(content, found.goal.key, found.step.key, found.task.key, patch as Partial<DraftTask>)
    : updateStep(content, found.goal.key, found.step.key, patch as Partial<DraftStep>);
}

/**
 * V31 v1 step 2 (DC-FR-42): the second fix of a date conflict, moving a new
 * parent goal or step later to the child's date. Moving the dream is not a
 * draft change; the Dates stage saves it to the dream.
 */
export function applyParentDateFix(content: PlanDraftContent, issue: DraftIssue): PlanDraftContent {
  if (issue.altFixAction !== 'MOVE_PARENT_DATE' || !issue.altFixValue || !issue.parentKey) {
    return content;
  }
  const value = issue.altFixValue;
  const goal = content.goals.find((item) => item.key === issue.parentKey && item.existingId == null);
  if (goal) {
    return updateGoal(content, goal.key, { targetDate: value });
  }
  const parent = locate(content, issue.parentKey);
  return parent && !parent.task && parent.step.existingId == null
    ? updateStep(content, parent.goal.key, parent.step.key, { targetDate: value })
    : content;
}

/** PB-FR-29: Claude's proposed change, applied only when the participant chooses it. */
export function applyAiFix(content: PlanDraftContent, fix: DraftFix): PlanDraftContent {
  if (fix.kind === 'GAP' && fix.newStepTitle) {
    const step: DraftStep = { ...emptyStep(), title: fix.newStepTitle, owner: fix.newStepOwner || 'Me',
      targetDate: fix.newStepTargetDate ?? null, requestId: fix.requestId ?? null };
    return addSteps(content, fix.itemKey, [step]);
  }
  const found = locate(content, fix.itemKey);
  if (!found || found.task) {
    return content;
  }
  const patch: Partial<DraftStep> = fix.kind === 'VAGUE_STEP' && fix.title ? { title: fix.title }
    : fix.kind === 'UNREALISTIC_TIMING' && fix.targetDate ? { targetDate: fix.targetDate } : {};
  return Object.keys(patch).length ? updateStep(content, found.goal.key, found.step.key, patch) : content;
}

/**
 * V11 Phase 7 (PB-FR-46): one plan assistant card the participant chose,
 * applied to the draft only. Items it adds carry no request id: the card was
 * already counted when it was applied, and the participant chose it, so a
 * later refine leaves it alone. Changes to the dream itself are not draft
 * changes; the page saves those to the dream.
 */
export function applyAssistantChange(content: PlanDraftContent, change: AssistantChange): PlanDraftContent {
  if (change.kind === 'EDIT' && change.itemRef && change.value != null) {
    const value = change.value;
    if (change.itemType === 'GOAL') {
      const goal = content.goals.find((item) => item.key === change.itemRef && item.existingId == null);
      const patch: Partial<DraftGoal> | null = change.field === 'TITLE' ? { title: value }
        : change.field === 'SUCCESS' ? { successCriteria: value }
          : change.field === 'DATE' ? { targetDate: value } : null;
      return goal && patch ? updateGoal(content, goal.key, patch) : content;
    }
    const found = locate(content, change.itemRef);
    if (!found || (!found.task && found.step.existingId != null)) {
      return content;
    }
    if (found.task) {
      const patch: Partial<DraftTask> | null = change.field === 'TITLE' ? { title: value }
        : change.field === 'OWNER' ? { owner: value || 'Me' }
          : change.field === 'DATE' ? { dueDate: value } : null;
      return patch ? updateTask(content, found.goal.key, found.step.key, found.task.key, patch) : content;
    }
    const patch: Partial<DraftStep> | null = change.field === 'TITLE' ? { title: value }
      : change.field === 'OWNER' ? { owner: value || 'Me' }
        : change.field === 'DATE' ? { targetDate: value } : null;
    return patch ? updateStep(content, found.goal.key, found.step.key, patch) : content;
  }
  if (change.kind === 'ADD_STEP' && change.parentRef && change.title) {
    if (!content.goals.some((goal) => goal.key === change.parentRef)) {
      return content;
    }
    const step: DraftStep = { ...emptyStep(), title: change.title, owner: change.owner || 'Me', targetDate: change.date ?? null, edited: true };
    return addSteps(content, change.parentRef, [step]);
  }
  if (change.kind === 'ADD_TASK' && change.parentRef && change.title) {
    const found = locate(content, change.parentRef);
    if (!found || found.task) {
      return content;
    }
    const task: DraftTask = { ...emptyTask(), title: change.title, owner: change.owner || 'Me', dueDate: change.date ?? null, edited: true };
    return addTask(content, found.goal.key, found.step.key, task);
  }
  if (change.kind === 'ADD_RISK' && change.title) {
    const risk: DraftRisk = { ...emptyRisk(), title: change.title, obstacleType: change.obstacleType || 'OTHER',
      severity: change.severity || 'MEDIUM', solution: change.solution ?? null, linkKey: change.parentRef ?? null, edited: true };
    // V76: on a step, the risk is a gap of that step.
    return openOldDraft(addHelpersAndRisks(content, [], [risk]));
  }
  return content;
}

/** V113 (FR-113-10): whether a goal, step or task of the draft is still there. */
export function hasDraftItem(content: PlanDraftContent, key: string): boolean {
  return content.goals.some((goal) => goal.key === key) || locate(content, key) != null;
}

const newItems = (goal: DraftGoal) => goal.steps.filter((step) => step.existingId == null || step.tasks.length > 0 || (step.gaps ?? []).length > 0);

/**
 * V113 (FR-113-07): Undo after Discard draft. The discarded draft comes back, and what was typed since stays: a new
 * goal goes after it, and new steps go under the same goal of the plan.
 */
export function bringBack(discarded: PlanDraftContent, since: PlanDraftContent): PlanDraftContent {
  const goals = [...discarded.goals];
  for (const goal of since.goals) {
    if (goals.some((item) => item.key === goal.key)) continue;
    const at = goal.existingId == null ? -1 : goals.findIndex((item) => item.existingId === goal.existingId);
    if (at < 0) {
      goals.push(goal);
    } else {
      goals[at] = { ...goals[at], steps: [...goals[at].steps, ...newItems(goal)] };
    }
  }
  return { ...since, ...discarded, goals };
}

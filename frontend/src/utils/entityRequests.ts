import type {
  Dream, DreamRequest, Goal, GoalRequest, TaskItem, TaskItemRequest, VisionArea, VisionAreaRequest, VisionStep, VisionStepRequest,
} from '../types/vision';

/**
 * Full-update request builders: quick actions (rename, status, completion
 * nudges) send the entity back unchanged except for the edited field — the
 * same pattern the list pages use for board moves.
 */
export const areaRequest = (area: VisionArea): VisionAreaRequest => ({
  name: area.name, description: area.description, visionStatement: area.visionStatement, priority: area.priority,
  letterRank: area.letterRank ?? undefined, status: area.status,
});

export const dreamRequest = (dream: Dream): DreamRequest => ({
  visionAreaId: dream.visionAreaId,
  title: dream.title,
  description: dream.description,
  whyImportant: dream.whyImportant,
  successDefinition: dream.successDefinition,
  dreamType: dream.dreamType,
  priority: dream.priority,
  letterRank: dream.letterRank ?? undefined,
  startDate: dream.startDate ?? null,
  targetDate: dream.targetDate,
  status: dream.status,
  moonshot: dream.moonshot,
  moonshotVision: dream.moonshotVision,
  imageUrl: dream.imageUrl ?? undefined,
  scheduleMode: dream.scheduleMode,
  decisionSkippedResearch: dream.decisionSkippedResearch,
  decisionAssumedNoChange: dream.decisionAssumedNoChange,
  decisionTrustedUnverifiedClaim: dream.decisionTrustedUnverifiedClaim,
  decisionJudgedByAppearance: dream.decisionJudgedByAppearance,
  decisionUnderTimePressure: dream.decisionUnderTimePressure,
  decisionNoOutsideInput: dream.decisionNoOutsideInput,
  decisionChasedEasyReward: dream.decisionChasedEasyReward,
  decisionDismissedDisagreeingAdvice: dream.decisionDismissedDisagreeingAdvice,
});

export const goalRequest = (goal: Goal): GoalRequest => ({
  dreamId: goal.dreamId,
  title: goal.title,
  description: goal.description,
  successCriteria: goal.successCriteria,
  priority: goal.priority,
  letterRank: goal.letterRank ?? undefined,
  startDate: goal.startDate ?? null,
  targetDate: goal.targetDate,
  status: goal.status,
  moonshot: goal.moonshot,
  moonshotVision: goal.moonshotVision,
  scheduleMode: goal.scheduleMode,
});

export const stepRequest = (step: VisionStep): VisionStepRequest => ({
  goalId: step.goalId,
  title: step.title,
  description: step.description,
  owner: step.owner,
  sequenceNumber: step.sequenceNumber,
  complex: step.complex,
  priority: step.priority,
  startDate: step.startDate ?? null,
  targetDate: step.targetDate,
  status: step.status,
  resources: step.resources ?? null,
  // Sent as it is, so saving another field keeps the kind of gap ('' = none).
  gapKind: step.gapKind ?? '',
});

export const taskRequest = (task: TaskItem): TaskItemRequest => ({
  stepId: task.stepId,
  title: task.title,
  description: task.description,
  owner: task.owner,
  priority: task.priority,
  letterRank: task.letterRank ?? undefined,
  startDate: task.startDate,
  dueDate: task.dueDate,
  status: task.status,
  progressPercent: task.progressPercent,
  estimatedHours: task.estimatedHours,
  actualHours: task.actualHours,
  blockerReason: task.blockerReason,
  nextAction: task.nextAction,
  energyDemand: task.energyDemand,
});

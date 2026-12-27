import { apiClient } from './apiClient';
import type {
  AssistantApplied, AssistantChange, BlockerAnalysis, AssistantProposals, AssistantSection, AssistantSurface, SectionCheck,
  ClarifyField, ClarifyQuestion, Dream, DreamRestatement, DreamSuggestions, GoalRequest, PlanAsk, PlanClarification, GoalSuggestions, PlanAddResult, PlanCheck, PlanDraft, PlanDraftContent, PlanMetrics, PlanAccuracyMetrics, DreamIntake, DreamIntakeAnswer, VisionStatementDraft,
  PlanStage, SlippingStep, StepRescue, DateProposal, DraftCheck, DraftFix, FillDatesMode, HelpersAndRisks, PlanCapacity, PlanLoad, Weekday, StepSuggestions, TaskItemRequest, TaskSuggestions, VisionAreaSuggestions, VisionStepRequest, AcceptedItem, LastPlanAdd, PlanDraftSummary,
} from '../types/vision';

// V9 Phase 5: the AI vision area, dream, goal and plan builders. They only suggest; adding goes through the normal APIs.

export function suggestVisionAreas(token: string, language: string) {
  return apiClient<VisionAreaSuggestions>(`/ai/plan/vision-area-suggestions?language=${language}`, { method: 'POST', token });
}

export function suggestDreams(token: string, visionAreaId: number, language: string, stretch = false) {
  return apiClient<DreamSuggestions>(
    `/ai/plan/vision-areas/${visionAreaId}/dream-suggestions?stretch=${stretch}&language=${language}`,
    { method: 'POST', token },
  );
}

export function suggestGoals(token: string, dreamId: number, language: string, stretch = false, ask?: PlanAsk) {
  return apiClient<GoalSuggestions>(`/ai/plan/dreams/${dreamId}/goal-suggestions?stretch=${stretch}&language=${language}`, {
    method: 'POST',
    token,
    body: ask ? JSON.stringify(ask) : undefined,
  });
}

export function suggestSteps(token: string, goalId: number, language: string, ask?: PlanAsk) {
  return apiClient<StepSuggestions>(`/ai/plan/goals/${goalId}/step-suggestions?language=${language}`, {
    method: 'POST',
    token,
    body: ask ? JSON.stringify(ask) : undefined,
  });
}

export function checkPlan(token: string, dreamId: number, language: string) {
  return apiClient<PlanCheck>(`/ai/plan/dreams/${dreamId}/check?language=${language}`, { method: 'POST', token });
}

/** Vision Map: what holds the dream back, ranked. The rule half works without AI; nothing is saved. */
export function analyseBlockers(token: string, dreamId: number, language: string) {
  return apiClient<BlockerAnalysis>(`/ai/plan/dreams/${dreamId}/blocker-analysis?language=${language}`, { method: 'POST', token });
}

export function listSlippingSteps(token: string) {
  return apiClient<SlippingStep[]>('/ai/plan/slipping-steps', { token });
}

export function rescueStep(token: string, stepId: number, language: string) {
  return apiClient<StepRescue>(`/ai/plan/steps/${stepId}/rescue?language=${language}`, { method: 'POST', token });
}

// V11 Phase 1: what happens to suggestions after they are shown.

/** PB-FR-34: 1 thumbs up, -1 thumbs down, 0 clears. */
export function ratePlanAnswer(token: string, requestId: number, rating: number) {
  return apiClient<void>(`/ai/plan/requests/${requestId}/rating`, { method: 'PUT', token, body: JSON.stringify({ rating }) });
}

/** PB-FR-35: counts only, for suggestions saved through the normal create endpoints. */
export function recordPlanOutcome(token: string, requestId: number, added: number, edited: number) {
  return apiClient<void>(`/ai/plan/requests/${requestId}/outcome`, { method: 'POST', token, body: JSON.stringify({ added, edited }) });
}

/** PB-FR-31: everything kept, saved all together or not at all. */
export function addPlan(token: string, body: {
  requestId?: number | null;
  goals?: { goal: GoalRequest; edited: boolean }[];
  steps?: { step: VisionStepRequest; edited: boolean }[];
  tasks?: { task: TaskItemRequest; edited: boolean }[];
}) {
  return apiClient<PlanAddResult>('/ai/plan/add', { method: 'POST', token, body: JSON.stringify(body) });
}

/** PB-FR-32: archives what one add saved. */
export function undoPlan(token: string, body: { requestId?: number | null; goalIds?: number[]; stepIds?: number[]; taskIds?: number[];
  partnerIds?: number[]; obstacleIds?: number[]; helperIds?: number[]; complexStepIds?: number[] }) {
  return apiClient<void>('/ai/plan/undo', { method: 'POST', token, body: JSON.stringify(body) });
}

/** PB-FR-36: admins only. */
export function getPlanMetrics(token: string, days = 30) {
  return apiClient<PlanMetrics>(`/admin/ai/plan-metrics?days=${days}`, { token });
}

/** V31 (DC-FR-65): how often drafts pass the BRD 31 rules, for admins. */
export function getPlanAccuracy(token: string, days = 30) {
  return apiClient<PlanAccuracyMetrics>(`/admin/ai/plan-accuracy?days=${days}`, { token });
}

// V11 Phase 2: the Build my plan draft for one dream.

/** PB-FR-30: null when there is no unfinished draft (the server answers 204). */
export async function getPlanDraft(token: string, dreamId: number) {
  return (await apiClient<PlanDraft | undefined>(`/ai/plan/drafts/${dreamId}`, { token })) ?? null;
}

export function savePlanDraft(token: string, dreamId: number, stage: PlanStage, content: PlanDraftContent) {
  return apiClient<PlanDraft>(`/ai/plan/drafts/${dreamId}`, { method: 'PUT', token, body: JSON.stringify({ stage, content: storedDraft(content) }) });
}

/** Matched partners are shown for this session only; they are not part of the saved draft. */
function storedDraft(content: PlanDraftContent) {
  return { ...content, helpers: content.helpers?.map(({ matches: _matches, ...helper }) => helper) };
}

/** V113 (FR-113-03): Keep it starts the 90 days again. */
export function keepPlanDraft(token: string, dreamId: number) {
  return apiClient<PlanDraft>(`/ai/plan/drafts/${dreamId}/keep`, { method: 'POST', token });
}

/** V113 (FR-113-07): Undo after Discard draft: the content comes back, and the AI requests it had used count again. */
export function restorePlanDraft(token: string, dreamId: number, stage: PlanStage, content: PlanDraftContent, aiRequestsUsed: number) {
  return apiClient<PlanDraft>(`/ai/plan/drafts/${dreamId}/restore`, {
    method: 'POST', token, body: JSON.stringify({ draft: { stage, content: storedDraft(content) }, aiRequestsUsed }),
  });
}

export function discardPlanDraft(token: string, dreamId: number) {
  return apiClient<void>(`/ai/plan/drafts/${dreamId}`, { method: 'DELETE', token });
}

/**
 * PB-FR-31: every new item in the draft, saved together or not at all. The draft is then removed.
 * V31 (DC-FR-56): the server re-runs the rules and refuses any MUST fail. V76 (FR-76-50): each
 * SHOULD item must be in acceptedItems, or the add is refused with its name.
 */
export function addPlanDraft(token: string, dreamId: number, acceptedItems: AcceptedItem[] = []) {
  return apiClient<PlanAddResult>(`/ai/plan/drafts/${dreamId}/add`, {
    method: 'POST', token, body: JSON.stringify({ acceptedItems }),
  });
}

/** V76 (FR-76-52): null when nothing was added in the last 7 days, or it was undone (the server answers 204). */
export async function getLastPlanAdd(token: string, dreamId: number) {
  return (await apiClient<LastPlanAdd | undefined>(`/ai/plan/dreams/${dreamId}/last-add`, { token })) ?? null;
}

/** V76 (FR-76-52, FR-76-53): includeDream also archives a dream the Dream Coach made for this plan. */
export function undoLastPlanAdd(token: string, dreamId: number, includeDream = false) {
  return apiClient<void>(`/ai/plan/dreams/${dreamId}/undo-last-add`, { method: 'POST', token, body: JSON.stringify({ includeDream }) });
}

/** Steps for a goal that exists only in the draft. */
export function suggestDraftGoalSteps(token: string, dreamId: number, language: string,
  goal: { title: string; description?: string | null; successCriteria?: string | null; targetDate?: string | null }, ask?: PlanAsk) {
  return apiClient<StepSuggestions>(`/ai/plan/dreams/${dreamId}/draft-step-suggestions?language=${language}`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      title: goal.title, description: goal.description || undefined, successCriteria: goal.successCriteria || undefined,
      targetDate: goal.targetDate || undefined, ask,
    }),
  });
}

// V11 Phase 3: clarifying the dream.

/** PB-FR-08: the next question about the dream, one at a time; done when it is clear enough or after three answers. */
export function clarifyDream(token: string, dreamId: number, language: string, answers: PlanClarification[], parts?: ClarifyField[]) {
  return apiClient<ClarifyQuestion>(`/ai/plan/dreams/${dreamId}/clarify?language=${language}`, {
    method: 'POST',
    token,
    // V56 (FR-56-07): the unclear parts, most important first, so the first question is about the first.
    body: JSON.stringify(parts ? { answers: answers.slice(0, 3), parts: parts.slice(0, 4) } : { answers: answers.slice(0, 3) }),
  });
}

/** V56 (FR-56-11): the dream in one sentence from the user's own words and notes. Nothing is saved. */
export function restateDream(token: string, dreamId: number, language: string, notes: PlanClarification[]) {
  return apiClient<DreamRestatement>(`/ai/plan/dreams/${dreamId}/restate?language=${language}`, {
    method: 'POST',
    token,
    body: JSON.stringify({ answers: notes.slice(0, 3) }),
  });
}

/** PB-FR-10: saves one answer into the dream, only when the participant chooses to. */
export function saveClarifiedField(token: string, dreamId: number, field: ClarifyField, value: string) {
  return apiClient<Dream>(`/ai/plan/dreams/${dreamId}/clarified-field`, { method: 'PUT', token, body: JSON.stringify({ field, value }) });
}

// V11 Phase 4: the task builder (PB-FR-14).

// V17 BL-FR-29: smaller tasks for one Blocked or overdue task. Suggestions only.
export function suggestSmallerTasks(token: string, taskId: number, language: string) {
  return apiClient<TaskSuggestions>(`/ai/plan/tasks/${taskId}/smaller-tasks?language=${language}`, {
    method: 'POST',
    token,
  });
}

export function suggestTasks(token: string, stepId: number, language: string, ask?: PlanAsk) {
  return apiClient<TaskSuggestions>(`/ai/plan/steps/${stepId}/task-suggestions?language=${language}`, {
    method: 'POST',
    token,
    body: ask ? JSON.stringify(ask) : undefined,
  });
}

export function suggestDraftStepTasks(token: string, dreamId: number, language: string, step: {
  goalTitle?: string; goalTargetDate?: string | null; stepTitle: string; stepDescription?: string | null; stepTargetDate?: string | null;
}, ask?: PlanAsk) {
  return apiClient<TaskSuggestions>(`/ai/plan/dreams/${dreamId}/draft-task-suggestions?language=${language}`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      goalTitle: step.goalTitle || undefined, goalTargetDate: step.goalTargetDate || undefined, stepTitle: step.stepTitle,
      stepDescription: step.stepDescription || undefined, stepTargetDate: step.stepTargetDate || undefined, ask,
    }),
  });
}

// V11 Phase 5: helpers, risks and resources (PB-FR-23 to PB-FR-26, PB-FR-40).

export type PlanItemRef = { key: string; kind: 'GOAL' | 'STEP'; title: string; resources?: string | null; goalKey?: string };

export function suggestHelpersAndRisks(token: string, dreamId: number, language: string,
  body: { items: PlanItemRef[]; useFears: boolean; ask?: PlanAsk }) {
  return apiClient<HelpersAndRisks>(`/ai/plan/dreams/${dreamId}/helpers-and-risks?language=${language}`, {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
}

// V11 Phase 6: the draft check, its fixes and weekly capacity.

/** PB-FR-28: checks the saved draft; rule checks work without AI. Save the draft first. */
export function checkPlanDraft(token: string, dreamId: number, language: string, rulesOnly = false) {
  // V31 DC-FR-04: rulesOnly runs the BRD 31 rules alone, never AI, for the live pass/fail list.
  return apiClient<DraftCheck>(`/ai/plan/dreams/${dreamId}/draft-check?language=${language}${rulesOnly ? '&rulesOnly=true' : ''}`,
    { method: 'POST', token });
}

/** PB-FR-29: a proposed change for one AI issue; nothing is saved. */
export function fixPlanDraft(token: string, dreamId: number, language: string, body: { itemKey: string; kind: string; problem?: string }) {
  return apiClient<DraftFix>(`/ai/plan/dreams/${dreamId}/draft-fix?language=${language}`, {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
}

/** PB-FR-16 */
export function getPlanCapacity(token: string) {
  return apiClient<PlanCapacity>('/ai/plan/capacity', { token });
}

/** V76 (FR-76-34): workDays left out keeps the days as they are. */
export function savePlanCapacity(token: string, hoursPerWeek: number | null, workDays?: Weekday[]) {
  return apiClient<PlanCapacity>('/ai/plan/capacity', { method: 'PUT', token, body: JSON.stringify({ hoursPerWeek, workDays }) });
}

/** V76 (FR-76-32, FR-76-33, FR-76-38): proposed dates for the saved draft, by rules only; nothing is saved. Save the draft first. */
export function proposePlanDates(token: string, dreamId: number, mode: FillDatesMode) {
  return apiClient<DateProposal>(`/ai/plan/dreams/${dreamId}/fill-dates`, { method: 'POST', token, body: JSON.stringify({ mode }) });
}

/** V76 (FR-76-36): the hours of each week, saved plan and saved draft. Save the draft first. */
export function getPlanLoad(token: string, dreamId: number) {
  return apiClient<PlanLoad>(`/ai/plan/dreams/${dreamId}/load`, { token });
}

// V11 Phase 7: the plan assistant (PB-FR-41 to PB-FR-50). Its chat goes through streamAiMessage with a section.

export type AssistantTopic = { surface: AssistantSurface; section: AssistantSection; itemRef?: string | null };

/** PB-FR-49: the section's rule-based problems; never uses AI. */
export function checkAssistantSection(token: string, dreamId: number, topic: AssistantTopic) {
  return apiClient<SectionCheck>(`/ai/plan/dreams/${dreamId}/assistant/section-check`, {
    method: 'POST',
    token,
    body: JSON.stringify(topic),
  });
}

/** PB-FR-46: change cards for one section; nothing is saved. */
export function proposeAssistantChanges(token: string, dreamId: number, language: string, topic: AssistantTopic) {
  return apiClient<AssistantProposals>(`/ai/plan/dreams/${dreamId}/assistant/proposals?language=${language}`, {
    method: 'POST',
    token,
    body: JSON.stringify(topic),
  });
}

/** PB-FR-46: saves one card on the Plan page through the normal checks. */
export function applyAssistantChange(token: string, dreamId: number, change: AssistantChange, requestId: number | null | undefined,
  edited: boolean) {
  return apiClient<AssistantApplied>(`/ai/plan/dreams/${dreamId}/assistant/apply`, {
    method: 'POST',
    token,
    body: JSON.stringify({ ...change, requestId: requestId ?? null, edited }),
  });
}

// V31 v1 step 1: the Dream Coach's area and dream stages. Nothing is saved by these calls.

/** DC-FR-12: a vision statement worded from the participant's own sentence. */
export function suggestVisionStatement(token: string, language: string, body: { areaName: string; sentence: string }) {
  return apiClient<VisionStatementDraft>(`/ai/plan/vision-statement?language=${language}`, {
    method: 'POST', token, body: JSON.stringify(body),
  });
}

/** DC-FR-15, DC-FR-16: the next question about a dream not saved yet, or its restatement. */
export function dreamIntake(token: string, language: string,
  body: { areaName?: string; words: string; answers: DreamIntakeAnswer[]; suggestAnyway?: boolean }) {
  return apiClient<DreamIntake>(`/ai/plan/dream-intake?language=${language}`, { method: 'POST', token, body: JSON.stringify(body) });
}

/** V111 (FR-111-24): the unfinished plans of the plan builder, the current dream's first. Works with AI off. */
export function listPlanDrafts(token: string) {
  return apiClient<PlanDraftSummary[]>('/ai/plan/drafts', { token });
}

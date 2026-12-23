import type {
  DraftGap, DraftGapHelper, DraftHelper, DraftRisk, DraftStep, DraftTask, HelperKind, HelpersAndRisks, HelperSuggestion, ObstacleType, PlanDraftContent,
  ResourceIdea, VisionStep,
} from '../../types/vision';
import { tr } from '../../i18n/translate';
import { supportTypeFor } from '../../utils/gapStep';
import { SAVED_STEP, acceptedGaps, emptyStep, ensureStepContainer, newKey } from './draftCore';

/**
 * V76 (FR-76-05 to FR-76-14): gaps on the draft's steps, and the helpers
 * that can fill them. Everything stays in the draft until Add plan, when each
 * gap becomes an obstacle on its step.
 */

export const MAX_GAPS = 3;
export const MAX_GAP_HELPERS = 10;
export const MAX_NOTE = 200;
const MAX_IDEAS = 12;

const KINDS: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'MOTIVATION', 'PARTNER', 'SYSTEM', 'DECISION', 'OTHER'];
const kindOf = (value?: string | null): ObstacleType => KINDS.find((kind) => kind === value) ?? 'OTHER';

export function emptyGap(): DraftGap {
  return { key: newKey('p'), kind: null, note: '', couldStop: false, helpers: [] };
}

function mapSteps(content: PlanDraftContent, change: (step: DraftStep) => DraftStep): PlanDraftContent {
  return { ...content, goals: content.goals.map((goal) => ({ ...goal, steps: goal.steps.map(change) })) };
}

/** Adds the gap to the step, or replaces the one with its key. Writing a suggested gap counts as editing it. */
export function saveGap(content: PlanDraftContent, stepKey: string, gap: DraftGap): PlanDraftContent {
  const saved: DraftGap = { ...gap, note: gap.note.trim(), edited: gap.requestId != null ? true : gap.edited };
  return mapSteps(content, (step) => {
    if (step.key !== stepKey) {
      return step;
    }
    const gaps = step.gaps ?? [];
    return {
      ...step,
      needsAnswer: 'MISSING',
      gaps: gaps.some((item) => item.key === gap.key) ? gaps.map((item) => (item.key === gap.key ? saved : item)) : [...gaps, saved],
    };
  });
}

/** FR-76-09: the participant agrees with a suggested gap as it is. */
export function approveGap(content: PlanDraftContent, gapKey: string): PlanDraftContent {
  return mapSteps(content, (step) => ((step.gaps ?? []).some((gap) => gap.key === gapKey)
    ? { ...step, needsAnswer: 'MISSING', gaps: (step.gaps ?? []).map((gap) => (gap.key === gapKey ? { ...gap, approved: true } : gap)) }
    : step));
}

export function removeGap(content: PlanDraftContent, gapKey: string): PlanDraftContent {
  return mapSteps(content, (step) => ((step.gaps ?? []).some((gap) => gap.key === gapKey)
    ? { ...step, gaps: (step.gaps ?? []).filter((gap) => gap.key !== gapKey) } : step));
}

/** FR-76-05: the answer to "Does this step have everything it needs?". Yes clears the gaps the participant had accepted. */
export function answerNeeds(content: PlanDraftContent, stepKey: string, answer: 'YES' | 'MISSING'): PlanDraftContent {
  return mapSteps(content, (step) => (step.key === stepKey
    ? { ...step, needsAnswer: answer, gaps: answer === 'YES' ? [] : step.gaps } : step));
}

/** Runs a change on a step of the plan or the draft; a step already in the plan first gets its place in the draft. */
export function onStep(content: PlanDraftContent, goalKey: string, step: { key: string } | { saved: VisionStep },
  change: (content: PlanDraftContent, stepKey: string) => PlanDraftContent): PlanDraftContent {
  if ('key' in step) {
    return change(content, step.key);
  }
  const [next, key] = ensureStepContainer(content, goalKey, step.saved);
  return change(next, key);
}

/** The same helper: one partner, one library entry, or the same new name and kind. */
export function sameHelper(left: DraftGapHelper, right: DraftGapHelper) {
  if (left.partnerId != null || right.partnerId != null) {
    return left.partnerId === right.partnerId;
  }
  if (left.helperId != null || right.helperId != null) {
    return left.helperId === right.helperId;
  }
  return nameKey(left.name || left.role) === nameKey(right.name || right.role) && left.kind === right.kind;
}

export function nameKey(name?: string | null) {
  return (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** FR-76-07: puts a helper on the gap (at most 10, each once) and takes it off the ideas. */
export function putHelper(gap: DraftGap, helper: DraftGapHelper): DraftGap {
  const helpers = gap.helpers ?? [];
  return {
    ...gap,
    helpers: helpers.length >= MAX_GAP_HELPERS || helpers.some((item) => sameHelper(item, helper)) ? helpers : [...helpers, helper],
    ideas: (gap.ideas ?? []).filter((idea) => idea.key !== helper.key),
  };
}

/** FR-76-03: the keys of the goal's steps that wait for each other. */
export function waitingInALoop(steps: DraftStep[]): Set<string> {
  const after = new Map(steps.map((step) => [step.key, step.startsAfterKey]));
  const looped = new Set<string>();
  for (const step of steps) {
    let key = step.startsAfterKey;
    for (let hop = 0; hop < steps.length && key; hop++) {
      if (key === step.key) {
        looped.add(step.key);
        break;
      }
      key = after.get(key);
    }
  }
  return looped;
}

export const savedStepKey = (id: number) => `${SAVED_STEP}${id}`;

// ---------- FR-76-09: AI answers as ideas and suggested gaps ----------

const RESOURCE_KIND: Record<string, HelperKind> = {
  COURSE: 'COURSE', BOOK: 'BOOK', TOOL: 'TOOL', ORGANISATION: 'ORGANIZATION', FUNDING: 'FUNDING', PERSON: 'PERSON',
};

function resourceIdea(resource: ResourceIdea): DraftGapHelper {
  return { key: newKey('h'), kind: RESOURCE_KIND[resource.kind] ?? 'OTHER', name: resource.name.slice(0, 180), why: resource.why ?? null,
    url: resource.url ?? null, checkBeforeUse: resource.checkBeforeUse };
}

/** A suggested role: the participant's own partners the server matched to it (PB-FR-23), then the role as someone new. */
function personIdeas(suggestion: HelperSuggestion): DraftGapHelper[] {
  return [
    ...suggestion.matches.map((match) => ({ key: newKey('h'), partnerId: match.partnerId, kind: 'PERSON' as const, name: match.name,
      role: match.role ?? suggestion.role, why: suggestion.reason ?? null })),
    { key: newKey('h'), kind: 'PERSON', name: suggestion.role, role: suggestion.role, why: suggestion.reason ?? null },
  ];
}

/** New ideas after the ones there, without what is already an idea or a helper. */
export function addIdeas(gap: DraftGap, fresh: DraftGapHelper[]): DraftGap {
  const ideas = [...(gap.ideas ?? [])];
  for (const idea of fresh) {
    if (ideas.length < MAX_IDEAS && ![...ideas, ...(gap.helpers ?? [])].some((item) => sameHelper(item, idea))) {
      ideas.push(idea);
    }
  }
  return { ...gap, ideas };
}

/** Suggest helpers on one gap: everyone and everything the answer named. */
export function ideasFromAnswer(answer: HelpersAndRisks): DraftGapHelper[] {
  return [...answer.helpers.flatMap(personIdeas), ...answer.resources.map(resourceIdea)];
}

const FITS: Partial<Record<HelperKind, ObstacleType[]>> = {
  BOOK: ['KNOWLEDGE', 'SKILL'], COURSE: ['KNOWLEDGE', 'SKILL'], TOOL: ['SYSTEM', 'TIME'], FUNDING: ['MONEY'],
};

/**
 * Find gaps in these steps: each risk on a step becomes a suggested gap there
 * (three gaps a step at most), with the helpers named for that step or that
 * kind of gap as ideas. A resource goes to the gap its kind fits, else the first.
 */
export function gapsFromAnswer(answer: HelpersAndRisks): { stepKey: string; gap: DraftGap }[] {
  const found = answer.risks.filter((risk) => risk.forKey && risk.title.trim()).map((risk) => {
    const people = answer.helpers.filter((helper) => helper.forKey === risk.forKey || (!helper.forKey && helper.supportType === risk.helperType));
    const gap: DraftGap = { key: newKey('p'), kind: kindOf(risk.obstacleType), note: risk.title.trim().slice(0, MAX_NOTE),
      couldStop: stops(risk.severity), helpers: [], description: risk.description ?? null, solution: risk.solution ?? null,
      fromFears: risk.fromFears, requestId: answer.requestId ?? null, edited: false, approved: false };
    return { stepKey: risk.forKey as string, gap: addIdeas(gap, people.flatMap(personIdeas)) };
  });
  for (const idea of answer.resources.map(resourceIdea)) {
    const fits = found.find((item) => !!item.gap.kind && !!idea.kind && FITS[idea.kind]?.includes(item.gap.kind)) ?? found[0];
    if (fits) {
      fits.gap = addIdeas(fits.gap, [idea]);
    }
  }
  return found;
}

/** Puts suggested gaps on their steps, where there is room and the same gap is not there yet. */
export function addSuggestedGaps(content: PlanDraftContent, found: { stepKey: string; gap: DraftGap }[]): PlanDraftContent {
  return mapSteps(content, (step) => {
    const gaps = [...(step.gaps ?? [])];
    for (const { stepKey, gap } of found) {
      if (stepKey === step.key && gaps.length < MAX_GAPS && !gaps.some((item) => nameKey(item.note) === nameKey(gap.note))) {
        gaps.push(gap);
      }
    }
    return gaps.length === (step.gaps ?? []).length ? step : { ...step, gaps };
  });
}

// ---------- FR-76-14: drafts saved before V76 ----------

const stops = (severity?: string | null) => severity === 'HIGH' || severity === 'CRITICAL';

/** A helper of an older draft, as a helper of a gap. */
function toGapHelper(helper: DraftHelper): DraftGapHelper {
  return helper.partnerId != null
    ? { key: newKey('h'), partnerId: helper.partnerId, kind: 'PERSON', name: helper.partnerName || helper.name || helper.role, role: helper.role }
    : { key: newKey('h'), kind: 'PERSON', name: helper.name || helper.role, role: helper.role };
}

function toGap(risk: DraftRisk, helpers: DraftHelper[]): DraftGap {
  const picked = helpers.find((helper) => helper.key === risk.helperKey);
  const title = risk.title.trim();
  return {
    key: newKey('p'), kind: kindOf(risk.obstacleType), note: title.slice(0, 220), couldStop: stops(risk.severity),
    helpers: picked ? [toGapHelper(picked)] : [], description: risk.description ?? null, solution: risk.solution ?? null,
    fromFears: risk.fromFears, requestId: risk.requestId ?? null, edited: risk.edited ?? false,
    // The older draft added every risk it held, so none of them waits for approval now.
    approved: true,
  };
}

function resourcesGap(step: DraftStep): DraftGap | null {
  const text = (step.resources ?? '').trim();
  if (!text || step.existingId != null || (step.gaps ?? []).length > 0) {
    return null;
  }
  return { ...emptyGap(), kind: step.gapKind ?? null, note: text.slice(0, MAX_NOTE), description: text.length > MAX_NOTE ? text : null };
}

function blockedToGap(task: DraftTask): DraftTask {
  if (task.status !== 'BLOCKED') {
    return task;
  }
  const reason = (task.blockerReason ?? '').trim();
  const gap: DraftGap = { ...emptyGap(), kind: 'OTHER', note: reason.slice(0, MAX_NOTE), couldStop: true,
    description: reason.length > MAX_NOTE ? reason : null };
  return { ...task, status: 'NOT_STARTED', blockerReason: null, gap: task.gap ?? gap };
}

/**
 * Opens a draft saved before V76 without losing anything: a step's resources
 * and kind of gap become one gap; each risk becomes a gap on its step ("a new
 * step for this risk" makes that step); a helper goes on the gap it was picked
 * for, or on its step's first gap. What has no step or gap stays in helpers
 * and risks, shown in the summary. A draft already opened is returned as it is.
 */
export function openOldDraft(content: PlanDraftContent): PlanDraftContent {
  const helpers = content.helpers ?? [];
  const risks = content.risks ?? [];
  const stepKeys = new Set(content.goals.flatMap((goal) => goal.steps.map((step) => step.key)));
  const goalKeys = new Set(content.goals.map((goal) => goal.key));
  const newStepGoal = (risk: DraftRisk) => (risk.linkKey?.startsWith('newstep:') ? risk.linkKey.slice('newstep:'.length) : null);
  const placed = risks.filter((risk) => (risk.linkKey && stepKeys.has(risk.linkKey)) || goalKeys.has(newStepGoal(risk) ?? ''));
  // FR-76-20: a task an older draft had as Blocked opens as Can't start yet.
  if (content.goals.some((goal) => goal.steps.some((step) => step.tasks.some((task) => task.status === 'BLOCKED')))) {
    return openOldDraft(mapSteps(content, (step) => ({ ...step, tasks: step.tasks.map(blockedToGap) })));
  }
  const old = content.goals.some((goal) => goal.steps.some((step) => resourcesGap(step)));
  if (!old && placed.length === 0) {
    return content;
  }
  const used = new Set(placed.map((risk) => risk.helperKey).filter(Boolean));
  const goals = content.goals.map((goal) => {
    const steps = goal.steps.map((step) => {
      const own = resourcesGap(step);
      const gaps = [...(step.gaps ?? []), ...(own ? [own] : []),
        ...placed.filter((risk) => risk.linkKey === step.key).map((risk) => toGap(risk, helpers))];
      if (gaps.length === (step.gaps ?? []).length) {
        return step;
      }
      // A helper on this step that no risk named goes on the step's first gap.
      const loose = helpers.filter((helper) => helper.linkKey === step.key && !used.has(helper.key));
      loose.forEach((helper) => used.add(helper.key));
      gaps[0] = loose.reduce((gap, helper) => putHelper(gap, toGapHelper(helper)), gaps[0]);
      return { ...step, resources: null, gapKind: null, needsAnswer: 'MISSING' as const, gaps };
    });
    const made = placed.filter((risk) => newStepGoal(risk) === goal.key).map((risk): DraftStep => ({
      ...emptyStep(), title: tr('Deal with: {title}', { title: risk.title.trim() }).slice(0, 220), description: risk.solution ?? null, priority: 'HIGH',
      targetDate: goal.targetDate ?? null, needsAnswer: 'MISSING', gaps: [toGap(risk, helpers)],
    }));
    return { ...goal, steps: [...steps, ...made] };
  });
  return {
    ...content, goals,
    helpers: helpers.filter((helper) => !used.has(helper.key)),
    risks: risks.filter((risk) => !placed.includes(risk)),
  };
}

/** FR-76-10: every gap of the dream with its goal and step, and the task when the gap keeps a task from starting. */
export function allGaps(content: PlanDraftContent) {
  return content.goals.flatMap((goal) => goal.steps.flatMap((step) => [
    ...acceptedGaps(step).map((gap) => ({ goal, step, gap, task: undefined as DraftTask | undefined })),
    ...step.tasks.flatMap((task) => (task.gap ? [{ goal, step, gap: task.gap, task }] : [])),
  ]));
}

/** FR-76-07: the kind of partner that fits a gap, from the one map (D-31-8); none for a partner, system or other gap. */
export function fits(kind: ObstacleType | null | undefined, supportType?: string | null) {
  const wanted = supportTypeFor(kind);
  return wanted !== 'OTHER' && wanted === supportType;
}

import type { DraftHelper, DraftRisk, HelperSuggestion, RiskSuggestion, PlanDraftContent } from '../../types/vision';
import { acceptedGaps, newKey, markEdited } from './draftCore';

/** Helpers and risks in the Build my plan draft (split from draftModel, V76). */

// ---------- V11 Phase 5: helpers and risks ----------

/** The draft's goals and steps, by key, for helpers and risks to point at. */
export function planItems(content: PlanDraftContent) {
  const items: { key: string; kind: 'GOAL' | 'STEP'; title: string; resources?: string | null; goalKey?: string }[] = [];
  for (const goal of content.goals.filter((item) => item.title.trim())) {
    items.push({ key: goal.key, kind: 'GOAL', title: goal.title });
    for (const step of goal.steps.filter((item) => item.title.trim())) {
      items.push({ key: step.key, kind: 'STEP', title: step.title,
        // V76: what the step is missing, for the AI.
        resources: acceptedGaps(step).map((gap) => gap.note.trim()).filter(Boolean).join('; ').slice(0, 1000) || step.resources || null,
        goalKey: goal.key });
    }
  }
  return items.slice(0, 60);
}

/** A suggested helper links the best-matching partner by default; the participant can add a new contact instead. */
export function helperFromSuggestion(suggestion: HelperSuggestion, requestId?: number | null): DraftHelper {
  const best = suggestion.matches[0];
  return {
    key: newKey('h'),
    role: suggestion.role,
    supportType: suggestion.supportType,
    name: suggestion.role,
    partnerId: best?.partnerId ?? null,
    partnerName: best?.name ?? null,
    linkKey: suggestion.forKey ?? null,
    requestId: requestId ?? null,
    edited: false,
    matches: suggestion.matches,
  };
}

/** A suggested risk is tied to a helper of the kind that fits it, when the same answer suggested one. */
export function riskFromSuggestion(suggestion: RiskSuggestion, helpers: DraftHelper[], requestId?: number | null): DraftRisk {
  return {
    key: newKey('r'),
    title: suggestion.title,
    description: suggestion.description ?? null,
    obstacleType: suggestion.obstacleType,
    severity: suggestion.severity,
    solution: suggestion.solution ?? null,
    linkKey: suggestion.forKey ?? null,
    helperKey: helpers.find((helper) => helper.supportType === suggestion.helperType)?.key ?? null,
    fromFears: suggestion.fromFears,
    requestId: requestId ?? null,
    edited: false,
  };
}

export function emptyHelper(): DraftHelper {
  return { key: newKey('h'), role: '', supportType: 'OTHER', name: '', edited: false };
}

export function emptyRisk(): DraftRisk {
  return { key: newKey('r'), title: '', obstacleType: 'OTHER', severity: 'MEDIUM', edited: false };
}

export function addHelpersAndRisks(content: PlanDraftContent, helpers: DraftHelper[], risks: DraftRisk[]): PlanDraftContent {
  return {
    ...content,
    helpers: [...(content.helpers ?? []), ...helpers].slice(0, 10),
    risks: [...(content.risks ?? []), ...risks].slice(0, 10),
  };
}

export function updateHelper(content: PlanDraftContent, key: string, patch: Partial<DraftHelper>): PlanDraftContent {
  return { ...content, helpers: (content.helpers ?? []).map((helper) => (helper.key === key ? markEdited(helper, patch) : helper)) };
}

export function removeHelper(content: PlanDraftContent, key: string): PlanDraftContent {
  return {
    ...content,
    helpers: (content.helpers ?? []).filter((helper) => helper.key !== key),
    risks: (content.risks ?? []).map((risk) => (risk.helperKey === key ? { ...risk, helperKey: null } : risk)),
  };
}

export function updateRisk(content: PlanDraftContent, key: string, patch: Partial<DraftRisk>): PlanDraftContent {
  return { ...content, risks: (content.risks ?? []).map((risk) => (risk.key === key ? markEdited(risk, patch) : risk)) };
}

export function removeRisk(content: PlanDraftContent, key: string): PlanDraftContent {
  return { ...content, risks: (content.risks ?? []).filter((risk) => risk.key !== key) };
}

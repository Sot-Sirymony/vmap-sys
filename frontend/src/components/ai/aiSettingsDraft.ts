import type { AiSettings, SwitchablePage } from '../../types/vision';

/** V119 (FR-119-17): the settings of the page that wait for Save. Numbers stay text, so a field can be empty for a moment. */
export type AiSettingsDraft = {
  enabled: boolean;
  model: string;
  planModel: string;
  streamlineModel: string;
  budget: string;
  dailyLimit: string;
  sessionLimit: string;
  helpLines: string;
  aiReminders: boolean;
  guidelines: string;
  ownerRoles: string;
  pagesOff: SwitchablePage[];
};

export function draftOf(settings: AiSettings): AiSettingsDraft {
  return {
    enabled: settings.enabled,
    model: settings.model,
    planModel: settings.planModel ?? '',
    streamlineModel: settings.streamlineModel ?? '',
    budget: String(settings.monthlyBudgetUsd),
    dailyLimit: String(settings.dailyMessageLimit),
    sessionLimit: String(settings.planSessionLimit ?? 15),
    helpLines: settings.helpLines,
    aiReminders: settings.aiReminders,
    guidelines: settings.coachingGuidelines ?? '',
    ownerRoles: settings.ownerRoles ?? '',
    pagesOff: settings.pagesOff ?? [],
  };
}

const comparable = (value: AiSettingsDraft[keyof AiSettingsDraft]) => (Array.isArray(value) ? [...value].sort((a, b) => a.localeCompare(b)).join() : value);

/** Only what really differs from what is saved: a value typed and put back is no change. */
export function changedKeys(settings: AiSettings, edits: Partial<AiSettingsDraft>): (keyof AiSettingsDraft)[] {
  const saved = draftOf(settings);
  return (Object.keys(edits) as (keyof AiSettingsDraft)[])
    .filter((key) => edits[key] !== undefined && comparable(edits[key]) !== comparable(saved[key]));
}

export function settingsInput(draft: AiSettingsDraft) {
  return {
    enabled: draft.enabled,
    model: draft.model,
    monthlyBudgetUsd: Number(draft.budget),
    dailyMessageLimit: Number(draft.dailyLimit),
    planSessionLimit: Number(draft.sessionLimit),
    helpLines: draft.helpLines.trim(),
    aiReminders: draft.aiReminders,
    coachingGuidelines: draft.guidelines,
    ownerRoles: draft.ownerRoles,
    planModel: draft.planModel,
    streamlineModel: draft.streamlineModel,
    pagesOff: draft.pagesOff,
  };
}

const within = (value: string, min: number, max: number) => value.trim() !== '' && Number(value) >= min && Number(value) <= max;

/** The limits the fields state; the server checks them again. */
export function isValidDraft(draft: AiSettingsDraft): boolean {
  return within(draft.budget, 0, 1000) && within(draft.dailyLimit, 1, 500) && within(draft.sessionLimit, 1, 100) && draft.helpLines.trim() !== '';
}

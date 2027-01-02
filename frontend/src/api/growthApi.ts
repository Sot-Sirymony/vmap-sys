import { apiClient } from './apiClient';
import type {
  ChainFullCheck, ChainPlan, ChainPlanRequest, CharacterEntry, CharacterRequest, CriticismEntry, CriticismRequest,
  DailyEntryRequest, DailyLog, EntryTask, EntryTaskKind, WhereIAm, FocusScoreRequest, GoalGap, GoalGapRequest, StageHistory, EntryPrivacy, GrowthDashboard, GrowthMetricsReport, GrowthSettings, NextDreamStep,
  MonthlySummary, PassionCheck,
  ProfileAssessment, RelationshipEntry, RelationshipRequest, SetbackRequest, Setback, SetupChecklist, StepPathRequest,
  TopThree, ProverbLine, Verse, VerseAssist, VerseAssistAction, VerseRequest, WeeklySummary,
} from '../types/growth';
import type { Dream, LearningModuleDetail, VisionStep } from '../types/vision';

/** V66 (BRD 66.0.0): the personal growth tools. */

function withArchived(path: string, includeArchived: boolean) {
  return includeArchived ? `${path}?includeArchived=true` : path;
}

/** V137: `khmer: false` for a place that does not show the chapter, so the Khmer text is not downloaded. */
export function getDailyLog(token: string, date?: string, { khmer = true } = {}) {
  const query = [date && `date=${date}`, !khmer && 'khmer=false'].filter(Boolean).join('&');
  return apiClient<DailyLog>(query ? `/daily-log?${query}` : '/daily-log', { token });
}

/** V69 (DC-FR-05): the step Today and the Daily Log both show. */
export function getNextDreamStep(token: string) {
  return apiClient<NextDreamStep>('/daily-log/next-dream-step', { token });
}

export function saveDailyLog(token: string, date: string, request: DailyEntryRequest) {
  return apiClient<DailyLog>(`/daily-log/${date}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function saveTimeZone(token: string, timeZone: string) {
  return apiClient<DailyLog>('/daily-log/time-zone', { method: 'PUT', token, body: JSON.stringify({ timeZone }) });
}

export function listVerses(token: string, q = '', visionAreaId?: number, includeArchived = false) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (visionAreaId) params.set('visionAreaId', String(visionAreaId));
  if (includeArchived) params.set('includeArchived', 'true');
  const query = params.toString();
  return apiClient<Verse[]>(query ? `/verses?${query}` : '/verses', { token });
}

export function createVerse(token: string, request: VerseRequest) {
  return apiClient<Verse>('/verses', { method: 'POST', token, body: JSON.stringify(request) });
}

export function updateVerse(token: string, id: number, request: VerseRequest) {
  return apiClient<Verse>(`/verses/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveVerse(token: string, id: number) {
  return apiClient<void>(`/verses/${id}`, { method: 'DELETE', token });
}

export function getTopThree(token: string, date?: string) {
  return apiClient<TopThree>(date ? `/daily-log/top-three?date=${date}` : '/daily-log/top-three', { token });
}

export function scoreTopItem(token: string, date: string, request: FocusScoreRequest) {
  return apiClient<TopThree>(`/daily-log/top-three/${date}/score`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function getProfileAssessment(token: string) {
  return apiClient<ProfileAssessment>('/growth/profile-assessments', { token });
}

export function takeProfileAssessment(token: string, answers: number[]) {
  return apiClient<ProfileAssessment>('/growth/profile-assessments', { method: 'POST', token, body: JSON.stringify({ answers }) });
}

export function getChainFullCheck(token: string) {
  return apiClient<ChainFullCheck>('/growth/chain-full-checks', { token });
}

export function takeChainFullCheck(token: string, answers: number[]) {
  return apiClient<ChainFullCheck>('/growth/chain-full-checks', { method: 'POST', token, body: JSON.stringify({ answers }) });
}

export function listChainPlans(token: string) {
  return apiClient<ChainPlan[]>('/growth/chain-plans', { token });
}

export function saveChainPlan(token: string, chainKey: string, request: ChainPlanRequest) {
  return apiClient<ChainPlan[]>(`/growth/chain-plans/${chainKey}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function listGoalGaps(token: string, goalId?: number) {
  return apiClient<GoalGap[]>(goalId ? `/growth/goal-gaps?goalId=${goalId}` : '/growth/goal-gaps', { token });
}

export function createGoalGap(token: string, request: GoalGapRequest) {
  return apiClient<GoalGap>('/growth/goal-gaps', { method: 'POST', token, body: JSON.stringify(request) });
}

export function updateGoalGap(token: string, id: number, request: GoalGapRequest) {
  return apiClient<GoalGap>(`/growth/goal-gaps/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveGoalGap(token: string, id: number) {
  return apiClient<void>(`/growth/goal-gaps/${id}`, { method: 'DELETE', token });
}

export function listSetbacks(token: string, includeArchived = false) {
  return apiClient<Setback[]>(withArchived('/growth/setbacks', includeArchived), { token });
}

export function createSetback(token: string, request: SetbackRequest) {
  return apiClient<Setback>('/growth/setbacks', { method: 'POST', token, body: JSON.stringify(request) });
}

export function updateSetback(token: string, id: number, request: SetbackRequest) {
  return apiClient<Setback>(`/growth/setbacks/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveSetback(token: string, id: number) {
  return apiClient<void>(`/growth/setbacks/${id}`, { method: 'DELETE', token });
}

export function listCriticism(token: string, includeArchived = false) {
  return apiClient<CriticismEntry[]>(withArchived('/growth/criticism-entries', includeArchived), { token });
}

export function createCriticism(token: string, request: CriticismRequest) {
  return apiClient<CriticismEntry>('/growth/criticism-entries', { method: 'POST', token, body: JSON.stringify(request) });
}

export function updateCriticism(token: string, id: number, request: CriticismRequest) {
  return apiClient<CriticismEntry>(`/growth/criticism-entries/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveCriticism(token: string, id: number) {
  return apiClient<void>(`/growth/criticism-entries/${id}`, { method: 'DELETE', token });
}

export function listCharacter(token: string, includeArchived = false) {
  return apiClient<CharacterEntry[]>(withArchived('/growth/character-entries', includeArchived), { token });
}

export function createCharacter(token: string, request: CharacterRequest) {
  return apiClient<CharacterEntry>('/growth/character-entries', { method: 'POST', token, body: JSON.stringify(request) });
}

export function updateCharacter(token: string, id: number, request: CharacterRequest) {
  return apiClient<CharacterEntry>(`/growth/character-entries/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveCharacter(token: string, id: number) {
  return apiClient<void>(`/growth/character-entries/${id}`, { method: 'DELETE', token });
}

export function listRelationships(token: string, includeArchived = false) {
  return apiClient<RelationshipEntry[]>(withArchived('/growth/relationship-entries', includeArchived), { token });
}

export function createRelationship(token: string, request: RelationshipRequest) {
  return apiClient<RelationshipEntry>('/growth/relationship-entries', { method: 'POST', token, body: JSON.stringify(request) });
}

export function updateRelationship(token: string, id: number, request: RelationshipRequest) {
  return apiClient<RelationshipEntry>(`/growth/relationship-entries/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveRelationship(token: string, id: number) {
  return apiClient<void>(`/growth/relationship-entries/${id}`, { method: 'DELETE', token });
}

export function getPassionCheck(token: string) {
  return apiClient<PassionCheck>('/growth/passion-checks', { token });
}

export function savePassionCheck(token: string, energy: number, whyMatters: string) {
  return apiClient<PassionCheck>('/growth/passion-checks', { method: 'PUT', token, body: JSON.stringify({ energy, whyMatters }) });
}

export function getWeeklySummary(token: string, weekStart?: string) {
  return apiClient<WeeklySummary>(weekStart ? `/growth/weekly?weekStart=${weekStart}` : '/growth/weekly', { token });
}

export function getMonthlySummary(token: string, month?: string) {
  return apiClient<MonthlySummary>(month ? `/growth/monthly?month=${month}` : '/growth/monthly', { token });
}

export function getGrowthDashboard(token: string) {
  return apiClient<GrowthDashboard>('/growth/dashboard', { token });
}

export function getSetupChecklist(token: string) {
  return apiClient<SetupChecklist>('/growth/setup', { token });
}

export function markCurrentDream(token: string, id: number) {
  return apiClient<Dream>(`/dreams/${id}/current`, { method: 'PUT', token });
}

export function updateStepPath(token: string, id: number, request: StepPathRequest) {
  return apiClient<VisionStep>(`/steps/${id}/path`, { method: 'PUT', token, body: JSON.stringify(request) });
}

/** V68 GM-FR-01: an optional note on what the user did; calling again edits the note and keeps the date. */
export function completeModuleActionStep(token: string, number: number, language = 'en', note?: string) {
  return apiClient<LearningModuleDetail>(`/modules/${number}/action-step?language=${language}`, {
    method: 'PUT',
    token,
    ...(note === undefined ? {} : { body: JSON.stringify({ note }) }),
  });
}

/** V68 GM-FR-10: closes or reopens a gap. */
export function setGoalGapClosed(token: string, id: number, closed: boolean) {
  return apiClient<GoalGap>(`/growth/goal-gaps/${id}/closed`, { method: 'PUT', token, body: JSON.stringify({ closed }) });
}

/** V68 GM-FR-07: the partner's stage changes, newest first. */
export function getStageHistory(token: string, partnerId: number) {
  return apiClient<StageHistory>(`/partners/${partnerId}/stage-history`, { token });
}

/** V67 (GW-FR-11): records the month's vision check; opens on the month's last day. */
export function checkVision(token: string, month: string, stillFits: boolean) {
  return apiClient<MonthlySummary>(`/growth/monthly/${month}/vision`, { token, method: 'PUT', body: JSON.stringify({ stillFits }) });
}

/** V67 (GW-FR-16): Focus next month; blank clears it. */
export function saveMonthFocus(token: string, month: string, nextMonthFocus: string) {
  return apiClient<MonthlySummary>(`/growth/monthly/${month}/focus`, { token, method: 'PUT', body: JSON.stringify({ nextMonthFocus }) });
}

/** V67 (GW-FR-15): Hide the wisdom tools. */
export function getGrowthSettings(token: string) {
  return apiClient<GrowthSettings>('/growth/settings', { token });
}

export function saveGrowthSettings(token: string, settings: Partial<GrowthSettings>) {
  return apiClient<GrowthSettings>('/growth/settings', { token, method: 'PUT', body: JSON.stringify(settings) });
}

/** V67 (GW-FR-14): Growth metrics, for a YYYY-MM month (UTC); the last full month when left out. */
export function getGrowthMetrics(token: string, month?: string) {
  return apiClient<GrowthMetricsReport>(`/admin/growth-metrics${month ? `?month=${month}` : ''}`, { token });
}

/** V107 (FR-107-01, FR-107-02): an archived entry comes back as it was. */
export function restoreVerse(token: string, id: number) {
  return apiClient<void>(`/verses/${id}/restore`, { method: 'POST', token });
}

export function restoreSetback(token: string, id: number) {
  return apiClient<void>(`/growth/setbacks/${id}/restore`, { method: 'POST', token });
}

export function restoreCriticism(token: string, id: number) {
  return apiClient<void>(`/growth/criticism-entries/${id}/restore`, { method: 'POST', token });
}

export function restoreCharacter(token: string, id: number) {
  return apiClient<void>(`/growth/character-entries/${id}/restore`, { method: 'POST', token });
}

export function restoreRelationship(token: string, id: number) {
  return apiClient<void>(`/growth/relationship-entries/${id}/restore`, { method: 'POST', token });
}

/** V107 (FR-107-08): who can read the person's private entries now. */
export function getEntryPrivacy(token: string) {
  return apiClient<EntryPrivacy>('/growth/privacy', { token });
}

/** V107 (FR-107-14): the tasks the entries of one kind led to. */
export function listEntryTasks(token: string, kind: EntryTaskKind) {
  return apiClient<EntryTask[]>(`/growth/entry-tasks/${kind}`, { token });
}

export function setEntryTask(token: string, kind: EntryTaskKind, entryId: number, taskId: number | null) {
  return apiClient<void>(`/growth/entry-tasks/${kind}/${entryId}`, { method: 'PUT', token, body: JSON.stringify({ taskId }) });
}

/** V107 (FR-107-16): the planned change was made, today unless a day is given; false takes the date away. */
export function setCriticismChangeMade(token: string, id: number, made: boolean, madeOn?: string) {
  return apiClient<CriticismEntry>(`/growth/criticism-entries/${id}/change-made`, { method: 'PUT', token, body: JSON.stringify({ made, madeOn }) });
}

/** V107 (FR-107-17). */
export function setWeekActionDone(token: string, weekActionId: number, done: boolean) {
  return apiClient<ChainPlan[]>(`/growth/chain-week-actions/${weekActionId}/done`, { method: 'PUT', token, body: JSON.stringify({ done }) });
}

/** V107 (FR-107-28). */
export function getWhereIAm(token: string, language = 'en') {
  return apiClient<WhereIAm>(`/growth/where-i-am?language=${language}`, { token });
}

// V136: the Verse Library in Khmer.

export function listProverbChapter(token: string, chapter: number) {
  return apiClient<ProverbLine[]>(`/verses/proverbs/${chapter}`, { token });
}

export function assistVerseKhmer(token: string, id: number, request: { action: VerseAssistAction; verseText?: string; ownWords?: string;
  whyMatters?: string; word?: string }, language: string, signal?: AbortSignal) {
  return apiClient<VerseAssist>(`/ai/verses/${id}/khmer?language=${language}`,
    { method: 'POST', token, body: JSON.stringify(request), signal });
}

export function keepVerseTranslation(token: string, id: number,
  translation: { verseText: string; ownWords: string; whyMatters: string; edited: boolean; source: string }) {
  return apiClient<Verse>(`/verses/${id}/translation`, { method: 'PUT', token, body: JSON.stringify(translation) });
}

export function removeVerseTranslation(token: string, id: number) {
  return apiClient<Verse>(`/verses/${id}/translation`, { method: 'DELETE', token });
}

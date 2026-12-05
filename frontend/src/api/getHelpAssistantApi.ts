import { apiClient } from './apiClient';
import type { GetHelpAccuracyMetrics, GetHelpAnswer, GetHelpAssistRequest, GetHelpMode, GetHelpOutcome } from '../types/vision';

/** V40 (BRD 40): one Get help assistant suggestion, or the rule check (mode CHECK, no AI). Nothing is saved. */
export function assistGetHelp(token: string, language: string, request: GetHelpAssistRequest) {
  return apiClient<GetHelpAnswer>(`/ai/get-help?language=${language}`, { method: 'POST', token, body: JSON.stringify(request) });
}

/** V40 (GA-FR-10): what the participant did with a suggestion card. Counted only. */
export function recordGetHelpOutcome(token: string, mode: Exclude<GetHelpMode, 'CHECK'>, outcome: GetHelpOutcome, flowKey: string) {
  return apiClient<void>('/ai/get-help/outcomes', { method: 'POST', token, body: JSON.stringify({ mode, outcome, flowKey }) });
}

/** V40 (BRD 40 section 6): the admin counts for the Get help assistant. */
export function getGetHelpAccuracy(token: string, days: number) {
  return apiClient<GetHelpAccuracyMetrics>(`/admin/ai/get-help-accuracy?days=${days}`, { token });
}

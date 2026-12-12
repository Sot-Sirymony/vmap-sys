import { apiClient } from './apiClient';
import type { CoachNextActions, FollowUp, FollowUpRequest, FollowUpSourceType, LoopAnswer } from '../types/vision';

/** V42 (FU-FR-04): every follow-up action of the signed-in user, newest first. */
export function listFollowUps(token: string) {
  return apiClient<FollowUp[]>('/follow-ups', { token });
}

/** V42 (FU-FR-04): one source's follow-up actions, newest first. */
export function listFollowUpsFor(token: string, sourceType: FollowUpSourceType, sourceId: number, parentId?: number | null) {
  const params = new URLSearchParams({ sourceType, sourceId: String(sourceId) });
  if (parentId) {
    params.set('parentId', String(parentId));
  }
  return apiClient<FollowUp[]>(`/follow-ups?${params.toString()}`, { token });
}

/** V42 (FU-FR-03): a follow-up task or step for a source. */
export function createFollowUp(token: string, request: FollowUpRequest) {
  return apiClient<FollowUp>('/follow-ups', { method: 'POST', token, body: JSON.stringify(request) });
}

/** V44 (FR-08): undo a follow-up just made; deletes its task or step and restores the source. */
export function undoFollowUp(token: string, id: number) {
  return apiClient<void>(`/follow-ups/${id}`, { method: 'DELETE', token });
}

/** V44 (FR-30, NFR-07): records the answer to "Is it resolved?" for the audit trail. */
export function answerFollowUp(token: string, id: number, answer: LoopAnswer) {
  return apiClient<void>(`/follow-ups/${id}/answers`, { method: 'POST', token, body: JSON.stringify({ answer }) });
}

/** V44 (FR-34): a participant's next actions, read-only, for their coach. */
export function getCoachNextActions(token: string, participantId: number) {
  return apiClient<CoachNextActions>(`/coach/participants/${participantId}/next-actions`, { token });
}

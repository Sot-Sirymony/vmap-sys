import { apiClient } from './apiClient';
import type { FollowUpDueRow, FollowUpDueType } from '../types/vision';

/** V48 (FR-48-13): messages, helpers and partners waiting on a follow-up, the longest waiting first. */
export function listFollowUpsDue(token: string) {
  return apiClient<FollowUpDueRow[]>('/follow-ups-due', { token });
}

/** V48 (FR-48-13): put one row off until a later date. */
/** V106 (FR-106-01): every request that waits for an answer, due or not. */
export function listWaitingRequests(token: string) {
  return apiClient<FollowUpDueRow[]>('/follow-ups-due/waiting', { token });
}

export function snoozeFollowUp(token: string, type: FollowUpDueType, recordId: number, until: string) {
  return apiClient<void>('/follow-ups-due/snoozes', { method: 'POST', token, body: JSON.stringify({ type, recordId, until }) });
}

/** V48: Undo of a snooze; the row is due again. */
export function wakeFollowUp(token: string, type: FollowUpDueType, recordId: number) {
  return apiClient<void>(`/follow-ups-due/snoozes?type=${type}&recordId=${recordId}`, { method: 'DELETE', token });
}

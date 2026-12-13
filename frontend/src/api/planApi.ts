import { apiClient } from './apiClient';
import type { Milestone, MilestoneRequest, PlanStatus, PlanSummary } from '../types/vision';

export function getPlanStatus(token: string, dreamId: number) {
  return apiClient<PlanStatus>(`/plan-status/${dreamId}`, { token });
}

/** V54 (FR-54-02): every active dream's core count, for the dream switcher. */
export function listPlanSummaries(token: string) {
  return apiClient<PlanSummary[]>('/plan-status', { token });
}

/** V54 (FR-54-09): Resources needed or People: nothing needed for now. */
export function chooseNothingNeeded(token: string, dreamId: number, row: 'RESOURCES' | 'PEOPLE', note: string) {
  return apiClient<PlanStatus>(`/plan-status/${dreamId}/nothing-needed`, {
    method: 'PUT',
    token,
    body: JSON.stringify({ row, note: note.trim() || null }),
  });
}

/** V54 (FR-54-09): Change takes the choice back. */
export function clearNothingNeeded(token: string, dreamId: number, row: 'RESOURCES' | 'PEOPLE') {
  return apiClient<void>(`/plan-status/${dreamId}/nothing-needed?row=${row}`, { method: 'DELETE', token });
}

export function listMilestones(token: string, dreamId: number) {
  return apiClient<Milestone[]>(`/milestones?dreamId=${dreamId}`, { token });
}

export function createMilestone(token: string, request: MilestoneRequest) {
  return apiClient<Milestone>('/milestones', {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

export function archiveMilestone(token: string, id: number) {
  return apiClient<void>(`/milestones/${id}`, {
    method: 'DELETE',
    token,
  });
}

/** V54 (FR-54-14): Undo after Remove. */
export function restoreMilestone(token: string, id: number) {
  return apiClient<Milestone>(`/milestones/${id}/restore`, { method: 'POST', token });
}

import { apiClient } from './apiClient';
import type { ArchiveImpact } from '../types/vision';
import type { Goal, GoalRequest } from '../types/vision';

export function listGoals(token: string, includeArchived = false) {
  return apiClient<Goal[]>(`/goals?includeArchived=${includeArchived}`, { token });
}

/** V100: one goal, for Undo of a change of status. */
export function getGoal(token: string, id: number) {
  return apiClient<Goal>(`/goals/${id}`, { token });
}

export function createGoal(token: string, request: GoalRequest) {
  return apiClient<Goal>('/goals', {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

export function updateGoal(token: string, id: number, request: GoalRequest) {
  return apiClient<Goal>(`/goals/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

/** V29 AR-FR-04: with a reason, the archive endpoint saves it; without one, archiving works as before. */
export function archiveGoal(token: string, id: number, reason?: string) {
  if (reason?.trim()) {
    return apiClient<void>(`/goals/${id}/archive`, { method: 'POST', token, body: JSON.stringify({ reason: reason.trim() }) });
  }
  return apiClient<void>(`/goals/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function updateGoalStatus(token: string, id: number, status: string) {
  return apiClient<Goal>(`/goals/${id}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status, manualOverride: true }),
  });
}

// Vision Map drag-and-drop: orderedIds is the full, reshuffled set of this
// dream's goals.
export function reorderGoals(token: string, dreamId: number, orderedIds: number[]) {
  return apiClient<void>('/goals/reorder', {
    method: 'PATCH',
    token,
    body: JSON.stringify({ parentId: dreamId, orderedIds }),
  });
}

export function restoreGoal(token: string, id: number) {
  return apiClient<void>(`/goals/${id}/restore`, {
    method: 'POST',
    token,
  });
}

export function getGoalArchiveImpact(token: string, id: number) {
  return apiClient<ArchiveImpact>(`/goals/${id}/archive-impact`, { token });
}

export function permanentlyDeleteGoal(token: string, id: number) {
  return apiClient<void>(`/goals/${id}/permanent`, {
    method: 'DELETE',
    token,
  });
}

// FR-59.4: backs the completion-time contribution nudge.
export function goalHasLinkedPartner(token: string, id: number) {
  return apiClient<{ linked: boolean }>(`/goals/${id}/has-linked-partner`, { token }).then((answer) => answer.linked);
}

/** V38.6: the progress typed for a goal that has nothing under it. */
export function setGoalProgress(token: string, id: number, progressPercent: number) {
  return apiClient<Goal>(`/goals/${id}/progress`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ progressPercent }),
  });
}

/** V38.13: removes a custom progress, so it is worked out from its children again. */
export function clearGoalCustomProgress(token: string, id: number) {
  return apiClient<Goal>(`/goals/${id}/progress`, { method: 'DELETE', token });
}

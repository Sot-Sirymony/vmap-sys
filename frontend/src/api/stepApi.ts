import { apiClient } from './apiClient';
import type { ArchiveImpact } from '../types/vision';
import type { GapStepRequest, GapStepResult, VisionStep, VisionStepRequest } from '../types/vision';

export function listSteps(token: string, includeArchived = false) {
  return apiClient<VisionStep[]>(`/steps?includeArchived=${includeArchived}`, { token });
}

export function createStep(token: string, request: VisionStepRequest) {
  return apiClient<VisionStep>('/steps', {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

export function updateStep(token: string, id: number, request: VisionStepRequest) {
  return apiClient<VisionStep>(`/steps/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

// Status alone, so moving an older step that has no target date yet still works.
export function updateStepStatus(token: string, id: number, status: string) {
  return apiClient<VisionStep>(`/steps/${id}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status, manualOverride: false }),
  });
}

// Vision Map drag-and-drop: orderedIds is the full, reshuffled set of this
// goal's steps.
export function reorderSteps(token: string, goalId: number, orderedIds: number[]) {
  return apiClient<void>('/steps/reorder', {
    method: 'PATCH',
    token,
    body: JSON.stringify({ parentId: goalId, orderedIds }),
  });
}

// V17 BL-FR-21: removePartner also archives the partner a "find help" step created.
/** V29 AR-FR-04: with a reason, the archive endpoint saves it; without one, archiving works as before. */
export function archiveStep(token: string, id: number, removePartner = false, reason?: string) {
  if (reason?.trim()) {
    return apiClient<void>(`/steps/${id}/archive`, {
      method: 'POST', token, body: JSON.stringify({ reason: reason.trim(), removePartner }),
    });
  }
  return apiClient<void>(`/steps/${id}${removePartner ? '?removePartner=true' : ''}`, {
    method: 'DELETE',
    token,
  });
}

export function restoreStep(token: string, id: number) {
  return apiClient<void>(`/steps/${id}/restore`, {
    method: 'POST',
    token,
  });
}

export function getStepArchiveImpact(token: string, id: number) {
  return apiClient<ArchiveImpact>(`/steps/${id}/archive-impact`, { token });
}

export function permanentlyDeleteStep(token: string, id: number) {
  return apiClient<void>(`/steps/${id}/permanent`, {
    method: 'DELETE',
    token,
  });
}

// V17 BL-FR-19: turns this step's gap into a "find help" step placed just before it.
export function createGapStep(token: string, id: number, request: GapStepRequest) {
  return apiClient<GapStepResult>(`/steps/${id}/gap-step`, {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

/** V38.6: the progress typed for a step that has nothing under it. */
export function setStepProgress(token: string, id: number, progressPercent: number) {
  return apiClient<VisionStep>(`/steps/${id}/progress`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ progressPercent }),
  });
}

/** V38.13: removes a custom progress, so it is worked out from its children again. */
export function clearStepCustomProgress(token: string, id: number) {
  return apiClient<VisionStep>(`/steps/${id}/progress`, { method: 'DELETE', token });
}

/** V52: one step, for Move on Today. */
export function getStep(token: string, id: number) {
  return apiClient<VisionStep>(`/steps/${id}`, { token });
}

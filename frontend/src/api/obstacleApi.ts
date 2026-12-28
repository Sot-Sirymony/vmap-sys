import { apiClient, fetchAllPages } from './apiClient';
import { createOnce } from './createOnce';
import type { AskForHelpRequest, AskForHelpResult, GapStepRequest, GapStepResult, HelperActionRequest, Obstacle, ObstacleRequest } from '../types/vision';

export function listObstacles(token: string, includeArchived = false) {
  return fetchAllPages<Obstacle>(`/obstacles?includeArchived=${includeArchived}`, token);
}

/** V38.3: one obstacle, for the Helpers page's "Showing helpers for" line. */
export function getObstacle(token: string, id: number) {
  return apiClient<Obstacle>(`/obstacles/${id}`, { token });
}

// FR-36.2: the user's own already-resolved obstacles of the same type, for
// contextual resurfacing on the obstacle form.
export function listRelatedObstacles(token: string, id: number) {
  return apiClient<Obstacle[]>(`/obstacles/${id}/related`, { token });
}

export function createObstacle(token: string, request: ObstacleRequest, saveNumber?: string) {
  return createOnce<Obstacle>('/obstacles', token, request, saveNumber);
}

export function updateObstacle(token: string, id: number, request: ObstacleRequest) {
  return apiClient<Obstacle>(`/obstacles/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

export function archiveObstacle(token: string, id: number) {
  return apiClient<void>(`/obstacles/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function restoreObstacle(token: string, id: number) {
  return apiClient<void>(`/obstacles/${id}/restore`, {
    method: 'POST',
    token,
  });
}

export function permanentlyDeleteObstacle(token: string, id: number) {
  return apiClient<void>(`/obstacles/${id}/permanent`, {
    method: 'DELETE',
    token,
  });
}

// FR-61.2: a one-time personal marker — idempotent on the server, safe to
// call again.
export function releaseExpectation(token: string, id: number) {
  return apiClient<Obstacle>(`/obstacles/${id}/release-expectation`, {
    method: 'POST',
    token,
  });
}

// V17 BL-FR-20: turns this obstacle into a "find help" step and anchors it there.
export function convertObstacleToStep(token: string, id: number, request: GapStepRequest) {
  return apiClient<GapStepResult>(`/obstacles/${id}/convert-to-step`, {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

/** V38.9: a task or step that acts on one helper of an obstacle; returns the obstacle with the action on that helper. */
export function createHelperAction(token: string, obstacleId: number, helperId: number, request: HelperActionRequest) {
  return apiClient<Obstacle>(`/obstacles/${obstacleId}/helpers/${helperId}/action`, {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

/** V80 (FR-80-15 to FR-80-17): adds the person, saves the message and, when marked sent, sets a follow-up. */
export function askForHelp(token: string, obstacleId: number, request: AskForHelpRequest) {
  return apiClient<AskForHelpResult>(`/obstacles/${obstacleId}/ask-for-help`, {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

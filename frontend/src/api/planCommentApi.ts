import { apiClient } from './apiClient';
import { createOnce } from './createOnce';

export type PlanCommentPlace = 'DREAM' | 'GOAL' | 'STEP';
export type PlanComment = { id: number; place: PlanCommentPlace; recordId: number; body: string; archived: boolean; createdAt: string };

/** V138: the person's own comments on one dream, goal or step, newest first. */
export function listPlanComments(token: string, place: PlanCommentPlace, recordId: number) {
  return apiClient<PlanComment[]>(`/plan-comments?place=${place}&recordId=${recordId}`, { token });
}

export function createPlanComment(token: string, request: { place: PlanCommentPlace; recordId: number; body: string }, saveNumber?: string) {
  return createOnce<PlanComment>('/plan-comments', token, request, saveNumber);
}

/** It is kept on the server, so that Undo can bring it back. */
export function archivePlanComment(token: string, id: number) {
  return apiClient<void>(`/plan-comments/${id}`, { method: 'DELETE', token });
}

export function restorePlanComment(token: string, id: number) {
  return apiClient<PlanComment>(`/plan-comments/${id}/restore`, { method: 'POST', token });
}

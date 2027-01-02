import { apiClient } from './apiClient';
import { stepUpHeader } from './stepUpApi';
import type { CoachSituation } from '../types/situation';
import type { SwitchablePage,
  CoachComment,
  CoachCommentTarget,
  CoachParticipant,
  CoachParticipantDetail,
  CoachSharedReportSummary,
  Cohort,
  CohortMember,
  MyCohort,
  PitchReview,
  SharedReport,
} from '../types/vision';

// V9: the participant's own cohort (D-7, D-8).

export function getMyCohort(token: string) {
  return apiClient<MyCohort>('/cohort', { token });
}

export function joinCohort(token: string, joinCode: string) {
  return apiClient<MyCohort>('/cohort/join', { method: 'POST', token, body: JSON.stringify({ joinCode }) });
}

export function leaveCohort(token: string) {
  return apiClient<MyCohort>('/cohort/leave', { method: 'POST', token });
}

export function setJournalSharing(token: string, shareJournalsWithCoach: boolean) {
  return apiClient<MyCohort>('/cohort/sharing', { method: 'PUT', token, body: JSON.stringify({ shareJournalsWithCoach }) });
}

export function listMyCoachComments(token: string) {
  return apiClient<CoachComment[]>('/coach-comments', { token });
}

export function markCoachCommentRead(token: string, id: number) {
  return apiClient<CoachComment>(`/coach-comments/${id}/read`, { method: 'POST', token });
}

// V9: the coach workspace (D-6). The server checks every participant.

export function listCoachParticipants(token: string) {
  return apiClient<CoachParticipant[]>('/coach/participants', { token });
}

export function getCoachParticipant(token: string, userId: number) {
  return apiClient<CoachParticipantDetail>(`/coach/participants/${userId}`, { token });
}

/** V134 (FR-134-34): 404 while it is not shared. */
export function getCoachSituation(token: string, userId: number) {
  return apiClient<CoachSituation>(`/coach/participants/${userId}/situation`, { token });
}

/** V19 RM-FR-50: the final reports this participant shared with the coach. */
export function listCoachSharedReports(token: string, userId: number) {
  return apiClient<CoachSharedReportSummary[]>(`/coach/participants/${userId}/reports`, { token });
}

/** V19 RM-FR-50: one shared report, read-only, with only the shared sections. */
export function getCoachSharedReport(token: string, userId: number, reportId: number) {
  return apiClient<SharedReport>(`/coach/participants/${userId}/reports/${reportId}`, { token });
}

export function addCoachComment(token: string, userId: number, targetType: CoachCommentTarget, targetId: number | null, body: string) {
  return apiClient<CoachComment>(`/coach/participants/${userId}/comments`, {
    method: 'POST',
    token,
    body: JSON.stringify({ targetType, targetId, body }),
  });
}

// V9 (v0.1 FR-11): the coach's 1 to 5 rating of the participant's pitch.
export function ratePitch(token: string, userId: number, rating: number, feedback: string) {
  return apiClient<PitchReview>(`/coach/participants/${userId}/pitch-rating`, {
    method: 'PUT',
    token,
    body: JSON.stringify({ rating, feedback }),
  });
}

// V9: cohort management (admin only).

export type CohortInput = { name: string; coachEmail: string; startDate: string | null; aiEnabled?: boolean; aiPagesOff?: SwitchablePage[] };

export function listCohorts(token: string) {
  return apiClient<Cohort[]>('/admin/cohorts', { token });
}

/** V20 SV-FR-06, SV-FR-08: changing the coach needs a fresh "Verify it's you" code (stepUp). */
export function createCohort(token: string, input: CohortInput, stepUp?: number) {
  return apiClient<Cohort>('/admin/cohorts', { method: 'POST', token, headers: stepUpHeader(stepUp), body: JSON.stringify(input) });
}

export function updateCohort(token: string, id: number, input: CohortInput, stepUp?: number) {
  return apiClient<Cohort>(`/admin/cohorts/${id}`, { method: 'PUT', token, headers: stepUpHeader(stepUp), body: JSON.stringify(input) });
}

export function newJoinCode(token: string, id: number) {
  return apiClient<Cohort>(`/admin/cohorts/${id}/join-code`, { method: 'POST', token });
}

export function setCohortArchived(token: string, id: number, archived: boolean) {
  return apiClient<Cohort>(`/admin/cohorts/${id}/${archived ? 'archive' : 'restore'}`, { method: 'POST', token });
}

export function listCohortMembers(token: string, id: number) {
  return apiClient<CohortMember[]>(`/admin/cohorts/${id}/members`, { token });
}

export function addCohortMember(token: string, id: number, email: string) {
  return apiClient<CohortMember>(`/admin/cohorts/${id}/members`, { method: 'POST', token, body: JSON.stringify({ email }) });
}

export function removeCohortMember(token: string, id: number, userId: number) {
  return apiClient<void>(`/admin/cohorts/${id}/members/${userId}`, { method: 'DELETE', token });
}

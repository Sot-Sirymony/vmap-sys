import { apiClient, fetchAllPages } from './apiClient';
import { createOnce } from './createOnce';
import type { DueReview, Review, ReviewPeriod, ReviewRequest, ReviewRhythm, ReviewRhythmChoice, ReviewType } from '../types/vision';

export function listReviews(token: string, includeArchived = false) {
  return fetchAllPages<Review>(`/reviews?includeArchived=${includeArchived}`, token);
}

export function createReview(token: string, request: ReviewRequest, saveNumber?: string) {
  return createOnce<Review>('/reviews', token, request, saveNumber);
}

export function updateReview(token: string, id: number, request: ReviewRequest) {
  return apiClient<Review>(`/reviews/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

export function archiveReview(token: string, id: number) {
  return apiClient<void>(`/reviews/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function restoreReview(token: string, id: number) {
  return apiClient<void>(`/reviews/${id}/restore`, {
    method: 'POST',
    token,
  });
}

export function permanentlyDeleteReview(token: string, id: number) {
  return apiClient<void>(`/reviews/${id}/permanent`, {
    method: 'DELETE',
    token,
  });
}

// V31 v1 step 3 (DC-FR-48 to DC-FR-50): a dream's review rhythm and the reviews it makes due.

/** The dream's rhythm, or null when it has none (the server answers 204). */
export async function getReviewRhythm(token: string, dreamId: number) {
  return (await apiClient<ReviewRhythm | undefined>(`/dreams/${dreamId}/review-rhythm`, { token })) ?? null;
}

export function saveReviewRhythm(token: string, dreamId: number, rhythm: ReviewRhythmChoice) {
  return apiClient<ReviewRhythm>(`/dreams/${dreamId}/review-rhythm`, { method: 'PUT', token, body: JSON.stringify(rhythm) });
}

export function listDueReviews(token: string) {
  return apiClient<DueReview[]>('/reviews/due', { token });
}

/** V52 (FR-52-18): one review, for Edit after the day is closed. */
export function getReview(token: string, id: number) {
  return apiClient<Review>(`/reviews/${id}`, { token });
}

/** V81 (FR-81-02): the period of a weekly or monthly review holding `date` (today when left out). */
export function getReviewPeriod(token: string, type: Extract<ReviewType, 'WEEKLY' | 'MONTHLY'>, date?: string) {
  const query = new URLSearchParams({ type });
  if (date) query.set('date', date);
  return apiClient<ReviewPeriod>(`/reviews/period?${query.toString()}`, { token });
}

import type { PlanBatch, PlanBatchMetrics, PlanBatchUndone } from '../types/planBatch';
import { apiClient, apiErrorFrom, authorizedFetch, reportSessionEnded } from './apiClient';

/** V90 (FR-90-28): my batches of the last 30 days, without their rows. */
export function listPlanBatches(token: string) {
  return apiClient<PlanBatch[]>('/assistant/batches', { token });
}

/** One batch as it is now: never from the short GET cache, since it changes while it is saved. */
export async function getPlanBatch(token: string, id: string, signal?: AbortSignal): Promise<PlanBatch> {
  const response = await authorizedFetch(`/assistant/batches/${id}`, { method: 'GET', signal }, token);
  if (!response.ok) {
    reportSessionEnded(response, token);
    throw await apiErrorFrom(response);
  }
  return (await response.json()) as PlanBatch;
}

/** FR-90-24: the server-sent events of a batch; the caller reads the body. */
export async function openPlanBatchEvents(token: string, id: string, signal?: AbortSignal): Promise<Response> {
  return authorizedFetch(`/assistant/batches/${id}/events`, {
    method: 'GET', signal, headers: { Accept: 'text/event-stream, application/json' },
  }, token);
}

/** FR-90-07: approve once; untick holds the rows left out. */
export function approvePlanBatch(token: string, id: string, untick: number[], language: string) {
  return apiClient<PlanBatch>(`/assistant/batches/${id}/approve`, { method: 'POST', token, body: JSON.stringify({ untick, language }) });
}

/** FR-90-18: Not now, or stop what has not started. */
export function cancelPlanBatch(token: string, id: string) {
  return apiClient<PlanBatch>(`/assistant/batches/${id}/cancel`, { method: 'POST', token });
}

/** FR-90-22: only what failed runs again. */
export function retryPlanBatch(token: string, id: string) {
  return apiClient<PlanBatch>(`/assistant/batches/${id}/retry`, { method: 'POST', token });
}

/** FR-90-26: undo every saved item. */
export function undoPlanBatch(token: string, id: string) {
  return apiClient<PlanBatchUndone>(`/assistant/batches/${id}/undo`, { method: 'POST', token });
}

/** FR-90-35: weekly counts for the admin. */
export function getPlanBatchMetrics(token: string) {
  return apiClient<PlanBatchMetrics>('/admin/ai/batch-metrics', { token });
}

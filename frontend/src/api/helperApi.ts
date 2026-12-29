import { apiClient } from './apiClient';
import { createOnce } from './createOnce';
import type { Helper, HelperFitCount, HelperKind, HelperMatches, HelperRequest, ObstacleType, Page } from '../types/vision';

/** V38 (D-38-8): one page of helpers, optionally one category. V38.3: or only one obstacle's helpers. */
export function listHelpers(token: string, options: {
  category?: ObstacleType; obstacleId?: number; includeArchived?: boolean; page?: number; size?: number; search?: string;
  /** V109 (FR-109-03): no people or organizations. */
  resourcesOnly?: boolean;
} = {}) {
  const params = new URLSearchParams({
    page: String(options.page ?? 0),
    size: String(options.size ?? 200),
    includeArchived: String(options.includeArchived ?? false),
  });
  if (options.category) {
    params.set('category', options.category);
  }
  if (options.obstacleId) {
    params.set('obstacleId', String(options.obstacleId));
  }
  if (options.search) {
    params.set('search', options.search);
  }
  if (options.resourcesOnly) {
    params.set('resourcesOnly', 'true');
  }
  return apiClient<Page<Helper>>(`/helpers?${params.toString()}`, { token });
}

/** D-38-8: helpers per category, active ones unless asked. V109 (FR-109-03): or resources only. */
export function getHelperSummary(token: string, options: { includeArchived?: boolean; resourcesOnly?: boolean } = {}) {
  const params = new URLSearchParams();
  if (options.includeArchived) {
    params.set('includeArchived', 'true');
  }
  if (options.resourcesOnly) {
    params.set('resourcesOnly', 'true');
  }
  const query = params.toString();
  return apiClient<Record<ObstacleType, number>>(query ? `/helpers/summary?${query}` : '/helpers/summary', { token });
}

/** V38.2: a reference code to offer, from the provider's first letter (Udemy | ... gives U01). */
export function suggestHelperReferenceCode(token: string, kind: HelperKind, details?: string) {
  const params = new URLSearchParams({ kind });
  if (details?.trim()) {
    params.set('details', details.trim());
  }
  return apiClient<{ referenceCode: string }>(`/helpers/reference-code-suggestion?${params.toString()}`, { token });
}

export function getHelper(token: string, id: number) {
  return apiClient<Helper>(`/helpers/${id}`, { token });
}

export function createHelper(token: string, request: HelperRequest, saveNumber?: string) {
  return createOnce<Helper>('/helpers', token, request, saveNumber);
}

export function updateHelper(token: string, id: number, request: HelperRequest) {
  return apiClient<Helper>(`/helpers/${id}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function archiveHelper(token: string, id: number) {
  return apiClient<void>(`/helpers/${id}`, { method: 'DELETE', token });
}

export function restoreHelper(token: string, id: number) {
  return apiClient<void>(`/helpers/${id}/restore`, { method: 'POST', token });
}

export function permanentlyDeleteHelper(token: string, id: number) {
  return apiClient<void>(`/helpers/${id}/permanent`, { method: 'DELETE', token });
}

/** D-38-10, V133: the helpers that fit an obstacle; those already on it are left out. {@code title} is for an unsaved one. */
export function getHelperMatches(token: string, obstacleType: ObstacleType, obstacleId?: number | null, title?: string) {
  const params = new URLSearchParams({ obstacleType });
  if (obstacleId) {
    params.set('obstacleId', String(obstacleId));
  } else if (title?.trim()) {
    params.set('title', title.trim().slice(0, 500));
  }
  return apiClient<HelperMatches>(`/obstacles/helper-matches?${params.toString()}`, { token });
}

/** V133 (FR-133-08): how many helpers fit each open obstacle that has none. */
export function getHelperFitCounts(token: string) {
  return apiClient<HelperFitCount[]>('/obstacles/helper-fits', { token });
}

/** V48 (FR-48-08): link a person or organization helper to a partner, or to a new one made from it (no partnerId). */
export function linkHelperToPartner(token: string, id: number, partnerId?: number) {
  return apiClient<Helper>(`/helpers/${id}/partner`, { method: 'POST', token, body: JSON.stringify(partnerId ? { partnerId } : {}) });
}

import { apiClient } from './apiClient';
import { createOnce } from './createOnce';
import type { Page, Partner, PartnerRequest, PartnerStatus, PlanActionRequest } from '../types/vision';

/** Empty values are omitted, which the API reads as "don't filter on this". */
export type PartnerFilters = {
  supportType?: string;
  status?: string;
  dreamId?: string;
  /** V109: only people whose helper is for this kind of obstacle. */
  helpsWith?: string;
  /** V109 (FR-109-20): where the help stands, or NOT_LINKED. */
  help?: string;
  /** V109 (FR-109-25): one of the five stages. */
  stage?: string;
};

/**
 * `sort` is a Spring sort expression, e.g. "name,asc". `search` matches the
 * partner's text fields. Filters are applied by the server, not the browser —
 * the client only holds one page, so filtering here would report just the
 * matches on that page.
 */
export function listPartners(
  token: string,
  page = 0,
  size = 20,
  includeArchived = false,
  sort?: string,
  search?: string,
  filters: PartnerFilters = {},
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    includeArchived: String(includeArchived),
  });
  if (sort) {
    params.set('sort', sort);
  }
  if (search) {
    params.set('search', search);
  }
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.set(key, value);
    }
  }

  return apiClient<Page<Partner>>(`/partners?${params.toString()}`, { token });
}

export function getPartner(token: string, id: number) {
  return apiClient<Partner>(`/partners/${id}`, { token });
}

export function createPartner(token: string, request: PartnerRequest, saveNumber?: string) {
  return createOnce<Partner>('/partners', token, request, saveNumber);
}

export function updatePartner(token: string, id: number, request: PartnerRequest) {
  return apiClient<Partner>(`/partners/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

/** V39 (Q-39-4): move a partner along the contact flow, e.g. To contact -> Contacted when a request is sent. */
export function updatePartnerStatus(token: string, id: number, status: PartnerStatus) {
  return apiClient<Partner>(`/partners/${id}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status }),
  });
}

export function archivePartner(token: string, id: number) {
  return apiClient<void>(`/partners/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function restorePartner(token: string, id: number) {
  return apiClient<void>(`/partners/${id}/restore`, {
    method: 'POST',
    token,
  });
}

export function permanentlyDeletePartner(token: string, id: number) {
  return apiClient<void>(`/partners/${id}/permanent`, {
    method: 'DELETE',
    token,
  });
}

/** V38.10: a task or step that acts on a partner; the partner's status then follows it. */
export function createPartnerAction(token: string, id: number, request: PlanActionRequest) {
  return apiClient<Partner>(`/partners/${id}/action`, { method: 'POST', token, body: JSON.stringify(request) });
}

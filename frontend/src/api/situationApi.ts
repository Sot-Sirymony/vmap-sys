import { apiClient } from './apiClient';
import type { CurrentSituation, SituationField, SituationPart, SituationPartRequest } from '../types/situation';

// V134 (FR-134-01 to 07): My situation.

export function getCurrentSituation(token: string) {
  return apiClient<CurrentSituation>('/current-situation', { token });
}

export function saveSituationPart(token: string, part: SituationPart, request: SituationPartRequest) {
  return apiClient<CurrentSituation>(`/current-situation/parts/${part}`, { method: 'PUT', token, body: JSON.stringify(request) });
}

export function saveSituationFields(token: string, fields: SituationField[]) {
  return apiClient<CurrentSituation>('/current-situation/fields', { method: 'PUT', token, body: JSON.stringify({ fields }) });
}

export function confirmSituation(token: string) {
  return apiClient<CurrentSituation>('/current-situation/still-right', { method: 'POST', token });
}

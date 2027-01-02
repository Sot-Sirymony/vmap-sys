import { apiClient, authorizedFetch, reportSessionEnded } from './apiClient';
import type {
  ComparisonLine, CurrentSituation, SituationFact, SituationField, SituationFile, SituationFileKind, SituationPart, SituationPartRequest, SituationShare, SituationText,
} from '../types/situation';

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

// V134 (FR-134-09 to 15): the kept resume and cover letter.

export function listSituationFiles(token: string) {
  return apiClient<SituationFile[]>('/current-situation/files', { token });
}

export function uploadSituationFile(token: string, kind: SituationFileKind, file: File) {
  const body = new FormData();
  body.append('file', file);
  return apiClient<SituationFile[]>(`/current-situation/files?kind=${kind}`, { method: 'POST', token, body });
}

export function deleteSituationFile(token: string, id: number) {
  return apiClient<void>(`/current-situation/files/${id}`, { method: 'DELETE', token });
}

export async function downloadSituationFile(token: string, id: number) {
  const response = await authorizedFetch(`/current-situation/files/${id}/content`, { method: 'GET' }, token);
  if (!response.ok) {
    reportSessionEnded(response, token);
    throw new Error(`Download failed with status ${response.status}`);
  }
  return response.blob();
}

export function getSituationFileText(token: string, id: number) {
  return apiClient<SituationText>(`/current-situation/files/${id}/text`, { token });
}

export function preparePastedText(token: string, text: string) {
  return apiClient<SituationText>('/current-situation/files/pasted-text', { method: 'POST', token, body: JSON.stringify({ text }) });
}

/** FR-134-13: only the text the person saw is sent. */
export function readSituationText(token: string, kind: SituationFileKind, text: string, language: string) {
  return apiClient<{ facts: SituationFact[] }>(`/ai/current-situation/read?language=${language}`, { method: 'POST', token, body: JSON.stringify({ kind, text }) });
}

/** FR-134-16: the job text goes with this request only; it is not stored. */
export function compareWithSituation(token: string, dreamId: number, jobText: string, language: string) {
  return apiClient<{ lines: ComparisonLine[] }>(`/ai/dreams/${dreamId}/compare?language=${language}`, { method: 'POST', token, body: JSON.stringify({ jobText }) });
}

/** FR-134-34: with what my coach would read, so that I see it first. */
export function getSituationShare(token: string) {
  return apiClient<SituationShare>('/current-situation/share', { token });
}

export function shareSituation(token: string, shared: boolean) {
  return apiClient<SituationShare>('/current-situation/share', { method: 'PUT', token, body: JSON.stringify({ shared }) });
}

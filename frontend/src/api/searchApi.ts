import { apiClient } from './apiClient';

/** V98 (FR-98-19): what Search can find, in the order the server answers. */
export type SearchKind =
  'VISION_AREA' | 'DREAM' | 'GOAL' | 'STEP' | 'TASK' | 'OBSTACLE' | 'PARTNER' | 'RESOURCE' | 'MESSAGE';

export type SearchResult = {
  kind: SearchKind;
  id: number;
  code: string | null;
  title: string;
  parentTitle: string | null;
};

/** V98 (D-98-4): the signed-in person's active records with this text, at most 5 of each kind. */
export function searchRecords(token: string, text: string, includeHidden = false) {
  // V102.1: hidden records are found only when asked for.
  const asked = new URLSearchParams(includeHidden ? { q: text, includeHidden: 'true' } : { q: text });
  return apiClient<SearchResult[]>(`/search?${asked}`, { token });
}

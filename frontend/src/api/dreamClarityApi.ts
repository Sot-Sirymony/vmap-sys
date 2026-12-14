import { apiClient } from './apiClient';
import type { DreamClarity } from '../types/vision';

/** V56 (FR-56-17): how clear each part of the dream is, by the rules R-02 also uses. No AI. */
export function getDreamClarity(token: string, dreamId: number) {
  return apiClient<DreamClarity>(`/dreams/${dreamId}/clarity`, { token });
}

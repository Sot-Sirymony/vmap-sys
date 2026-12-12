import { apiClient } from './apiClient';
import type { Story, SupportKind } from '../types/vision';

const PATHS: Partial<Record<SupportKind, string>> = {
  obstacle: 'obstacles',
  helper: 'helpers',
  partner: 'partners',
};

/** V48 (FR-48-02): the story of one of the user's obstacles, helpers, partners or messages, in one request. */
export function getStory(token: string, kind: SupportKind, id: number) {
  return apiClient<Story>(`/${PATHS[kind] ?? 'communication-messages'}/${id}/story`, { token });
}

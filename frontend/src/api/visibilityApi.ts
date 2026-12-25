import { apiClient } from './apiClient';
import type { PlanRecordKind, VisibilityResult } from '../types/vision';

const PATHS: Record<PlanRecordKind, string> = {
  VISION_AREA: 'vision-areas', DREAM: 'dreams', GOAL: 'goals', STEP: 'steps', TASK: 'tasks',
};

/** V102.1: shows or hides one record. The work itself is not changed. */
export function setVisibility(token: string, kind: PlanRecordKind, id: number, hidden: boolean) {
  return apiClient<VisibilityResult>(`/${PATHS[kind]}/${id}/visibility`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ hidden }),
  });
}

import { apiClient } from './apiClient';
import type { TaskLink, WorkStatus } from '../types/vision';

export interface PlanName {
  id: number;
  code: string;
  title: string;
  parentId: number | null;
  status: string;
}

export interface PlanNames {
  visionAreas: PlanName[];
  dreams: PlanName[];
  goals: PlanName[];
  steps: PlanName[];
  tasks: PlanName[];
}

/** V130 (FR-130-08): the names and links of the plan, without archived records. */
export function getPlanNames(token: string) {
  return apiClient<PlanNames>('/plan-names', { token });
}

/** V130 (FR-130-10): what pickers and placement lines need of the tasks, instead of every task. */
export async function listTaskLinks(token: string): Promise<TaskLink[]> {
  const names = await getPlanNames(token);
  return names.tasks.map((task) => ({
    id: task.id, code: task.code, title: task.title, stepId: task.parentId ?? 0, status: task.status as WorkStatus, archived: false,
  }));
}

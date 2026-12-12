import { apiClient } from './apiClient';
import type { Checklist, ChecklistCount } from '../types/vision';

/** V44 (FR-03): a task's checklist. */
export function getChecklist(token: string, taskId: number) {
  return apiClient<Checklist>(`/tasks/${taskId}/checklist`, { token });
}

/** V44 (FR-03): replaces a task's whole checklist, in order. */
export function saveChecklist(token: string, taskId: number, items: { title: string; done: boolean }[]) {
  return apiClient<Checklist>(`/tasks/${taskId}/checklist`, { method: 'PUT', token, body: JSON.stringify({ items }) });
}

/** V44: done and total counts for every task with a checklist. */
export function listChecklistCounts(token: string) {
  return apiClient<ChecklistCount[]>('/tasks/checklist-counts', { token });
}

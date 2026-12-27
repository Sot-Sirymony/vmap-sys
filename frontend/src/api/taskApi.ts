import { apiClient, fetchAllPages } from './apiClient';
import { createOnce } from './createOnce';
import type { TaskActivity, TaskItem, TaskItemRequest, TaskSplitRequest, TaskSplitResult, WeekPlan } from '../types/vision';

export function listTasks(token: string, includeArchived = false) {
  return fetchAllPages<TaskItem>(`/tasks?includeArchived=${includeArchived}`, token);
}

export function createTask(token: string, request: TaskItemRequest, saveNumber?: string) {
  return createOnce<TaskItem>('/tasks', token, request, saveNumber);
}

export function updateTask(token: string, id: number, request: TaskItemRequest) {
  return apiClient<TaskItem>(`/tasks/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

/** V29 AR-FR-04: with a reason, the archive endpoint saves it; without one, archiving works as before. */
export function archiveTask(token: string, id: number, reason?: string) {
  if (reason?.trim()) {
    return apiClient<void>(`/tasks/${id}/archive`, { method: 'POST', token, body: JSON.stringify({ reason: reason.trim() }) });
  }
  return apiClient<void>(`/tasks/${id}`, {
    method: 'DELETE',
    token,
  });
}

// V17 BL-FR-27: changeNote answers "What changed?" when the task leaves Blocked.
// V122 (FR-122-21): `progressPercent` is saved with the status, such as Not started at 0%.
export function updateTaskStatus(token: string, id: number, status: string, changeNote?: string, progressPercent?: number) {
  return apiClient<TaskItem>(`/tasks/${id}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status, manualOverride: true, ...(changeNote ? { changeNote } : {}), ...(progressPercent === undefined ? {} : { progressPercent }) }),
  });
}

// V17 BL-FR-25: breaks a task into 2 to 5 smaller tasks under the same step.
export function splitTask(token: string, id: number, request: TaskSplitRequest) {
  return apiClient<TaskSplitResult>(`/tasks/${id}/split`, {
    method: 'POST',
    token,
    body: JSON.stringify(request),
  });
}

// Vision Map drag-and-drop: orderedIds is the full, reshuffled set of this
// step's tasks.
export function reorderTasks(token: string, stepId: number, orderedIds: number[]) {
  return apiClient<void>('/tasks/reorder', {
    method: 'PATCH',
    token,
    body: JSON.stringify({ parentId: stepId, orderedIds }),
  });
}

// Tasks page drag-and-drop: the user's own order across every step, front
// to back. Tasks left out keep their relative place after the listed ones.
export function reorderTaskList(token: string, orderedIds: number[]) {
  return apiClient<void>('/tasks/list-order', {
    method: 'PATCH',
    token,
    body: JSON.stringify({ orderedIds }),
  });
}

export function permanentlyDeleteTask(token: string, id: number) {
  return apiClient<void>(`/tasks/${id}/permanent`, {
    method: 'DELETE',
    token,
  });
}

/** BRD 41 (TR-FR-12c): one task's progress entries and status changes, for the record detail. */
export function getTaskActivity(token: string, id: number) {
  return apiClient<TaskActivity>(`/tasks/${id}/activity`, { token });
}

/** V52: one task, for Undo and Move on Today. */
export function getTask(token: string, id: number) {
  return apiClient<TaskItem>(`/tasks/${id}`, { token });
}

/** V68 GM-FR-04: This week's plan; weekStart may be any day of the week. */
export function getWeekPlan(token: string, weekStart?: string) {
  return apiClient<WeekPlan>(weekStart ? `/tasks/week-plan?weekStart=${weekStart}` : '/tasks/week-plan', { token });
}

/** V68 GM-FR-03: plans tasks for a week; '' clears the planned week. */
/** V111 (FR-111-18): steps can be planned for a week too. A blank week takes them out of any week. */
export function planTasksWeek(token: string, taskIds: number[], plannedWeek: string, stepIds: number[] = []) {
  return apiClient<void>('/tasks/planned-week', { method: 'PATCH', token, body: JSON.stringify({ taskIds, plannedWeek, ...(stepIds.length ? { stepIds } : {}) }) });
}

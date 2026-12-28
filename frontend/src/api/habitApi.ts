import { apiClient } from './apiClient';
import { createOnce } from './createOnce';
import type { Habit } from '../types/vision';

export function createHabit(token: string, date: string, name: string, saveNumber?: string) {
  return createOnce<Habit>(`/habits?date=${date}`, token, { name }, saveNumber);
}

export function setHabitChecked(token: string, id: number, date: string, checked: boolean) {
  return apiClient<Habit>(`/habits/${id}/checks/${date}`, {
    method: checked ? 'PUT' : 'DELETE',
    token,
  });
}

export function archiveHabit(token: string, id: number) {
  return apiClient<void>(`/habits/${id}`, {
    method: 'DELETE',
    token,
  });
}

/** V52 (FR-52-15): Undo of an archive. */
export function restoreHabit(token: string, id: number) {
  return apiClient<void>(`/habits/${id}/restore`, { method: 'POST', token });
}

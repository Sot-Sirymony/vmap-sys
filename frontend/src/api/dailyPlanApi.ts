import { apiClient } from './apiClient';
import type { AttitudeCheckIn, AttitudeCheckInRequest, DailyPlan, Page, TodayPreferences } from '../types/vision';

/** V111 (FR-111-01): the server reads the day in the person's saved time zone. */
export function getDailyPlan(token: string, date: string, allDone = false) {
  // V130 (FR-130-07): each item once, and the first 20 done items until all are asked for.
  return apiClient<DailyPlan>(`/daily-plan?date=${date}&compact=true${allDone ? '&allDone=true' : ''}`, { token });
}

export function listAttitudeCheckIns(token: string) {
  // V33: the newest 30, as before; the list is paged on the server.
  return apiClient<Page<AttitudeCheckIn>>('/attitude-checkins?page=0&size=30', { token }).then((page) => page.content);
}

export function saveAttitudeCheckIn(token: string, date: string, request: AttitudeCheckInRequest) {
  return apiClient<AttitudeCheckIn>(`/attitude-checkins/${date}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

/** V55 (FR-55-06, FR-55-07): replaces the day's Focus; an empty list clears it. */
export function saveDailyFocus(token: string, date: string, items: { kind: 'STEP' | 'TASK'; id: number }[]) {
  return apiClient<void>(`/daily-plan/${date}/focus`, {
    method: 'PUT',
    token,
    body: JSON.stringify({ items: items.map(({ kind, id }) => ({ kind, id })) }),
  });
}

/** V55 (FR-55-12, FR-55-13): Customise Today. */
export function getTodayPreferences(token: string) {
  return apiClient<TodayPreferences>('/today-preferences', { token });
}

export function saveTodayPreferences(token: string, preferences: TodayPreferences) {
  return apiClient<TodayPreferences>('/today-preferences', {
    method: 'PUT',
    token,
    body: JSON.stringify(preferences),
  });
}

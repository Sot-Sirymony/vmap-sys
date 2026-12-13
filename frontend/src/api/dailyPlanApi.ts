import { apiClient } from './apiClient';
import type { AttitudeCheckIn, AttitudeCheckInRequest, DailyPlan, Page, TodayPreferences } from '../types/vision';

/** V52 (FR-52-22): the browser's time zone, so "Done today" is the user's own day. */
function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
}

export function getDailyPlan(token: string, date: string) {
  const zone = browserTimeZone();
  return apiClient<DailyPlan>(`/daily-plan?date=${date}${zone ? `&tz=${encodeURIComponent(zone)}` : ''}`, { token });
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

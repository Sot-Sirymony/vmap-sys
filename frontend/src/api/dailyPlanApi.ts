import { apiClient } from './apiClient';
import type { AttitudeCheckIn, AttitudeCheckInRequest, DailyPlan, Page } from '../types/vision';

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

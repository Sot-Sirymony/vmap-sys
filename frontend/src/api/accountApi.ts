import { apiClient, apiErrorFrom, authorizedFetch, reportSessionEnded } from './apiClient';
import { stepUpHeader } from './stepUpApi';
import type { ReminderPlace } from './reminderDeviceApi';
import type { ProgressMetrics, ReminderSettings, ReportReminderCadence } from '../types/vision';

export function getProgressMetrics(token: string, date: string) {
  return apiClient<ProgressMetrics>(`/progress-metrics?date=${date}`, { token });
}

export function getReminderSettings(token: string) {
  return apiClient<ReminderSettings>('/account/reminders', { token });
}

/** Settings that are kept as they were when left out. */
export type ReminderOptions = {
  reportReminder?: ReportReminderCadence;
  reportReminderDay?: number | null;
  streamlineNudges?: boolean;
  morning?: boolean;
  evening?: boolean;
  weeklyReview?: boolean;
  planWeek?: boolean;
  morningHour?: number;
  eveningHour?: number;
  /** V87 (FR-87-20, FR-87-21). */
  place?: ReminderPlace;
  /** V118 (FR-118-28): the day they start again, at most 31 days ahead; today ends a pause. */
  pausedUntil?: string;
  showTitles?: boolean;
};

/**
 * A blank reminderEmail sends reminders to the login email. Without a
 * report reminder (V19 RM-FR-49), the saved one is kept as it was.
 */
export function updateReminderSettings(token: string, enabled: boolean, reminderEmail = '',
  options?: ReminderOptions,
  /** V20 SV-FR-04: a new address needs the account code and a code sent to that address. */
  stepUp?: { account?: number; confirm?: number }) {
  return apiClient<ReminderSettings>('/account/reminders', {
    method: 'PUT',
    token,
    headers: { ...stepUpHeader(stepUp?.account), ...(stepUp?.confirm ? { 'X-Step-Up-Confirm': String(stepUp.confirm) } : {}) },
    body: JSON.stringify({ enabled, reminderEmail, ...options }),
  });
}

/** V87 (FR-87-01): reminders are written in this language. onlyIfNone keeps a newer choice made on another device. */
export function saveAccountLanguage(token: string, language: 'en' | 'km', onlyIfNone: boolean) {
  return apiClient<void>('/account/language', { method: 'PUT', token, body: JSON.stringify({ language, onlyIfNone }) });
}

/** V111 (FR-111-01): the one zone that decides the person's day. onlyIfNone keeps a zone saved on another device. */
export function saveAccountTimeZone(token: string, timeZone: string, onlyIfNone = false) {
  return apiClient<{ timeZone: string | null }>('/account/time-zone', { method: 'PUT', token, body: JSON.stringify({ timeZone, onlyIfNone }) });
}

export function sendTestReminder(token: string) {
  return apiClient<ReminderSettings>('/account/reminders/test', { method: 'POST', token });
}

/** V20 SV-FR-03: needs a verified "Verify it's you" code (stepUp) or the session's verified window. */
export async function exportAccountData(token: string, stepUp?: number) {
  const response = await authorizedFetch('/account/export', { headers: stepUpHeader(stepUp) }, token);
  if (!response.ok) {
    reportSessionEnded(response, token);
    throw await apiErrorFrom(response);
  }
  return response.blob();
}

/** V66 (GS-FR-33): every record as CSV files in a zip, or as one PDF; the same account check as the JSON export. */
export async function exportAccountFile(token: string, kind: 'csv' | 'pdf', stepUp?: number) {
  const response = await authorizedFetch(`/account-files/${kind}`, { headers: stepUpHeader(stepUp) }, token);
  if (!response.ok) {
    reportSessionEnded(response, token);
    throw await apiErrorFrom(response);
  }
  return response.blob();
}

export async function downloadPlanPdf(token: string, dreamId: number) {
  const response = await authorizedFetch(`/dreams/${dreamId}/plan.pdf`, {}, token);
  if (!response.ok) {
    reportSessionEnded(response, token);
    throw new Error(`Download failed with status ${response.status}`);
  }
  return response.blob();
}

/** V20 SV-FR-02: needs a fresh "Verify it's you" code (stepUp). */
export function deleteAccount(token: string, password: string, stepUp?: number) {
  return apiClient<void>('/account/delete', {
    method: 'POST',
    headers: stepUpHeader(stepUp),
    token,
    body: JSON.stringify({ password }),
  });
}

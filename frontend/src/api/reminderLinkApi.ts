import { apiClient } from './apiClient';

/** V87 (FR-87-12 to FR-87-15): the page behind a reminder's link, used without signing in. */
export type ReminderLinkState = 'READY' | 'DONE' | 'UNDONE' | 'REFUSED' | 'UNKNOWN' | 'EXPIRED' | 'USED' | 'ITEM_DONE' | 'ITEM_MOVED'
  | 'ITEM_GONE' | 'REMINDERS_OFF' | 'TOO_LATE_TO_UNDO';

export type ReminderLink = {
  state: ReminderLinkState;
  action?: 'DONE' | 'MOVE' | 'TURN_OFF' | null;
  title?: string | null;
  reason?: string | null;
  openPath?: string | null;
  pastStepDate: boolean;
  canUndo: boolean;
  language: 'en' | 'km';
  /** V118 (FR-118-27): what "Only this kind" is about, what was chosen, and until when a pause lasts. */
  kind?: 'MORNING' | 'EVENING' | 'REPORT' | null;
  choice?: ReminderChoice | null;
  pausedUntil?: string | null;
};

export type ReminderChoice = 'ALL' | 'KIND' | 'PAUSE';

const path = (linkToken: string) => `/public/reminder-links/${encodeURIComponent(linkToken)}`;

export function getReminderLink(linkToken: string) {
  return apiClient<ReminderLink>(path(linkToken));
}

/** `choice` belongs to "Fewer or no reminders"; `nextMonday` (V112, FR-112-34) to a Move link. */
export function pressReminderLink(linkToken: string, choice?: ReminderChoice, nextMonday = false) {
  const query = choice ? `?choice=${choice}` : nextMonday ? '?nextMonday=true' : '';
  return apiClient<ReminderLink>(`${path(linkToken)}${query}`, { method: 'POST' });
}

export function undoReminderLink(linkToken: string) {
  return apiClient<ReminderLink>(`${path(linkToken)}/undo`, { method: 'POST' });
}

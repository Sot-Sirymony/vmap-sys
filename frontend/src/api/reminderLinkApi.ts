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
};

const path = (linkToken: string) => `/public/reminder-links/${encodeURIComponent(linkToken)}`;

export function getReminderLink(linkToken: string) {
  return apiClient<ReminderLink>(path(linkToken));
}

/** V112 (FR-112-34): a Move link moves to tomorrow, or to next Monday when `nextMonday` is set. */
export function pressReminderLink(linkToken: string, nextMonday = false) {
  return apiClient<ReminderLink>(`${path(linkToken)}${nextMonday ? '?nextMonday=true' : ''}`, { method: 'POST' });
}

export function undoReminderLink(linkToken: string) {
  return apiClient<ReminderLink>(`${path(linkToken)}/undo`, { method: 'POST' });
}

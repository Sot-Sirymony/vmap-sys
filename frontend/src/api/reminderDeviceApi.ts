import { apiClient } from './apiClient';

/** V87 (FR-87-19): one browser that shows this person's reminders. */
export type ReminderDevice = { id: number; label: string; addedAt: string; /** V118 (FR-118-20): since when it takes no notifications. */ stoppedAt?: string | null };

export type ReminderPlace = 'EMAIL' | 'DEVICE' | 'BOTH';

export type ReminderDevices = {
  /** False when the server has no notification keys. */
  available: boolean;
  publicKey: string;
  place: ReminderPlace;
  /** FR-87-23: reminders are on, but no place is left to send them to. */
  nowhere: boolean;
  devices: ReminderDevice[];
  /** V118 (FR-118-21): two failed days in a row, or a device was lost. */
  notArriving?: boolean;
};

export type NewReminderDevice = { endpoint: string; p256dh: string; auth: string; label: string; replaces?: number };

/** V87 (FR-87-31): tomorrow's morning message as it would look now. The buttons are words only. */
export type ReminderExample = {
  nothing: boolean;
  language: 'en' | 'km';
  subject?: string | null;
  greeting?: string | null;
  lead?: string | null;
  sections: { heading?: string | null; lines: { text: string; buttons: string[] }[] }[];
  main?: string | null;
};

export function getReminderExample(token: string) {
  return apiClient<ReminderExample>('/reminders/example', { token });
}

export function getReminderDevices(token: string) {
  return apiClient<ReminderDevices>('/reminders/devices', { token });
}

export function addReminderDevice(token: string, device: NewReminderDevice) {
  return apiClient<ReminderDevices>('/reminders/devices', { method: 'POST', token, body: JSON.stringify(device) });
}

export function removeReminderDevice(token: string, id: number) {
  return apiClient<ReminderDevices>(`/reminders/devices/${id}`, { method: 'DELETE', token });
}

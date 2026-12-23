import { apiClient } from './apiClient';

/** V87 (FR-87-19): one browser that shows this person's reminders. */
export type ReminderDevice = { id: number; label: string; addedAt: string };

export type ReminderPlace = 'EMAIL' | 'DEVICE' | 'BOTH';

export type ReminderDevices = {
  /** False when the server has no notification keys. */
  available: boolean;
  publicKey: string;
  place: ReminderPlace;
  /** FR-87-23: reminders are on, but no place is left to send them to. */
  nowhere: boolean;
  devices: ReminderDevice[];
};

export type NewReminderDevice = { endpoint: string; p256dh: string; auth: string; label: string };

export function getReminderDevices(token: string) {
  return apiClient<ReminderDevices>('/reminders/devices', { token });
}

export function addReminderDevice(token: string, device: NewReminderDevice) {
  return apiClient<ReminderDevices>('/reminders/devices', { method: 'POST', token, body: JSON.stringify(device) });
}

export function removeReminderDevice(token: string, id: number) {
  return apiClient<ReminderDevices>(`/reminders/devices/${id}`, { method: 'DELETE', token });
}

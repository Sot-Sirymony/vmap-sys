import { removeReminderDevice } from '../api/reminderDeviceApi';

/**
 * V87 and V118: what this browser remembers of its notifications, and how it forgets them. Apart from deviceNotifications.ts,
 * because signing in and out needs only this part, and the sign-in page stays small (NFR-100-01).
 */
const STORAGE_KEY = 'vms.reminder-device';
export const WORKER = '/notifications-sw.js';

export type StoredDevice = { id: number; userId: number };

export function storedDevice(): StoredDevice | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as StoredDevice | null;
    return value && typeof value.id === 'number' ? value : null;
  } catch {
    return null;
  }
}

export function rememberDevice(device: StoredDevice) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(device));
}

export async function dropAddress() {
  localStorage.removeItem(STORAGE_KEY);
  const registration = await navigator.serviceWorker?.getRegistration?.(WORKER);
  // The push service then answers "gone", so the server forgets the device even when it cannot be told now.
  await (await registration?.pushManager.getSubscription())?.unsubscribe();
}

/** FR-87-19: signing out here ends notifications here. Null when this browser had none, so signing out waits for nothing. */
export function forgetThisDevice(token: string | null): Promise<void> | null {
  const device = storedDevice();
  if (!device) return null;
  return Promise.allSettled([token ? removeReminderDevice(token, device.id) : Promise.resolve(), dropAddress()]).then(() => undefined);
}

/** Another person signs in after the first one's session ended by itself: the first one's reminders stop here. */
export function forgetOtherPersonsDevice(userId: number) {
  const device = storedDevice();
  if (device && device.userId !== userId) void dropAddress().catch(() => undefined);
}

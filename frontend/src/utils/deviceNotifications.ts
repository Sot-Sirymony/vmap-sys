import { addReminderDevice, removeReminderDevice, type ReminderDevice, type ReminderDevices } from '../api/reminderDeviceApi';

/** V87 (FR-87-17 to FR-87-19): notifications on this browser. Nothing here asks the person anything before Turn on is pressed. */
export type DeviceState = 'on' | 'off' | 'blocked' | 'unsupported' | 'add-to-home';

const STORAGE_KEY = 'vms.reminder-device';
const WORKER = '/notifications-sw.js';

type Stored = { id: number; userId: number };

function stored(): Stored | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Stored | null;
    return value && typeof value.id === 'number' ? value : null;
  } catch {
    return null;
  }
}

function isAppleMobile(): boolean {
  // An iPad says it is a Mac, but a Mac has no touch screen.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function onHomeScreen(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function thisDeviceId(): number | null {
  return stored()?.id ?? null;
}

/** What this browser can do now. A device removed from the list elsewhere counts as off. */
export function deviceState(devices: ReminderDevice[]): DeviceState {
  if (isAppleMobile() && !onHomeScreen()) return 'add-to-home';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const id = thisDeviceId();
  return Notification.permission === 'granted' && devices.some((device) => device.id === id && !device.stoppedAt) ? 'on' : 'off';
}

const BROWSERS: [RegExp, string][] = [
  [/Edg(A|iOS)?\//, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser\//, 'Samsung Internet'], [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'], [/Safari\//, 'Safari'],
];
const SYSTEMS: [RegExp, string][] = [
  [/Android/, 'Android'], [/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux'],
];

/** FR-87-19: "Chrome on Android". */
export function deviceLabel(agent = navigator.userAgent): string {
  const name = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(agent))?.[1];
  const browser = name(BROWSERS) ?? 'Browser';
  const system = name(SYSTEMS);
  return system ? `${browser} on ${system}` : browser;
}

function keyBytes(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/** Asks the browser, then tells the server. Returns null when the person did not allow it. */
export async function turnOnThisDevice(token: string, userId: number, publicKey: string): Promise<ReminderDevices | null> {
  if (await Notification.requestPermission() !== 'granted') return null;
  await navigator.serviceWorker.register(WORKER);
  const registration = await navigator.serviceWorker.ready;
  // An address made for another key, or for another person, must not be used again.
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  const before = stored();
  const { endpoint, keys } = subscription.toJSON();
  const answer = await addReminderDevice(token, { endpoint: endpoint ?? '', p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '', label: deviceLabel(),
    // V118 (FR-118-20): the earlier row of this browser, also one that stopped, goes when the new one is there.
    replaces: before?.userId === userId ? before.id : undefined,
  });
  const id = Math.max(...answer.devices.map((device) => device.id));
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ id, userId } satisfies Stored));
  return answer;
}

async function dropAddress() {
  localStorage.removeItem(STORAGE_KEY);
  const registration = await navigator.serviceWorker?.getRegistration?.(WORKER);
  // The push service then answers "gone", so the server forgets the device even when it cannot be told now.
  await (await registration?.pushManager.getSubscription())?.unsubscribe();
}

export async function removeDevice(token: string, id: number): Promise<ReminderDevices> {
  const answer = await removeReminderDevice(token, id);
  if (id === thisDeviceId()) await dropAddress().catch(() => undefined);
  return answer;
}

/** FR-87-19: signing out here ends notifications here. Null when this browser had none, so signing out waits for nothing. */
export function forgetThisDevice(token: string | null): Promise<void> | null {
  const device = stored();
  if (!device) return null;
  return Promise.allSettled([token ? removeReminderDevice(token, device.id) : Promise.resolve(), dropAddress()]).then(() => undefined);
}

/** Another person signs in after the first one's session ended by itself: the first one's reminders stop here. */
export function forgetOtherPersonsDevice(userId: number) {
  const device = stored();
  if (device && device.userId !== userId) void dropAddress().catch(() => undefined);
}

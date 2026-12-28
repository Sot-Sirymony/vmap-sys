import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addReminderDevice, removeReminderDevice, type ReminderDevices } from '../api/reminderDeviceApi';
import { deviceLabel, deviceState, removeDevice, thisDeviceId, turnOnThisDevice } from './deviceNotifications';
import { forgetOtherPersonsDevice, forgetThisDevice } from './forgetDevice';

vi.mock('../api/reminderDeviceApi');

const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const answer = (...ids: number[]): ReminderDevices => ({
  available: true, publicKey: 'BAAB', place: 'BOTH', nowhere: false,
  devices: ids.map((id) => ({ id, label: 'Chrome on Android', addedAt: '2026-12-23T08:00:00Z' })),
});

/** A browser that can show notifications. */
function browser(permission: NotificationPermission, agent = ANDROID, given: NotificationPermission = 'granted') {
  const subscription = {
    unsubscribe: vi.fn().mockResolvedValue(true),
    toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'key', auth: 'secret' } }),
  };
  const pushManager = { getSubscription: vi.fn().mockResolvedValue(subscription), subscribe: vi.fn().mockResolvedValue(subscription) };
  const registration = { pushManager };
  const serviceWorker = { register: vi.fn().mockResolvedValue(registration), ready: Promise.resolve(registration), getRegistration: vi.fn().mockResolvedValue(registration) };
  const ask = vi.fn().mockResolvedValue(given);
  vi.stubGlobal('Notification', { permission, requestPermission: ask });
  vi.stubGlobal('PushManager', class {});
  vi.stubGlobal('navigator', { userAgent: agent, maxTouchPoints: 5, serviceWorker });
  return { subscription, pushManager, serviceWorker, ask };
}

describe('Notifications on this device (V87)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('says what this browser can do without asking the person', () => {
    const { ask } = browser('default');
    expect(deviceState([])).toBe('off');
    browser('denied');
    expect(deviceState([])).toBe('blocked');
    browser('granted');
    expect(deviceState(answer(4).devices)).toBe('off');
    localStorage.setItem('vms.reminder-device', JSON.stringify({ id: 4, userId: 1 }));
    expect(deviceState(answer(4).devices)).toBe('on');
    expect(deviceState(answer(5).devices)).toBe('off');
    vi.stubGlobal('navigator', { userAgent: ANDROID, maxTouchPoints: 5 });
    expect(deviceState([])).toBe('unsupported');
    expect(ask).not.toHaveBeenCalled();
  });

  it('asks an iPhone or iPad to be added to the Home Screen first', () => {
    browser('default', IPHONE);
    expect(deviceState([])).toBe('add-to-home');
    browser('default', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/19.0 Safari/605.1.15');
    expect(deviceState([])).toBe('add-to-home');
    browser('default', IPHONE);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(deviceState([])).toBe('off');
  });

  it('subscribes with the server key and remembers the new device', async () => {
    const { pushManager, subscription, serviceWorker } = browser('default');
    localStorage.setItem('vms.reminder-device', JSON.stringify({ id: 3, userId: 1 }));
    vi.mocked(removeReminderDevice).mockResolvedValue(answer());
    vi.mocked(addReminderDevice).mockResolvedValue(answer(2, 8));
    expect(await turnOnThisDevice('token', 1, 'BP-_')).toEqual(answer(2, 8));
    expect(serviceWorker.register).toHaveBeenCalledWith('/notifications-sw.js');
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(pushManager.subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: new Uint8Array([4, 255, 191]) });
    // V118 (FR-118-20): the server removes the earlier row of this browser itself.
    expect(removeReminderDevice).not.toHaveBeenCalled();
    expect(addReminderDevice).toHaveBeenCalledWith('token',
      { endpoint: 'https://fcm.googleapis.com/x', p256dh: 'key', auth: 'secret', label: 'Chrome on Android', replaces: 3 });
    expect(thisDeviceId()).toBe(8);
  });

  it('tells nobody when the person says no', async () => {
    const { serviceWorker } = browser('default', ANDROID, 'denied');
    expect(await turnOnThisDevice('token', 1, 'BP-_')).toBeNull();
    expect(serviceWorker.register).not.toHaveBeenCalled();
    expect(addReminderDevice).not.toHaveBeenCalled();
  });

  it('ends the address here only when this device is removed', async () => {
    const { subscription } = browser('granted');
    localStorage.setItem('vms.reminder-device', JSON.stringify({ id: 8, userId: 1 }));
    vi.mocked(removeReminderDevice).mockResolvedValue(answer());
    await removeDevice('token', 2);
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
    await removeDevice('token', 8);
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(thisDeviceId()).toBeNull();
  });

  it('forgets the device at sign-out, even when the server cannot be told', async () => {
    const { subscription } = browser('granted');
    expect(forgetThisDevice('token')).toBeNull();
    localStorage.setItem('vms.reminder-device', JSON.stringify({ id: 8, userId: 1 }));
    vi.mocked(removeReminderDevice).mockRejectedValue(new Error('offline'));
    await forgetThisDevice('token');
    expect(removeReminderDevice).toHaveBeenCalledWith('token', 8);
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(thisDeviceId()).toBeNull();
  });

  it("ends another person's notifications when somebody else signs in", async () => {
    const { subscription } = browser('granted');
    localStorage.setItem('vms.reminder-device', JSON.stringify({ id: 8, userId: 1 }));
    forgetOtherPersonsDevice(1);
    expect(thisDeviceId()).toBe(8);
    forgetOtherPersonsDevice(2);
    expect(thisDeviceId()).toBeNull();
    await vi.waitFor(() => expect(subscription.unsubscribe).toHaveBeenCalled());
    localStorage.setItem('vms.reminder-device', 'not json');
    expect(thisDeviceId()).toBeNull();
  });

  it.each([
    [ANDROID, 'Chrome on Android'], [IPHONE, 'Safari on iPhone'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36 Edg/143.0', 'Edge on Windows'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', 'Firefox on Linux'], ['Something else', 'Browser'],
  ])('names the device in words', (agent, label) => expect(deviceLabel(agent)).toBe(label));
});

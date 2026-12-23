import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** V87 (FR-87-21, FR-87-22, NFR-87-06): the service worker, run with a stand-in for the browser. */
const source = readFileSync(resolve(__dirname, '../../public/notifications-sw.js'), 'utf8');
const handlers: Record<string, (event: unknown) => void> = {};
const worker = {
  addEventListener: (name: string, handler: (event: unknown) => void) => { handlers[name] = handler; },
  registration: { showNotification: vi.fn() },
  clients: { openWindow: vi.fn() },
  location: { origin: 'https://vms.example' },
};

function click(data: unknown, action = '') {
  handlers.notificationclick({ action, notification: { close: vi.fn(), data }, waitUntil: vi.fn() });
  return worker.clients.openWindow.mock.lastCall?.[0];
}

describe('notifications-sw.js', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    new Function('self', source)(worker);
  });

  it('shows what the server sent, with two buttons at most', () => {
    const notice = {
      title: 'Vision Map', body: '2 tasks are due today', url: 'https://vms.example/today', language: 'en', topic: 'morning',
      buttons: [{ title: 'Open', url: 'a' }, { title: 'Move to tomorrow', url: 'b' }, { title: 'More', url: 'c' }],
    };
    handlers.push({ data: { json: () => notice }, waitUntil: vi.fn() });
    expect(worker.registration.showNotification).toHaveBeenCalledWith('Vision Map', expect.objectContaining({
      body: '2 tasks are due today', tag: 'morning', actions: [{ action: '0', title: 'Open' }, { action: '1', title: 'Move to tomorrow' }],
    }));
    handlers.push({ data: { json: () => { throw new Error('not json'); } }, waitUntil: vi.fn() });
    expect(worker.registration.showNotification).toHaveBeenLastCalledWith('Vision Map', expect.objectContaining({ body: '' }));
  });

  it('opens only this app', () => {
    const data = { url: 'https://vms.example/today', buttons: ['https://vms.example/tasks/7', 'https://vms.example/reminder#abc'] };
    expect(click(data)).toBe('https://vms.example/today');
    expect(click(data, '1')).toBe('https://vms.example/reminder#abc');
    expect(click({ url: 'https://evil.example/' })).toBe('https://vms.example/today');
    expect(click({ url: 'http://[' })).toBe('https://vms.example/today');
    expect(click(null)).toBe('https://vms.example/today');
  });

  it('keeps nothing and never answers the requests of the app', () => {
    expect(Object.keys(handlers).sort()).toEqual(['notificationclick', 'push']);
    expect(source).not.toMatch(/caches|indexedDB|fetch\(/);
  });
});

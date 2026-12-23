/*
 * V87 (FR-87-21, FR-87-22, NFR-87-06): shows reminders and opens their links.
 * It keeps no page, no token and no plan data, and it does not answer the app's
 * requests, so there is no fetch handler on purpose.
 */
self.addEventListener('push', (event) => {
  let notice = {};
  try {
    notice = event.data ? event.data.json() : {};
  } catch {
    // Not a message from our server; a browser still expects something to be shown.
  }
  const buttons = Array.isArray(notice.buttons) ? notice.buttons.slice(0, 2) : [];
  event.waitUntil(self.registration.showNotification(notice.title || 'Vision Map', {
    body: notice.body || '',
    lang: notice.language || 'en',
    icon: '/icon-192.png',
    // A newer reminder of the same kind replaces the one before it.
    tag: notice.topic || 'reminder',
    data: { url: notice.url, buttons: buttons.map((button) => button.url) },
    actions: buttons.map((button, index) => ({ action: String(index), title: button.title })),
  }));
});

/** Only addresses of this app; anything else opens Today. */
function ownAddress(url) {
  try {
    const address = new URL(url || '/today', self.location.origin);
    if (address.origin === self.location.origin) return address.href;
  } catch {
    // Not an address.
  }
  return `${self.location.origin}/today`;
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = event.action ? (data.buttons || [])[Number(event.action)] : data.url;
  // A new window, so unsaved text in an open one is never lost.
  event.waitUntil(self.clients.openWindow(ownAddress(url)));
});

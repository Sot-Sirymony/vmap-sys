/** V112 (FR-112-25): "Not now" hides an item from "Items with no date" for 30 days on this device. */
const KEY = 'vm.undated.later';
const DAYS = 30;

function read(): Record<string, string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return value && typeof value === 'object' ? value as Record<string, string> : {};
  } catch {
    return {};
  }
}

export function hiddenForNow(today: string): Set<string> {
  return new Set(Object.entries(read()).filter(([, until]) => until > today).map(([key]) => key));
}

export function notNow(key: string, today: string) {
  const until = new Date(`${today}T00:00:00Z`);
  until.setUTCDate(until.getUTCDate() + DAYS);
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [key]: until.toISOString().slice(0, 10) }));
  } catch {
    // Without storage the item simply comes back next time.
  }
}

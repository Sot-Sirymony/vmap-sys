import { afterEach, beforeEach, vi } from 'vitest';

/**
 * The same "today" for every test of a file, on any day it runs. Dates in the
 * app leave out the current year, so a text like "Feb 5, 2027" is only right in
 * another year. Only the clock's date is held; timers go on as usual.
 */
export function pinToday(now: string) {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(now) }); });
  afterEach(() => { vi.useRealTimers(); });
}

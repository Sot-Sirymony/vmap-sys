import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authorizedFetch } from '../api/apiClient';
import { SEND_AFTER_MS, timedPage, usePageTiming } from './pageTiming';

vi.mock('../api/apiClient', () => ({ authorizedFetch: vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))) }));

class FakeObserver {
  static supportedEntryTypes = ['largest-contentful-paint'];
  constructor(private readonly callback: (list: { getEntries: () => { startTime: number }[] }) => void) {}
  observe() { this.callback({ getEntries: () => [{ startTime: 1234.4 }] }); }
  disconnect() {}
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('PerformanceObserver', FakeObserver);
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ loadEventEnd: 2000.6 } as unknown as PerformanceEntry]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(authorizedFetch).mockClear();
});

describe('page timing', () => {
  it('names only the pages V130 is about', () => {
    expect(timedPage('/today')).toBe('today');
    expect(timedPage('/dreams/12')).toBeUndefined();
    expect(timedPage('constructor')).toBeUndefined();
  });

  it('reports the first page once, after it has settled', () => {
    const { rerender } = renderHook(({ token }) => usePageTiming(token, true, '/tasks'), { initialProps: { token: 'a' } });
    vi.advanceTimersByTime(SEND_AFTER_MS);
    rerender({ token: 'b' });
    vi.advanceTimersByTime(SEND_AFTER_MS);

    expect(authorizedFetch).toHaveBeenCalledTimes(1);
    expect(vi.mocked(authorizedFetch).mock.calls[0]?.[1]?.body).toBe('{"page":"tasks","contentMs":1234,"loadMs":2001}');
  });

  it('reports nothing for a visit that opened signed out', () => {
    renderHook(() => usePageTiming('a', false, '/tasks'));
    vi.advanceTimersByTime(SEND_AFTER_MS);

    expect(authorizedFetch).not.toHaveBeenCalled();
  });
});

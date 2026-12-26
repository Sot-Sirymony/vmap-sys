import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoadAhead } from './useLoadAhead';

/** V100 (FR-100-16): the next pages are fetched in advance, but never in the way. */
describe('useLoadAhead', () => {
  let arrived: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('PerformanceObserver', class {
      constructor(callback: () => void) { arrived = callback; }
      observe() { /* told by the test */ }
      disconnect() { /* nothing to end */ }
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'connection');
  });

  const pages = () => [{ preload: vi.fn(async () => undefined) }, { preload: vi.fn(async () => undefined) }];
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('waits until nothing arrived for two seconds, then fetches one after the other', async () => {
    const all = pages();
    renderHook(() => useLoadAhead(true, all));
    await pass(1500);
    arrived();
    await pass(1500);
    expect(all[0].preload).not.toHaveBeenCalled();
    await pass(600);
    expect(all[0].preload).toHaveBeenCalledTimes(1);
    expect(all[1].preload).toHaveBeenCalledTimes(1);
  });

  it('does nothing before sign-in, after leaving, or when the device saves data', async () => {
    const all = pages();
    const { rerender, unmount } = renderHook(({ active }) => useLoadAhead(active, all), { initialProps: { active: false } });
    await pass(5000);
    rerender({ active: true });
    unmount();
    await pass(5000);
    Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } });
    renderHook(() => useLoadAhead(true, all));
    await pass(5000);
    expect(all[0].preload).not.toHaveBeenCalled();
  });
});

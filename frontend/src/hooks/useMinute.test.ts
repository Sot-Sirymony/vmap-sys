import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMinute } from './useMinute';

describe('the clock on Today (BRD V146, FR-146-23)', () => {
  beforeEach(() => { vi.useFakeTimers({ now: new Date(2027, 0, 1, 9, 59, 40) }); });
  afterEach(() => { vi.useRealTimers(); });

  it('moves on at each minute, and when a sleeping tab wakes', () => {
    const { result } = renderHook(() => useMinute());
    expect(result.current.getMinutes()).toBe(59);
    act(() => { vi.advanceTimersByTime(21_000); });
    expect(result.current.getHours()).toBe(10);
    vi.setSystemTime(new Date(2027, 0, 1, 12, 5));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(result.current.getHours()).toBe(12);
  });

  it('stands still where no clock is shown', () => {
    const { result } = renderHook(() => useMinute(false));
    act(() => { vi.advanceTimersByTime(120_000); });
    expect(result.current.getMinutes()).toBe(59);
  });
});

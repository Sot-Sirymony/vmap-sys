import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setPersonZone } from '../utils/localDate';
import { daylightAt, daylightOf, useDaylight } from './useDaylight';

describe('the light of the scene (BRD V146, FR-146-12, FR-146-13)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => {
    vi.useRealTimers();
    setPersonZone(null);
  });

  it('follows the hours of the specification', () => {
    const lights = Array.from({ length: 24 }, (_, hour) => daylightAt(hour));
    expect(lights.slice(0, 5)).toEqual(Array(5).fill('NIGHT'));
    expect(lights.slice(5, 8)).toEqual(Array(3).fill('SUNRISE'));
    expect(lights.slice(8, 12)).toEqual(Array(4).fill('MORNING'));
    expect(lights.slice(12, 17)).toEqual(Array(5).fill('AFTERNOON'));
    expect(lights.slice(17, 19)).toEqual(Array(2).fill('SUNSET'));
    expect(lights.slice(19)).toEqual(Array(5).fill('NIGHT'));
  });

  it('keeps a chosen light, and Day is the afternoon', () => {
    const midnight = new Date(2027, 0, 1, 0, 0);
    expect(daylightOf('DAY', midnight)).toBe('AFTERNOON');
    expect(daylightOf('SUNSET', midnight)).toBe('SUNSET');
    expect(daylightOf('AUTO', midnight)).toBe('NIGHT');
  });

  it('changes at the hour without a reload (AC-146-06)', () => {
    vi.setSystemTime(new Date(2027, 0, 1, 16, 59, 30));
    const { result, rerender } = renderHook(({ lighting }) => useDaylight(lighting), { initialProps: { lighting: 'AUTO' as 'AUTO' | 'MORNING' } });
    expect(result.current).toBe('AFTERNOON');
    act(() => { vi.advanceTimersByTime(29_000); });
    expect(result.current).toBe('AFTERNOON');
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(result.current).toBe('SUNSET');
    act(() => { vi.advanceTimersByTime(2 * 3_600_000); });
    expect(result.current).toBe('NIGHT');
    rerender({ lighting: 'MORNING' });
    expect(result.current).toBe('MORNING');
    act(() => { vi.advanceTimersByTime(12 * 3_600_000); });
    expect(result.current).toBe('MORNING');
  });

  it('looks again when a sleeping tab wakes, and when the time zone changes', () => {
    vi.setSystemTime(new Date(2027, 0, 1, 13, 0));
    const { result } = renderHook(() => useDaylight('AUTO'));
    // The clock moved while the timers slept.
    vi.setSystemTime(new Date(2027, 0, 1, 22, 0));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(result.current).toBe('NIGHT');
    vi.setSystemTime(new Date('2027-01-01T02:00:00Z'));
    act(() => setPersonZone('Asia/Phnom_Penh'));
    expect(result.current).toBe('MORNING');
  });
});

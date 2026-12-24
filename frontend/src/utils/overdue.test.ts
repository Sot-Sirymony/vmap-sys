import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isOverdue } from './overdue';

describe('isOverdue', () => {
  const zone = process.env.TZ;

  beforeEach(() => {
    // 03:00 on 25 December in Cambodia, still 24 December in UTC.
    process.env.TZ = 'Asia/Phnom_Penh';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T20:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it("uses the person's own day, not the UTC day", () => {
    expect(new Date().getDate()).toBe(25);
    expect(isOverdue('2026-12-24', 'ACTIVE')).toBe(true);
    expect(isOverdue('2026-12-25', 'ACTIVE')).toBe(false);
  });

  it('is never true for a completed record or one without a date', () => {
    expect(isOverdue('2020-01-01', 'COMPLETED')).toBe(false);
    expect(isOverdue(undefined, 'ACTIVE')).toBe(false);
  });
});

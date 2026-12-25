import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate, shortDate } from './formatDate';
import { setCurrentLanguage } from './translate';

describe('formatDate', () => {
  afterEach(() => setCurrentLanguage('en'));

  it('builds Khmer day and month names itself, since browsers may lack them', () => {
    setCurrentLanguage('km');
    expect(formatDate(new Date(2026, 10, 2), { weekday: true, year: false })).toBe('ថ្ងៃច័ន្ទ 2 វិច្ឆិកា');
    expect(formatDate(new Date(2026, 0, 15), { year: true })).toBe('15 មករា 2026');
  });

  it('keeps the usual English format', () => {
    expect(formatDate(new Date(2026, 10, 2), { year: true })).toBe('Nov 2, 2026');
  });

  it('V102 (FR-102-25): shows the year only when it is not the present one', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 24) });
    try {
      expect(shortDate('2026-12-20')).toBe('Dec 20');
      expect(shortDate('2027-01-04')).toBe('Jan 4, 2027');
      expect(shortDate('2025-12-20T10:00:00')).toBe('Dec 20, 2025');
      expect(formatDate(new Date(2027, 0, 4), { year: false })).toBe('Jan 4');
      setCurrentLanguage('km');
      expect(shortDate('2026-12-20')).toBe('20 ធ្នូ');
      expect(shortDate('2027-01-04')).toBe('4 មករា 2027');
    } finally {
      vi.useRealTimers();
    }
  });
});

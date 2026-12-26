import { describe, expect, it } from 'vitest';
import { idOf, isDate, isFlag, isLetter, isText, oneOf } from './listFilters';

describe('listFilters (FR-98-11)', () => {
  it('knows the names of an enum or a list, and nothing else', () => {
    const status = oneOf({ BLOCKED: 'Blocked', COMPLETED: 'Completed' });
    expect(['BLOCKED', 'blocked', 'toString', ''].map(status)).toEqual([true, false, false, false]);
    expect(oneOf(['unplaced'])('placed')).toBe(false);
  });

  it('takes a real day only', () => {
    expect(['2026-02-28', '2026-02-31', '2026-2-1', 'soon', ''].map(isDate)).toEqual([true, false, false, false, false]);
  });

  it('takes any number while the records load, and only known ones afterwards', () => {
    expect(['7', 'x', ''].map(idOf([]))).toEqual([true, false, false]);
    expect(['7', '8'].map(idOf([{ id: 7 }]))).toEqual([true, false]);
  });

  it('checks flags, letters and words', () => {
    expect(['true', '1'].map(isFlag)).toEqual([true, false]);
    expect(['A', 'AB', 'a'].map(isLetter)).toEqual([true, false, false]);
    expect(['Dara', ' '].map(isText)).toEqual([true, false]);
  });
});

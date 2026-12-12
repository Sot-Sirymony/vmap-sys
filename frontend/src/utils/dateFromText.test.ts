import { describe, expect, it } from 'vitest';
import { dateFromText } from './dateFromText';

/** BRD 44 (FR-16): a date stated in an agreed point becomes its due date. Today is Saturday 12 Dec 2026. */
const today = new Date(2026, 11, 12);

describe('dateFromText', () => {
  it.each([
    ['Send the draft by 2026-12-20', '2026-12-20'],
    ['Call on 20/12/2026', '2026-12-20'],
    ['Reply today', '2026-12-12'],
    ['Reply tomorrow', '2026-12-13'],
    ['Share it in 5 days', '2026-12-17'],
    ['Meet in 2 weeks', '2026-12-26'],
    ['Check again next week', '2026-12-19'],
    ['Send the draft by 20 Dec', '2026-12-20'],
    ['Book the room on January 5th', '2027-01-05'],
    ['Send it by 1 Dec', '2027-12-01'],
    ['Call her on Friday', '2026-12-18'],
    ['Call him on Saturday', '2026-12-19'],
  ])('reads "%s" as %s', (text, expected) => {
    expect(dateFromText(text, today)).toBe(expected);
  });

  it('finds nothing in a point without a date', () => {
    expect(dateFromText('Think about co-authorship', today)).toBeNull();
    expect(dateFromText('Reply on 31/02/2027', today)).toBeNull();
  });
});

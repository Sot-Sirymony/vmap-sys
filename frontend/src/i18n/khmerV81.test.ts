import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DECISION_HINTS, MONTHLY_SECTION_TITLES } from '../components/reviews/MonthlyReviewSections';
import { DECISION_LABELS } from '../components/reviews/monthlyReviewModel';
import { SECTION_TITLES } from '../components/reviews/WeeklyReviewSections';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V81 (BRD V81.0.0, NFR-81-03): every string of the guided weekly and monthly reviews, and the new server messages, in Khmer. */
const CHANGED = [
  'components/reviews/GuidedWeeklyReview.tsx',
  'components/reviews/WeeklyReviewSections.tsx',
  'components/reviews/diligence.ts',
  'components/reviews/GuidedMonthlyReview.tsx',
  'components/reviews/MonthlyReviewSections.tsx',
  'components/reviews/monthlyReviewModel.ts',
  'components/reviews/ReviewLink.tsx',
  'components/reviews/DueReviewsCard.tsx',
  'components/today/WeekTopThree.tsx',
  'pages/ReviewsPage.tsx',
  'pages/ReviewsHistoryPage.tsx',
];

/** Server messages from V81 phase 2, shown through tr(). */
const SERVER = [
  'Choose up to three.',
  'Dream decisions belong to a monthly review.',
  'Choose one decision per dream.',
  'Only a weekly or monthly review can be saved as a draft.',
  'You already have an unfinished weekly review for this week. Continue that one.',
  'You already have an unfinished monthly review for this month. Continue that one.',
  'Only a weekly or monthly review has a period.',
];

describe('V81 Khmer entries (NFR-81-03)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = interfaceText(source).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has the section titles and the server messages', () => {
    expect([...SECTION_TITLES, ...MONTHLY_SECTION_TITLES, ...Object.values(DECISION_LABELS), ...Object.values(DECISION_HINTS), ...SERVER].filter((text) => !(text in km))).toEqual([]);
  });
});

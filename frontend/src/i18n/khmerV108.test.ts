import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V108 (BRD V108.0.0, NFR-108-08): every screen V108 changed has a Khmer entry for every string. */
const CHANGED = [
  'components/follow-ups/FollowUpSource.tsx',
  'components/reviews/GuidedMonthlyReview.tsx',
  'components/reviews/GuidedWeeklyReview.tsx',
  'components/reviews/LastWeekPlan.tsx',
  'components/reviews/MonthlyReviewSections.tsx',
  'components/reviews/NextActionsEditor.tsx',
  'components/reviews/ReviewOutcome.tsx',
  'components/reviews/WeeklyReviewSections.tsx',
  'components/excel/ImportCheckCard.tsx',
  'components/excel/ImportRemarks.tsx',
  'components/excel/UndoImport.tsx',
  'components/reviews/ReviewReading.tsx',
  'components/reviews/WhichPage.tsx',
  'components/reviews/reviewTime.ts',
  'components/reviews/useLateWork.ts',
  'components/reviews/useReviewTasks.tsx',
  'components/today/WeekTopThree.tsx',
  'components/report/SharedReportView.tsx',
  'components/vision-map/PlanShareCard.tsx',
  'components/vision-map/SharedPlanView.tsx',
  'pages/ImportExportPage.tsx',
  'pages/ReviewReadPage.tsx',
  'pages/ReviewsPage.tsx',
  'pages/SharedByMePage.tsx',
  'pages/SharedPlanPage.tsx',
  'utils/sharedItems.ts',
];

describe('V108 Khmer entries (NFR-108-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V108 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V108 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v108.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});

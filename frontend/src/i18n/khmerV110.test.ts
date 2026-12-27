import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V110 (BRD V110.0.0, DL-110-6): every screen V110 changed has a Khmer entry for every string. */
const CHANGED = [
  'components/common/SharedPageFrame.tsx',
  'components/dashboard/InsightTabs.tsx',
  'components/excel/ImportCheckCard.tsx',
  'components/growth/MonthlySummaryPanel.tsx',
  'components/growth/WeeklySummaryPanel.tsx',
  'components/report/CoachSharedReportsCard.tsx',
  'components/report/FinaliseCheckDialog.tsx',
  'components/report/PrepareReportPanel.tsx',
  'components/report/ReportCoachShareCard.tsx',
  'components/report/ReportComparePicker.tsx',
  'components/report/ReportDetailsTab.tsx',
  'components/report/ReportExportTab.tsx',
  'components/report/ReportShareCard.tsx',
  'components/report/ReportTabs.tsx',
  'components/report/ShareAndDownloadPanel.tsx',
  'components/report/SharedReportView.tsx',
  'components/reviews/GuidedMonthlyReview.tsx',
  'components/reviews/GuidedWeeklyReview.tsx',
  'components/reviews/PeriodReviewButton.tsx',
  'components/reviews/reviewTime.ts',
  'components/reviews/useGuidedReviews.tsx',
  'hooks/useFormDraft.ts',
  'pages/ImportExportPage.tsx',
  'pages/InsightsPage.tsx',
  'pages/ManagementReportPage.tsx',
  'pages/ObstaclesPage.tsx',
  'pages/ReviewReadPage.tsx',
  'pages/ReviewsHistoryPage.tsx',
  'pages/ReviewsPage.tsx',
  'pages/SavedReportPage.tsx',
  'pages/SavedReportsPage.tsx',
  'pages/SharedPlanPage.tsx',
  'pages/SharedReportPage.tsx',
  'pages/TodayPage.tsx',
  'utils/managementReport.ts',
  'utils/reportLanguage.ts',
  'utils/sharedLinkProblem.ts',
];

describe('V110 Khmer entries (DL-110-6)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V110 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V110 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v110.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});

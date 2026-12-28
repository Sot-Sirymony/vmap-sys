import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as insightApi from '../api/insightApi';
import * as reviewApi from '../api/reviewApi';
import * as savedReportApi from '../api/savedReportApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { ApiError } from '../api/apiClient';
import { PeriodReviewButton } from '../components/reviews/PeriodReviewButton';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aReview, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Insight, SavedReport } from '../types/vision';
import { reportDay } from '../utils/managementReport';
import { InsightsPage } from './InsightsPage';
import { ReviewReadPage } from './ReviewReadPage';
import { ReviewsHistoryPage } from './ReviewsHistoryPage';
import { SavedReportsPage } from './SavedReportsPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiDailyApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/insightApi');
vi.mock('../api/reviewApi');
vi.mock('../api/savedReportApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const lesson = (id: number, content: string, kind = 'LESSON_LEARNED') => (
  { source: 'REVIEW', sourceId: id, sourceTitle: 'WEEKLY', kind, date: '2026-11-01', content }) as Insight;

describe('V110: looking back and sharing', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, reviewApi, visionAreaApi]);
  });

  describe('Insights (AC-110-22)', () => {
    it('keeps the search and the kind in the address, so Back returns to the same list', async () => {
      vi.mocked(insightApi.searchInsights).mockResolvedValue([lesson(4, 'Block mornings.'), lesson(5, 'Too many meetings.', 'ROOT_CAUSE')]);
      renderPage(<InsightsPage />, { route: '/insights?q=meet&kind=ROOT_CAUSE' });
      expect(await screen.findByText('Too many meetings.')).toBeInTheDocument();
      expect(insightApi.searchInsights).toHaveBeenCalledWith('token', 'meet');
      expect(screen.queryByText('Block mornings.')).not.toBeInTheDocument();
      expect(screen.getByRole('searchbox', { name: 'Search insights' })).toHaveValue('meet');
      await userEvent.click(screen.getAllByRole('button', { name: /^Remove filter Kind/ })[0]);
      expect(await screen.findByText('Block mornings.')).toBeInTheDocument();
      expect(currentLocation()).not.toContain('kind=');
    });

    it('drops a slower answer to an earlier search (FR-110-26)', async () => {
      let answerFirst: (found: Insight[]) => void = () => undefined;
      vi.mocked(insightApi.searchInsights).mockImplementation((_token, words) => (
        words ? Promise.resolve([lesson(2, 'About the budget.')]) : new Promise((resolve) => { answerFirst = resolve; })));
      renderPage(<InsightsPage />);
      await userEvent.type(await screen.findByRole('searchbox', { name: 'Search insights' }), 'budget');
      expect(await screen.findByText('About the budget.')).toBeInTheDocument();
      answerFirst([lesson(1, 'Everything.')]);
      await waitFor(() => expect(screen.queryByText('Everything.')).not.toBeInTheDocument());
      expect(screen.getByText('About the budget.')).toBeInTheDocument();
    });

    it('tries again after a failure', async () => {
      vi.mocked(insightApi.searchInsights).mockRejectedValueOnce(new Error('Server unavailable')).mockResolvedValue([lesson(4, 'Block mornings.')]);
      renderPage(<InsightsPage />);
      await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
      expect(await screen.findByText('Block mornings.')).toBeInTheDocument();
      expect(screen.queryByText('Server unavailable')).not.toBeInTheDocument();
    });
  });

  describe('Past reviews', () => {
    const reviews = [
      aReview({ id: 1, reviewType: 'WEEKLY', reviewDate: '2026-11-01T18:00:00', summary: 'A steady week', relatedVisionAreaId: 1 }),
      aReview({ id: 2, reviewType: 'DAILY', reviewDate: '2026-11-06T21:00:00', summary: 'Wrote two pages', draft: true }),
    ];

    it('opens filtered from its address (FR-110-24)', async () => {
      vi.mocked(reviewApi.listReviews).mockResolvedValue(reviews);
      vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
      vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1 })]);
      renderPage(<ReviewsHistoryPage />, { route: '/reviews/history?areaId=1&q=steady' });
      expect(await screen.findByText('A steady week', { selector: 'td, td *' })).toBeInTheDocument();
      expect(screen.queryByText('Wrote two pages', { selector: 'td, td *' })).not.toBeInTheDocument();
      expect(screen.getByRole('searchbox', { name: 'Search reviews' })).toHaveValue('steady');
    });

    it('says when a review from a link is not there any more (FR-110-05)', async () => {
      vi.mocked(reviewApi.getReview).mockRejectedValue(new ApiError('Not found', 404));
      renderPage(<ReviewReadPage />, { route: '/reviews/99', path: '/reviews/:id' });
      await waitFor(() => expect(currentLocation()).toBe('/reviews/history'));
    });
  });

  describe('the review of a period (AC-110-17)', () => {
    const week = '2026-12-07';
    const show = (reviews: ReturnType<typeof aReview>[]) => {
      const onWrite = vi.fn();
      const onContinue = vi.fn();
      renderPage(<PeriodReviewButton type="WEEKLY" start={week} reviews={reviews} onWrite={onWrite} onContinue={onContinue} />);
      return { onWrite, onContinue };
    };

    it('writes the first one', async () => {
      const { onWrite } = show([aReview({ id: 9, reviewType: 'WEEKLY', reviewDate: '2026-11-01T18:00:00' })]);
      await userEvent.click(screen.getByRole('button', { name: 'Write the review of Dec 7 – 13, 2026' }));
      expect(onWrite).toHaveBeenCalled();
    });

    it('continues an unfinished one, so no second review is made', async () => {
      const { onContinue, onWrite } = show([aReview({ id: 9, reviewType: 'WEEKLY', reviewDate: '2026-12-13T18:00:00', draft: true })]);
      await userEvent.click(screen.getByRole('button', { name: 'Continue the review of Dec 7 – 13, 2026' }));
      expect(onContinue).toHaveBeenCalledWith(expect.objectContaining({ id: 9 }));
      expect(onWrite).not.toHaveBeenCalled();
    });

    it('opens a finished one, and still allows another', async () => {
      const { onWrite } = show([aReview({ id: 9, reviewType: 'WEEKLY', reviewDate: '2026-12-13T18:00:00' })]);
      await userEvent.click(screen.getByRole('button', { name: 'Write another' }));
      expect(onWrite).toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', { name: 'Open the review of Dec 7 – 13, 2026' }));
      expect(currentLocation()).toBe('/reviews/9');
    });
  });

  it('keeps the filters of Reports in the address (AC-110-28)', async () => {
    const report = (id: number, name: string, status: 'DRAFT' | 'FINAL') => ({ id, code: `R-00${id}`, name, status, sections: [], archived: false,
      scopeKind: 'ALL', areaId: null, dreamId: null, scopeLabel: null, periodKind: 'THIS_MONTH', seriesId: id,
      filters: { priorities: [], owner: null, healths: [], includeCompleted: true }, commentary: { nothingNeeded: false, goalNotes: {} },
      language: 'en', createdAt: '2026-11-17T08:00:00Z', updatedAt: '2026-11-17T08:00:00Z',
      sharing: { openLinks: 0, views: 0, coach: false } }) as unknown as SavedReport;
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([report(1, 'October', 'FINAL'), report(2, 'November', 'DRAFT')]);
    vi.mocked(savedReportApi.listReportSeries).mockResolvedValue([]);
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue({ due: false, cadence: 'NONE' });
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports?status=DRAFT' });
    expect(await screen.findByRole('link', { name: 'November' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'October' })).not.toBeInTheDocument();
    const all = screen.getByRole('region', { name: /^All reports/ });
    await userEvent.click(within(all).getAllByRole('button', { name: /^Remove filter Status/ })[0]);
    expect(screen.getByRole('link', { name: 'October' })).toBeInTheDocument();
    expect(currentLocation()).not.toContain('status=');
  });

  it('names the day a moment fell on where the person is, not in London (FR-110-35)', () => {
    const late = new Date(2026, 10, 30, 23, 30);
    const early = new Date(2026, 11, 1, 0, 30);
    expect([reportDay(late.toISOString()), reportDay(early.toISOString())]).toEqual(['Nov 30, 2026', 'Dec 1, 2026']);
  });
});

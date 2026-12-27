import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import * as dreamApi from '../api/dreamApi';
import * as reviewApi from '../api/reviewApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { reviewTimeOrder, usefulLine } from '../components/reviews/reviewTime';
import { answerEmptyLists } from '../test/apiMocks';
import { aReview, aTask } from '../test/builders';
import { renderPage } from '../test/render';
import { ReviewReadPage } from './ReviewReadPage';
import { ReviewsHistoryPage } from './ReviewsHistoryPage';

vi.mock('../api/dreamApi');
vi.mock('../api/reviewApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const weekly = aReview({
  id: 7, reviewType: 'WEEKLY', weekStart: '2026-12-21', reviewDate: '2026-12-27T19:00:00', summary: '', completedTasks: 'T-004 Search PubMed\nWalked daily',
  nextActions: 'Call the printer\nThink about winter',
  topItems: [
    { kind: 'TASK', id: 4, code: 'T-004', title: 'Search PubMed', status: 'COMPLETED', done: true, archived: false },
    { kind: 'STEP', id: 5, code: 'S-005', title: 'Draft methodology', status: 'IN_PROGRESS', done: false, archived: false },
  ],
  followUps: [{ id: 1, line: 'Call the printer', kind: 'TASK', recordId: 9, code: 'T-009', title: 'Call the print shop', status: 'NOT_STARTED', done: false, archived: false }],
});

const page = (id = 7) => renderPage(
  <Routes>
    <Route path="/reviews/:reviewId" element={<ReviewReadPage />} />
    <Route path="/reviews/history" element={<ReviewsHistoryPage />} />
  </Routes>, { route: `/reviews/${id}` });

beforeEach(() => {
  vi.clearAllMocks();
  answerEmptyLists([dreamApi, reviewApi, taskApi, visionAreaApi]);
  vi.mocked(reviewApi.getReview).mockResolvedValue(weekly);
  vi.mocked(reviewApi.listReviews).mockResolvedValue([weekly]);
  vi.mocked(reviewApi.getReviewPeriod).mockResolvedValue({ reviewType: 'WEEKLY', start: '2026-12-21', end: '2026-12-27', completed: [], stuck: [], overdue: [], waitingRequests: [] });
});

describe('Reading a review (V108 FR-108-12 to FR-108-14)', () => {
  it('shows only what was answered, links the items it names, and sets the plan of today beside it (AC-108-07, AC-108-08)', async () => {
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ id: 4, code: 'T-004' })]);
    page();
    expect(await screen.findByRole('heading', { level: 1, name: 'Weekly review: Dec 21 – 27, 2026' })).toBeInTheDocument();
    expect(screen.getByText('Written on Dec 27, 2026')).toBeInTheDocument();
    const moved = within(screen.getByRole('region', { name: 'What moved' }));
    expect(await moved.findByRole('link', { name: 'T-004' })).toHaveAttribute('href', '/tasks?open=4');
    expect(moved.getByText('Walked daily')).toBeInTheDocument();
    for (const title of ['Summary', 'What was late', 'What was stuck', 'Lessons Learned']) {
      expect(screen.queryByRole('region', { name: title })).not.toBeInTheDocument();
    }
    const now = within(screen.getByRole('region', { name: 'Then and now' }));
    const top = within(now.getByRole('region', { name: 'Your top 3 · 1 of 2 done' }));
    expect(top.getAllByRole('listitem').map((row) => row.textContent)).toEqual(['T-004 Search PubMed · now Done', 'S-005 Draft methodology · now In progress']);
    const made = now.getByRole('region', { name: 'Next actions that became work' });
    expect(made).toHaveTextContent('T-009 Call the print shop · now Not startedThen: Call the printer');
    expect(within(made).getByRole('link')).toHaveAttribute('href', '/tasks?open=9');
  });

  it('compares the decisions of a month with the dreams now, without writing them twice (FR-108-13)', async () => {
    vi.mocked(reviewApi.getReview).mockResolvedValue(aReview({
      id: 8, reviewType: 'MONTHLY', reviewDate: '2026-12-31T19:00:00', summary: 'D-001 Run a marathon: Keep (still right)\nA good month',
      dreamDecisions: [
        { dreamId: 1, dreamCode: 'D-001', dreamTitle: 'Run a marathon', decision: 'KEEP', note: 'still right', dreamStatus: 'PAUSED', dreamArchived: false },
        { dreamId: 2, dreamCode: 'D-002', dreamTitle: 'Learn piano', decision: 'PAUSE', dreamStatus: 'ACTIVE', dreamArchived: true },
      ],
    }));
    page(8);
    const decisions = await screen.findByRole('region', { name: 'Your decisions' });
    expect(within(decisions).getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      'D-001 Run a marathon · now PausedThen: Keep: still right', 'D-002 Learn piano · now ArchivedThen: Pause',
    ]);
    expect(within(decisions).getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Summary' })).toHaveTextContent(/^SummaryA good month$/);
  });

  it('prints, and Change opens the form of its type', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
    await userEvent.click(screen.getByRole('button', { name: 'Change this review' }));
    expect(await screen.findByRole('dialog', { name: 'Weekly review: Dec 21 – 27, 2026' })).toBeInTheDocument();
    expect(screen.getByLabelText('Current location')).toHaveTextContent('/reviews/history');
  });

  it('says when it is gone, and lets a failure be tried again', async () => {
    vi.mocked(reviewApi.getReview).mockRejectedValueOnce(new ApiError('Review not found', 404));
    const first = page();
    expect(await screen.findByText('This review is not there any more.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    first.unmount();
    vi.mocked(reviewApi.getReview).mockRejectedValueOnce(new Error('No connection'));
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('region', { name: 'What moved' })).toBeInTheDocument();
  });
});

describe('Past reviews (V108 FR-108-10, 11, 12, 15)', () => {
  it('shows the time reviewed and a useful line; a finished review opens to read, an unfinished one in its form (AC-108-06)', async () => {
    vi.mocked(reviewApi.listReviews).mockResolvedValue([weekly, aReview({ id: 9, reviewType: 'MONTHLY', reviewDate: '2026-11-30T19:00:00', summary: '', draft: true })]);
    renderPage(<ReviewsHistoryPage />, { route: '/reviews/history' });
    expect(await screen.findByRole('link', { name: 'Dec 21 – 27, 2026' })).toHaveAttribute('href', '/reviews/7');
    expect(screen.getByText('T-004 Search PubMed · 1 of 2 done')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'November 2026' }));
    expect(await screen.findByRole('dialog', { name: 'Monthly review: November 2026' })).toBeInTheDocument();
  });

  it('leads to the page that answers another question (AC-108-09)', async () => {
    renderPage(<ReviewsHistoryPage />, { route: '/reviews/history' });
    const toggle = await screen.findByRole('button', { name: 'Looking for something else?' });
    expect(screen.queryByText('What did I report last time?')).not.toBeInTheDocument();
    await userEvent.click(toggle);
    const row = screen.getByText('What did I report last time?').closest('li') as HTMLElement;
    expect(within(row).getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/vision-map/reports');
    await waitFor(() => expect(screen.getByRole('link', { name: 'Shared by me' })).toHaveAttribute('href', '/shared-by-me'));
  });

  it('orders by the end of the time, and finds a line in any answer', () => {
    const order = (review: Parameters<typeof reviewTimeOrder>[0]) => reviewTimeOrder(review);
    expect(order({ reviewType: 'DAILY', reviewDate: '2026-12-31T08:00:00' }) < order({ reviewType: 'MONTHLY', reviewDate: '2026-12-02T08:00:00' })).toBe(true);
    expect(order({ reviewType: 'WEEKLY', reviewDate: '2027-01-02T08:00:00', weekStart: '2026-12-21' }) < order({ reviewType: 'DAILY', reviewDate: '2026-12-28T08:00:00' })).toBe(true);
    expect(usefulLine(aReview({ summary: ' ', completedTasks: '\n T-1 First \nSecond' }))).toBe('T-1 First');
    expect(usefulLine(aReview({ summary: '', completedTasks: '', lessonsLearned: '', nextActions: 'Rest' }))).toBe('Rest');
  });
});

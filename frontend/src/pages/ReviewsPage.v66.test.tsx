import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as reviewApi from '../api/reviewApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aReview } from '../test/builders';
import { renderPage } from '../test/render';
import type { WeeklySummary } from '../types/growth';
import { ReviewsPage } from './ReviewsPage';
import { shortDate } from '../i18n/formatDate';

vi.mock('../api/aiApi');
vi.mock('../api/aiDailyApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/growthApi');
vi.mock('../api/reviewApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

function aWeek(overrides: Partial<WeeklySummary> = {}): WeeklySummary {
  return {
    weekStart: '2026-12-07', weekEnd: '2026-12-13', sundayOpen: true, daysComplete: 5, versesSaved: 2, taskDiligencePercent: 80,
    stepsPlanned: 1, stepsDone: 1, stepsDonePercent: 100, minutesOnDream: 60, sessionsDone: 0, partnerUpdates: 0, requests: 0,
    attempts: 0, criticismEntries: 0, characterEntries: 0, openConflicts: 0, openSetbacks: 0,
    engines: { productivity: true, partnering: false, persuasion: false, persistence: false, time: true, used: 2 },
    passionEnergy: null, stepsWithoutBackup: [], gapsWithoutSource: [],
    verses: [{ id: 31, reference: 'Proverbs 16:3', ownWords: 'Give my work to God', ofTheDay: true, verseDate: '2026-12-08' }],
    ...overrides,
  };
}

describe('ReviewsPage weekly and monthly summaries (GS-FR-30, GS-FR-31)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    answerEmptyLists([dreamApi, goalApi, reviewApi, visionAreaApi, stepApi, taskApi]);
    vi.mocked(reviewApi.getReviewPeriod).mockResolvedValue({
      reviewType: 'WEEKLY', start: '2026-12-07', end: '2026-12-13', completed: [], stuck: [], overdue: [], waitingRequests: [],
    });
    vi.mocked(reviewApi.listReviews).mockResolvedValue([]);
    vi.mocked(reviewApi.createReview).mockResolvedValue(aReview());
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
  });

  it('writes the weekly review from the summary with the top verse and next week focus', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek());
    renderPage(<ReviewsPage />, { route: '/reviews?type=WEEKLY' });
    await userEvent.click(await screen.findByRole('button', { name: "Write this week's review" }));
    const dialog = await screen.findByRole('dialog', { name: 'Weekly review: week of 2026-12-07' });
    await waitFor(() => expect(reviewApi.getReviewPeriod).toHaveBeenCalledWith('token', 'WEEKLY', '2026-12-07'));
    for (let step = 0; step < 3; step += 1) {
      await userEvent.click(await within(dialog).findByRole('button', { name: 'Next' }));
    }
    await userEvent.type(await within(dialog).findByRole('textbox', { name: /Next week's focus/ }), ' Visit two sites ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    await userEvent.click(within(dialog).getByRole('button', { name: /Top verse of the week/ }));
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Proverbs 16:3: Give my work to God' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      reviewType: 'WEEKLY', weekStart: '2026-12-07', topVerseId: 31, nextWeekFocus: 'Visit two sites', draft: false,
    })));
  });

  it('keeps the Sunday fields closed before Sunday', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek({ sundayOpen: false }));
    renderPage(<ReviewsPage />, { route: '/reviews?type=WEEKLY&week=2026-12-07' });
    await userEvent.click(await screen.findByRole('button', { name: "Write this week's review" }));
    const dialog = await screen.findByRole('dialog', { name: 'Weekly review: week of 2026-12-07' });
    for (let step = 0; step < 3; step += 1) {
      await userEvent.click(await within(dialog).findByRole('button', { name: 'Next' }));
    }
    expect(within(dialog).getByRole('heading', { name: "Next week's top 3" })).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox', { name: /Next week's focus/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(within(dialog).queryByRole('button', { name: /Top verse of the week/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalled());
    const request = vi.mocked(reviewApi.createReview).mock.calls[0][1];
    expect(request).not.toHaveProperty('nextWeekFocus');
    expect(request).not.toHaveProperty('topVerseId');
  });

  it('opens the monthly review from the monthly summary', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue({
      month: '2026-12', versesByLifeArea: [], taskDiligencePercent: null, stepsDone: 0, completeDays: 0,
      profileRetakeDue: false, chainRetakeDue: false, goalUpdates: [],
    });
    renderPage(<ReviewsPage />, { route: '/reviews?type=MONTHLY' });
    await userEvent.click(await screen.findByRole('button', { name: "Write this month's review" }));
    // V81 (FR-81-17): the guided monthly review of the summary's month, with its figures folded at the top.
    const dialog = await screen.findByRole('dialog', { name: 'Monthly review: 2026-12' });
    await waitFor(() => expect(reviewApi.getReviewPeriod).toHaveBeenCalledWith('token', 'MONTHLY', '2026-12-01'));
    expect(await within(dialog).findByRole('button', { name: 'Your month in numbers' })).toBeInTheDocument();
    expect(within(dialog).getByText('1 of 4')).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Your dreams' })).toBeInTheDocument();
  });

  it('shows the last three reviews of its type, one line each, and links to every past review (FR-81-23)', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek());
    vi.mocked(reviewApi.listReviews).mockResolvedValue([
      aReview({ id: 1, reviewType: 'WEEKLY', reviewDate: '2026-11-01T18:00:00', summary: 'Oldest week' }),
      aReview({ id: 2, reviewType: 'WEEKLY', reviewDate: '2026-11-08T18:00:00', summary: 'Second week' }),
      aReview({ id: 3, reviewType: 'WEEKLY', reviewDate: '2026-11-15T18:00:00', summary: '', completedTasks: 'T-004 Search PubMed\nMore' }),
      aReview({ id: 4, reviewType: 'WEEKLY', reviewDate: '2026-11-22T18:00:00', summary: 'Latest week', draft: true }),
      aReview({ id: 5, reviewType: 'MONTHLY', reviewDate: '2026-11-30T18:00:00', summary: 'A month' }),
    ]);
    renderPage(<ReviewsPage />, { route: '/reviews?type=WEEKLY' });
    const recent = await screen.findByRole('region', { name: 'Your last weekly reviews' });
    const lines = (await within(recent).findAllByRole('listitem')).map((line) => line.textContent);
    expect(lines).toEqual([
      `${shortDate('2026-11-22')} · Unfinished · Latest weekContinue`,
      `${shortDate('2026-11-15')} · Finished · T-004 Search PubMedOpen`,
      `${shortDate('2026-11-08')} · Finished · Second weekOpen`,
    ]);
    // The button's name starts with the word it shows (WCAG 2.5.3).
    expect(within(recent).getByRole('button', { name: `Continue the review of ${shortDate('2026-11-22')}` })).toHaveTextContent('Continue');
    expect(within(recent).getByRole('link', { name: 'Past reviews' })).toHaveAttribute('href', '/reviews/history?type=WEEKLY');
    await userEvent.click(within(recent).getByRole('button', { name: `Open the review of ${shortDate('2026-11-15')}` }));
    expect(await screen.findByRole('dialog', { name: 'Weekly review: week of 2026-11-09' })).toBeInTheDocument();
  });

  it('opens past reviews when no type is given (FR-81-24)', async () => {
    renderPage(<ReviewsPage />, { route: '/reviews' });
    await waitFor(() => expect(screen.getByLabelText('Current location')).toHaveTextContent('/reviews/history'));
  });
});

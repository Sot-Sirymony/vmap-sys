import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as dreamApi from '../api/dreamApi';
import * as growthApi from '../api/growthApi';
import * as reviewApi from '../api/reviewApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aReview } from '../test/builders';
import { renderPage } from '../test/render';
import type { WeeklySummary } from '../types/growth';
import { ReviewsPage } from './ReviewsPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiDailyApi');
vi.mock('../api/dreamApi');
vi.mock('../api/growthApi');
vi.mock('../api/reviewApi');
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
    answerEmptyLists([dreamApi, reviewApi, visionAreaApi]);
    vi.mocked(reviewApi.listReviews).mockResolvedValue([]);
    vi.mocked(reviewApi.createReview).mockResolvedValue(aReview());
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
  });

  it('writes the weekly review from the summary with the top verse and next week focus', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek());
    renderPage(<ReviewsPage />, { route: '/reviews?type=WEEKLY' });
    await userEvent.click(await screen.findByRole('button', { name: "Write this week's review" }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(growthApi.getWeeklySummary).toHaveBeenCalledWith('token', '2026-12-07'));
    const verse = within(dialog).getByRole('combobox', { name: 'Top verse of the week' });
    await waitFor(() => expect(verse).not.toHaveAttribute('aria-disabled'));
    await userEvent.click(verse);
    await userEvent.click(await screen.findByRole('option', { name: 'Proverbs 16:3: Give my work to God' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Next week's focus/ }), ' Visit two sites ');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Summary/ }), 'Good week');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create review' }).at(-1)!);
    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      reviewType: 'WEEKLY', weekStart: '2026-12-07', topVerseId: 31, nextWeekFocus: 'Visit two sites',
    })));
  });

  it('keeps the Sunday fields closed before Sunday', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek({ sundayOpen: false }));
    renderPage(<ReviewsPage />, { route: '/reviews?type=WEEKLY&week=2026-12-07' });
    await userEvent.click(await screen.findByRole('button', { name: "Write this week's review" }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: /Next week's focus/ })).toBeDisabled();
    expect(within(dialog).getByText("The top verse and next week's focus open on Sunday.")).toBeInTheDocument();
    await userEvent.clear(within(dialog).getByLabelText(/Week \(its Monday\)/));
    expect(within(dialog).queryByRole('textbox', { name: /Next week's focus/ })).not.toBeInTheDocument();
  });

  it('opens the monthly review from the monthly summary', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue({
      month: '2026-12', versesByLifeArea: [], taskDiligencePercent: null, stepsDone: 0, completeDays: 0,
      profileRetakeDue: false, chainRetakeDue: false, goalUpdates: [],
    });
    renderPage(<ReviewsPage />, { route: '/reviews?type=MONTHLY' });
    await userEvent.click(await screen.findByRole('button', { name: "Write this month's review" }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('combobox', { name: 'Type' })).toHaveTextContent('Monthly');
    expect(within(dialog).queryByLabelText(/Week \(its Monday\)/)).not.toBeInTheDocument();
  });
});

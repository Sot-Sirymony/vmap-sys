import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as growthApi from '../../api/growthApi';
import { resetHideWisdom } from '../../hooks/useHideWisdom';
import { renderPage } from '../../test/render';
import type { DailyLog } from '../../types/growth';
import { DailyLogTodayCard } from './DailyLogTodayCard';

vi.mock('../../api/growthApi');
vi.mock('../../api/visionAreaApi', () => ({ listVisionAreas: vi.fn().mockResolvedValue([]), createVisionArea: vi.fn() }));

const log = {
  date: '2026-12-19', today: '2026-12-19', timeZone: 'UTC', timeZoneSaved: true, chapter: 19, chapterText: [],
  read: false, captured: false, planned: false, reflected: false, complete: false, streak: 2,
} as DailyLog;

describe('Daily Log steps 1 and 2 on Today (V71, FR-71-01 to FR-71-03)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetHideWisdom();
    vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(log);
  });

  it('marks the chapter as read on the Daily Log record', async () => {
    vi.mocked(growthApi.saveDailyLog).mockResolvedValue({ ...log, read: true });
    renderPage(<DailyLogTodayCard token="token" />);
    expect(await screen.findByText(/1\. Read: Proverbs 19/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    expect(growthApi.saveDailyLog).toHaveBeenCalledWith('token', '2026-12-19', { readDone: true });
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as read' })).not.toBeInTheDocument();
  });

  it('says when marking as read did not save, and tries again', async () => {
    vi.mocked(growthApi.saveDailyLog).mockRejectedValueOnce(new Error('Down')).mockResolvedValueOnce({ ...log, read: true });
    renderPage(<DailyLogTodayCard token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as read' }));
    expect(await screen.findByText('Not saved.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(growthApi.saveDailyLog).toHaveBeenCalledTimes(2));
  });

  it('captures the verse of the day as a verse record', async () => {
    vi.mocked(growthApi.createVerse).mockResolvedValue({} as never);
    renderPage(<DailyLogTodayCard token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Capture a verse' }));
    const form = screen.getByRole('form', { name: 'Verse of the day' });
    await userEvent.type(within(form).getByRole('textbox', { name: 'Reference' }), '5');
    await userEvent.type(within(form).getByRole('textbox', { name: 'In my own words' }), 'Plan with care');

    vi.mocked(growthApi.getDailyLog).mockResolvedValue({
      ...log, captured: true, verseOfDay: { reference: 'Proverbs 19:5', ownWords: 'Plan with care' } as DailyLog['verseOfDay'],
    });
    await userEvent.click(within(form).getByRole('button', { name: 'Save verse' }));
    expect(growthApi.createVerse).toHaveBeenCalledWith('token', expect.objectContaining({
      reference: 'Proverbs 19:5', ownWords: 'Plan with care', ofTheDay: true, verseDate: '2026-12-19',
    }));
    expect(await screen.findByText(/Proverbs 19:5: Plan with care/)).toBeInTheDocument();
  });

  it('is hidden when Customise Today turns the block off', async () => {
    renderPage(<DailyLogTodayCard token="token" visible={false} />);
    await waitFor(() => expect(growthApi.getDailyLog).toHaveBeenCalled());
    expect(screen.queryByTestId('daily-log-today')).not.toBeInTheDocument();
  });
});

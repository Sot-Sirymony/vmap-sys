import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getReminderSettings } from '../../api/accountApi';
import { renderPage } from '../../test/render';
import type { ReminderSettings } from '../../types/vision';
import { ReminderSummaryLine, reminderSummary } from './ReminderSummaryLine';

vi.mock('../../api/accountApi');

const off: ReminderSettings = { enabled: false, emailConfigured: true, sendHour: 7, sendsTo: 'a@example.com', reportReminder: 'NONE', streamlineNudges: true };

describe('ReminderSummaryLine (V89, FR-89-12)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('says off, the kinds that are on and their times', () => {
    expect(reminderSummary(off)).toBe('off');
    expect(reminderSummary({ ...off, enabled: true, morningHour: 8 })).toBe('morning at 08:00');
    expect(reminderSummary({ ...off, morning: true, evening: true })).toBe('morning at 07:00, evening at 19:00');
    expect(reminderSummary({ ...off, evening: true, eveningHour: 20, planWeek: true, weeklyReview: true, reportReminder: 'WEEKLY' }))
      .toBe('evening at 20:00, week plan on Mondays, weekly review on Sundays, report every week');
    expect(reminderSummary({ ...off, reportReminder: 'MONTHLY' })).toBe('report every month');
  });

  it('leads to the reminders on Account settings', async () => {
    vi.mocked(getReminderSettings).mockResolvedValue({ ...off, enabled: true, morningHour: 8 });
    renderPage(<ReminderSummaryLine token="token" />);
    expect(await screen.findByRole('link', { name: 'Reminders: morning at 08:00 · Change' })).toHaveAttribute('href', '/settings/account#reminders');
  });

  it('still leads there when the settings cannot be read, or nobody is signed in', async () => {
    vi.mocked(getReminderSettings).mockRejectedValue(new Error('no'));
    const { unmount } = renderPage(<ReminderSummaryLine token="token" />);
    expect(await screen.findByRole('link', { name: 'Reminders · Change' })).toBeInTheDocument();
    unmount();
    renderPage(<ReminderSummaryLine token={null} />);
    expect(getReminderSettings).toHaveBeenCalledTimes(1);
  });
});

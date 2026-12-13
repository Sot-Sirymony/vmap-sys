import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as savedReportApi from '../../api/savedReportApi';
import { currentLocation, renderPage } from '../../test/render';
import type { SavedReport } from '../../types/vision';
import { reminderPeriodKey } from '../../utils/prepareReport';
import { REMINDER_DISMISSED_KEY, ReportReminderNotice } from './ReportReminderNotice';

vi.mock('../../api/savedReportApi');

const due = { due: true, cadence: 'WEEKLY', dueOn: '2026-11-20', latestFinalId: 4, latestFinalName: 'October progress' } as const;

describe('ReportReminderNotice (V19 RM-FR-49, V50 FR-50-13)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => localStorage.clear());

  it('shows nothing when no reminder is due', async () => {
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue({ due: false, cadence: 'WEEKLY' });
    renderPage(<ReportReminderNotice token="token" />);
    await waitFor(() => expect(savedReportApi.getReportReminder).toHaveBeenCalledWith('token'));
    expect(screen.queryByText(/It is time to prepare/)).not.toBeInTheDocument();
  });

  it('prepares this month\'s report from the latest final one and opens it with the four steps', async () => {
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue({ ...due, cadence: 'MONTHLY' });
    vi.mocked(savedReportApi.copySavedReport).mockResolvedValue({ id: 9 } as SavedReport);
    renderPage(<ReportReminderNotice token="token" />);
    expect(await screen.findByText(/It is time to prepare your monthly report\. It starts from your latest final report: October progress\./))
      .toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: "Prepare this month's report" }));
    expect(savedReportApi.copySavedReport).toHaveBeenCalledWith('token', 4);
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports/9?prepare=1'));
  });

  it('makes the first report when there is no final report yet', async () => {
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue({ due: true, cadence: 'WEEKLY', latestFinalId: null });
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([]);
    vi.mocked(savedReportApi.createSavedReport).mockResolvedValue({ id: 3, sections: [] } as unknown as SavedReport);
    renderPage(<ReportReminderNotice token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: "Prepare this week's report" }));
    expect(savedReportApi.createSavedReport).toHaveBeenCalledWith('token', expect.objectContaining({ language: 'en' }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports/3?prepare=1'));
  });

  it('says why the report could not start', async () => {
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue(due);
    vi.mocked(savedReportApi.copySavedReport).mockRejectedValue(new Error('Report not found.'));
    renderPage(<ReportReminderNotice token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: "Prepare this week's report" }));
    expect(await screen.findByText('Report not found.')).toBeInTheDocument();
  });

  it('Not this time hides it until the next period', async () => {
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue(due);
    const { unmount } = renderPage(<ReportReminderNotice token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Not this time' }));
    expect(screen.queryByText(/It is time to prepare/)).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(REMINDER_DISMISSED_KEY) ?? '""')).toBe(reminderPeriodKey('WEEKLY'));
    unmount();
    renderPage(<ReportReminderNotice token="token" />);
    await waitFor(() => expect(savedReportApi.getReportReminder).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(/It is time to prepare/)).not.toBeInTheDocument();
  });
});

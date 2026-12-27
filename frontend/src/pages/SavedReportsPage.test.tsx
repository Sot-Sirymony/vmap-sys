import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as savedReportApi from '../api/savedReportApi';
import { currentLocation, renderPage } from '../test/render';
import type { ReportSeries, SavedReport } from '../types/vision';
import { SavedReportsPage } from './SavedReportsPage';

vi.mock('../api/savedReportApi');

const base = {
  sections: [],
  archived: false, scopeKind: 'DREAM', areaId: null, dreamId: 7, scopeLabel: 'Publish a study', periodKind: 'THIS_MONTH',
  periodFrom: null, periodTo: null, filters: { priorities: [], owner: null, healths: [], includeCompleted: true },
  commentary: { nothingNeeded: false, goalNotes: {} }, language: 'en', compareToReportId: null, finalizedAt: null,
  createdAt: '2026-11-17T08:00:00Z', updatedAt: '2026-11-17T08:00:00Z', verified: null, report: null,
} as const;

const reports = [
  { ...base, id: 1, code: 'R-001', name: 'October progress', status: 'FINAL', periodKind: 'LAST_MONTH', periodFrom: '2026-10-01',
    periodTo: '2026-10-31', finalizedAt: '2026-11-01T09:00:00Z', seriesId: 1, sharing: { openLinks: 1, views: 3, coach: true } },
  { ...base, id: 2, code: 'R-002', name: 'November draft', status: 'DRAFT', compareToReportId: 1, seriesId: 1,
    sharing: { openLinks: 0, views: 0, coach: false } },
  { ...base, id: 3, code: 'R-003', name: 'Everything', status: 'FINAL', scopeKind: 'ALL', dreamId: null, scopeLabel: null, seriesId: 3,
    periodFrom: '2026-10-01', periodTo: '2026-10-31', finalizedAt: '2026-11-02T09:00:00Z', sharing: { openLinks: 1, views: 0, coach: false } },
] as unknown as SavedReport[];

const series: ReportSeries[] = [
  { seriesId: 1, scopeKind: 'DREAM', scopeLabel: 'Publish a study', cadence: 'MONTHLY', reports: 2, finals: 1, latest: reports[1] },
  { seriesId: 3, scopeKind: 'ALL', scopeLabel: null, cadence: 'MONTHLY', reports: 1, finals: 1, latest: reports[2] },
];

describe('SavedReportsPage (V19 RM-FR-17, V50 FR-50-07, V51)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue(reports);
    vi.mocked(savedReportApi.listReportSeries).mockResolvedValue(series);
    vi.mocked(savedReportApi.getReportReminder).mockResolvedValue({ due: false, cadence: 'NONE' });
  });

  it('fr51_01: shows one card per series with its newest report, who can see it, and Continue (AC-51-01)', async () => {
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    expect(await screen.findByRole('heading', { name: 'Reports', level: 1 })).toBeInTheDocument();
    const cards = await screen.findByRole('region', { name: 'Series (1)' });
    // V110 (FR-110-33): a series of one report is only a row of the list, so nothing is shown twice.
    expect(within(cards).queryByRole('link', { name: 'Everything' })).not.toBeInTheDocument();
    const dream = within(cards).getByRole('listitem', { name: 'Publish a study · Monthly · 2 reports' });
    expect(within(dream).getByRole('link', { name: 'November draft' })).toHaveAttribute('href', '/vision-map/reports/2');
    expect(within(dream).getByText('Who can see it: Not shared')).toBeInTheDocument();
    expect(within(dream).getByText('In progress')).toBeInTheDocument();
    await userEvent.click(within(dream).getByRole('button', { name: 'Continue November draft' }));
    expect(currentLocation()).toBe('/vision-map/reports/2?prepare=1');
  });

  it('fr51_02_03: lists all reports in five columns with a Shared column, more under Columns (AC-51-03)', async () => {
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    const all = await screen.findByRole('region', { name: 'All reports (3)' });
    const headers = within(all).getAllByRole('columnheader').map((header) => header.textContent);
    expect(headers).toEqual(expect.arrayContaining(['Name', 'Period', 'State', 'Shared', 'Last changed']));
    expect(headers).not.toContain('Code');
    const row = within(all).getByRole('link', { name: 'October progress' }).closest('tr') as HTMLElement;
    expect(within(row).getByText('Link and coach · 3 views')).toBeInTheDocument();
    const other = within(all).getByRole('link', { name: 'Everything' }).closest('tr') as HTMLElement;
    expect(within(other).getByText('Link · 0 views')).toBeInTheDocument();

    await userEvent.click(within(all).getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Code' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Compared with' }));
    await userEvent.keyboard('{Escape}');
    expect(within(all).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(expect.arrayContaining(['Code', 'Compared with']));
    const draftRow = within(all).getByRole('link', { name: 'November draft' }).closest('tr') as HTMLElement;
    expect(within(draftRow).getByRole('link', { name: 'October progress' })).toHaveAttribute('href', '/vision-map/reports/1');
  });

  it('keeps the rename note until it expires', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-20T09:00:00Z'));
    const { unmount } = renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    expect(await screen.findByText('Drafts are now called In progress. Nothing about them has changed.')).toBeInTheDocument();
    unmount();
    vi.setSystemTime(new Date('2027-01-20T09:00:00Z'));
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    await screen.findByRole('region', { name: 'All reports (3)' });
    expect(screen.queryByText(/Drafts are now called In progress/)).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('filters by status, scope, sharing and name', async () => {
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    const all = await screen.findByRole('region', { name: 'All reports (3)' });

    await userEvent.click(within(all).getByRole('combobox', { name: 'Status' }));
    await userEvent.click(screen.getByRole('option', { name: 'Final' }));
    expect(within(all).queryByRole('link', { name: 'November draft' })).not.toBeInTheDocument();

    await userEvent.click(within(all).getByRole('combobox', { name: 'Report on' }));
    await userEvent.click(screen.getByRole('option', { name: 'All dreams' }));
    expect(within(all).queryByRole('link', { name: 'October progress' })).not.toBeInTheDocument();
    expect(within(all).getByRole('link', { name: 'Everything' })).toBeInTheDocument();

    await userEvent.click(within(all).getByRole('combobox', { name: 'Shared' }));
    await userEvent.click(screen.getByRole('option', { name: 'With my coach' }));
    expect(within(all).getByText('No reports match.')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: /^Remove filter Shared/ })[0]);
    expect(within(all).getByRole('link', { name: 'Everything' })).toBeInTheDocument();
    await userEvent.type(within(all).getByRole('searchbox', { name: 'Search reports' }), 'zzz');
    expect(within(all).getByText('No reports match.')).toBeInTheDocument();
  });

  it('fr51_04: opens a series trend as a chart with a text summary and a table (AC-51-02)', async () => {
    vi.mocked(savedReportApi.getReportSeriesTrend).mockResolvedValue({
      seriesId: 1, scopeKind: 'DREAM', scopeLabel: 'Publish a study', points: [
        { reportId: 1, code: 'R-001', name: 'September', periodKind: 'CUSTOM', periodFrom: '2026-09-01', periodTo: '2026-09-30',
          finalizedAt: '2026-10-01T09:00:00Z', verified: true, overallProgress: 20, onTrack: 1, atRisk: 1, offTrack: 1, done: 0,
          overdueTasks: 3, blockedTasks: 1 },
        { reportId: 4, code: 'R-004', name: 'October', periodKind: 'CUSTOM', periodFrom: '2026-10-01', periodTo: '2026-10-31',
          finalizedAt: '2026-11-01T09:00:00Z', verified: false, overallProgress: 45.4, onTrack: 2, atRisk: 1, offTrack: 0, done: 0,
          overdueTasks: 1, blockedTasks: 0 },
      ],
    });
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    const cards = await screen.findByRole('region', { name: 'Series (1)' });
    await userEvent.click(within(cards).getByRole('button', { name: 'Trend of Publish a study' }));
    const dialog = await screen.findByRole('dialog', { name: 'Trend: Publish a study' });
    expect(savedReportApi.getReportSeriesTrend).toHaveBeenCalledWith('token', 1);
    expect(await within(dialog).findByText('Overall progress went from 20% in Sep 2026 to 45% in Oct 2026. Off track goals: 1 then 0.'))
      .toBeInTheDocument();
    const table = within(dialog).getByRole('table', { name: 'Figures of each final report, as fixed when it was finalised.' });
    const october = within(table).getByRole('row', { name: /Oct 2026/ });
    expect(within(october).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'October · figures not confirmed', '45%', '2', '1', '0', '1', '0']);
    expect(within(october).getByRole('link', { name: 'October' })).toHaveAttribute('href', '/vision-map/reports/4');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('asks for archived reports and series when shown', async () => {
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    await screen.findByRole('region', { name: 'All reports (3)' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await waitFor(() => expect(savedReportApi.listSavedReports).toHaveBeenLastCalledWith('token', true));
    expect(savedReportApi.listReportSeries).toHaveBeenLastCalledWith('token', true);
  });

  it('still lists the reports when the series cannot load, and explains how to save the first report', async () => {
    vi.mocked(savedReportApi.listReportSeries).mockRejectedValue(new Error('down'));
    const { unmount } = renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    expect(await screen.findByRole('region', { name: 'All reports (3)' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Series/ })).not.toBeInTheDocument();
    unmount();
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([]);
    renderPage(<SavedReportsPage />, { route: '/vision-map/reports' });
    expect(await screen.findByText('No reports yet')).toBeInTheDocument();
    expect(screen.getByText('Open the Management Report, check what it covers, and press Prepare a report.')).toBeInTheDocument();
    // V78 (FR-78-08): the header keeps the solid button; the empty state's is an outline button.
    const [header, empty] = screen.getAllByRole('button', { name: 'Open the Management Report' });
    expect(header).toHaveClass('MuiButton-contained');
    expect(empty).toHaveClass('MuiButton-outlined');
    await userEvent.click(empty);
    expect(currentLocation()).toBe('/vision-map/report');
  });
});

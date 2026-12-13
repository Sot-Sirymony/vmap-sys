import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as dreamApi from '../api/dreamApi';
import * as savedReportApi from '../api/savedReportApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { currentLocation, renderPage } from '../test/render';
import { saveBlob } from '../utils/saveBlob';
import type { ManagementReport, SavedReport } from '../types/vision';
import { SavedReportPage, filterOf } from './SavedReportPage';

vi.mock('../api/savedReportApi');
vi.mock('../api/aiApi');
vi.mock('../api/dreamApi');
vi.mock('../api/visionAreaApi');
vi.mock('../utils/saveBlob');

const summary = {
  scope: { kind: 'DREAM', dreamId: 7, label: 'Publish a study' },
  asOf: '2026-11-17',
  period: { kind: 'THIS_MONTH', from: '2026-11-01', to: '2026-11-17', statusAsOfToday: false, closedBeforeRecording: false },
  periodFigures: { tasksCompleted: 2, progressGained: 5, blockersOpened: 0, blockersClosed: 1, tasksBecameOverdue: 0 },
  headline: { overallProgress: 40, goalsByHealth: { RED: 0, AMBER: 0, DONE_OPEN_WORK: 0, GREEN: 1, DONE: 0 }, totalTasks: 3,
    completedTasks: 2, overdueTasks: 0, blockedTasks: 0, openBlockers: 0, dueSoonTasks: 0 },
  tasksByStatus: { NOT_STARTED: 1, IN_PROGRESS: 0, WAITING: 0, BLOCKED: 0, COMPLETED: 2, PAUSED: 0 },
  openTasksByPriority: [],
  blockersByKind: {},
  unplacedObstacles: 0,
  goals: [{ goalId: 5, goalCode: 'G-005', goalTitle: 'Collect the data', dreamId: 7, dreamTitle: 'Publish a study', health: 'GREEN',
    progress: 40, targetDate: null, overdueTasks: 0, blockedItems: 0, nextAction: 'Call', reasons: [{ code: 'ON_TRACK' }] }],
  attention: [],
  trend: [],
  filters: { priorities: [], owner: null, healths: [], includeCompleted: true },
  owners: ['Dara'],
} as ManagementReport;

const saved = (overrides: Partial<SavedReport> = {}): SavedReport => ({
  id: 3, code: 'R-003', name: 'November progress', status: 'DRAFT', archived: false, scopeKind: 'DREAM', areaId: null, dreamId: 7,
  scopeLabel: 'Publish a study', periodKind: 'THIS_MONTH', periodFrom: null, periodTo: null,
  filters: { priorities: [], owner: null, healths: [], includeCompleted: true },
  commentary: { highlights: null, risks: '- Venue may cancel', decisionsNeeded: null, nothingNeeded: false, nextFocus: null, goalNotes: {} },
  language: 'en', compareToReportId: null, sections: [], finalizedAt: null, createdAt: '2026-11-17T08:00:00Z', updatedAt: '2026-11-17T08:00:00Z',
  verified: null, report: summary, ...overrides,
});

function open() {
  renderPage(<SavedReportPage />, { route: '/vision-map/reports/3', path: '/vision-map/reports/:id' });
}

/** V50 FR-50-01: a report in progress changes its settings from Change on the scope line. */
async function openControls() {
  const line = await screen.findByRole('region', { name: 'What the report covers' });
  await userEvent.click(within(line).getByRole('button', { name: 'Change' }));
}

describe('SavedReportPage (V19 RM-FR-16 to RM-FR-31)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved());
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([]);
    vi.mocked(savedReportApi.listReportShares).mockResolvedValue([]);
    vi.mocked(savedReportApi.listReportExports).mockResolvedValue([]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([{ id: 7, title: 'Publish a study', archived: false }] as never);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false } as never);
    vi.mocked(savedReportApi.getCoachShare).mockResolvedValue({ available: false, shared: false, sections: [] });
    vi.mocked(savedReportApi.saveReportCommentary).mockImplementation(async (_token, _id, commentary) => saved({ commentary }));
  });
  afterEach(() => localStorage.clear());

  it('shows a draft with live figures, editable commentary and settings, and saves the commentary on leaving a field (RM-FR-27)', async () => {
    open();
    expect(await screen.findByText('In progress · figures update until you finalise')).toBeInTheDocument();
    expect(savedReportApi.getSavedReport).toHaveBeenCalledWith('token', 3, 'en');
    await openControls();
    expect(screen.getByRole('combobox', { name: 'Report on' })).toBeInTheDocument();
    const commentary = screen.getByRole('region', { name: 'Commentary' });
    const highlights = within(commentary).getByLabelText('Highlights');
    await userEvent.type(highlights, '- Survey done');
    await userEvent.tab();
    await waitFor(() => expect(savedReportApi.saveReportCommentary).toHaveBeenCalledWith('token', 3,
      expect.objectContaining({ highlights: '- Survey done', risks: '- Venue may cancel' })));
    expect(await within(commentary).findByText('Saved')).toBeInTheDocument();
  });

  it('fills only empty sections with suggestions, marked until edited (RM-FR-28)', async () => {
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValue({ highlights: '- Completed 2 task(s)', risks: null, nextFocus: '- Call' });
    open();
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await userEvent.click(within(commentary).getByRole('button', { name: 'Suggest a draft' }));
    expect(await within(commentary).findByDisplayValue('- Completed 2 task(s)')).toBeInTheDocument();
    expect(within(commentary).getByDisplayValue('- Venue may cancel')).toBeInTheDocument();
    expect(within(commentary).getAllByText('Suggested')).toHaveLength(2);
    await userEvent.type(within(commentary).getByLabelText('Highlights'), '!');
    expect(within(commentary).getAllByText('Suggested')).toHaveLength(1);
  });

  it('offers Draft with AI only while AI can run, and fills empty sections from it (RM-FR-29)', async () => {
    open();
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await waitFor(() => expect(aiApi.getAiStatus).toHaveBeenCalled());
    expect(within(commentary).queryByRole('button', { name: 'Draft with AI' })).not.toBeInTheDocument();
  });

  it('asks the AI for a draft and shows why when it cannot (RM-FR-29)', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: true } as never);
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValueOnce({ highlights: '- Venue work started' })
      .mockRejectedValueOnce(new Error('You have used today\'s AI requests. They reset tomorrow.'));
    open();
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await userEvent.click(await within(commentary).findByRole('button', { name: 'Draft with AI' }));
    expect(await within(commentary).findByDisplayValue('- Venue work started')).toBeInTheDocument();
    expect(savedReportApi.draftReportCommentary).toHaveBeenCalledWith('token', 3, expect.any(String), 'AI');
    await userEvent.click(within(commentary).getByRole('button', { name: 'Draft with AI' }));
    expect(await screen.findByText('You have used today\'s AI requests. They reset tomorrow.')).toBeInTheDocument();
  });

  it('finalises after confirmation, then shows the frozen report read-only (RM-FR-19, RM-FR-20)', async () => {
    vi.mocked(savedReportApi.finalizeSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z',
      periodFrom: '2026-11-01', periodTo: '2026-11-17', verified: true }));
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Finalise and fix the figures' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/The figures will be fixed on Nov 17, 2026/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finalise and fix the figures' }));
    expect(await screen.findByText(/Final · figures fixed on/)).toBeInTheDocument();
    expect(savedReportApi.finalizeSavedReport).toHaveBeenCalledWith('token', 3, 'en');
    expect(screen.queryByRole('button', { name: 'Change' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    const commentary = screen.getByRole('region', { name: 'Commentary' });
    expect(within(commentary).getByText('- Venue may cancel')).toBeInTheDocument();
    expect(within(commentary).queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('warns when a final report fails its check, and can still be renamed', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z', verified: false,
      commentary: { nothingNeeded: true, goalNotes: { 5: 'On schedule' } } }));
    vi.mocked(savedReportApi.renameSavedReport).mockResolvedValue(saved({ status: 'FINAL', name: 'Q4 review' }));
    open();
    expect(await screen.findByText('This report could not be verified. Its stored figures may have been changed.')).toBeInTheDocument();
    expect(screen.getByText('Nothing needed this period.')).toBeInTheDocument();
    expect(screen.getByText('On schedule')).toBeInTheDocument();
    const name = screen.getByRole('textbox', { name: 'Report name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Q4 review');
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
    await waitFor(() => expect(savedReportApi.renameSavedReport).toHaveBeenCalledWith('token', 3, 'Q4 review'));
  });

  it('changes a draft\'s settings, makes a new report from it, archives it and deletes it', async () => {
    vi.mocked(savedReportApi.updateSavedReport).mockResolvedValue(saved({ periodKind: 'LAST_MONTH' }));
    vi.mocked(savedReportApi.copySavedReport).mockResolvedValue(saved({ id: 9 }));
    vi.mocked(savedReportApi.archiveSavedReport).mockResolvedValue(saved({ archived: true }));
    vi.mocked(savedReportApi.deleteSavedReport).mockResolvedValue(undefined);
    open();
    await openControls();
    await userEvent.click(await screen.findByRole('combobox', { name: 'Period' }));
    await userEvent.click(screen.getByRole('option', { name: 'Last month' }));
    await waitFor(() => expect(savedReportApi.updateSavedReport).toHaveBeenCalledWith('token', 3,
      expect.objectContaining({ dreamId: 7, period: 'LAST_MONTH', name: 'November progress' })));

    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(await screen.findByRole('button', { name: 'Restore' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Delete this report in progress?' })).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports'));
  });

  it('rmFr32: picks the report a draft is compared with, and drops it for a new scope; says how to get one (RM-FR-36)', async () => {
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([
      saved({ id: 1, code: 'R-001', name: 'September', status: 'FINAL', finalizedAt: '2026-09-30T09:00:00Z' }),
      saved({ id: 2, code: 'R-002', name: 'October', status: 'FINAL', finalizedAt: '2026-10-31T09:00:00Z' }),
      saved({ id: 3, code: 'R-003', name: 'Itself', status: 'FINAL' }),
      saved({ id: 4, code: 'R-004', name: 'All dreams', status: 'FINAL', scopeKind: 'ALL', dreamId: null }),
    ]);
    vi.mocked(savedReportApi.updateSavedReport).mockResolvedValue(saved({ compareToReportId: 1 }));
    open();
    expect(await screen.findByText('Finalise this report to compare the next one with it.')).toBeInTheDocument();
    await openControls();
    const picker = await screen.findByRole('combobox', { name: 'Compare with' });
    await waitFor(() => expect(within(picker).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'The latest final report', 'October (R-002, Oct 31, 2026)', 'September (R-001, Sep 30, 2026)']));
    await userEvent.selectOptions(picker, '1');
    await waitFor(() => expect(savedReportApi.updateSavedReport).toHaveBeenCalledWith('token', 3,
      expect.objectContaining({ dreamId: 7, compareToReportId: 1 })));
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Compare with' })).toHaveValue('1'));

    await userEvent.click(screen.getByRole('combobox', { name: 'Report on' }));
    await userEvent.click(screen.getByRole('option', { name: 'All dreams' }));
    await waitFor(() => expect(savedReportApi.updateSavedReport).toHaveBeenLastCalledWith('token', 3,
      expect.objectContaining({ compareToReportId: null })));
  });

  it('rmFr39: remembers the sections chosen for the files, and starts a final report in its own language (RM-FR-44)', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z',
      language: 'km', sections: ['SUMMARY', 'DETAILS'] }));
    vi.mocked(savedReportApi.saveReportSections).mockResolvedValue(saved());
    renderPage(<SavedReportPage />, { route: '/vision-map/reports/3?tab=export', path: '/vision-map/reports/:id' });
    const include = await screen.findByRole('region', { name: 'What the files include' });
    expect(within(include).getByRole('combobox', { name: 'File language' })).toHaveValue('km');
    expect(within(include).getByRole('checkbox', { name: 'Summary' })).toBeChecked();
    expect(within(include).getByRole('checkbox', { name: 'Blockers' })).not.toBeChecked();
    await userEvent.click(within(include).getByRole('checkbox', { name: 'Blockers' }));
    expect(savedReportApi.saveReportSections).toHaveBeenCalledWith('token', 3, ['SUMMARY', 'DETAILS', 'BLOCKERS']);
    expect(screen.getByText(/These files show the figures fixed on/)).toBeInTheDocument();
  });

  it('rmFr46: shares a final report after showing what the reviewer sees, shows the link once, and stops it (RM-FR-48)', async () => {
    const final = saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z', verified: true });
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(final);
    const open = { id: 21, sections: ['COMMENTARY', 'GOAL_HEALTH', 'CHANGES'] as const, createdAt: '2026-11-18T09:00:00Z',
      expiresAt: '2026-12-18T09:00:00Z', revokedAt: null, open: true, viewCount: 3, lastViewedAt: '2026-11-19T09:00:00Z' };
    vi.mocked(savedReportApi.listReportShares).mockResolvedValueOnce([]).mockResolvedValue([{ ...open, sections: [...open.sections] }]);
    vi.mocked(savedReportApi.createReportShare).mockResolvedValue({ ...open, sections: ['COMMENTARY', 'GOAL_HEALTH', 'CHANGES', 'DETAILS'],
      viewCount: 0, lastViewedAt: null, token: 'tok123' });
    vi.mocked(savedReportApi.revokeReportShare).mockResolvedValue({ ...open, sections: [], open: false, revokedAt: '2026-11-20T09:00:00Z' });
    renderPage(<SavedReportPage />, { route: '/vision-map/reports/3', path: '/vision-map/reports/:id' });

    const card = await screen.findByRole('region', { name: 'Share' });
    expect(within(card).getByText('No share links yet.')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Create share link' }));
    const dialog = screen.getByRole('dialog', { name: 'Share this report?' });
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Link lasts' }), '90');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Details / Report rows' }));
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'The reviewer will see: Headline and period figures, Commentary, Goal health, Details / Report rows, What changed.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create link' }));
    expect(savedReportApi.createReportShare).toHaveBeenCalledWith('token', 3, 90, ['COMMENTARY', 'GOAL_HEALTH', 'DETAILS', 'CHANGES']);
    const ready = await screen.findByRole('dialog', { name: 'Link ready' });
    expect(within(ready).getByRole('textbox', { name: 'Share link' })).toHaveValue(`${window.location.origin}/shared-report/tok123`);
    await userEvent.click(within(ready).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await within(card).findByText(/3 view\(s\) · last viewed Nov 19, 2026/)).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Stop link made Nov 18, 2026' }));
    expect(savedReportApi.revokeReportShare).toHaveBeenCalledWith('token', 3, 21);

    // RM-FR-51: archiving warns that open links stop.
    vi.mocked(savedReportApi.archiveSavedReport).mockResolvedValue({ ...final, archived: true });
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    const confirm = screen.getByRole('dialog', { name: 'Archive this report?' });
    expect(confirm).toHaveTextContent('Its 1 open share link(s) will stop working at once.');
    await userEvent.click(within(confirm).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(savedReportApi.archiveSavedReport).toHaveBeenCalledWith('token', 3));
    expect(await screen.findByText('Restore this report before you share it.')).toBeInTheDocument();
  });

  it('rmc18: a draft has no Share card; an unverified final report cannot be shared; downloads are listed (RM-FR-25)', async () => {
    vi.mocked(savedReportApi.listReportExports).mockResolvedValue([
      { id: 2, format: 'pdf', language: 'km', createdAt: '2026-11-18T09:30:00Z' },
      { id: 1, format: 'xlsx', language: 'en', createdAt: '2026-11-17T08:00:00Z' },
    ]);
    const { unmount } = renderPage(<SavedReportPage />, { route: '/vision-map/reports/3?tab=export', path: '/vision-map/reports/:id' });
    const history = await screen.findByRole('region', { name: 'Download history' });
    expect((await within(history).findAllByRole('listitem')).map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^PDF · ខ្មែរ · Nov 18, 2026/), expect.stringMatching(/^Excel · English · Nov 17, 2026/)]);
    expect(screen.queryByRole('region', { name: 'Share' })).not.toBeInTheDocument();
    unmount();

    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z', verified: false }));
    open();
    const card = await screen.findByRole('region', { name: 'Share' });
    expect(within(card).getByRole('button', { name: 'Create share link' })).toBeDisabled();
    expect(within(card).getByText('This report could not be verified, so it cannot be shared.')).toBeInTheDocument();
  });

  it('opens the new report made from this one (RM-FR-21)', async () => {
    vi.mocked(savedReportApi.copySavedReport).mockResolvedValue(saved({ id: 9 }));
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'New report from this' }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports/9'));
  });

  it('fr50_09: prepares in four steps, each saying done or to do, in any order (AC-50-04)', async () => {
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValue({ highlights: '- Completed 2 task(s)' });
    renderPage(<SavedReportPage />, { route: '/vision-map/reports/3?prepare=1', path: '/vision-map/reports/:id' });
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    expect(within(panel).getByText('1 of 4 steps done')).toBeInTheDocument();
    expect(within(panel).getByRole('listitem', { name: 'Step 1: What it covers, to do' })).toHaveTextContent('Publish a study · This month');
    // The risks note already counts as the user's words.
    expect(within(panel).getByRole('listitem', { name: 'Step 2: Your words, done' })).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'This is right' }));
    expect(within(panel).getByRole('listitem', { name: 'Step 1: What it covers, done' })).toBeInTheDocument();
    expect(within(panel).getByText('2 of 4 steps done')).toBeInTheDocument();
    // Sharing needs the figures fixed first.
    expect(within(panel).getByRole('button', { name: 'Share link' })).toBeDisabled();
    expect(within(panel).getByText('Finalise first to share a link or with your coach.')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Suggest a draft' }));
    expect(await screen.findByDisplayValue('- Completed 2 task(s)')).toBeInTheDocument();

    // R-03: the panel can be hidden, and comes back from the page actions.
    await userEvent.click(within(panel).getByRole('button', { name: 'Hide steps' }));
    expect(screen.queryByRole('complementary', { name: 'Prepare a report' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Prepare: 2 of 4 steps done' }));
    expect(screen.getByRole('complementary', { name: 'Prepare a report' })).toBeInTheDocument();
  });

  it('fr50_09: Send → PDF finalises first, then downloads, and the step is done (AC-50-05)', async () => {
    const final = saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z', verified: true, sections: ['COMMENTARY'] });
    vi.mocked(savedReportApi.finalizeSavedReport).mockResolvedValue(final);
    vi.mocked(savedReportApi.downloadSavedReport).mockResolvedValue({ blob: new Blob(['%PDF']), fileName: 'November_progress.pdf' });
    open();
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    await userEvent.click(within(panel).getByRole('button', { name: 'PDF' }));
    const dialog = screen.getByRole('dialog', { name: 'Finalise and fix the figures?' });
    expect(dialog).toHaveTextContent('Finalise first, then the file downloads. The figures will be fixed on Nov 17, 2026.');
    expect(savedReportApi.downloadSavedReport).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finalise and fix the figures' }));
    await waitFor(() => expect(savedReportApi.downloadSavedReport).toHaveBeenCalledWith('token', 3, 'pdf', 'en', { sections: ['COMMENTARY'] }));
    expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'November_progress.pdf');
    expect(await screen.findByText('Downloaded November_progress.pdf.')).toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Prepare a report' })).getByRole('listitem', { name: 'Step 4: Send, done' }))
      .toBeInTheDocument();
  });

  it('fr50_10: Preview as reader shows the reviewer\'s view and makes no link (AC-50-06)', async () => {
    vi.mocked(savedReportApi.previewSavedReport).mockResolvedValue({
      name: 'November progress', code: 'R-003', sharedBy: 'Dara', language: 'en', finalizedAt: null, expiresAt: null,
      sections: ['COMMENTARY', 'GOAL_HEALTH', 'CHANGES'], commentary: saved().commentary, rows: null,
      report: { ...summary, attention: [], owners: [], executiveSummary: ['1 goal(s) on track, 0 at risk, 0 off track, 0 done.'] },
    });
    open();
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Preview as reader' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview as reader' });
    const reader = await within(dialog).findByTestId('reader-preview');
    expect(within(reader).getByText('Dara shared this report with you')).toBeInTheDocument();
    expect(within(reader).getByTestId('executive-summary')).toHaveTextContent('1 goal(s) on track');
    expect(within(reader).queryByRole('region', { name: 'Needs attention' })).not.toBeInTheDocument();
    expect(savedReportApi.previewSavedReport).toHaveBeenCalledWith('token', 3, ['COMMENTARY', 'GOAL_HEALTH', 'CHANGES']);
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Details / Report rows' }));
    await waitFor(() => expect(savedReportApi.previewSavedReport).toHaveBeenLastCalledWith('token', 3,
      ['COMMENTARY', 'GOAL_HEALTH', 'DETAILS', 'CHANGES']));
    expect(savedReportApi.createReportShare).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close the preview' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(within(panel).getByRole('listitem', { name: 'Step 3: Check, done' })).toBeInTheDocument();
  });

  it('fr50_10: says why the preview could not load', async () => {
    vi.mocked(savedReportApi.previewSavedReport).mockRejectedValue(new Error('Report not found.'));
    open();
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Preview as reader' }));
    expect(await within(screen.getByRole('dialog')).findByText('Report not found.')).toBeInTheDocument();
  });

  it('shows why a report could not open, and maps saved settings back to the controls', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockRejectedValue(new Error('Report not found.'));
    open();
    expect(await screen.findByText('Report not found.')).toBeInTheDocument();
    expect(filterOf(saved({ dreamId: null, areaId: 2, periodKind: 'CUSTOM', periodFrom: '2026-11-01', periodTo: '2026-11-05',
      filters: { priorities: ['HIGH'], owner: 'Dara', healths: ['RED'], includeCompleted: false } })))
      .toEqual({ areaId: 2, period: 'CUSTOM', from: '2026-11-01', to: '2026-11-05', priorities: ['HIGH'], owner: 'Dara', healths: ['RED'],
        includeCompleted: false });
  });
});

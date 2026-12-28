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
import { SavedReportPage, commentaryGoals, filterOf } from './SavedReportPage';
import { ApiError } from '../api/apiClient';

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

function open(query = '') {
  return renderPage(<SavedReportPage />, { route: `/vision-map/reports/3${query}`, path: '/vision-map/reports/:id' });
}

/** V51 FR-51-05: the actions other than the main one are under ⋯. */
async function menuItem(name: string) {
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(screen.getByRole('menuitem', { name }));
}

/** V51 FR-51-11: one Suggest text menu. */
async function suggestFrom(commentary: HTMLElement, choice: string) {
  await userEvent.click(within(commentary).getByRole('button', { name: 'Suggest text' }));
  await userEvent.click(screen.getByRole('menuitem', { name: choice }));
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
    open('?tab=commentary');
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
    expect(await within(commentary).findByText(/^Saved \d\d:\d\d$/)).toBeInTheDocument();
  });

  it('fills only empty sections with suggestions, marked until edited (RM-FR-28)', async () => {
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValue({ highlights: '- Completed 2 tasks', risks: null, nextFocus: '- Call' });
    open('?tab=commentary');
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    expect(within(commentary).getByText('Suggestions fill empty sections only. You can edit every word.')).toBeInTheDocument();
    await suggestFrom(commentary, 'From your plan (no AI)');
    expect(await within(commentary).findByDisplayValue('- Completed 2 tasks')).toBeInTheDocument();
    expect(savedReportApi.draftReportCommentary).toHaveBeenCalledWith('token', 3, 'en', 'RULES');
    expect(within(commentary).getByDisplayValue('- Venue may cancel')).toBeInTheDocument();
    expect(within(commentary).getAllByText('Suggested')).toHaveLength(2);
    await userEvent.type(within(commentary).getByLabelText('Highlights'), '!');
    expect(within(commentary).getAllByText('Suggested')).toHaveLength(1);
  });

  it('offers Draft with AI only while AI can run, and fills empty sections from it (RM-FR-29)', async () => {
    open('?tab=commentary');
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await waitFor(() => expect(aiApi.getAiStatus).toHaveBeenCalled());
    await userEvent.click(within(commentary).getByRole('button', { name: 'Suggest text' }));
    expect(screen.getByRole('menuitem', { name: 'From your plan (no AI)' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'With AI (uses your AI allowance)' })).not.toBeInTheDocument();
  });

  it('asks the AI for a draft and shows why when it cannot (RM-FR-29)', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: true } as never);
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValueOnce({ highlights: '- Venue work started' })
      .mockRejectedValueOnce(new Error('You have used today\'s AI requests. They reset tomorrow.'));
    open('?tab=commentary');
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await waitFor(() => expect(aiApi.getAiStatus).toHaveBeenCalled());
    await suggestFrom(commentary, 'With AI (uses your AI allowance)');
    expect(await within(commentary).findByDisplayValue('- Venue work started')).toBeInTheDocument();
    expect(savedReportApi.draftReportCommentary).toHaveBeenCalledWith('token', 3, expect.any(String), 'AI');
    await suggestFrom(commentary, 'With AI (uses your AI allowance)');
    expect(await screen.findByText('You have used today\'s AI requests. They reset tomorrow.')).toBeInTheDocument();
  });

  it('finalises after confirmation, then shows the frozen report read-only (RM-FR-19, RM-FR-20)', async () => {
    vi.mocked(savedReportApi.finalizeSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z',
      periodFrom: '2026-11-01', periodTo: '2026-11-17', verified: true }));
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Finalise and fix the figures' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/The figures will be fixed on Nov 17/)).toBeInTheDocument();
    // FR-51-13: not previewed yet, so the check warns; Finalise anyway still freezes.
    expect(within(dialog).getByText('You have not previewed it as your reader will see it.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finalise anyway' }));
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
    // FR-51-18, AC-51-13: what happened, what stays off, and what to do next.
    const warning = await screen.findByText(/We could not confirm these figures are unchanged since Nov 17, 2026\. Sharing is off for this report\./);
    expect(within(warning.closest('[role="alert"]') as HTMLElement).getByRole('button', { name: 'New report from this' })).toBeInTheDocument();
    expect(screen.getByText('Nothing needed this period.')).toBeInTheDocument();
    expect(screen.getByText('On schedule')).toBeInTheDocument();
    // FR-51-06: rename in a dialog.
    expect(screen.queryByRole('textbox', { name: 'Report name' })).not.toBeInTheDocument();
    await menuItem('Rename');
    const dialog = screen.getByRole('dialog', { name: 'Rename report' });
    const name = within(dialog).getByRole('textbox', { name: 'Report name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Q4 review');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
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

    // FR-51-19: archive says the report stays in its series.
    await menuItem('Archive');
    const archive = screen.getByRole('dialog', { name: 'Archive this report?' });
    expect(archive).toHaveTextContent('It stays in its series, marked archived, and you can restore it at any time.');
    await userEvent.click(within(archive).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(savedReportApi.archiveSavedReport).toHaveBeenCalledWith('token', 3));
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(await screen.findByRole('menuitem', { name: 'Restore' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete report in progress' }));
    const remove = screen.getByRole('dialog', { name: 'Delete this report in progress?' });
    expect(remove).toHaveTextContent('Other reports in its series are not affected.');
    await userEvent.click(within(remove).getByRole('button', { name: 'Delete' }));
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

    // FR-51-07: a new scope asks first, since it drops the comparison.
    await userEvent.click(screen.getByRole('combobox', { name: 'Report on' }));
    await userEvent.click(screen.getByRole('option', { name: 'All dreams' }));
    const guard = screen.getByRole('dialog', { name: 'Change what this report covers?' });
    expect(guard).toHaveTextContent('This drops the comparison with September. Change anyway?');
    await userEvent.click(within(guard).getByRole('button', { name: 'Change anyway' }));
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

    // AC-51-10: no share card above the report; FR-51-14: Share or download opens Who can see this.
    await screen.findByText(/Final · figures fixed on/);
    expect(screen.queryByRole('region', { name: 'Share' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Share or download' }));
    const who = await screen.findByRole('region', { name: 'Who can see this' });
    expect(within(who).getByText('Only you.')).toBeInTheDocument();
    const card = await screen.findByRole('region', { name: 'Share' });
    expect(within(card).getByText('No share links yet.')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Create share link' }));
    const dialog = screen.getByRole('dialog', { name: 'Share this report?' });
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Link lasts' }), '90');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Details / Report rows' }));
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'The reviewer will see: Headline and period figures, Commentary, Goal health, Details / Report rows, What changed.');
    // FR-51-14, AC-51-08: the once-only rule is said before the link is made.
    expect(within(dialog).getByText('You can copy this link only once, now. If you lose it, stop it and make a new one.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create link' }));
    expect(savedReportApi.createReportShare).toHaveBeenCalledWith('token', 3, 90, ['COMMENTARY', 'GOAL_HEALTH', 'DETAILS', 'CHANGES']);
    const ready = await screen.findByRole('dialog', { name: 'Link ready' });
    expect(within(ready).getByRole('textbox', { name: 'Share link' })).toHaveValue(`${window.location.origin}/shared-report/tok123`);
    // V110 (FR-110-30): Esc does not close it before the link was copied.
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Link ready' })).toBeInTheDocument();
    // V110 (FR-110-31): a copy that fails says so and selects the link.
    Object.defineProperty(navigator, 'clipboard', { configurable: true,
      value: { writeText: vi.fn().mockRejectedValueOnce(new Error('Not allowed')).mockResolvedValue(undefined) } });
    await userEvent.click(within(ready).getByRole('button', { name: 'Copy link' }));
    expect(await within(ready).findByRole('alert')).toHaveTextContent('The link was not copied. Select it in the field and copy it yourself.');
    expect(within(ready).getByRole('textbox', { name: 'Share link' })).toHaveFocus();
    await userEvent.click(within(ready).getByRole('button', { name: 'Copy link' }));
    expect(await within(ready).findByText('Copied.')).toBeInTheDocument();
    expect(within(ready).queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(within(ready).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await within(card).findByText(/3 views · last viewed Nov 19/)).toBeInTheDocument();
    expect(within(who).getByText('Anyone with one of your 1 open link.')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Stop link made Nov 18, 2026' }));
    // V110 (FR-110-32): Stop asks first.
    const stop = screen.getByRole('dialog', { name: 'Stop this link?' });
    expect(stop).toHaveTextContent('Made Nov 18, 2026 · 3 views. People with this link lose access at once. It cannot be opened again.');
    expect(savedReportApi.revokeReportShare).not.toHaveBeenCalled();
    await userEvent.click(within(stop).getByRole('button', { name: 'Stop the link' }));
    await waitFor(() => expect(savedReportApi.revokeReportShare).toHaveBeenCalledWith('token', 3, 21));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // RM-FR-51: archiving warns that open links stop.
    vi.mocked(savedReportApi.archiveSavedReport).mockResolvedValue({ ...final, archived: true });
    await menuItem('Archive');
    const confirm = screen.getByRole('dialog', { name: 'Archive this report?' });
    expect(confirm).toHaveTextContent('Its 1 open share link will stop working at once.');
    await userEvent.click(within(confirm).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(savedReportApi.archiveSavedReport).toHaveBeenCalledWith('token', 3));
    expect(await screen.findByText('Restore this report before you share it.')).toBeInTheDocument();
  });

  it('rmc18: a draft has no Share card; an unverified final report cannot be shared; downloads are listed (RM-FR-25)', async () => {
    vi.mocked(savedReportApi.listReportExports).mockResolvedValue([
      { id: 2, format: 'pdf', language: 'km', createdAt: '2026-11-18T09:30:00Z' },
      { id: 1, format: 'xlsx', language: 'en', createdAt: '2026-11-17T08:00:00Z' },
    ]);
    vi.mocked(savedReportApi.finalizeSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z' }));
    const { unmount } = open('?tab=sharing');
    // FR-51-15, AC-51-09: a report in progress says to finalise first.
    const who = await screen.findByRole('region', { name: 'Who can see this' });
    expect(within(who).getByText(/Only you\. Share once the report is final/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Share' })).not.toBeInTheDocument();
    // FR-51-17: language names in the user's language, with the time.
    const history = await screen.findByRole('region', { name: 'Download history' });
    expect((await within(history).findAllByRole('listitem')).map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^PDF · Khmer · Nov 18(, 2026)? \d\d:\d\d$/), expect.stringMatching(/^Excel · English · Nov 17/)]);
    await userEvent.click(within(who).getByRole('button', { name: 'Finalise' }));
    expect(screen.getByRole('dialog', { name: 'Finalise and fix the figures?' })).toBeInTheDocument();
    unmount();

    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z', verified: false }));
    open('?tab=sharing');
    const card = await screen.findByRole('region', { name: 'Share' });
    expect(within(card).getByRole('button', { name: 'Create share link' })).toBeDisabled();
    expect(within(card).getByText('Sharing is off for this report because its figures could not be confirmed.')).toBeInTheDocument();
  });

  it('opens the new report made from this one (RM-FR-21)', async () => {
    vi.mocked(savedReportApi.copySavedReport).mockResolvedValue(saved({ id: 9 }));
    open();
    await menuItem('New report from this');
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports/9'));
  });

  it('fr50_09: prepares in four steps, each saying done or to do, in any order (AC-50-04)', async () => {
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValue({ highlights: '- Completed 2 tasks' });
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
    expect(within(panel).getByText('A share link and your coach need a final report. A file you can have now, marked DRAFT.')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Suggest a draft' }));
    // The Summary shows the words read-only (FR-51-08).
    expect(await screen.findByText('- Completed 2 tasks')).toBeInTheDocument();

    // R-03: the panel can be hidden; V51 FR-51-05: Continue preparing brings it back.
    await userEvent.click(within(panel).getByRole('button', { name: 'Hide steps' }));
    expect(screen.queryByRole('complementary', { name: 'Prepare a report' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue preparing' }));
    expect(screen.getByRole('complementary', { name: 'Prepare a report' })).toBeInTheDocument();
  });

  it('gives a draft copy from Share and download, and says what a link needs (V110 AC-110-25)', async () => {
    vi.mocked(savedReportApi.downloadSavedReport).mockResolvedValue({ blob: new Blob(['%PDF']), fileName: 'November_progress.pdf' });
    open();
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Download a draft copy' }));
    expect(await screen.findByRole('tab', { name: 'Share and download', selected: true })).toBeInTheDocument();
    const files = screen.getByRole('region', { name: 'Download a draft copy' });
    expect(within(files).getByText('These files show the live figures of a report in progress and are marked DRAFT.')).toBeInTheDocument();
    expect(screen.getByText('A share link and your coach need a final report.')).toBeInTheDocument();
    await userEvent.click(within(files).getByRole('button', { name: /PDF/ }));
    await waitFor(() => expect(savedReportApi.downloadSavedReport).toHaveBeenCalledWith('token', 3, 'pdf', 'en', expect.anything()));
    // A draft copy is not yet sending the report.
    expect(await screen.findByText('Downloaded November_progress.pdf.')).toBeInTheDocument();
    expect(within(panel).getByRole('listitem', { name: 'Step 4: Send, to do' })).toBeInTheDocument();
    // Nothing was finalised to get it.
    expect(savedReportApi.finalizeSavedReport).not.toHaveBeenCalled();
  });

  it('uses the chosen sections and language for every file, also after another tab, and says when they are not kept (V110 AC-110-24)', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ status: 'FINAL', finalizedAt: '2026-11-17T09:00:00Z',
      verified: true, sections: ['SUMMARY', 'DETAILS'] }));
    vi.mocked(savedReportApi.saveReportSections).mockRejectedValue(new Error('No connection'));
    vi.mocked(savedReportApi.downloadSavedReport).mockResolvedValue({ blob: new Blob(['%PDF']), fileName: 'November_progress.pdf' });
    open('?tab=share');
    const include = await screen.findByRole('region', { name: 'What the files include' });
    await userEvent.click(within(include).getByRole('checkbox', { name: 'Details / Report rows' }));
    await userEvent.selectOptions(within(include).getByRole('combobox', { name: 'File language' }), 'km');
    expect(await screen.findByText('Your choice of sections could not be saved. It counts until you leave this page.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Summary' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Share and download' }));
    await userEvent.click(within(await screen.findByRole('region', { name: 'Files' })).getByRole('button', { name: /PDF/ }));
    await waitFor(() => expect(savedReportApi.downloadSavedReport).toHaveBeenCalledWith('token', 3, 'pdf', 'km',
      expect.objectContaining({ sections: ['SUMMARY'] })));
  });

  it.each(['export', 'sharing', 'share'])('opens Share and download for ?tab=%s (V110 FR-110-27)', async (tab) => {
    open(`?tab=${tab}`);
    expect(await screen.findByRole('tab', { name: 'Share and download', selected: true })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Export' })).not.toBeInTheDocument();
  });

  it('fr50_10: Preview as reader shows the reviewer\'s view and makes no link (AC-50-06)', async () => {
    vi.mocked(savedReportApi.previewSavedReport).mockResolvedValue({
      name: 'November progress', code: 'R-003', sharedBy: 'Dara', language: 'en', finalizedAt: null, expiresAt: null,
      sections: ['COMMENTARY', 'GOAL_HEALTH', 'CHANGES'], commentary: saved().commentary, rows: null,
      report: { ...summary, attention: [], owners: [], executiveSummary: ['The goal is on track.'] },
    });
    open();
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Preview as reader' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview as reader' });
    const reader = await within(dialog).findByTestId('reader-preview');
    expect(within(reader).getByText('Dara shared this report with you')).toBeInTheDocument();
    expect(within(reader).getByTestId('executive-summary')).toHaveTextContent('The goal is on track');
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

  it('says a missing or foreign report was not found, with a way to the list (V102, FR-102-23)', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockRejectedValue(new ApiError('Report not found: 7', 404));
    open();
    expect(await screen.findByText('This record was not found. It may belong to someone else or have been deleted.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to Reports' })).toBeInTheDocument();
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

describe('SavedReportPage V51 (BRD 51.0.0)', () => {
  const goals = [
    { ...summary.goals[0], goalId: 5, goalTitle: 'Collect the data', health: 'GREEN' },
    { ...summary.goals[0], goalId: 6, goalTitle: 'Book the venue', health: 'AMBER' },
    { ...summary.goals[0], goalId: 8, goalTitle: 'Write the paper', health: 'GREEN' },
  ] as ManagementReport['goals'];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ report: { ...summary, goals } }));
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([]);
    vi.mocked(savedReportApi.listReportShares).mockResolvedValue([]);
    vi.mocked(savedReportApi.listReportExports).mockResolvedValue([]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false } as never);
    vi.mocked(savedReportApi.getCoachShare).mockResolvedValue({ available: false, shared: false, sections: [] });
    vi.mocked(savedReportApi.saveReportCommentary).mockImplementation(async (_token, _id, commentary) => saved({ commentary }));
  });
  afterEach(() => localStorage.clear());

  it('fr51_09_10: writes in one column with prompts, and offers goal notes only where needed (AC-51-04)', async () => {
    open('?tab=commentary');
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    expect(within(commentary).getByText('What went well this period? Name what was finished or moved forward.')).toBeInTheDocument();
    const notes = within(commentary).getByRole('region', { name: 'Goal notes (optional)' });
    // Only the at-risk goal shows at first.
    expect(within(notes).getByLabelText('Book the venue · At risk')).toBeInTheDocument();
    expect(within(notes).queryByLabelText(/Collect the data/)).not.toBeInTheDocument();
    await userEvent.selectOptions(within(notes).getByRole('combobox', { name: 'Add a note for another goal' }), '8');
    await userEvent.click(within(notes).getByRole('button', { name: 'Add note' }));
    expect(within(notes).getByLabelText('Write the paper')).toBeInTheDocument();
    // FR-51-09: a count shows near the 2,000-character limit.
    const highlights = within(commentary).getByLabelText('Highlights');
    await userEvent.click(highlights);
    await userEvent.paste('x'.repeat(1700));
    expect(within(commentary).getByText('1,700 of 2,000 characters')).toBeInTheDocument();
  });

  it('fr51_11: replaces a written section with a suggestion from the plan (AC-51-05)', async () => {
    vi.mocked(savedReportApi.draftReportCommentary).mockResolvedValue({ risks: '- 1 goal at risk' });
    open('?tab=commentary');
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await userEvent.click(within(commentary).getByRole('button', { name: 'Replace Risks and issues with a suggestion' }));
    expect(await within(commentary).findByDisplayValue('- 1 goal at risk')).toBeInTheDocument();
    expect(savedReportApi.draftReportCommentary).toHaveBeenCalledWith('token', 3, 'en', 'RULES', true);
    expect(within(commentary).getByText('Suggested')).toBeInTheDocument();
  });

  it('fr51_12: a failed save says Not saved with Try again, and leaving asks first (AC-51-06)', async () => {
    vi.mocked(savedReportApi.saveReportCommentary).mockRejectedValueOnce(new Error('Network down'))
      .mockImplementation(async (_token, _id, commentary) => saved({ commentary }));
    open('?tab=commentary');
    const commentary = await screen.findByRole('region', { name: 'Commentary' });
    await userEvent.type(within(commentary).getByLabelText('Highlights'), 'Done');
    await userEvent.tab();
    expect(await within(commentary).findByText('Not saved.')).toBeInTheDocument();
    // Unsaved words: closing the tab asks first.
    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
    // And so does a link inside the app.
    await userEvent.click(screen.getAllByRole('link')[0]);
    const question = screen.getByRole('dialog', { name: 'Your latest words are not saved yet.' });
    expect(currentLocation()).toBe('/vision-map/reports/3?tab=commentary');
    await userEvent.click(within(question).getByRole('button', { name: 'Stay on this page' }));
    await waitFor(() => expect(question).not.toBeInTheDocument());
    await userEvent.click(within(commentary).getByRole('button', { name: 'Try again' }));
    expect(await within(commentary).findByText(/^Saved \d\d:\d\d$/)).toBeInTheDocument();
    const after = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });

  it('fr51_13: the finalise check warns about empty words and a missing comparison, with links (AC-51-07)', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ seriesId: 1,
      commentary: { nothingNeeded: false, goalNotes: {} }, report: { ...summary, comparison: null } }));
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([
      saved({ id: 1, seriesId: 1, name: 'October', status: 'FINAL', finalizedAt: '2026-10-31T09:00:00Z' })]);
    open();
    await waitFor(() => expect(savedReportApi.listSavedReports).toHaveBeenCalled());
    const panel = await screen.findByRole('complementary', { name: 'Prepare a report' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Finalise and fix the figures' }));
    const dialog = screen.getByRole('dialog', { name: 'Finalise and fix the figures?' });
    expect(within(dialog).getByText('Your commentary is empty.')).toBeInTheDocument();
    expect(within(dialog).getByText('Not compared with your last final report, so What changed stays empty.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Choose a comparison' })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Write it' }));
    expect(await screen.findByRole('tab', { name: 'Commentary', selected: true })).toBeInTheDocument();
  });

  it('r01: moves a report to another series on the same scope, or to a series of its own', async () => {
    vi.mocked(savedReportApi.getSavedReport).mockResolvedValue(saved({ seriesId: 3 }));
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([
      saved({ id: 1, seriesId: 1, name: 'October', status: 'FINAL', createdAt: '2026-10-31T09:00:00Z' }),
      saved({ id: 2, seriesId: 1, name: 'September', status: 'FINAL', createdAt: '2026-09-30T09:00:00Z' }),
      saved({ id: 4, seriesId: 4, name: 'Everything', scopeKind: 'ALL', dreamId: null }),
    ]);
    vi.mocked(savedReportApi.moveReportToSeries).mockResolvedValue(saved({ seriesId: 1 }));
    open();
    await waitFor(() => expect(savedReportApi.listSavedReports).toHaveBeenCalled());
    await menuItem('Move to series');
    const dialog = screen.getByRole('dialog', { name: 'Move to series' });
    const choice = within(dialog).getByRole('combobox', { name: 'Series' });
    expect(within(choice).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Choose a series', 'October and 1 other', 'A new series of its own']);
    await userEvent.selectOptions(choice, '1');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Move' }));
    await waitFor(() => expect(savedReportApi.moveReportToSeries).toHaveBeenCalledWith('token', 3, 1));
    expect(await screen.findByText('Moved to another series.')).toBeInTheDocument();
  });

  it('fr51_10: names why a goal is offered a note (Q-51-6)', () => {
    const report = {
      ...summary,
      goals: [
        { ...summary.goals[0], goalId: 1, goalTitle: 'A', health: 'RED' },
        { ...summary.goals[0], goalId: 2, goalTitle: 'B', health: 'GREEN' },
        { ...summary.goals[0], goalId: 3, goalTitle: 'C', health: 'GREEN' },
        { ...summary.goals[0], goalId: 4, goalTitle: 'D', health: 'GREEN' },
        { ...summary.goals[0], goalId: 5, goalTitle: 'E', health: 'GREEN' },
        { ...summary.goals[0], goalId: 6, goalTitle: 'F', health: 'GREEN' },
      ],
      comparison: {
        reportId: 1, code: 'R-001', name: 'Oct', asOf: '2026-10-31', totalChanges: 1,
        headline: { overallProgress: 0, totalTasks: 0, completedTasks: 0, overdueTasks: 0, blockedTasks: 0, openBlockers: 0, dueSoonTasks: 0 },
        goals: [{ goalId: 2, isNew: true }, { goalId: 3, isNew: false, healthBefore: 'RED' }, { goalId: 4, isNew: false, targetBefore: '2026-12-01' }],
        removed: [],
        changes: [{ kind: 'NEW_BLOCKER', itemType: 'GOAL', itemId: 5, title: 'E', renamed: false }],
      },
    } as ManagementReport;
    expect(commentaryGoals(report).map((goal) => goal.why)).toEqual([
      'Off track', 'New since the last report', 'Changed since the last report', 'Target date changed', 'New blocker', '']);
    expect(commentaryGoals(null)).toEqual([]);
  });
});

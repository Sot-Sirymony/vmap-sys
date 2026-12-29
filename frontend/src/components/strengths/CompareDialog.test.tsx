import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import { compareWithSituation, getCurrentSituation } from '../../api/situationApi';
import { createSelfAssessmentItem, setDreamAboutWork, updateSelfAssessmentItem } from '../../api/strengthsApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import type { CurrentSituation } from '../../types/situation';
import type { StrengthsProfile } from '../../types/vision';
import { blankEntry, blankField } from '../situation/situationParts';
import { CompareDialog } from './CompareDialog';

vi.mock('../../api/situationApi');
vi.mock('../../api/strengthsApi');
vi.mock('../../api/aiApi');

const situation: CurrentSituation = {
  started: true, roleTitle: 'Clerk', organisation: 'Market', roleSince: null, duties: 'Stock reports', background: 'Family matters', tools: 'Laptop',
  limits: null, hoursPerWeek: 5, entries: [{ ...blankEntry('SKILL'), id: 1, title: 'Excel' }], noAiParts: ['BACKGROUND'], privateParts: [],
  fields: [{ ...blankField(), id: 1, name: 'Licence', type: 'YES_NO', value: 'YES' }, { ...blankField(), id: 2, name: 'Savings', type: 'MONEY', value: '200', currency: 'USD', noAi: true }],
  checkedAt: null, checkDue: false,
};
const profile: StrengthsProfile = {
  dreamId: 2, dreamTitle: 'Data analyst', whatIBring: [], whatILack: [], recordedOnly: [], complete: false, uncoveredGaps: 0, missingExamples: 0,
  learnInUse: 0, learnLimit: 2, retakeSuggested: false, changes: [], aboutWork: null,
};
const onChanged = vi.fn(async () => undefined);
const onClose = vi.fn();
const show = (aboutWork: boolean | null) => renderPage(
  <CompareDialog token="token" profile={{ ...profile, aboutWork }} onChanged={onChanged} onClose={onClose} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentSituation).mockResolvedValue(situation);
  vi.mocked(getAiStatus).mockResolvedValue({ available: true, reason: 'OK', consentGiven: true, consentAt: null, dailyLimit: 20, messagesLeftToday: 5, pagesOff: [] } as never);
  vi.mocked(createSelfAssessmentItem).mockResolvedValue({} as never);
  vi.mocked(setDreamAboutWork).mockResolvedValue(undefined);
});

describe('V134: compare a dream with my situation (FR-134-16 to 20)', () => {
  it('asks once if the dream is about work, then shows only what may be sent', async () => {
    show(null);
    expect(await screen.findByText(/Family matters/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Compare with AI' })).not.toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('group', { name: 'Is this dream about work or study?' })).getByRole('button', { name: 'Yes' }));
    expect(setDreamAboutWork).toHaveBeenCalledWith('token', 2, true);
    expect(await screen.findByRole('button', { name: 'Compare with AI' })).toBeInTheDocument();
    const mine = within(screen.getByRole('region', { name: 'My situation' }));
    expect(mine.getByText(/Clerk, Market · Stock reports/)).toBeInTheDocument();
    expect(mine.getByText(/5 hours a week · Laptop/)).toBeInTheDocument();
    expect(mine.queryByText(/Family matters|Savings/)).not.toBeInTheDocument();
    expect(mine.getByText(/Don't send to AI is left out/)).toBeInTheDocument();
  });

  it('lists what the dream asks for with its evidence; each line is accepted, changed or rejected', async () => {
    vi.mocked(compareWithSituation).mockResolvedValue({ lines: [
      { asks: 'Spreadsheets', level: 'HAVE', evidence: 'Excel', reason: 'You wrote it.' },
      { asks: 'Reporting', level: 'PARTLY', evidence: 'Stock reports', reason: null },
      { asks: 'SQL', level: 'NOT_SHOWN', evidence: null, reason: null },
    ] });
    show(true);
    fireEvent.change(await screen.findByLabelText(/^Job or course description/), { target: { value: ' Needs SQL ' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Compare with AI' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Compare with AI' }));
    expect(compareWithSituation).toHaveBeenCalledWith('token', 2, 'Needs SQL', 'en');

    const sheets = within(await screen.findByRole('group', { name: 'Spreadsheets' }));
    expect(sheets.getByText('You wrote: “Excel”')).toBeInTheDocument();
    await userEvent.click(sheets.getByRole('button', { name: 'Accept as a strength' }));
    expect(createSelfAssessmentItem).toHaveBeenCalledWith('token',
      { dreamId: 2, kind: 'STRENGTH', description: 'Spreadsheets', evidence: 'Excel', source: 'CURRENT_SITUATION', level: 'HAVE' });
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Spreadsheets' })).not.toBeInTheDocument());
    expect(onChanged).toHaveBeenCalled();

    const reporting = within(screen.getByRole('group', { name: 'Reporting' }));
    await userEvent.click(reporting.getByRole('button', { name: 'Edit' }));
    fireEvent.change(reporting.getByLabelText(/^What do you lack/), { target: { value: 'Reports for managers' } });
    await userEvent.click(reporting.getByRole('button', { name: 'Add' }));
    expect(createSelfAssessmentItem).toHaveBeenLastCalledWith('token',
      expect.objectContaining({ kind: 'WEAKNESS', description: 'Reports for managers', source: 'CURRENT_SITUATION', level: 'PARTLY' }));

    const sql = within(await screen.findByRole('group', { name: 'SQL' }));
    expect(sql.getByText('Not shown in what you wrote.')).toBeInTheDocument();
    await userEvent.click(sql.getByRole('button', { name: 'Reject' }));
    expect(screen.queryByRole('group', { name: 'SQL' })).not.toBeInTheDocument();
    expect(createSelfAssessmentItem).toHaveBeenCalledTimes(2);
  });

  it('works without AI for another kind of dream, with the present form', async () => {
    show(false);
    const text = await screen.findByLabelText(/^What do you bring/);
    // The form sets its first values just after it is drawn; on a slow machine that can be after this change.
    await waitFor(() => {
      fireEvent.change(text, { target: { value: 'Patience' } });
      expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled();
    });
    expect(screen.queryByRole('button', { name: 'Compare with AI' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(createSelfAssessmentItem).toHaveBeenCalledWith('token', expect.objectContaining({ dreamId: 2, description: 'Patience', source: 'MANUAL' }));
    expect(await screen.findByText('Added: Patience')).toBeInTheDocument();
    expect(screen.getByLabelText(/^What do you bring/)).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'This dream is about work or study' }));
    expect(await screen.findByRole('button', { name: 'Compare with AI' })).toBeInTheDocument();
  });

  it('keeps the window and the job text when AI fails, and says when nothing is new', async () => {
    vi.mocked(compareWithSituation).mockRejectedValueOnce(new Error('AI is busy.')).mockResolvedValue({ lines: [] });
    show(true);
    fireEvent.change(await screen.findByLabelText(/^Job or course description/), { target: { value: 'Needs SQL' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Compare with AI' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Compare with AI' }));
    await expectErrorInDialog('AI is busy.');
    expect(screen.getByLabelText(/^Job or course description/)).toHaveValue('Needs SQL');
    await userEvent.click(screen.getByRole('button', { name: 'Compare with AI' }));
    expect(await screen.findByText(/AI found nothing new/)).toBeInTheDocument();
  });

  it('points to My situation when it is empty, and loads it again after a failure', async () => {
    vi.mocked(getCurrentSituation).mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue({ ...situation, started: false, roleTitle: null, organisation: null, duties: null, background: null, tools: null, hoursPerWeek: null, entries: [], fields: [], noAiParts: [] });
    show(true);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Nothing is written there yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fill in My situation first' })).toHaveAttribute('href', '/my-situation');
  });

  it('closes a gap that what I wrote shows now, with my own words for it (FR-134-33)', async () => {
    const gap = { id: 9, dreamId: 2, kind: 'WEAKNESS', description: 'SQL for reports', relevance: 'LOW', source: 'MANUAL', outsideView: 'You learn fast', outsideBy: 'Sok', outsideAgrees: true } as never;
    const line = { asks: 'sql for reports', level: 'HAVE' as const, evidence: 'SQL course', reason: null, gapId: 9 };
    vi.mocked(compareWithSituation).mockResolvedValue({ lines: [line, { ...line, asks: 'Statistics', gapId: 10 }] });
    vi.mocked(updateSelfAssessmentItem).mockResolvedValue({} as never);
    renderPage(<CompareDialog token="token" profile={{ ...profile, aboutWork: true, recordedOnly: [gap] }} onChanged={onChanged} onClose={onClose} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Compare with AI' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Compare with AI' }));
    await userEvent.click(within(await screen.findByRole('group', { name: 'Statistics' })).getByRole('button', { name: 'No, still a gap' }));
    expect(updateSelfAssessmentItem).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole('group', { name: 'sql for reports' })).getByRole('button', { name: 'Yes, it is a strength now' }));
    expect(updateSelfAssessmentItem).toHaveBeenCalledWith('token', 9, { dreamId: 2, kind: 'STRENGTH', description: 'SQL for reports', evidence: 'SQL course',
      relevance: 'LOW', source: 'CURRENT_SITUATION', level: 'HAVE', outsideBy: 'Sok', outsideView: 'You learn fast', outsideAgrees: true });
    expect(await screen.findByText('Closed: sql for reports')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    // True: the page keeps a snapshot of what was compared.
    expect(onClose).toHaveBeenCalledWith(true);
  });
});

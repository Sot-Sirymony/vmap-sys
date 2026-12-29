import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as chainAssessmentApi from '../api/chainAssessmentApi';
import * as clientErrorApi from '../api/clientErrorApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as helperApi from '../api/helperApi';
import * as partnerApi from '../api/partnerApi';
import * as strengthsApi from '../api/strengthsApi';
import * as workStyleProfileApi from '../api/workStyleProfileApi';
import { aDream, aGoal } from '../test/builders';
import { getAiStatus } from '../api/aiApi';
import { getCurrentSituation } from '../api/situationApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { currentLocation, renderPage } from '../test/render';
import type { SelfAssessmentItem, StrengthsProfile } from '../types/vision';
import { StrengthsPage, cutAtWord } from './StrengthsPage';

vi.mock('../api/chainAssessmentApi');
vi.mock('../api/clientErrorApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/growthApi');
vi.mock('../api/helperApi');
vi.mock('../api/partnerApi');
vi.mock('../api/strengthsApi');
vi.mock('../api/situationApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/aiApi');
vi.mock('../api/workStyleProfileApi');

function anItem(overrides: Partial<SelfAssessmentItem> = {}): SelfAssessmentItem {
  return {
    id: 1, dreamId: 2, kind: 'STRENGTH', description: 'Builds trust fast', evidence: 'Kept 9 of 10 clients',
    relevance: 'HIGH', source: 'MANUAL', outsideMismatch: false, archived: false,
    createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', ...overrides,
  };
}

function aProfile(overrides: Partial<StrengthsProfile> = {}): StrengthsProfile {
  return {
    dreamId: 2, dreamTitle: 'Start a business', whatIBring: [], whatILack: [], recordedOnly: [], complete: false,
    uncoveredGaps: 0, missingExamples: 0, learnInUse: 0, learnLimit: 2, lastSavedOn: null, comparedWith: null, retakeSuggested: false,
    changes: [], ...overrides,
  };
}

const gap = anItem({ id: 7, kind: 'WEAKNESS', description: 'Bookkeeping', evidence: 'Missed a filing' });

describe('StrengthsPage (V8.1 Strengths and Gaps, simplified by V79)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientErrorApi.listClientErrors).mockResolvedValue([]);
    vi.mocked(clientErrorApi.recordClientError).mockResolvedValue(true);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, title: 'Run a marathon' }),
      aDream({ id: 2, title: 'Start a business', letterRank: 'A' }),
    ]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 30, dreamId: 2, title: 'Find clients' })]);
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([
      { id: 1, goalId: 30, gapType: 'SKILL', description: 'Cold calling', sourceNeeded: true },
      { id: 2, goalId: 30, gapType: 'SKILL', description: 'Closed one', sourceNeeded: false, closedAt: '2026-11-01' },
      { id: 3, goalId: 99, gapType: 'SKILL', description: 'Another dream', sourceNeeded: true },
    ]);
    vi.mocked(helperApi.listHelpers).mockResolvedValue({ content: [] } as never);
    vi.mocked(partnerApi.listPartners).mockResolvedValue({ content: [] } as never);
    vi.mocked(workStyleProfileApi.getWorkStyleProfile).mockResolvedValue({
      dominant: 'DRIVER', secondary: null, paceFastScore: 8, paceDeliberateScore: 0, focusTaskScore: 8, focusPeopleScore: 0,
    });
    vi.mocked(chainAssessmentApi.getChainAssessments).mockResolvedValue({
      assessments: [{ id: 1, takenOn: '2026-11-01', settlingScore: 4, fearScore: 2, criticismScore: 4, visionScore: 4,
        knowledgeScore: 4, resourcesScore: 4, averageScore: 3.67 }],
      retakeSuggested: false,
    });
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile());
    vi.mocked(strengthsApi.listSelfAssessmentItems).mockResolvedValue([]);
    vi.mocked(strengthsApi.listGapHelperMatches).mockResolvedValue([]);
    vi.mocked(listSteps).mockResolvedValue([]);
    vi.mocked(listTasks).mockResolvedValue([]);
    vi.mocked(getAiStatus).mockResolvedValue({ available: false, reason: 'OFF' } as never);
    vi.mocked(getCurrentSituation).mockResolvedValue({ started: false, entries: [], fields: [], noAiParts: [], privateParts: [] } as never);
    vi.mocked(strengthsApi.createSelfAssessmentItem).mockResolvedValue(anItem());
  });

  it('adds an item in one line, clears the box and keeps focus (FR-79-05, FR-79-06)', async () => {
    renderPage(<StrengthsPage />);
    expect(await screen.findByRole('status', { name: 'Profile summary' })).toHaveTextContent('0 strengths · 0 gaps');
    expect(strengthsApi.getStrengthsProfile).toHaveBeenCalledWith('token', 2);
    expect(screen.getByText('Added items matter a lot. Add an example or change it with Edit.')).toBeInTheDocument();

    const add = screen.getByRole('button', { name: 'Add' });
    expect(add).toBeDisabled();
    const box = screen.getByRole('textbox', { name: 'What do you bring?' });
    await userEvent.type(box, 'Builds trust fast{Enter}');
    await waitFor(() => expect(strengthsApi.createSelfAssessmentItem).toHaveBeenCalledWith('token',
      { dreamId: 2, kind: 'STRENGTH', description: 'Builds trust fast' }));
    await waitFor(() => expect(box).toHaveValue(''));
    expect(box).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Gap' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'What do you lack?' }), 'Bookkeeping');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(strengthsApi.createSelfAssessmentItem).toHaveBeenLastCalledWith('token',
      { dreamId: 2, kind: 'WEAKNESS', description: 'Bookkeeping' }));
  });

  it('keeps the text when adding fails, and shows why', async () => {
    vi.mocked(strengthsApi.createSelfAssessmentItem).mockRejectedValue(new Error('Too many items'));
    renderPage(<StrengthsPage />);
    const box = await screen.findByRole('textbox', { name: 'What do you bring?' });
    await userEvent.type(box, 'Builds trust fast{Enter}');
    expect(await screen.findByText('Too many items')).toBeInTheDocument();
    expect(box).toHaveValue('Builds trust fast');
  });

  it('sums up what is left in words, and says Complete when nothing is (FR-79-10)', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValueOnce(aProfile({
      whatIBring: [anItem(), anItem({ id: 2, description: 'Sales', evidence: null })],
      whatILack: [gap], recordedOnly: [anItem({ id: 3, kind: 'WEAKNESS', relevance: 'LOW', description: 'Patience' })],
      uncoveredGaps: 1, missingExamples: 1,
    }));
    const first = renderPage(<StrengthsPage />);
    expect(await screen.findByRole('status', { name: 'Profile summary' }))
      .toHaveTextContent('2 strengths · 2 gaps · 1 gap needs a plan · 1 needs an example');
    first.unmount();

    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValueOnce(aProfile({
      whatIBring: [anItem()], whatILack: [gap, anItem({ id: 8, kind: 'WEAKNESS', description: 'Taxes' })],
      uncoveredGaps: 2, missingExamples: 3,
    }));
    const second = renderPage(<StrengthsPage />);
    expect(await screen.findByRole('status', { name: 'Profile summary' }))
      .toHaveTextContent('1 strength · 2 gaps · 2 gaps need a plan · 3 need an example');
    second.unmount();

    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValueOnce(aProfile({ whatIBring: [anItem()], complete: true }));
    renderPage(<StrengthsPage />);
    expect(await screen.findByRole('status', { name: 'Profile summary' }))
      .toHaveTextContent('Complete. Every gap that matters a lot has a plan, and every important item has an example.');
  });

  it('says No example yet and opens the edit dialog to add one (FR-79-07, FR-79-08)', async () => {
    const quick = anItem({ id: 5, description: 'Sales', evidence: null });
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatIBring: [quick], missingExamples: 1 }));
    vi.mocked(strengthsApi.updateSelfAssessmentItem).mockResolvedValue(anItem({ id: 5, description: 'Sales' }));
    renderPage(<StrengthsPage />);

    expect(await screen.findByText('No example yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add an example for Sales' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Edit this item')).toBeInTheDocument();
    await userEvent.type(dialog.getByRole('textbox', { name: /One real example/ }), 'Top seller in 2025');
    await userEvent.click(dialog.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(strengthsApi.updateSelfAssessmentItem).toHaveBeenCalledWith('token', 5,
      expect.objectContaining({ description: 'Sales', evidence: 'Top seller in 2025', relevance: 'HIGH' })));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('edits an item, keeps the dialog open on a refusal, and closes on Cancel', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatIBring: [anItem()] }));
    vi.mocked(strengthsApi.updateSelfAssessmentItem).mockRejectedValue(new Error('Description is too long'));
    renderPage(<StrengthsPage />);

    expect(await screen.findByText('Example: Kept 9 of 10 clients')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Builds trust fast' }));
    const dialog = within(await screen.findByRole('dialog'));
    const description = dialog.getByRole('textbox', { name: /What do you bring/ });
    await userEvent.clear(description);
    await userEvent.type(description, 'Builds trust quickly');
    await userEvent.click(dialog.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(strengthsApi.updateSelfAssessmentItem).toHaveBeenCalledWith('token', 1,
      expect.objectContaining({ description: 'Builds trust quickly', evidence: 'Kept 9 of 10 clients' })));
    expect(await screen.findByText('Description is too long')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('adds a Work Style suggestion in one click, and sends a low check score to inner blockers (FR-79-09, V36 D-36-2)', async () => {
    renderPage(<StrengthsPage />);
    const suggestions = within(await screen.findByRole('region', { name: 'Suggestions' }));
    const adds = suggestions.getAllByRole('button', { name: /^Add (?!as an inner blocker)/ });
    expect(adds).toHaveLength(2);
    expect(suggestions.getByText('Your check suggests something that holds you back inside. Add it as an inner blocker.')).toBeInTheDocument();

    await userEvent.click(adds[1]);
    await waitFor(() => expect(strengthsApi.createSelfAssessmentItem).toHaveBeenCalledWith('token',
      expect.objectContaining({ dreamId: 2, kind: 'WEAKNESS', source: 'WORK_STYLE' })));
    expect(await screen.findByText('Added. Add an example when you can.')).toBeInTheDocument();

    await userEvent.click(suggestions.getByRole('button', { name: 'Add as an inner blocker' }));
    expect(currentLocation()).toBe('/assessment');
  });

  it('shows the gap rule under What I lack (FR-79-13, V36 D-36-7)', async () => {
    renderPage(<StrengthsPage />);
    const lack = within(await screen.findByRole('region', { name: 'What I lack' }));
    expect(lack.getByText('A gap is something someone or something can cover. An inner blocker is something you change by practising.'))
      .toBeInTheDocument();
    expect(lack.getByRole('link', { name: 'Open My inner blockers' })).toHaveAttribute('href', '/assessment#my-inner-blockers');
    expect(lack.getByText('Learning it yourself: 0 of 2')).toBeInTheDocument();
  });

  it('moves a weakness from the check to inner blockers, with the practice left to write (V36 D-36-3 to D-36-6)', async () => {
    const fromCheck = anItem({ id: 9, kind: 'WEAKNESS', source: 'SIX_CHAIN', description: 'I give up when progress is slow.',
      evidence: 'Stopped two courses halfway' });
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [gap, fromCheck], uncoveredGaps: 2 }));
    vi.mocked(strengthsApi.moveToInnerBlocker).mockResolvedValue({ id: 50 } as never);
    renderPage(<StrengthsPage />);

    const move = await screen.findByRole('button', { name: 'Move I give up when progress is slow. to inner blockers' });
    expect(screen.getAllByRole('button', { name: /to inner blockers$/ })).toHaveLength(1);
    await userEvent.click(move);
    const form = within(screen.getByRole('region', { name: 'Move to inner blockers' }));
    expect(form.getByRole('textbox', { name: /Possible blocker/ })).toHaveValue('I give up when progress is slow.');
    expect(form.getByRole('textbox', { name: /How it shows up/ })).toHaveValue('Stopped two courses halfway');
    expect(form.getByRole('textbox', { name: /Short practice/ })).toHaveValue('');
    expect(form.getByRole('combobox', { name: 'Linked barrier' })).toHaveTextContent('Giving up too soon');

    await userEvent.type(form.getByRole('textbox', { name: /Short practice/ }), 'Never miss twice');
    await userEvent.click(form.getByRole('button', { name: 'Move it' }));
    await waitFor(() => expect(strengthsApi.moveToInnerBlocker).toHaveBeenCalledWith('token', 9, {
      blocker: 'I give up when progress is slow.', showsUp: 'Stopped two courses halfway', practice: 'Never miss twice',
      chainKey: 'persistenceScore', dreamId: 2,
    }));
    expect(await screen.findByText('Moved to My inner blockers. The old item is archived here.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'View it' }));
    expect(currentLocation()).toBe('/assessment');
  });

  it('cancels a move', async () => {
    const fromCheck = anItem({ id: 9, kind: 'WEAKNESS', source: 'SIX_CHAIN', description: 'I give up when progress is slow.', evidence: null });
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [fromCheck], uncoveredGaps: 1 }));
    renderPage(<StrengthsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Move I give up when progress is slow. to inner blockers' }));
    const form = within(screen.getByRole('region', { name: 'Move to inner blockers' }));
    expect(form.getByRole('textbox', { name: /How it shows up/ })).toHaveValue('');
    await userEvent.click(form.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('region', { name: 'Move to inner blockers' })).not.toBeInTheDocument();
  });

  it('shows strengths before gaps and covers a gap (FR-79-11, FR-79-15)', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatIBring: [anItem()], whatILack: [gap], uncoveredGaps: 1 }));
    vi.mocked(strengthsApi.setGapCover).mockResolvedValue({ ...gap, coverMethod: 'ACCEPT' });
    renderPage(<StrengthsPage />);

    const bring = await screen.findByRole('region', { name: 'What I bring' });
    const lack = screen.getByRole('region', { name: 'What I lack' });
    expect(bring.compareDocumentPosition(lack) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(lack).getByText('Needs a plan')).toBeInTheDocument();

    await userEvent.click(within(lack).getByRole('button', { name: 'Cover Bookkeeping' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('radio', { name: /Accept it/ }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Why does it not matter enough/ }), 'My accountant does it');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(strengthsApi.setGapCover).toHaveBeenCalledWith('token', 7, { method: 'ACCEPT', note: 'My accountant does it' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('keeps the cover dialog open with the reason when the server refuses, and closes on Cancel', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [gap], uncoveredGaps: 1, learnInUse: 2 }));
    vi.mocked(strengthsApi.setGapCover).mockRejectedValue(new Error('Partner name is too long'));
    renderPage(<StrengthsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Cover Bookkeeping' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('radio', { name: /Learn it myself/ })).toBeDisabled();
    await userEvent.type(dialog.getByRole('textbox', { name: /Who can help/ }), 'A bookkeeper');
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));
    expect(await dialog.findByText('Partner name is too long')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks whether to keep the partner a gap created when the gap is archived', async () => {
    const covered = { ...gap, coverMethod: 'PARTNER' as const, linkedPartnerId: 40 };
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [covered] }));
    vi.mocked(strengthsApi.archiveSelfAssessmentItem).mockResolvedValue({ linkedItemRemoved: false, note: null });
    renderPage(<StrengthsPage />);

    expect(await screen.findByText('Covered: Ask someone to help')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive Bookkeeping' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Do you also want to archive the partner it added?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep it' }));
    await waitFor(() => expect(strengthsApi.archiveSelfAssessmentItem).toHaveBeenCalledWith('token', 7, false));
  });

  it('can back out of the removal question', async () => {
    const covered = { ...gap, coverMethod: 'LEARN' as const };
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [covered] }));
    renderPage(<StrengthsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Archive Bookkeeping' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(strengthsApi.archiveSelfAssessmentItem).not.toHaveBeenCalled();
  });

  it('changes how a gap is covered, removing what it added and showing why something was kept', async () => {
    const covered = { ...gap, coverMethod: 'RESOURCE' as const, coverNote: 'A grant', linkedModuleNumber: 6 };
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [covered] }));
    vi.mocked(strengthsApi.removeGapCover).mockResolvedValue({
      linkedItemRemoved: false,
      note: 'The exercise row was kept because it is the only one in that module. Edit it on the module page.',
    });
    renderPage(<StrengthsPage />);

    expect(await screen.findByText('Covered: Get a resource: A grant')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Change how Bookkeeping is covered'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Do you also want to remove the resource row it added?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove it too' }));
    await waitFor(() => expect(strengthsApi.removeGapCover).toHaveBeenCalledWith('token', 7, true));
    expect(await screen.findByText(/The exercise row was kept/)).toBeInTheDocument();
  });

  it('folds the recorded-only items with their count, and archives one with nothing linked straight away', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ recordedOnly: [anItem({ relevance: 'LOW' })] }));
    vi.mocked(strengthsApi.archiveSelfAssessmentItem).mockRejectedValue(new Error('Strength or gap not found: 1'));
    renderPage(<StrengthsPage />);

    const fold = await screen.findByRole('button', { name: /Recorded only \(1\)/ });
    expect(screen.queryByText('Builds trust fast')).not.toBeInTheDocument();
    await userEvent.click(fold);
    expect(screen.getByText('Matters little')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive Builds trust fast' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(strengthsApi.archiveSelfAssessmentItem).toHaveBeenCalledWith('token', 1, false);
    expect(await screen.findByText('This entry could not be archived. Strength or gap not found: 1')).toBeInTheDocument();
  });

  it('folds the gaps by goal below, counting only this dream\'s open ones (D-79-3)', async () => {
    renderPage(<StrengthsPage />);
    const fold = await screen.findByRole('button', { name: /Gaps by goal \(1\)/ });
    expect(fold).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(fold);
    expect(fold).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens the gaps by goal for an old By goal link, and counts none when they cannot load', async () => {
    vi.mocked(growthApi.listGoalGaps).mockRejectedValue(new Error('Network down'));
    renderPage(<StrengthsPage />, { route: '/strengths?view=goals' });
    const fold = await screen.findByRole('button', { name: /Gaps by goal \(0\)/ });
    expect(fold).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows what changed since the last snapshot', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({
      whatILack: [gap], lastSavedOn: '2026-11-09', comparedWith: '2026-08-01',
      changes: [
        { type: 'ADDED', kind: 'WEAKNESS', description: 'Patience', relevanceAfter: 'LOW' },
        { type: 'REMOVED', kind: 'STRENGTH', description: 'Cooking' },
        { type: 'ADDED', kind: 'STRENGTH', description: 'Reading', relevanceAfter: 'HIGH' },
        { type: 'REMOVED', kind: 'WEAKNESS', description: 'Reading' },
        { type: 'CHANGED', kind: 'WEAKNESS', description: 'Bookkeeping', relevanceBefore: 'HIGH', relevanceAfter: 'HIGH', coverBefore: null, coverAfter: 'ACCEPT' },
        { type: 'CHANGED', kind: 'WEAKNESS', description: 'Taxes', relevanceBefore: 'HIGH', relevanceAfter: 'LOW', coverBefore: 'ACCEPT', coverAfter: null },
      ],
    }));
    renderPage(<StrengthsPage />);
    expect(await screen.findByText('What changed since your snapshot of 2026-08-01')).toBeInTheDocument();
    // V134 (FR-134-33): what is new, closed and still open, each under its own name.
    expect(screen.getByRole('list', { name: 'New gaps' })).toHaveTextContent('Patience');
    expect(screen.getByRole('list', { name: 'New strengths' })).toHaveTextContent('Reading');
    expect(screen.getByRole('list', { name: 'Gaps that are closed, or not listed any more' })).toHaveTextContent('Reading');
    expect(screen.getByRole('list', { name: 'Gaps still open' })).toHaveTextContent(gap.description);
    expect(screen.getByText('No longer listed: Cooking')).toBeInTheDocument();
    expect(screen.getByText('Changed: Bookkeeping (Not covered → Accept it)')).toBeInTheDocument();
    expect(screen.getByText('Changed: Taxes (Matters a lot → Matters little, Accept it → Not covered)')).toBeInTheDocument();
  });

  it('says when nothing changed', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [gap], comparedWith: '2026-08-01' }));
    renderPage(<StrengthsPage />);
    expect(await screen.findByText('Nothing has changed.')).toBeInTheDocument();
  });

  it('saves a snapshot from a secondary button, flags a differing outside view and suggests a new snapshot (FR-79-19)', async () => {
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({
      whatIBring: [anItem({ outsideBy: 'My manager', outsideView: 'You rush', outsideMismatch: true }),
        anItem({ id: 2, description: 'Sales', outsideView: 'Strong closer' })],
      complete: true, retakeSuggested: true, lastSavedOn: '2026-08-01',
    }));
    vi.mocked(strengthsApi.saveStrengthsProfile).mockResolvedValue(aProfile());
    renderPage(<StrengthsPage />);

    expect(await screen.findByText(/Your last snapshot is 12 weeks old or more/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Compare again' })).toBeInTheDocument();
    expect(screen.getByText('My manager said: You rush')).toBeInTheDocument();
    expect(screen.getByText('Someone said: Strong closer')).toBeInTheDocument();
    expect(screen.getByText('Outside view differs')).toBeInTheDocument();
    expect(screen.getByText('Last snapshot 2026-08-01')).toBeInTheDocument();
    expect(screen.getByText(/Your items are saved as you add them/)).toBeInTheDocument();
    const snapshot = screen.getByRole('button', { name: 'Save a snapshot to compare later' });
    expect(snapshot).not.toHaveClass('MuiButton-contained');
    await userEvent.click(snapshot);
    await waitFor(() => expect(strengthsApi.saveStrengthsProfile).toHaveBeenCalledWith('token', 2));
  });

  it('lists archived items when asked and restores one', async () => {
    vi.mocked(strengthsApi.listSelfAssessmentItems).mockResolvedValue([anItem({ id: 9, description: 'Old habit', archived: true })]);
    vi.mocked(strengthsApi.restoreSelfAssessmentItem).mockResolvedValue(undefined);
    renderPage(<StrengthsPage />);

    await screen.findByRole('status', { name: 'Profile summary' });
    await userEvent.click(screen.getByRole('checkbox', { name: /archived/i }));
    await userEvent.click(await screen.findByRole('button', { name: 'Restore Old habit' }));
    await waitFor(() => expect(strengthsApi.restoreSelfAssessmentItem).toHaveBeenCalledWith('token', 9));
  });

  it('switches to another dream, and hides the picker when there is only one (FR-79-12)', async () => {
    const first = renderPage(<StrengthsPage />);
    await screen.findByRole('status', { name: 'Profile summary' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Dream' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Run a marathon' }));
    await waitFor(() => expect(strengthsApi.getStrengthsProfile).toHaveBeenCalledWith('token', 1));
    first.unmount();

    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, title: 'Start a business' })]);
    renderPage(<StrengthsPage />);
    await screen.findByRole('status', { name: 'Profile summary' });
    expect(screen.queryByRole('combobox', { name: 'Dream' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the plan checklist' }));
    expect(currentLocation()).toBe('/plan?dreamId=2');
  });

  it('starts from a dream when there is none, and says when the profile cannot load', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValueOnce([]);
    const first = renderPage(<StrengthsPage />);
    expect(await screen.findByText('Strengths and gaps are judged against a dream.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create your first dream' }));
    // V99 (FR-99-16): in the guide.
    expect(currentLocation()).toBe('/plan/new');
    first.unmount();

    vi.mocked(strengthsApi.getStrengthsProfile).mockRejectedValue(new Error('Network down'));
    renderPage(<StrengthsPage />);
    expect(await screen.findByText('Network down')).toBeInTheDocument();
  });
});

describe('cutAtWord', () => {
  it('cuts long text at a word boundary', () => {
    expect(cutAtWord('short', 10)).toBe('short');
    expect(cutAtWord('one two three four', 12)).toBe('one two');
    expect(cutAtWord('abcdefghijklmnop', 5)).toBe('abcde');
  });

  it('keeps at most three gaps on top, each with what it still needs (V134 FR-134-21 to 24)', async () => {
    const waiting = anItem({ ...gap, topGap: true, needs: ['ACTION', 'HELPER'] });
    const planned = anItem({ ...gap, id: 8, description: 'English', topGap: true, needs: [], coverMethod: 'PARTNER', coverNote: 'Sok', coverExisting: true,
      nextAction: { stepId: 5, title: 'Take a course', dueOn: '2027-02-01' } });
    const other = anItem({ ...gap, id: 9, description: 'SQL' });
    vi.mocked(strengthsApi.getStrengthsProfile).mockResolvedValue(aProfile({ whatILack: [waiting, planned, other] }));
    vi.mocked(strengthsApi.setTopGap).mockResolvedValue(other);
    vi.mocked(strengthsApi.listGapHelperMatches).mockResolvedValue([{ partnerId: 4, name: 'Sok', kind: 'PERSON', matchedOn: ['sql'] }]);
    vi.mocked(strengthsApi.removeGapCover).mockResolvedValue({ linkedItemRemoved: false });
    renderPage(<StrengthsPage />);
    const top = within(await screen.findByRole('region', { name: 'My top 3 gaps' }));
    expect(top.getByText('No next action yet.')).toBeInTheDocument();
    expect(top.getByText('Nobody and nothing helps with this yet.')).toBeInTheDocument();
    expect(top.getByRole('link', { name: 'Take a course' })).toHaveAttribute('href', '/steps/5');
    expect(top.getByRole('link', { name: 'Make it an obstacle on this step' })).toHaveAttribute('href', '/obstacles?create=obstacle&stepId=5&title=English');

    await userEvent.click(screen.getByRole('button', { name: 'Put SQL in my top 3' }));
    expect(strengthsApi.setTopGap).toHaveBeenCalledWith('token', 9, true);
    await userEvent.click(top.getByRole('button', { name: 'Take out: English' }));
    expect(strengthsApi.setTopGap).toHaveBeenLastCalledWith('token', 8, false);

    // Somebody who was there before is never offered for removal.
    await userEvent.click(screen.getByLabelText('Change how English is covered'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(strengthsApi.removeGapCover).toHaveBeenCalledWith('token', 8, false));

    await userEvent.click(top.getByRole('button', { name: 'Find help for Bookkeeping' }));
    expect(await screen.findByRole('radio', { name: /Sok/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(top.getByRole('button', { name: /^(Choose the next|Change the) action: Bookkeeping$/ }));
    expect(screen.getByRole('dialog', { name: 'What will you do next?' })).toBeInTheDocument();
  });

  it('opens the comparison from a link on the dream (V134 FR-134-16)', async () => {
    renderPage(<StrengthsPage />, { route: '/strengths?dreamId=2&compare=1' });
    expect(await screen.findByRole('dialog', { name: 'Compare with my situation' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Close/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Compare with my situation' })).toBeInTheDocument();
  });
});

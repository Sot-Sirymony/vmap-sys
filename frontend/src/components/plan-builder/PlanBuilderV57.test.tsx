import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getChainAssessments, saveChainAssessment } from '../../api/chainAssessmentApi';
import { archiveHabit } from '../../api/habitApi';
import { archiveInnerBlocker, createInnerBlocker, listInnerBlockers, makeInnerBlockerHabit } from '../../api/innerBlockerApi';
import type { ChainAssessment, InnerBlocker, PlanDraftContent } from '../../types/vision';
import { CHAINS } from '../../utils/chains';
import { InnerStage } from './InnerStage';
import { STAGES, currentStage } from './draftModel';
import { KIND_TITLES, chainsToWatch, fastPath, isStale, shortDreamTitle } from './innerStep';

vi.mock('../../api/chainAssessmentApi', () => ({ getChainAssessments: vi.fn(), saveChainAssessment: vi.fn() }));
vi.mock('../../api/habitApi', () => ({ archiveHabit: vi.fn() }));
vi.mock('../../api/innerBlockerApi', () => ({
  listInnerBlockers: vi.fn(), createInnerBlocker: vi.fn(), updateInnerBlocker: vi.fn(), archiveInnerBlocker: vi.fn(), makeInnerBlockerHabit: vi.fn(),
}));

const TODAY = new Date('2027-01-20T00:00:00');
const DREAM = 'Run a 10 km race';

const take = (patch: Partial<ChainAssessment> = {}): ChainAssessment => ({
  id: 1, takenOn: '2027-01-10', settlingScore: 4, fearScore: 4, criticismScore: 4, visionScore: 4, prioritiesScore: 4,
  persistenceScore: 4, averageScore: 4, ...patch,
});

const blocker = (patch: Partial<InnerBlocker> = {}): InnerBlocker => ({
  id: 1, blocker: 'Stopping when progress is slow', showsUp: '', practice: 'Do the smallest next action anyway.',
  chainKey: 'persistenceScore', dreamId: 9, dreamTitle: DREAM, habitId: null, habitName: null, habitArchived: false, habitStreak: null,
  status: 'ACTIVE', resolvedAt: null, archived: false, lastAnswers: [], practiceNotHelping: false,
  createdAt: '2027-01-12T00:00:00Z', updatedAt: '2027-01-12T00:00:00Z', ...patch,
});

function renderStage(initial: PlanDraftContent = { goals: [] }, onContinue = vi.fn()) {
  function Harness() {
    const [content] = useState(initial);
    return (
      <MemoryRouter>
        <InnerStage content={content} token="t" dreamId={9} dreamTitle={DREAM} today={TODAY} onContinue={onContinue} />
      </MemoryRouter>
    );
  }
  render(<Harness />);
  return onContinue;
}

describe('Build my plan, V57 step 2 Inner blockers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [], retakeSuggested: false });
    vi.mocked(listInnerBlockers).mockResolvedValue([]);
  });

  it('is its own step 2 of seven, and old drafts saved at INNER open there (D-57-1, FR-57-01, AC-57-01)', () => {
    expect(STAGES.map((stage) => stage.id)).toEqual(['DREAM', 'INNER', 'GOALS', 'STEPS', 'TASKS', 'WHEN', 'REVIEW']);
    expect(STAGES[1].label).toBe('Inner blockers');
    expect(currentStage('INNER')).toBe('INNER');
    expect(currentStage('CLARIFY')).toBe('DREAM');
  });

  it('says it is private before any question, and names the six statements in place (FR-57-03, FR-57-04, AC-57-02)', async () => {
    renderStage();
    expect(screen.getByTestId('inner-privacy')).toHaveTextContent('Never sent to AI.');
    expect(await screen.findByText(CHAINS[0].question)).toBeInTheDocument();
    for (const chain of CHAINS) {
      expect(screen.getByText(chain.question)).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'See my result' })).toBeDisabled();
  });

  it('saves the check to the same record as the Assessment page and explains each chain by the user\'s own score (FR-57-04 to FR-57-07, AC-57-03)', async () => {
    vi.mocked(saveChainAssessment).mockResolvedValue(take({ takenOn: '2027-01-20', fearScore: 2, persistenceScore: 1 }));
    renderStage();
    await screen.findByText(CHAINS[0].question);
    const scores: Record<string, string> = { settlingScore: '4', fearScore: '2', criticismScore: '4', prioritiesScore: '4', persistenceScore: '1', visionScore: '4' };
    for (const chain of CHAINS) {
      const group = screen.getByRole('radiogroup', { name: chain.question });
      await userEvent.click(within(group).getByRole('radio', { name: scores[chain.key] }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'See my result' }));
    await waitFor(() => expect(saveChainAssessment).toHaveBeenCalledWith('t', expect.objectContaining({
      takenOn: '2027-01-20', fearScore: 2, persistenceScore: 1, settlingScore: 4,
    })));

    const slow = await screen.findByTestId('inner-chain-persistenceScore');
    expect(within(slow).getByRole('heading', { name: 'Stopping when progress is slow' })).toBeInTheDocument();
    expect(within(slow).getByText(`You rated '${CHAINS[4].question}' 1 of 5.`)).toBeInTheDocument();
    expect(within(slow).getByText(/Run a 10 km race/)).toBeInTheDocument();
    // Lowest first, at most two.
    const cards = screen.getAllByTestId(/^inner-chain-/).map((card) => card.dataset.testid);
    expect(cards).toEqual(['inner-chain-persistenceScore', 'inner-chain-fearScore']);
  });

  it('keeps the ratings and offers Try again when the save fails (FR-57-15)', async () => {
    vi.mocked(saveChainAssessment).mockRejectedValueOnce(new Error('Network error'));
    vi.mocked(saveChainAssessment).mockResolvedValueOnce(take({ takenOn: '2027-01-20' }));
    renderStage();
    await screen.findByText(CHAINS[0].question);
    for (const chain of CHAINS) {
      await userEvent.click(within(screen.getByRole('radiogroup', { name: chain.question })).getByRole('radio', { name: '4' }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'See my result' }));
    expect(await screen.findByText('Network error')).toBeInTheDocument();
    expect(within(screen.getByRole('radiogroup', { name: CHAINS[0].question })).getByRole('radio', { name: '4' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Nothing stands out right now. Good.')).toBeInTheDocument();
  });

  it('says so when nothing stands out, with Continue (FR-57-06, AC-57-04)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take()], retakeSuggested: false });
    const onContinue = renderStage();
    expect(await screen.findByText('Nothing stands out right now. Good.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalled();
  });

  it('This is me saves a blocker for this dream with Undo; Not really sets the chain aside (FR-57-08, AC-57-05)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take({ fearScore: 2, persistenceScore: 1 })], retakeSuggested: false });
    vi.mocked(createInnerBlocker).mockResolvedValue(blocker({ id: 7 }));
    vi.mocked(archiveInnerBlocker).mockResolvedValue(undefined as never);
    renderStage();

    const fear = await screen.findByTestId('inner-chain-fearScore');
    await userEvent.click(within(fear).getByRole('button', { name: 'Not really' }));
    expect(screen.getByText(`${KIND_TITLES.fearScore}: OK, not this one.`)).toBeInTheDocument();

    const slow = screen.getByTestId('inner-chain-persistenceScore');
    await userEvent.click(within(slow).getByRole('button', { name: 'This is me' }));
    await waitFor(() => expect(createInnerBlocker).toHaveBeenCalledWith('t', expect.objectContaining({
      blocker: KIND_TITLES.persistenceScore, chainKey: 'persistenceScore', dreamId: 9,
      practice: expect.stringContaining(DREAM),
    })));
    expect(await within(slow).findByText('Saved as your blocker.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'For this dream (1)' })).toBeInTheDocument();
    await userEvent.click(within(slow).getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(archiveInnerBlocker).toHaveBeenCalledWith('t', 7, true));
    expect(await screen.findByRole('heading', { name: 'For this dream (0)' })).toBeInTheDocument();
  });

  it('shows the 10-active limit in place when This is me is refused (FR-57-08, AC-57-06)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take({ persistenceScore: 1 })], retakeSuggested: false });
    vi.mocked(createInnerBlocker).mockRejectedValue(new Error('You can have up to 10 active inner blockers.'));
    renderStage();
    const slow = await screen.findByTestId('inner-chain-persistenceScore');
    await userEvent.click(within(slow).getByRole('button', { name: 'This is me' }));
    expect(await within(slow).findByText('You can have up to 10 active inner blockers.')).toBeInTheDocument();
  });

  it('makes a blocker a daily habit in one tap, with Undo, and shows a refusal in place (FR-57-10, AC-57-07)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take({ takenOn: '2026-01-01' })], retakeSuggested: false });
    vi.mocked(listInnerBlockers).mockResolvedValue([blocker()]);
    vi.mocked(makeInnerBlockerHabit).mockResolvedValueOnce(blocker({ habitId: 40, habitName: 'Do the smallest next action' }));
    vi.mocked(archiveHabit).mockResolvedValue(undefined as never);
    renderStage();

    const own = await screen.findByTestId('inner-own-blocker');
    await userEvent.click(within(own).getByRole('button', { name: 'Make it a daily habit' }));
    await waitFor(() => expect(makeInnerBlockerHabit).toHaveBeenCalledWith('t', 1, '2027-01-20', expect.any(String)));
    expect(await within(own).findByText("Added to Today's habits.")).toBeInTheDocument();
    await userEvent.click(within(own).getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(archiveHabit).toHaveBeenCalledWith('t', 40));

    vi.mocked(makeInnerBlockerHabit).mockRejectedValueOnce(new Error('You can have up to 10 habits.'));
    await userEvent.click(await within(own).findByRole('button', { name: 'Make it a daily habit' }));
    expect(await within(own).findByText('You can have up to 10 habits.')).toBeInTheDocument();
  });

  it('adds my own blocker in a short form, saved for this dream (FR-57-09, AC-57-08)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take()], retakeSuggested: false });
    vi.mocked(createInnerBlocker).mockResolvedValue(blocker({ id: 3, blocker: 'Late nights', chainKey: null }));
    renderStage();
    await userEvent.click(await screen.findByRole('button', { name: 'Add my own' }));
    expect(screen.queryByText('How it shows up')).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /What holds you back\?/ }), 'Late nights');
    await userEvent.type(screen.getByRole('textbox', { name: /One small practice/ }), 'Phone away at 10 pm');
    await userEvent.click(screen.getByRole('button', { name: 'Save blocker' }));
    await waitFor(() => expect(createInnerBlocker).toHaveBeenCalledWith('t', expect.objectContaining({ blocker: 'Late nights', dreamId: 9 })));
    expect(await screen.findByText('Late nights')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Manage all inner blockers' })).toHaveAttribute('href', '/assessment#my-inner-blockers');
  });

  it('offers an old check again, and links to the Assessment page with the way back (FR-57-04, FR-57-12)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take({ takenOn: '2026-09-01' })], retakeSuggested: false });
    renderStage();
    expect(await screen.findByText(/^Your last check was on .*, more than three months ago\.$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Take it again' }));
    expect(screen.getByRole('button', { name: 'See my result' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'More about the six barriers' })).toHaveAttribute('href', '/assessment?from=build&dreamId=9');
  });

  it('lets a returning user pass in one tap, or look again (FR-57-14, Q-57-6, AC-57-10)', async () => {
    vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [take({ persistenceScore: 2 })], retakeSuggested: false });
    vi.mocked(listInnerBlockers).mockResolvedValue([blocker()]);
    const onContinue = renderStage();
    const fast = await screen.findByTestId('inner-fast-path');
    expect(within(fast).getByText(/^You looked at this on .*\. Nothing changed\?$/)).toBeInTheDocument();
    expect(within(fast).getByText('Stopping when progress is slow')).toBeInTheDocument();
    await userEvent.click(within(fast).getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalled();
    await userEvent.click(within(fast).getByRole('button', { name: 'Look again' }));
    expect(screen.queryByTestId('inner-fast-path')).not.toBeInTheDocument();
    expect(screen.getByTestId('inner-chain-persistenceScore')).toBeInTheDocument();
  });

  it('shows a load failure with Try again (FR-57-15)', async () => {
    vi.mocked(getChainAssessments).mockRejectedValueOnce(new Error('Network error'));
    renderStage();
    expect(await screen.findByText('Network error')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'See my result' })).toBeInTheDocument();
  });

  it('decides the fast path by rule (Q-57-6)', () => {
    const recent = take({ persistenceScore: 2, takenOn: '2027-01-10' });
    // No blocker and no Continue yet: no fast path.
    expect(fastPath({ goals: [] }, recent, [], 9, TODAY)).toBeNull();
    // A stale check never passes.
    expect(fastPath({ goals: [] }, take({ takenOn: '2026-01-01' }), [blocker()], 9, TODAY)).toBeNull();
    // A blocker for this dream covering the low chain passes.
    expect(fastPath({ goals: [] }, recent, [blocker()], 9, TODAY)).toEqual({ lookedOn: '2027-01-12' });
    // A low chain from a check taken after the last look, with no blocker, sends the user back in.
    expect(fastPath({ goals: [], innerLookedOn: '2027-01-05' }, take({ fearScore: 1, takenOn: '2027-01-10' }), [], 9, TODAY)).toBeNull();
    // The same chain, already seen at the last look, does not.
    expect(fastPath({ goals: [], innerLookedOn: '2027-01-15' }, take({ fearScore: 1, takenOn: '2027-01-10' }), [], 9, TODAY))
      .toEqual({ lookedOn: '2027-01-15' });
  });

  it('cuts long dream titles at a word and treats 90 days as fresh (risk R-05, FR-57-04)', () => {
    expect(shortDreamTitle('Short')).toBe('Short');
    const long = 'Become a strong AI-assisted public health researcher who publishes every single year';
    expect(shortDreamTitle(long).endsWith('…')).toBe(true);
    expect(shortDreamTitle(long).length).toBeLessThanOrEqual(61);
    expect(isStale(take({ takenOn: '2026-10-22' }), TODAY)).toBe(false);
    expect(isStale(take({ takenOn: '2026-10-21' }), TODAY)).toBe(true);
    expect(chainsToWatch(take({ fearScore: 3, visionScore: 3, settlingScore: 3 }))).toHaveLength(2);
  });
});

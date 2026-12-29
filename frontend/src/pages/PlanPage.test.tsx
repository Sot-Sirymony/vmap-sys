import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as accountApi from '../api/accountApi';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as planApi from '../api/planApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { PlanItemRef, PlanStatus, PlanStatusStage } from '../types/vision';
import { saveBlob } from '../utils/saveBlob';
import { localDateIso } from '../utils/localDate';
import { dreamThatNeedsWork, planPdfName, rowDetail } from '../components/plan-checklist/checklistText';
import { PlanPage } from './PlanPage';

// V134: no money and no early warnings, unless a test is about them.
vi.mock('../api/moneyApi', async () => {
  const { aCost, aMoney } = await import('../test/money');
  return { getDreamMoney: vi.fn(async () => aMoney()), getStepCost: vi.fn(async () => aCost()), listEarlyWarnings: vi.fn(async () => []) };
});
vi.mock('../api/accountApi');
vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/dreamApi');
vi.mock('../api/planApi');
vi.mock('../utils/saveBlob');

const dreams = [aDream({ id: 1, title: 'Become a researcher' }), aDream({ id: 2, title: 'Run a marathon' })];

type Options = {
  done?: string[];
  nothing?: string[];
  missingGoals?: PlanItemRef[];
  undated?: PlanItemRef[];
  undatedCount?: number;
  reached?: PlanItemRef[];
};

const CORE = ['STATEMENT', 'GOALS', 'STEPS', 'DATES'];

/** A V54 status: every row with its group, state, numbers and missing items. */
function status(dreamId: number, { done = [], nothing = [], missingGoals = [], undated = [], undatedCount, reached = [] }: Options = {}): PlanStatus {
  const keys = ['STATEMENT', 'STRENGTHS', 'INNER', 'GOALS', 'STEPS', 'DATES', 'RESOURCES', 'PEOPLE'];
  const stages: PlanStatusStage[] = keys.map((key) => {
    const isNothing = nothing.includes(key);
    const isDone = done.includes(key) || isNothing;
    return {
      key, label: key, detail: 'English from the server', done: isDone,
      group: CORE.includes(key) ? 'CORE' : 'EXTRA',
      state: isNothing ? 'NOTHING_NEEDED' : isDone ? 'DONE' : 'TODO',
      numbers: { goals: 2, steps: 5, goalsWithoutSteps: missingGoals.length, undatedSteps: undatedCount ?? undated.length, innerBlockers: 0, uncoveredGaps: 0, started: 0 },
      missing: key === 'STEPS' ? missingGoals : key === 'DATES' ? undated : [],
      nothingNeededOn: isNothing ? '2026-12-01' : null,
      nothingNeededNote: isNothing ? 'Savings cover it' : null,
    };
  });
  const coreDone = stages.filter((stage) => stage.group === 'CORE' && stage.done).length;
  return {
    dreamId, stages, planReady: coreDone === 4, coreDone, coreTotal: 4,
    extrasDone: stages.filter((stage) => stage.group === 'EXTRA' && stage.done).length, extrasTotal: 4, reachedGoals: reached,
  };
}

describe('PlanPage (Plan checklist, V54)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([aiPlanApi, dreamApi, planApi]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(aiApi.listAiConversations).mockResolvedValue([] as never);
    vi.mocked(dreamApi.listDreams).mockResolvedValue(dreams);
    vi.mocked(planApi.getPlanStatus).mockImplementation(async (_token, dreamId) => status(dreamId, { done: ['STATEMENT', 'GOALS'], missingGoals: [{ id: 7, code: 'G-007', title: 'Publish a paper', goalId: 7 }] }));
    vi.mocked(planApi.listMilestones).mockResolvedValue([]);
    vi.mocked(planApi.createMilestone).mockResolvedValue({ id: 5, dreamId: 1, title: 'First paper read', achievedOn: '2026-11-05' });
    vi.mocked(planApi.archiveMilestone).mockResolvedValue(undefined);
    vi.mocked(planApi.restoreMilestone).mockResolvedValue({ id: 5, dreamId: 1, title: 'First paper read', achievedOn: '2026-11-05' });
  });

  it('shows the summary, the two groups and Do this next on the first open core row (AC-54-01, FR-54-03 to 05)', async () => {
    renderPage(<PlanPage />);
    expect(await screen.findByText('Core plan 2 of 4')).toBeInTheDocument();
    expect(screen.getByText('Make it stronger 0 of 4')).toBeInTheDocument();
    const core = screen.getByRole('region', { name: 'Core plan · 2/4' });
    expect(within(core).getAllByRole('listitem').map((item) => item.textContent?.split('·')[0].trim()))
      .toEqual(['Dream statement', 'Goals', 'Steps', 'Dates']);
    expect(within(core).getByText('1 goal still without steps.')).toBeInTheDocument();
    expect(screen.getByText('These make your plan stronger. They never hold back a ready plan.')).toBeInTheDocument();
    // FR-54-05: one main button; every other row has its own action; done rows show See them.
    expect(screen.getAllByRole('button', { name: /^Do this next/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'See them · Goals' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fix dates · Dates' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Link a partner · People' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Do this next: Add steps' }));
    expect(currentLocation()).toBe('/dreams/1/build?stage=STEPS&goalId=7');
  });

  it('names what is missing, opens it in the drawer, and fixes it in Build my plan (AC-54-02, AC-54-03, FR-54-07)', async () => {
    vi.mocked(planApi.getPlanStatus).mockResolvedValue(status(1, {
      done: ['STATEMENT', 'GOALS', 'STEPS'],
      undated: [{ id: 21, code: 'S-021', title: 'Search PubMed', goalId: 3 }, { id: 22, code: 'S-022', title: 'Read five papers', goalId: 3 }],
      undatedCount: 12,
    }));
    renderPage(<PlanPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Show what is missing' }));
    expect(screen.getByRole('button', { name: 'Hide what is missing' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('and 10 more')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'S-021 · Search PubMed' }));
    expect(currentLocation()).toContain('open=21');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Fix in Build my plan' }));
    expect(currentLocation()).toBe('/dreams/1/build?stage=WHEN&goalId=3');
  });

  it('opens what is there from a done row (AC-54-04)', async () => {
    renderPage(<PlanPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'See them · Goals' }));
    expect(currentLocation()).toBe('/dreams/1?fold=goalsOnly');
  });

  it('keeps the older page one click away (V35 D-35-4)', async () => {
    renderPage(<PlanPage />);
    expect(await screen.findByRole('link', { name: 'or open the Steps page' })).toHaveAttribute('href', '/steps');
    expect(screen.getByRole('link', { name: 'or open the Assessment page' })).toHaveAttribute('href', '/assessment');
    await userEvent.click(screen.getByRole('button', { name: 'Take the 2-minute check · Inner blockers' }));
    expect(currentLocation()).toBe('/dreams/1/build?stage=INNER');
  });

  it('opens on the dream that needs work, and the switcher shows each dream\'s core (AC-54-05, AC-54-06)', async () => {
    vi.mocked(planApi.listPlanSummaries).mockResolvedValue([
      { dreamId: 1, title: 'Become a researcher', coreDone: 4, coreTotal: 4, planReady: true, updatedAt: '2026-12-10T00:00:00Z' },
      { dreamId: 2, title: 'Run a marathon', coreDone: 1, coreTotal: 4, planReady: false, updatedAt: '2026-12-01T00:00:00Z' },
    ]);
    renderPage(<PlanPage />);
    await waitFor(() => expect(planApi.getPlanStatus).toHaveBeenCalledWith('token', 2));
    await waitFor(() => expect(currentLocation()).toBe('/?dreamId=2'));
    await userEvent.click(screen.getByRole('combobox', { name: 'Dream' }));
    expect(await screen.findByRole('option', { name: 'Become a researcher · Core plan ready' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: 'Run a marathon · Core 1 of 4' }));
  });

  it('shows skeleton rows while another dream loads, never a blank card (AC-54-07)', async () => {
    let finish: (value: PlanStatus) => void = () => undefined;
    renderPage(<PlanPage />, { route: '/?dreamId=1' });
    await screen.findByText('Core plan 2 of 4');
    vi.mocked(planApi.getPlanStatus).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Dream' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Run a marathon' }));
    expect(await screen.findByLabelText('Loading this plan')).toBeInTheDocument();
    finish(status(2, { done: ['STATEMENT'] }));
    expect(await screen.findByText('Core plan 1 of 4')).toBeInTheDocument();
  });

  it('marks People as nothing needed for now with a note, and Change takes it back (AC-54-08, FR-54-09)', async () => {
    vi.mocked(planApi.chooseNothingNeeded).mockResolvedValue(status(1, { done: ['STATEMENT', 'GOALS'], nothing: ['PEOPLE'] }));
    vi.mocked(planApi.clearNothingNeeded).mockResolvedValue(undefined);
    renderPage(<PlanPage />);
    const people = (await screen.findByText('People')).closest('li') as HTMLElement;
    await userEvent.click(within(people).getByRole('button', { name: 'Nothing needed for now' }));
    const dialog = await screen.findByRole('dialog', { name: 'No extra people needed for now?' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Note (optional)' }), 'Savings cover it');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Nothing needed for now' }));
    expect(planApi.chooseNothingNeeded).toHaveBeenCalledWith('token', 1, 'PEOPLE', 'Savings cover it');
    const row = (await screen.findByText(/Nothing needed for now · /)).closest('li') as HTMLElement;
    expect(within(row).getByText('Savings cover it')).toBeInTheDocument();
    expect(screen.getByText('Make it stronger 1 of 4')).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'Change People' }));
    expect(planApi.clearNothingNeeded).toHaveBeenCalledWith('token', 1, 'PEOPLE');
  });

  it('celebrates a ready core plan once, then shows a calm line (AC-54-12, FR-54-13)', async () => {
    vi.mocked(planApi.getPlanStatus).mockResolvedValue(status(1, { done: CORE }));
    const first = renderPage(<PlanPage />, { route: '/?dreamId=1' });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your core plan is ready.');
    expect(screen.queryByRole('button', { name: /^Do this next/ })).not.toBeInTheDocument();
    // V71 (FR-71-08): with no open task, Go to Today stays (after the task lookup).
    await userEvent.click(await within(alert).findByRole('button', { name: 'Go to Today' }));
    expect(currentLocation()).toBe('/today');
    first.unmount();

    renderPage(<PlanPage />, { route: '/?dreamId=1' });
    expect(await screen.findByText('Your core plan is ready.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'See the timeline' })).toBeInTheDocument();
  });

  it('opens Build my plan for the selected dream, and says when its draft was saved (D-35-3)', async () => {
    vi.mocked(aiPlanApi.getPlanDraft).mockResolvedValue({
      dreamId: 1, stage: 'GOALS', content: { goals: [] }, updatedAt: '2026-11-20T10:00:00Z', expiresAt: '2026-12-04T10:00:00Z',
    });
    renderPage(<PlanPage />);
    expect(await screen.findByRole('heading', { name: 'Plan checklist' })).toBeInTheDocument();
    expect(await screen.findByText(/^Draft saved /)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue Build my plan for Become a researcher' }));
    expect(currentLocation()).toBe('/dreams/1/build');
  });

  it('has one assistant button that follows the row the user is on (FR-54-11)', async () => {
    renderPage(<PlanPage />);
    expect(await screen.findByRole('button', { name: /^Ask the assistant about/ })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Show what is missing' }));
    expect(screen.getAllByRole('button', { name: /^Ask the assistant about|^Help with/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Ask the assistant about Steps' })).toBeInTheDocument();
  });

  it('suggests a reached goal as a milestone, adds it, and removes one with Undo (AC-54-13, AC-54-14)', async () => {
    vi.mocked(planApi.getPlanStatus).mockResolvedValue(status(1, { done: ['STATEMENT'], reached: [{ id: 9, title: 'First paper read', date: '2026-11-05' }] }));
    vi.mocked(planApi.listMilestones).mockResolvedValueOnce([]).mockResolvedValue([{ id: 5, dreamId: 1, title: 'First paper read', achievedOn: '2026-11-05' }]);
    renderPage(<PlanPage />);
    expect(await screen.findByText(/^Goal reached: First paper read · /)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add as a milestone' }));
    expect(screen.getByRole('textbox', { name: 'Milestone' })).toHaveValue('First paper read');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(planApi.createMilestone).toHaveBeenCalledWith('token', { dreamId: 1, title: 'First paper read', achievedOn: '2026-11-05' });
    // The milestone now has that title, so the suggestion goes.
    expect(await screen.findByText(/· First paper read/)).toBeInTheDocument();
    expect(screen.queryByText(/^Goal reached/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Actions for First paper read' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }));
    expect(planApi.archiveMilestone).toHaveBeenCalledWith('token', 5);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(planApi.restoreMilestone).toHaveBeenCalledWith('token', 5);
  });

  it('hides a reached-goal suggestion with Not now', async () => {
    vi.mocked(planApi.getPlanStatus).mockResolvedValue(status(1, { reached: [{ id: 9, title: 'Ran 10 km', date: null }] }));
    renderPage(<PlanPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Not now' }));
    expect(screen.queryByText('Goal reached: Ran 10 km')).not.toBeInTheDocument();
    expect(localStorage.getItem('vms-milestone-hidden-1')).toBe('[9]');
  });

  it('downloads the PDF named after the dream, from the ⋯ menu (FR-54-16)', async () => {
    const pdf = new Blob(['%PDF'], { type: 'application/pdf' });
    vi.mocked(accountApi.downloadPlanPdf).mockResolvedValue(pdf);
    renderPage(<PlanPage />);
    await screen.findByText('Core plan 2 of 4');
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Download PDF' }));
    await waitFor(() => expect(saveBlob).toHaveBeenCalledWith(pdf, `Become_a_researcher_plan_${localDateIso()}.pdf`));
  });

  it('shows each error where it happened (FR-54-12)', async () => {
    vi.mocked(planApi.listMilestones).mockResolvedValue([{ id: 5, dreamId: 1, title: 'First paper read', achievedOn: '2026-11-05' }]);
    vi.mocked(planApi.createMilestone).mockRejectedValue(new Error('Date cannot be in the future.'));
    vi.mocked(planApi.archiveMilestone).mockRejectedValue(new Error('Already removed.'));
    vi.mocked(accountApi.downloadPlanPdf).mockRejectedValue(new Error('PDF service unavailable.'));
    renderPage(<PlanPage />);
    await screen.findByText('Core plan 2 of 4');
    await userEvent.type(screen.getByRole('textbox', { name: 'Milestone' }), 'Too soon');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Actions for First paper read' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }));
    expect(await screen.findByText('Already removed.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Download PDF' }));
    expect(await screen.findByText('PDF service unavailable.')).toBeInTheDocument();
  });

  it('starts from a dream, and shows a failed plan in the card with Try again', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValueOnce([]);
    const empty = renderPage(<PlanPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create your first dream' }));
    // V99 (FR-99-16): in the guide.
    expect(currentLocation()).toBe('/plan/new');
    empty.unmount();

    vi.mocked(planApi.getPlanStatus).mockRejectedValueOnce(new Error('Plan service is down.'));
    renderPage(<PlanPage />);
    expect(await screen.findByText('Plan service is down.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Try again|Retry/ }));
    expect(await screen.findByText('Core plan 2 of 4')).toBeInTheDocument();
  });
});

describe('Plan checklist text (V54)', () => {
  it('writes each detail from numbers, with the right plural (FR-54-10)', () => {
    const base = status(1).stages;
    const dates = base.find((stage) => stage.key === 'DATES') as PlanStatusStage;
    expect(rowDetail({ ...dates, numbers: { undatedSteps: 1 } })).toBe('1 step still without a date.');
    expect(rowDetail({ ...dates, numbers: { undatedSteps: 3 } })).toBe('3 steps still without a date.');
    expect(rowDetail({ ...dates, state: 'DONE', done: true })).toBe('Every step has a date.');
    // An older server without numbers: its own detail.
    expect(rowDetail({ key: 'GOALS', label: 'Goals', done: false, detail: 'Add the major results this dream needs.' }))
      .toBe('Add the major results this dream needs.');
  });

  it('opens the most recently changed dream that is not ready, else the first', () => {
    expect(dreamThatNeedsWork([
      { dreamId: 1, title: 'A', coreDone: 4, coreTotal: 4, planReady: true, updatedAt: '2026-12-10' },
      { dreamId: 2, title: 'B', coreDone: 1, coreTotal: 4, planReady: false, updatedAt: '2026-12-01' },
      { dreamId: 3, title: 'C', coreDone: 2, coreTotal: 4, planReady: false, updatedAt: '2026-12-05' },
    ])).toBe(3);
    expect(dreamThatNeedsWork([{ dreamId: 1, title: 'A', coreDone: 4, coreTotal: 4, planReady: true }])).toBe(1);
  });

  it('keeps Khmer letters in the PDF name and drops unsafe ones (AC-54-15)', () => {
    expect(planPdfName('ផែនការ ២០២៧', '2026-12-13')).toBe('ផែនការ_២០២៧_plan_2026-12-13.pdf');
    expect(planPdfName('A/B: "plan"?', '2026-12-13')).toBe('AB_plan_plan_2026-12-13.pdf');
    expect(planPdfName('???', '2026-12-13')).toBe('dream_plan_2026-12-13.pdf');
  });
});

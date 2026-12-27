import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../api/aiApi';
import { addPlanDraft, checkPlanDraft, discardPlanDraft, getPlanDraft, savePlanDraft, suggestGoals, undoLastPlanAdd, proposePlanDates, restorePlanDraft } from '../api/aiPlanApi';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listPartners } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { expectErrorInDialog } from '../test/dialogErrors';
import type { AiStatus, Dream, Goal } from '../types/vision';
import { PlanBuilderPage } from './PlanBuilderPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { fullName: 'Ana' } }) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../api/aiPlanApi', () => ({
  getPlanDraft: vi.fn(), savePlanDraft: vi.fn(), discardPlanDraft: vi.fn(), addPlanDraft: vi.fn(), undoLastPlanAdd: vi.fn(), getLastPlanAdd: vi.fn(),
  suggestGoals: vi.fn(), suggestSteps: vi.fn(), suggestDraftGoalSteps: vi.fn(), ratePlanAnswer: vi.fn(),
  getPlanCapacity: vi.fn().mockResolvedValue({ hoursPerWeek: null, planned: [] }), savePlanCapacity: vi.fn(),
  checkPlanDraft: vi.fn(), fixPlanDraft: vi.fn(), proposePlanDates: vi.fn(), restorePlanDraft: vi.fn(),
  getPlanLoad: vi.fn().mockResolvedValue({ hoursPerWeek: null, weeks: [], later: 0, noHours: 1, noDate: 1 }),
}));
vi.mock('../api/accountApi', () => ({ getReminderSettings: vi.fn().mockResolvedValue({ enabled: true }) }));
vi.mock('../api/reviewApi', () => ({ getReviewRhythm: vi.fn(() => new Promise(() => undefined)) }));
vi.mock('../api/dreamApi', () => ({ listDreams: vi.fn() }));
vi.mock('../api/goalApi', () => ({ listGoals: vi.fn() }));
vi.mock('../api/dreamClarityApi', () => ({ getDreamClarity: vi.fn().mockResolvedValue(null) }));
vi.mock('../api/visionAreaApi', () => ({ listVisionAreas: vi.fn().mockResolvedValue([]) }));
vi.mock('../api/chainAssessmentApi', () => ({ getChainAssessments: vi.fn().mockResolvedValue({ assessments: [], retakeSuggested: false }) }));
vi.mock('../api/innerBlockerApi', () => ({ listInnerBlockers: vi.fn().mockResolvedValue([]) }));
vi.mock('../api/partnerApi', () => ({ listPartners: vi.fn() }));
vi.mock('../api/helperApi', () => ({ listHelpers: vi.fn().mockResolvedValue({ content: [] }) }));
vi.mock('../api/stepApi', () => ({ listSteps: vi.fn() }));
vi.mock('../api/taskApi', () => ({ listTasks: vi.fn() }));

const dream = { id: 5, title: 'Own a home', whyImportant: 'Family', successDefinition: 'Keys', archived: false } as Dream;
const ready: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 10, messagesLeftToday: 10 };

function renderPage(fromCoach = false, search = '') {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/dreams/5/build', search, state: fromCoach ? { fromCoach: true } : null }]}>
      <Routes>
        <Route path="/dreams/:dreamId/build" element={<PlanBuilderPage />} />
        <Route path="/dreams" element={<p>Dreams list</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PlanBuilderPage (V11 Phase 2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listDreams).mockResolvedValue([dream]);
    vi.mocked(listGoals).mockResolvedValue([]);
    vi.mocked(listSteps).mockResolvedValue([]);
    vi.mocked(listPartners).mockResolvedValue({ content: [] } as never);
    vi.mocked(listTasks).mockResolvedValue([]);
    vi.mocked(savePlanDraft).mockResolvedValue({} as never);
  });

  it('sends one draft save at a time, the newest last (V99)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(getPlanDraft).mockResolvedValue(null);
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    let finish: () => void = () => undefined;
    vi.mocked(savePlanDraft).mockImplementationOnce(() => new Promise((resolve) => { finish = () => resolve({} as never); }));
    const calls = vi.mocked(savePlanDraft).mock.calls;
    const sent = calls.length;
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /^3\. Goals/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add a goal' }));
    await vi.waitFor(() => expect(calls.length).toBe(sent + 1), { timeout: 2000 });
    await userEvent.type(screen.getByRole('textbox', { name: 'Goal' }), 'Save a deposit');
    // Longer than the pause before a save: the second one waits for the first.
    await new Promise((resolve) => { setTimeout(resolve, 1200); });
    expect(calls.length).toBe(sent + 1);
    finish();
    await vi.waitFor(() => expect(calls.at(-1)?.[3].goals[0]?.title).toBe('Save a deposit'), { timeout: 2000 });
  });

  it('works as a guided form without AI, saves the draft, and adds the plan in one go with undo', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(getPlanDraft).mockResolvedValue(null);
    vi.mocked(addPlanDraft).mockResolvedValue({ goalIds: [11], stepIds: [21], taskIds: [] });
    vi.mocked(undoLastPlanAdd).mockResolvedValue(undefined);
    // V31: the server's rules find nothing to fix.
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    renderPage();

    // V56 (FR-56-01): the dream card's five parts, When among them.
    expect(await screen.findByRole('heading', { name: 'When' })).toBeInTheDocument();
    // V99 (FR-99-18): once, small, and only where AI would help.
    expect(await screen.findAllByText('AI can suggest here if you allow it.')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    // V57 (D-57-1): Inner blockers is its own step 2, with the check in place and no AI button.
    expect(await screen.findByRole('heading', { name: 'What might hold you back inside?' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'See my result' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Ask AI|Suggest/ })).not.toBeInTheDocument();
    expect(screen.queryByText('AI can suggest here if you allow it.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue to goals' }));
    expect(await screen.findAllByText('AI can suggest here if you allow it.')).toHaveLength(1);
    await vi.waitFor(() => expect(vi.mocked(savePlanDraft).mock.lastCall?.[3].innerBlockers).toBe('READY'), { timeout: 2000 });

    expect(screen.queryByRole('button', { name: 'Suggest goals' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add a goal' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Goal' }), 'Save a deposit');
    await vi.waitFor(() => expect(vi.mocked(savePlanDraft).mock.lastCall?.[3].goals[0]?.title).toBe('Save a deposit'), { timeout: 2000 });

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a step' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Step' }), 'Visit three banks');
    await userEvent.type(screen.getByLabelText('Date (optional here)'), '2027-01-15');

    await userEvent.click(screen.getByRole('button', { name: /^7\. Check and add/ }));
    // V31 DC-FR-04: Add plan waits for the rules to run on the latest draft, without AI.
    const addButton = screen.getByRole('button', { name: 'Add plan' });
    expect(addButton).toBeDisabled();
    await vi.waitFor(() => expect(addButton).toBeEnabled(), { timeout: 3000 });
    expect(checkPlanDraft).toHaveBeenCalledWith('token', 5, 'en', true);
    await userEvent.click(addButton);

    expect(addPlanDraft).toHaveBeenCalledWith('token', 5, []);
    // The latest edits are saved before adding: read the last save made before Add plan,
    // not the last save overall (a late autosave can land after it on a slow runner).
    const addedAt = vi.mocked(addPlanDraft).mock.invocationCallOrder[0];
    const saves = vi.mocked(savePlanDraft).mock;
    const before = saves.calls.filter((_, index) => saves.invocationCallOrder[index] < addedAt);
    expect(before.at(-1)?.[3].goals[0]?.steps[0]?.targetDate).toBe('2027-01-15');
    // V53 (FR-53-19, AC-53-12): the Plan added screen, with Undo and the next steps.
    expect(await screen.findByRole('heading', { name: 'Plan added' })).toBeInTheDocument();
    expect(screen.getByText('Added 1 goal, 1 step and 0 tasks.')).toBeInTheDocument();
    expect(screen.getByText('Save a deposit')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the plan checklist' })).toHaveAttribute('href', '/plan?dreamId=5');
    expect(screen.getByRole('link', { name: 'See it on the vision map' })).toHaveAttribute('href', '/dreams/5');
    expect(screen.queryByRole('button', { name: /Write to new contacts/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(undoLastPlanAdd).toHaveBeenCalledWith('token', 5, false);
  }, 30_000); // a long page test; slower when the whole suite runs at once

  it('shows seven stages and where the user is (FR-53-01, FR-53-04, AC-53-01)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(getPlanDraft).mockResolvedValue(null);
    renderPage();
    const stages = within(await screen.findByRole('navigation', { name: 'Stages' })).getAllByRole('button');
    expect(stages.map((button) => button.textContent)).toEqual([
      '1. Your dreamTo do', '2. Inner blockersTo do', '3. GoalsTo do', '4. StepsTo do', '5. TasksNothing needed', '6. WhenTo do', '7. Check and addTo do',
    ]);
    expect(stages[0]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText(/Stage 1 of 7 · Your dream/)).toBeInTheDocument();
    expect(screen.getByText('Nothing to fix')).toBeInTheDocument();
  });

  it('opens the stage a link or an old draft names (V35 D-35-5, FR-53-01, AC-53-04, AC-53-05)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'SCHEDULE', updatedAt: '', expiresAt: '',
      content: { goals: [{ key: 'g1', title: 'Save a deposit', priority: 'HIGH', moonshot: false, edited: false, steps: [] }] },
    });
    // A draft saved before V53 at Schedule and review opens at When.
    const first = renderPage();
    expect(await screen.findByRole('heading', { name: '6. When' })).toBeInTheDocument();
    first.unmount();

    const second = renderPage(false, '?stage=DATES');
    expect(await screen.findByRole('heading', { name: '6. When' })).toBeInTheDocument();
    expect(savePlanDraft).not.toHaveBeenCalled();
    second.unmount();

    // V57 (D-57-1): a Plan checklist link to the inner blockers opens step 2.
    const third = renderPage(false, '?stage=INNER');
    expect(await screen.findByRole('heading', { name: '2. Inner blockers' })).toBeInTheDocument();
    await vi.waitFor(() => expect(document.activeElement?.id).toBe('pb-dream-inner'));
    third.unmount();

    // An unknown stage opens where the draft was.
    renderPage(false, '?stage=NOPE');
    expect(await screen.findByRole('heading', { name: '6. When' })).toBeInTheDocument();
  });

  it('shows the line that tells it apart from the Plan checklist on Your dream (V35 D-35-2)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(getPlanDraft).mockResolvedValue(null);
    renderPage();
    expect(await screen.findByText('Build my plan builds it. The plan checklist checks it.')).toBeInTheDocument();
  });

  it('opens the goal a Plan checklist link names (V54 FR-54-07)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(listGoals).mockResolvedValue([
      { id: 3, dreamId: 5, title: 'Check my credit', priority: 'HIGH', archived: false } as Goal,
      { id: 4, dreamId: 5, title: 'Open an account', priority: 'HIGH', archived: false } as Goal,
    ]);
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'GOALS', updatedAt: '', expiresAt: '',
      content: { goals: [{ key: 'g1', title: 'Save a deposit', priority: 'HIGH', moonshot: false, edited: false, steps: [] }] },
    });
    renderPage(false, '?stage=STEPS&goalId=4');
    expect(await screen.findByRole('heading', { name: '4. Steps' })).toBeInTheDocument();
    expect(await screen.findByText(/^Goal 2 of 3/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^2\. Open an account/ })).toHaveAttribute('aria-current', 'step');
  });

  it('picks up a saved draft where the participant left off, with the plan so far folded (PB-FR-30, FR-53-13)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(listGoals).mockResolvedValue([{ id: 3, dreamId: 5, title: 'Check my credit', priority: 'HIGH', archived: false } as Goal]);
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'GOALS', updatedAt: '', expiresAt: '',
      content: { goals: [{ key: 'g1', title: 'Save a deposit', priority: 'HIGH', moonshot: false, edited: false, steps: [] }] },
    });
    renderPage();

    expect(await screen.findByText(/^Picked up where you left off on .+ Kept until .+/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/^Picked up where you left off/)).not.toBeInTheDocument();
    expect(screen.getByDisplayValue('Save a deposit')).toBeInTheDocument();
    // PB-FR-03: the existing goal is shown, not editable, folded away.
    expect(screen.queryByText('Check my credit')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Already in your plan (1)' }));
    expect(screen.getByText('Check my credit')).toBeInTheDocument();
  });

  it('adds AI goal suggestions to the draft to approve (FR-53-08, FR-53-04)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(getPlanDraft).mockResolvedValue({ dreamId: 5, stage: 'GOALS', updatedAt: '', expiresAt: '', content: { goals: [] },
      aiRequestsUsed: 6, aiRequestLimit: 15 });
    vi.mocked(suggestGoals).mockResolvedValue({ requestId: 9, goals: [{ title: 'Save $5,000', priority: 'HIGH', moonshot: false }] });
    renderPage();

    expect(await screen.findByText('AI requests left: 9')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ask the assistant about Goals' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Suggest goals' }));
    expect(await screen.findByText('Save $5,000')).toBeInTheDocument();
    expect(screen.getByText('AI suggestion')).toBeInTheDocument();
    // V58 (FR-58-16): the rating is asked once the suggestion has been acted on, folded.
    expect(screen.queryByRole('button', { name: 'Rate these suggestions' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve Save $5,000' }));
    await userEvent.click(screen.getByRole('button', { name: 'Rate these suggestions' }));
    expect(screen.getByRole('button', { name: 'Helpful' })).toBeInTheDocument();
  });

  it('blocks adding while an item needs fixing, and Show me goes to the field (V31 DC-FR-56, FR-53-05, AC-53-03)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [
      { kind: 'MISSING_OWNER', itemType: 'STEP', itemKey: 's1', itemTitle: 'Visit banks', problem: 'This step has no owner.',
        fixAction: 'SET_OWNER_ME', fromAi: false, rule: 'R-03', level: 'MUST' },
    ] });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'REVIEW', updatedAt: '', expiresAt: '',
      content: { goals: [
        { key: 'g0', title: 'Open an account', priority: 'HIGH', moonshot: false, edited: false, steps: [
          { key: 's0', title: 'Pick a bank', owner: 'Me', targetDate: '2027-01-10', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
        ] },
        { key: 'g1', title: 'Save', priority: 'HIGH', moonshot: false, edited: false, steps: [
          { key: 's1', title: 'Visit banks', owner: '', targetDate: '2027-01-10', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
        ] },
      ] },
    });
    renderPage();

    expect(await screen.findByText('Needs fixing (1)')).toBeInTheDocument();
    expect(screen.getByText('This step has no owner.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add plan' })).toBeDisabled();
    // The stepper shows where the problem is.
    expect(screen.getByRole('button', { name: /^4\. Steps\s*1 to fix$/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '1 to fix' }));
    const panel = await screen.findByRole('dialog', { name: 'Things to fix' });
    expect(within(panel).getByText('Steps')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Show me' }));
    // Steps opens on the second goal, with focus on the owner field of that step.
    expect(await screen.findByText('Goal 2 of 2 · 1 step')).toBeInTheDocument();
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Owner' })));
    // V76 (FR-76-47): the way back to the list.
    await userEvent.click(screen.getByRole('button', { name: 'Back to Check and add' }));
    expect(await screen.findByRole('heading', { name: '7. Check and add' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back to Check and add' })).not.toBeInTheDocument();
  });

  it('shows no date problem before When (FR-53-06, AC-53-10)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'STEPS', updatedAt: '', expiresAt: '',
      content: { goals: [{ key: 'g1', title: 'Save', priority: 'HIGH', moonshot: false, edited: false, steps: [
        { key: 's1', title: 'Visit banks', owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
      ] }] },
    });
    renderPage();
    expect(await screen.findByRole('heading', { name: '4. Steps' })).toBeInTheDocument();
    expect(screen.getByText('Nothing to fix')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^6\. When/ }));
    expect(screen.getByRole('button', { name: '1 to fix' })).toBeInTheDocument();
    // V76 (FR-76-30, FR-76-32): the goal has no date either; the server proposes both, and Apply puts them in.
    expect(screen.getByText('0 of 2 new items dated · 2 problems')).toBeInTheDocument();
    vi.mocked(proposePlanDates).mockResolvedValue({ notFixed: [], dreamDate: null, changes: [
      { itemType: 'GOAL', itemKey: 'g1', goalKey: 'g1', title: 'Save', from: null, to: '2099-03-31' },
      { itemType: 'STEP', itemKey: 's1', goalKey: 'g1', title: 'Visit banks', from: null, to: '2099-03-01' },
    ] });
    await userEvent.click(screen.getByRole('button', { name: 'Suggest dates' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Apply' }));
    expect(screen.getByText('2 of 2 new items dated · 0 problems')).toBeInTheDocument();
    expect(screen.getByText('Nothing to fix')).toBeInTheDocument();
  });

  it('opens Tasks with only the items that have no hours, and comes back (V76 FR-76-37)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'WHEN', updatedAt: '', expiresAt: '',
      content: { goals: [{ key: 'g1', title: 'Save', priority: 'HIGH', moonshot: false, edited: false, steps: [
        { key: 's1', title: 'Visit banks', owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
        { key: 's2', title: 'Compare rates', owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, estimatedHours: 3, tasks: [] },
      ] }] },
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Add hours' }, { timeout: 3000 }));
    const list = screen.getByRole('list', { name: 'Items without hours' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(within(list).getByRole('button', { name: 'Estimated hours: No estimate' }));
    await userEvent.click(screen.getByRole('button', { name: '2 h' }));
    expect(screen.getByText('Every item here has hours now.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to When' }));
    expect(screen.getByRole('heading', { name: '6. When' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^5\. Tasks/ }));
    expect(screen.queryByRole('list', { name: 'Items without hours' })).not.toBeInTheDocument();
  });

  it('says when a save fails, saves on Try again, and names what Discard loses (FR-53-17, FR-53-18, AC-53-14, AC-53-16)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'GOALS', updatedAt: '', expiresAt: '',
      content: { goals: [{ key: 'g1', title: 'Save', priority: 'HIGH', moonshot: false, edited: false, steps: [
        { key: 's1', title: 'Visit banks', owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
        { key: 's2', title: 'Compare rates', owner: 'Me', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
      ] }] },
    });
    vi.mocked(savePlanDraft).mockRejectedValueOnce(new Error('Network'));
    renderPage();

    await userEvent.type(await screen.findByDisplayValue('Save'), ' more');
    expect(await screen.findByText('Not saved.', {}, { timeout: 3000 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/^Saved/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Discard draft' }));
    expect(screen.getByText('1 goal, 2 steps and 0 tasks you have not added will be deleted. Your saved plan is not changed.'))
      .toBeInTheDocument();

    // V94: a refused discard is said in the question, and the draft stays.
    vi.mocked(discardPlanDraft).mockRejectedValueOnce(new Error('The draft is being added.')).mockResolvedValueOnce(undefined as never);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Discard draft' }));
    await expectErrorInDialog('The draft is being added.');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Discard draft' }));
    expect(await screen.findByText('Draft discarded.')).toBeInTheDocument();
  });

  it('brings a discarded draft back with Undo, with what was typed since, and says until when it is kept (V113 FR-113-04, FR-113-07)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'GOALS', updatedAt: '2027-01-10T08:00:00Z', expiresAt: '2027-04-10T08:00:00Z', aiRequestsUsed: 4, aiRequestLimit: 15,
      content: { goals: [{ key: 'g1', title: 'Save', priority: 'HIGH', moonshot: false, edited: false, steps: [] }] },
    } as never);
    vi.mocked(discardPlanDraft).mockResolvedValue(undefined as never);
    vi.mocked(restorePlanDraft).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ aiRequestsUsed: 4, aiRequestLimit: 15 } as never);
    renderPage();
    expect(await screen.findByDisplayValue('Save')).toBeInTheDocument();
    expect(screen.getByText(/Picked up where you left off on .+ Kept until .+/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Discard draft' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Discard draft' }));
    const undo = await screen.findByRole('button', { name: 'Undo' });
    await userEvent.click(undo);
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Your draft is back.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Save')).toBeInTheDocument();
    // The AI requests used before count again (BR-113-2).
    expect(restorePlanDraft).toHaveBeenLastCalledWith('token', 5, 'GOALS',
      expect.objectContaining({ goals: [expect.objectContaining({ title: 'Save' })] }), 4);
  });

  it('says what could not load, and loads it again without reloading the app (V113 FR-113-24)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(getPlanDraft).mockResolvedValue(null);
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(listGoals).mockRejectedValueOnce(new Error('Offline'));
    renderPage();
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: /^3\. Goals/ })).toBeInTheDocument();
  });

  it('opens an old draft with its risks as gaps, names the new contacts, and undoes helpers too (V76 FR-76-14, NFR-76-03)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: true });
    const today = '2027-01-10';
    vi.mocked(getPlanDraft).mockResolvedValue({ stage: 'STEPS', updatedAt: '2027-01-10T08:00:00Z', expiresAt: '2027-04-10T08:00:00Z', content: {
      goals: [{ key: 'g1', title: 'Save', successCriteria: 'Saved', targetDate: today, priority: 'HIGH', moonshot: false, edited: false, steps: [
        { key: 's1', title: 'Compare loans', owner: 'Me', targetDate: today, priority: 'MEDIUM', complex: false, edited: false, tasks: [] }] }],
      risks: [{ key: 'r1', title: 'Rates go up', obstacleType: 'MONEY', severity: 'HIGH', linkKey: 's1' }],
    } } as never);
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    const result = { goalIds: [11], stepIds: [21], taskIds: [], partnerIds: [41], obstacleIds: [51], helperIds: [61] };
    vi.mocked(addPlanDraft).mockResolvedValue(result);
    vi.mocked(undoLastPlanAdd).mockResolvedValue(undefined);
    renderPage();

    expect(await screen.findByText('Missing: Money · could stop it · no helper yet')).toBeInTheDocument();
    // A row of the summary opens its gap.
    await userEvent.click(screen.getByRole('button', { name: 'Gaps and help for this dream (1)' }));
    await userEvent.click(within(screen.getByRole('list', { name: 'Gaps' })).getByRole('button'));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: /Check and add/ }));
    vi.mocked(listPartners).mockResolvedValue({ content: [{ id: 41, name: 'Loan officer', role: 'Banker' }] } as never);
    const add = await screen.findByRole('button', { name: 'Add plan' });
    await vi.waitFor(() => expect(add).toBeEnabled(), { timeout: 3000 });
    await userEvent.click(add);
    expect(await screen.findByRole('heading', { name: 'Plan added' })).toBeInTheDocument();
    expect(vi.mocked(savePlanDraft).mock.lastCall?.[3]).toMatchObject({ risks: [], goals: [{ steps: [{ gaps: [{ note: 'Rates go up' }] }] }] });
    await userEvent.click(screen.getByRole('button', { name: /new contact/i }));
    expect(screen.getByText(/Loan officer/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(undoLastPlanAdd).toHaveBeenCalledWith('token', 5, false);
  });

  it('opens at the goals after the Dream Coach, and Undo also archives the dream it saved (V31 v1)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(getPlanDraft).mockResolvedValue(null);
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(addPlanDraft).mockResolvedValue({ goalIds: [11], stepIds: [21], taskIds: [] });
    vi.mocked(undoLastPlanAdd).mockResolvedValue(undefined);
    renderPage(true);

    // The coach has already clarified the dream, so the guide starts at the goals.
    expect(await screen.findByRole('button', { name: 'Add a goal' })).toBeInTheDocument();
    await vi.waitFor(() => expect(savePlanDraft).toHaveBeenCalled(), { timeout: 2000 });
    expect(vi.mocked(savePlanDraft).mock.lastCall?.[3].coachCreated).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'Add a goal' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Goal' }), 'Save a deposit');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a step' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Step' }), 'Visit three banks');
    await userEvent.type(screen.getByLabelText('Date (optional here)'), '2027-01-15');
    await userEvent.click(screen.getByRole('button', { name: /^7\. Check and add/ }));
    const add = screen.getByRole('button', { name: 'Add plan' });
    await vi.waitFor(() => expect(add).toBeEnabled(), { timeout: 3000 });
    await userEvent.click(add);

    await screen.findByRole('heading', { name: 'Plan added' });
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    // V76 (FR-76-53): it asks first, because the dream was made for this plan.
    expect(undoLastPlanAdd).not.toHaveBeenCalled();
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Undo this plan?' })).getByRole('button', { name: 'Undo all' }));
    expect(undoLastPlanAdd).toHaveBeenCalledWith('token', 5, true);
    expect(await screen.findByText('Dreams list')).toBeInTheDocument();
  }, 30_000);

  it('starts an empty draft at Goals after Build more (FR-53-19, AC-53-13)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    vi.mocked(addPlanDraft).mockResolvedValue({ goalIds: [11], stepIds: [21], taskIds: [] });
    vi.mocked(getPlanDraft).mockResolvedValue({
      dreamId: 5, stage: 'REVIEW', updatedAt: '', expiresAt: '',
      content: { innerBlockers: 'READY', goals: [{ key: 'g1', title: 'Save', priority: 'HIGH', moonshot: false, edited: false, steps: [
        { key: 's1', title: 'Visit banks', owner: 'Me', targetDate: '2027-01-10', priority: 'MEDIUM', complex: false, edited: false, tasks: [] },
      ] }] },
    });
    renderPage();
    const add = await screen.findByRole('button', { name: 'Add plan' });
    await vi.waitFor(() => expect(add).toBeEnabled(), { timeout: 3000 });
    await userEvent.click(add);
    await userEvent.click(await screen.findByRole('button', { name: 'Build more' }));
    expect(screen.getByRole('heading', { name: '3. Goals' })).toBeInTheDocument();
    expect(screen.getByText('No goals yet. Add your first one, or ask for suggestions.')).toBeInTheDocument();
  });

  describe('on a phone (V86, FR-86-16, FR-86-17)', () => {
    beforeEach(() => {
      sessionStorage.clear();
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width:599.95px') || query.includes('max-width:599.95'), media: query, onchange: null,
        addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      }));
      vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
      vi.mocked(getPlanDraft).mockResolvedValue(null);
      vi.mocked(checkPlanDraft).mockResolvedValue({ issues: [], aiChecked: false });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('folds the breadcrumb to one line back, with the AI-off note in one small line (V99 FR-99-18)', async () => {
      renderPage();
      expect(await screen.findByText('AI can suggest here if you allow it.')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'All dreams' })).toHaveAttribute('href', '/vision-map');
      expect(screen.queryByRole('button', { name: 'Why?' })).not.toBeInTheDocument();
    });
  });
});

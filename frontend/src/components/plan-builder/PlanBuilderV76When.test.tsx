import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getReminderSettings } from '../../api/accountApi';
import { getPlanCapacity, getPlanLoad, proposePlanDates, savePlanCapacity } from '../../api/aiPlanApi';
import { getReviewRhythm } from '../../api/reviewApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import type { Dream, PlanCapacity, PlanDraftContent, PlanLoad, ReviewRhythmChoice, TaskItem, VisionStep } from '../../types/vision';
import { PlanHoursCard } from '../common/PlanHoursCard';
import { type DraftUpdate, applyDateChanges, dateRows, emptyGoal, emptyStep, emptyTask, itemsWithoutHours, nextReviews } from './draftModel';
import { WhenStage } from './WhenStage';
import { pinToday } from '../../test/pinnedDay';

vi.mock('../../api/aiPlanApi', () => ({ getPlanCapacity: vi.fn(), getPlanLoad: vi.fn(), proposePlanDates: vi.fn(), savePlanCapacity: vi.fn() }));
vi.mock('../../api/accountApi', () => ({ getReminderSettings: vi.fn() }));
vi.mock('../../api/reviewApi', () => ({ getReviewRhythm: vi.fn() }));
vi.mock('./WeekChart', () => ({ default: () => <p>chart</p> }));

const TODAY = new Date('2027-01-06T09:00:00');
const dream = { id: 5, title: 'Own a home', targetDate: '2027-06-30', scheduleMode: 'BOTTOM_UP' } as Dream;
const goal = (patch: object = {}, ...steps: object[]) => ({ ...emptyGoal(), key: 'g1', title: 'Save', targetDate: '2027-03-31', ...patch,
  steps: steps.map((step, index) => ({ ...emptyStep(), key: `s${index + 1}`, title: `Step ${index + 1}`, targetDate: '2027-02-10', ...step })) });
const task = (patch: object = {}) => ({ ...emptyTask(), key: 't1', title: 'Call the bank', dueDate: '2027-02-01', ...patch });
const rhythm: ReviewRhythmChoice = { daily: true, weeklyDay: 'SUN', monthlyDay: 1, quarterly: false };
const noLoad: PlanLoad = { hoursPerWeek: null, weeks: [], later: 0, noHours: 0, noDate: 0 };
const fullLoad: PlanLoad = { hoursPerWeek: 5, later: 12, noHours: 2, noDate: 1, weeks: [
  { weekStart: '2027-01-04', saved: 2, draft: 6, full: true }, { weekStart: '2027-01-11', saved: 0, draft: 1.5, full: false }] };

function Harness({ initial, steps = [], tasks = [], moveDream = vi.fn().mockResolvedValue(true), onAddHours = vi.fn(), forDream = dream }: {
  initial: PlanDraftContent; steps?: VisionStep[]; tasks?: TaskItem[]; moveDream?: (date: string) => Promise<boolean>; onAddHours?: () => void; forDream?: Dream;
}) {
  const [content, setContent] = useState(initial);
  const [capacity, setCapacity] = useState<PlanCapacity | null>({ hoursPerWeek: 5, planned: [], workDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'] });
  const change = (update: DraftUpdate) => setContent((now) => (typeof update === 'function' ? update(now) : update));
  return (
    <MemoryRouter>
      <WhenStage dream={forDream} content={content} onChange={change} existingSteps={steps} existingTasks={tasks} token="t"
        saveDraft={() => Promise.resolve()} onMoveDreamDate={moveDream} onEditDream={vi.fn()} onAddHours={onAddHours}
        capacity={capacity} onCapacityChange={setCapacity} today={TODAY} />
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const current = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const row = (title: string) => screen.getAllByTestId('date-row').find((item) => within(item).queryByText(title)) as HTMLElement;

pinToday('2026-12-30T09:00:00');

describe('Build my plan, V76 When', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlanLoad).mockResolvedValue(noLoad);
    vi.mocked(getReminderSettings).mockResolvedValue({ enabled: false } as never);
    vi.mocked(getReviewRhythm).mockResolvedValue(null);
  });

  it('lists the plan in order with saved dates locked, and says what is wrong with each date (FR-76-30, FR-76-31)', () => {
    const saved = { id: 31, goalId: 3, title: 'Visit banks', targetDate: '2027-02-05', sequenceNumber: 1, archived: false } as VisionStep;
    const old = { id: 7, stepId: 31, title: 'Old task', dueDate: '2027-02-02', archived: false } as TaskItem;
    const content = { goals: [goal({ existingId: 3 }, { existingId: 31, title: '', targetDate: null, tasks: [task({ dueDate: '2027-02-09' })] },
      { startsAfterKey: 'saved:31', targetDate: '2027-02-01' }, { startsAfterKey: 's2', targetDate: null })] };
    const rows = dateRows(content, dream, [saved], [old], '2027-01-06');
    expect(rows.map((item) => [item.title, item.fresh, item.after, item.trouble?.kind])).toEqual([
      ['Save', false, undefined, undefined], ['Visit banks', false, undefined, undefined], ['Old task', false, undefined, undefined],
      ['Call the bank', true, undefined, 'AFTER_PARENT'], ['Step 2', true, 'Visit banks', 'BEFORE_WAITED'], ['Step 3', true, 'Step 2', 'NONE']]);
    render(<Harness initial={content} steps={[saved]} tasks={[old]} />);
    expect(screen.getByText('2 of 3 new items dated · 3 problems')).toBeInTheDocument();
    expect(within(row('Visit banks')).getByText('Already in your plan: change it on the Timeline after adding')).toBeInTheDocument();
    expect(within(row('Step 3')).getByText('Step · after Step 2')).toBeInTheDocument();
    expect(within(row('Step 2')).getByText('Before the step it waits for, "Visit banks" (Feb 5, 2027).')).toBeInTheDocument();
    // The task's step is saved, so only the task can move.
    expect(within(row('Call the bank')).getAllByRole('button').map((item) => item.textContent)).toEqual(['Move to Feb 5, 2027']);
  });

  it('fixes each kind of problem on its row (FR-76-31, AC-76-07)', async () => {
    render(<Harness initial={{ goals: [goal({}, { tasks: [task({ dueDate: '2027-02-20' })] }, { targetDate: null }, { targetDate: '2026-12-01' },
      { targetDate: '2027-04-05' }, { startsAfterKey: 's1', targetDate: '2027-01-20' })] }} />);
    expect(within(row('Call the bank')).getByText("After this step's date (Feb 10, 2027).")).toBeInTheDocument();
    await userEvent.click(within(row('Call the bank')).getByRole('button', { name: 'Move the step to Feb 20, 2027' }));
    await userEvent.click(within(row('Step 2')).getByRole('button', { name: 'Use Mar 31, 2027' }));
    await userEvent.click(within(row('Step 3')).getByRole('button', { name: 'Pick a date' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Target date: Step 3'));
    await userEvent.click(within(row('Step 3')).getByRole('button', { name: 'Move to today' }));
    await userEvent.click(within(row('Step 5')).getByRole('button', { name: 'Move to Feb 20, 2027' }));
    await userEvent.click(within(row('Step 4')).getByRole('button', { name: 'Move the goal to Apr 5, 2027' }));
    expect(current().goals[0].targetDate).toBe('2027-04-05');
    expect(current().goals[0].steps.map((step) => step.targetDate)).toEqual(['2027-02-20', '2027-03-31', '2027-01-06', '2027-04-05', '2027-02-20']);
    expect(screen.getByText('7 of 7 new items dated · 0 problems')).toBeInTheDocument();
  });

  it('asks before the dream itself moves, and Undo moves it back (FR-76-31, FR-76-33)', async () => {
    const moveDream = vi.fn().mockResolvedValue(true);
    render(<Harness initial={{ goals: [goal({ targetDate: '2027-08-01' })] }} moveDream={moveDream} />);
    await click('Move the dream to Aug 1, 2027');
    expect(screen.getByText("Move your dream's date to Aug 1, 2027? This changes the dream itself.")).toBeInTheDocument();
    expect(moveDream).not.toHaveBeenCalled();
    await click('Move the date');
    expect(moveDream).toHaveBeenCalledWith('2027-08-01');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(moveDream).toHaveBeenLastCalledWith('2027-06-30');
  });

  it('V94: a refused new dream date is said in the question, and no goal changes', async () => {
    const moveDream = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Offline again'));
    render(<Harness initial={{ goals: [goal({ targetDate: '2027-08-01' })] }} moveDream={moveDream} />);
    await click('Move the dream to Aug 1, 2027');
    await click('Move the date');
    const question = await expectErrorInDialog('Offline');
    expect(screen.queryByText("Your dream's date was moved.")).not.toBeInTheDocument();
    await userEvent.click(question.getByRole('button', { name: 'Move the date' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    // Undo has no dialog, so its refusal is said on the page.
    expect(await screen.findByText('Offline again')).toBeInTheDocument();
  });

  it('never offers to move a dream with a fixed deadline', () => {
    render(<Harness initial={{ goals: [goal({ targetDate: '2027-08-01' })] }} forDream={{ ...dream, scheduleMode: 'TOP_DOWN_FIXED' }} />);
    expect(screen.getByRole('button', { name: 'Move to Jun 30, 2027' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Move the dream/ })).not.toBeInTheDocument();
  });

  it('shows only the problems, and keeps a row while it is put right (FR-76-30)', async () => {
    render(<Harness initial={{ goals: [goal({}, {}, { targetDate: null })] }} />);
    await userEvent.click(screen.getByRole('switch', { name: 'Problems only' }));
    expect(screen.queryByText('Step 1')).not.toBeInTheDocument();
    await click('Use Mar 31, 2027');
    expect(row('Step 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('switch', { name: 'Problems only' }));
    expect(row('Step 1')).toBeInTheDocument();
  });

  it('previews what Fix all would change, applies it, and takes back only what is still the same (FR-76-32, FR-76-33)', async () => {
    vi.mocked(proposePlanDates).mockResolvedValue({ dreamDate: null,
      notFixed: [{ itemType: 'TASK', itemKey: 't9', title: 'Sign', reason: "Your dream's date is a fixed deadline, and this needs a later date." }],
      changes: [{ itemType: 'STEP', itemKey: 's1', goalKey: 'g1', title: 'Step 1', from: null, to: '2027-02-15' },
        { itemType: 'STEP', itemKey: 's2', goalKey: 'g1', title: 'Step 2', from: '2026-01-01', to: '2027-03-01' }] });
    render(<Harness initial={{ goals: [goal({}, { targetDate: null }, { targetDate: '2026-01-01' })] }} />);
    await click('Fix all (2)');
    const preview = await screen.findByRole('dialog', { name: 'Check these dates' });
    expect(proposePlanDates).toHaveBeenCalledWith('t', 5, 'FIX');
    expect(within(preview).getByText('No date → Feb 15, 2027')).toBeInTheDocument();
    expect(within(preview).getByText(/^Sign: Your dream's date is a fixed deadline/)).toBeInTheDocument();
    expect(current().goals[0].steps[0].targetDate).toBeNull();
    await userEvent.click(within(preview).getByRole('button', { name: 'Apply' }));
    expect(current().goals[0].steps.map((step) => step.targetDate)).toEqual(['2027-02-15', '2027-03-01']);
    expect(await screen.findByText('2 dates set.')).toBeInTheDocument();
    await click('Undo');
    expect(current().goals[0].steps.map((step) => step.targetDate)).toEqual([null, '2026-01-01']);
  });

  it('says when no date needs to change, and when the dates cannot be worked out', async () => {
    vi.mocked(proposePlanDates).mockResolvedValueOnce({ changes: [], notFixed: [], dreamDate: null }).mockRejectedValueOnce(new Error('Offline'));
    render(<Harness initial={{ goals: [goal({}, { targetDate: null })] }} />);
    await click('Suggest dates');
    expect(await screen.findByText('No date needs to change.')).toBeInTheDocument();
    await click('Suggest dates');
    expect(await screen.findByText('Offline')).toBeInTheDocument();
  });

  it('shows the weeks with a table, what is not counted, and ways to make them fit (FR-76-36 to FR-76-38)', async () => {
    vi.mocked(getPlanLoad).mockResolvedValue(fullLoad);
    vi.mocked(proposePlanDates).mockResolvedValue({ changes: [], notFixed: [], dreamDate: '2027-09-30' });
    const onAddHours = vi.fn();
    const moveDream = vi.fn().mockResolvedValue(true);
    render(<Harness initial={{ goals: [goal({}, { targetDate: null })] }} onAddHours={onAddHours} moveDream={moveDream} />);
    expect(await screen.findByText('chart', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText('Your hours: 5 h a week')).toBeInTheDocument();
    expect(screen.getByText('After these weeks: 12 h more.')).toBeInTheDocument();
    await click('Show as a table');
    const table = screen.getByRole('table', { name: 'Hours in each week' });
    expect(within(table).getByRole('row', { name: 'Jan 4, 2027 · Too full 2 h 6 h 8 h' })).toBeInTheDocument();
    expect(screen.getByText('2 items have no hours and 1 have no date, so they are not in the chart.')).toBeInTheDocument();
    await click('Add hours');
    expect(onAddHours).toHaveBeenCalled();
    await click('Add dates');
    expect(screen.getByRole('switch', { name: 'Problems only' })).toBeChecked();

    expect(screen.getByText('1 week has more work than your hours.')).toBeInTheDocument();
    await click('I have more hours');
    expect(document.activeElement).toBe(screen.getByRole('spinbutton', { name: 'Hours a week' }));
    await click('Give me more time');
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Apply' }));
    await click('Move the date');
    expect(proposePlanDates).toHaveBeenCalledWith('t', 5, 'MORE_TIME');
    expect(moveDream).toHaveBeenCalledWith('2027-09-30');
    await click("It's fine as it is");
    expect(current().keepFullWeeks).toBe(true);
    expect(screen.queryByRole('button', { name: 'Spread the work' })).not.toBeInTheDocument();
    await click('Show the choices again');
    expect(screen.getByRole('button', { name: 'Spread the work' })).toBeInTheDocument();
  });

  it('saves hours and days to the account with Undo, on When and in Settings (FR-76-34)', async () => {
    vi.mocked(getPlanCapacity).mockResolvedValue({ hoursPerWeek: 5, planned: [], workDays: ['MON', 'WED'] });
    vi.mocked(savePlanCapacity).mockImplementation((_token, hoursPerWeek, workDays) => Promise.resolve({ hoursPerWeek, workDays, planned: [] }));
    render(<PlanHoursCard token="t" />);
    const field = await screen.findByRole('spinbutton', { name: 'Hours a week' });
    expect(screen.getByRole('button', { name: 'Monday' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.clear(field);
    await userEvent.type(field, '200{Enter}');
    expect(screen.getByText('Enter hours between 0.5 and 100.')).toBeInTheDocument();
    await userEvent.clear(field);
    await userEvent.type(field, '8{Enter}');
    expect(savePlanCapacity).toHaveBeenLastCalledWith('t', 8, ['MON', 'WED']);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(field).toHaveValue(5));
    await click('Monday');
    expect(savePlanCapacity).toHaveBeenLastCalledWith('t', 5, ['WED']);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Wednesday' })).toHaveAttribute('aria-disabled', 'true'));
    await userEvent.click(screen.getByRole('combobox', { name: 'Days you work on your plans' }));
    await userEvent.click(screen.getByRole('option', { name: 'Every day' }));
    expect(savePlanCapacity).toHaveBeenLastCalledWith('t', 5, ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);
  });

  it('shows where each review appears, its next date and the reminder state (FR-76-39, FR-76-40)', async () => {
    render(<Harness initial={{ goals: [goal()], reviewRhythm: rhythm }} />);
    expect(screen.getByText('Suggested for a 6-month plan.')).toBeInTheDocument();
    expect(screen.getByText('Next: Sunday, January 10, 2027')).toBeInTheDocument();
    expect(screen.getByText('Next: Monday, February 1, 2027')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Turn on in Settings (opens in a new tab)' })).toHaveAttribute('target', '_blank');
    await userEvent.click(screen.getByRole('combobox', { name: 'Monthly review' }));
    await userEvent.click(screen.getByRole('option', { name: 'Last day' }));
    expect(current().reviewRhythm?.monthlyDay).toBe(31);
    expect(screen.getByText('Next: Sunday, January 31, 2027')).toBeInTheDocument();
    await click('Use the suggested rhythm');
    expect(current().reviewRhythm).toEqual(rhythm);
  });

  it('suggests a rhythm again when every review is off (FR-76-40)', async () => {
    vi.mocked(getReminderSettings).mockResolvedValue({ enabled: true } as never);
    render(<Harness initial={{ goals: [goal()], reviewRhythm: { daily: false, weeklyDay: null, monthlyDay: null, quarterly: false } }} />);
    expect(screen.getByText('No reviews chosen. Looking back once a week helps most plans stay on track.')).toBeInTheDocument();
    expect(await screen.findByText('Reminder emails: on')).toBeInTheDocument();
    await click('Use the suggested rhythm');
    expect(current().reviewRhythm).toEqual(rhythm);
  });

  it('works out the next review dates, the items without hours, and leaves later edits alone', () => {
    const all: ReviewRhythmChoice = { daily: false, weeklyDay: 'WED', monthlyDay: 31, quarterly: true };
    const iso = (date?: Date) => date && `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const on = (date: string) => Object.values(nextReviews(all, new Date(`${date}T12:00:00`))).map(iso);
    expect(on('2027-02-03')).toEqual([undefined, '2027-2-3', '2027-2-28', '2027-4-1']);
    expect(on('2027-10-01')).toEqual([undefined, '2027-10-6', '2027-10-31', '2027-10-1']);
    expect(iso(nextReviews({ ...all, monthlyDay: 5 }, new Date('2027-12-20T12:00:00')).monthly)).toBe('2028-1-5');

    const content = { goals: [goal({}, { tasks: [task(), task({ key: 't2', estimatedHours: 1 })] }, { estimatedHours: 2 }, {})] };
    expect(itemsWithoutHours(content).map((item) => item.key)).toEqual(['t1', 's3']);
    const change = [{ itemType: 'STEP' as const, itemKey: 's1', goalKey: 'g1', from: '2027-02-09', to: '2027-02-20' }];
    expect(applyDateChanges(content, change).goals[0].steps[0].targetDate).toBe('2027-02-10');
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as cohortApi from '../api/cohortApi';
import * as dailyPlanApi from '../api/dailyPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as followUpApi from '../api/followUpApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { aDream, aGoal, aStep, aTask } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { DailyPlan, DailyPlanItem } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { TodayPage } from './TodayPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/cohortApi');
vi.mock('../api/dailyPlanApi');
vi.mock('../api/dreamApi');
vi.mock('../api/followUpApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../components/growth/DailyLogTodayCard', () => ({
  DailyLogTodayCard: ({ visible }: { visible: boolean }) => (visible ? <div>Daily Log card</div> : null),
}));

const TODAY = localDateIso();
const empty: DailyPlan = {
  date: TODAY, items: [], late: [], dueToday: [], doneToday: [], nextDue: null, dailyReviewId: null, attitude: null, habits: [],
  weeklyReviewDue: false, lastWeeklyReviewDate: null, undatedStepCount: 0,
};
const bank: DailyPlanItem = {
  kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', owner: 'Me', priority: 'HIGH', dueDate: TODAY, status: 'NOT_STARTED',
  overdue: false, dreamId: 4, dreamTitle: 'Own a home', progressPercent: 0,
};
const blue = () => [...document.querySelectorAll('.MuiButton-contained.MuiButton-colorPrimary')].map((button) => button.textContent);
const block = (name: string) => screen.findByRole('region', { name });

describe('Today in the first minutes (V99 FR-99-12 to FR-99-16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(dailyPlanApi.getDailyPlan).mockResolvedValue(empty);
    vi.mocked(dailyPlanApi.getTodayPreferences).mockResolvedValue({ hiddenBlocks: [], startOnToday: false });
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
    vi.mocked(aiPlanApi.listSlippingSteps).mockResolvedValue([]);
    vi.mocked(cohortApi.listMyCoachComments).mockResolvedValue([]);
    vi.mocked(followUpApi.listFollowUps).mockResolvedValue([]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([]);
  });

  it('welcomes a person without a dream: one blue button, and nothing to log, check or close (AC-99-06)', async () => {
    renderPage(<TodayPage />);
    const welcome = await block("Welcome. Let's turn one dream into a plan.");
    expect(within(welcome).getAllByRole('listitem').map((item) => item.textContent))
      .toEqual(['Choose a part of your life', 'Describe the dream', 'Add goals and first tasks']);
    expect(blue()).toEqual(['Start my first dream']);
    for (const text of ['Daily Log card', 'Close the day', 'Nothing is due today.', 'Create your first dream']) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
    expect(screen.queryByTestId('day-summary')).not.toBeInTheDocument();
    expect(screen.queryByText(/ due/)).not.toBeInTheDocument();
    // D-99-3: Your day stands below it.
    expect(welcome.compareDocumentPosition(screen.getByRole('region', { name: 'Your day' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // NFR-99-04: one small request, no more.
    expect(dreamApi.listDreams).toHaveBeenCalledTimes(1);
    expect(taskApi.listTasks).not.toHaveBeenCalled();
    await userEvent.click(within(welcome).getByRole('button', { name: 'Start my first dream' }));
    expect(currentLocation()).toBe('/plan/new');
  });

  it('stays hidden after Hide, with the guide still one link away', async () => {
    const first = renderPage(<TodayPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Hide' }));
    expect(screen.queryByText(/^Welcome/)).not.toBeInTheDocument();
    first.unmount();
    renderPage(<TodayPage />);
    expect(await screen.findByRole('link', { name: 'Create your first dream' })).toHaveAttribute('href', '/plan/new');
    expect(screen.queryByText(/^Welcome/)).not.toBeInTheDocument();
    expect(screen.queryByText('Daily Log card')).not.toBeInTheDocument();
  });

  it.each([
    ['goals', [], [], 'Add goals', 'GOALS', 'Goals Not done'],
    ['steps', [aGoal({ id: 5, dreamId: 4 })], [], 'Add steps', 'STEPS', 'Goals Done'],
    ['a task', [aGoal({ id: 5, dreamId: 4 })], [aStep({ goalId: 5 })], 'Add my first task', 'TASKS', 'Steps Done'],
  ])('shows Your first plan and leads to %s next (AC-99-08)', async (_next, goals, steps, button, stage, line) => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 3, archived: true }), aDream({ id: 4, current: true })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue(goals);
    vi.mocked(stepApi.listSteps).mockResolvedValue(steps);
    renderPage(<TodayPage />);
    const own = await block('Your first plan');
    const lines = within(own).getAllByRole('listitem').map((item) => item.textContent?.replaceAll(/\s+/g, ' ').trim());
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('✓ Your dream Done');
    expect(lines.some((text) => text?.endsWith(line))).toBe(true);
    expect(lines[3]).toBe('○ Your first task Not done');
    expect(screen.queryByText('Create your first dream')).not.toBeInTheDocument();
    expect(screen.getByText('Daily Log card')).toBeInTheDocument();
    expect(blue()).toEqual([button]);
    await userEvent.click(within(own).getByRole('button', { name: button }));
    expect(currentLocation()).toBe(`/dreams/4/build?stage=${stage}`);
  });

  it('is gone once the first task exists, and never asks again on this browser (AC-99-09)', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 4 })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask()]);
    const first = renderPage(<TodayPage />);
    expect(await screen.findByText('Nothing is due today.')).toBeInTheDocument();
    expect(screen.queryByText('Your first plan')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the plan' })).toBeInTheDocument();
    first.unmount();
    vi.mocked(dreamApi.listDreams).mockClear();
    renderPage(<TodayPage />);
    await screen.findByText('Nothing is due today.');
    expect(dreamApi.listDreams).not.toHaveBeenCalled();
  });

  it('leaves Today as it was for a person with work on it, and when the answer cannot be read (AC-99-12)', async () => {
    vi.mocked(dailyPlanApi.getDailyPlan).mockResolvedValue({ ...empty, items: [bank], dueToday: [bank] });
    const first = renderPage(<TodayPage />);
    expect(await screen.findByTestId('day-summary')).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem('vms.firstPlan.1')).toBe('done'));
    expect(screen.queryByText(/^Welcome/)).not.toBeInTheDocument();
    first.unmount();

    localStorage.clear();
    vi.mocked(dailyPlanApi.getDailyPlan).mockResolvedValue(empty);
    vi.mocked(dreamApi.listDreams).mockRejectedValue(new Error('Offline'));
    renderPage(<TodayPage />);
    expect(await screen.findByTestId('day-summary')).toBeInTheDocument();
    expect(screen.queryByText(/^Welcome/)).not.toBeInTheDocument();
  });

  it('keeps Hide for Your first plan too', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 4 })]);
    const first = renderPage(<TodayPage />);
    await userEvent.click(within(await block('Your first plan')).getByRole('button', { name: 'Hide' }));
    expect(screen.queryByText('Your first plan')).not.toBeInTheDocument();
    first.unmount();
    renderPage(<TodayPage />);
    expect(await screen.findByText('Nothing is due today.')).toBeInTheDocument();
    expect(screen.queryByText('Your first plan')).not.toBeInTheDocument();
  });
});

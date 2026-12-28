import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { taskFrom } from '../components/growth/AddToPlan';
import { InPlaceContext, type FormTarget } from '../components/in-place/InPlaceContext';
import { GoalSetbacksLine } from '../components/record-detail/GoalSetbacksLine';
import { renderPage } from '../test/render';
import type { ChainPlan, CriticismEntry, EntryPrivacy, EntryTask, Setback } from '../types/growth';
import { ChainPlansPage } from './ChainPlansPage';
import { CriticismLogPage } from './CriticismLogPage';
import { SetbacksPage } from './SetbacksPage';

vi.mock('../api/growthApi');
vi.mock('../api/goalApi');
vi.mock('../api/visionAreaApi');

const setback = (id: number, more: Partial<Setback> = {}): Setback => ({
  id, entryDate: '2026-12-10', whatHappened: `Attempt ${id}`, nextTry: 'Send the outline', goalId: 7, status: 'OPEN', ...more,
});
const linked: EntryTask = { entryId: 1, taskId: 40, title: 'Send the outline', status: 'IN_PROGRESS', dueDate: '2027-01-03', archived: false };
const privacy = (coachName: string | null) => ({
  coachName, coachReadsJournals: false, dreamCoachReadsJournals: false, assistantReadsPlan: false,
  assistantReadsReflections: false, assistantReadsCriticism: false, planApps: [], reflectionApps: [], criticismApps: [],
}) satisfies EntryPrivacy;

const show = vi.fn();
const openForm = vi.fn<(target: FormTarget) => void>();
const inApp = (page: React.ReactElement) => renderPage(<InPlaceContext.Provider value={{ show, openForm }}>{page}</InPlaceContext.Provider>);
const asked = () => openForm.mock.calls[0][0];

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  vi.mocked(goalApi.listGoals).mockResolvedValue([]);
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
  vi.mocked(growthApi.getEntryPrivacy).mockResolvedValue(privacy(null));
  vi.mocked(growthApi.listEntryTasks).mockResolvedValue([]);
});

describe('Add to my plan (FR-107-11 to FR-107-14)', () => {
  it('opens the task form with the words, remembers the task and offers the way to it and back', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1), setback(2, { nextTry: '' })]);
    inApp(<SetbacksPage />);
    // Only the entry with a next try has the button.
    const add = await screen.findByRole('button', { name: 'Add to my plan' });
    await userEvent.click(add);
    await waitFor(() => expect(openForm).toHaveBeenCalled());
    const params = new URLSearchParams(asked().search);
    expect(params.get('title')).toBe('Send the outline');
    expect(params.get('dueDate')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(asked().fromEntry).toEqual({ key: 'SETBACK-1', goalId: 7, hasCoach: false });

    vi.mocked(growthApi.listEntryTasks).mockResolvedValue([linked]);
    asked().onCreated?.(40);
    expect(await screen.findByText('In your plan: "Send the outline" · In progress · due 3 Jan 2027')).toBeInTheDocument();
    expect(growthApi.setEntryTask).toHaveBeenCalledWith('token', 'SETBACK', 1, 40);
    expect(screen.queryByRole('button', { name: 'Add to my plan' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Back to the entry' }));
    await waitFor(() => expect(document.getElementById('log-entry-1')).toHaveFocus());
    await userEvent.click(screen.getByRole('button', { name: 'Open the task Send the outline' }));
    expect(show).toHaveBeenCalledWith('task', 40);
  });

  it('says that the entry could not remember the task, and tries again', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1)]);
    vi.mocked(growthApi.setEntryTask).mockRejectedValueOnce(new Error('Server down')).mockResolvedValue(undefined);
    inApp(<SetbacksPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add to my plan' }));
    await waitFor(() => expect(openForm).toHaveBeenCalled());
    asked().onCreated?.(40);
    expect(await screen.findByText('The task is saved, but this entry could not remember it. Server down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Added to your plan.')).toBeInTheDocument();
  });

  it('warns about the coach, also when it is not known whether there is one', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1)]);
    vi.mocked(growthApi.getEntryPrivacy).mockResolvedValueOnce(privacy('Dara')).mockResolvedValueOnce(privacy('Dara'))
      .mockRejectedValue(new Error('Down'));
    inApp(<SetbacksPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add to my plan' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add to my plan' }));
    await waitFor(() => expect(openForm).toHaveBeenCalledTimes(2));
    expect(openForm.mock.calls.map(([target]) => target.fromEntry?.hasCoach)).toEqual([true, true]);
  });

  it('says that the task is archived and offers a new one', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1)]);
    vi.mocked(growthApi.listEntryTasks).mockResolvedValue([{ ...linked, archived: true }]);
    inApp(<SetbacksPage />);
    expect(await screen.findByText('The task "Send the outline" is archived.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to my plan' })).toBeInTheDocument();
  });

  it('cuts long words at a space and keeps all of them in the description', () => {
    const long = 'word '.repeat(80).trim();
    const params = new URLSearchParams(taskFrom(long, '2026-12-28'));
    expect(params.get('title')!.length).toBeLessThanOrEqual(220);
    expect(params.get('title')).toMatch(/word…$/);
    expect(params.get('description')).toBe(long);
    expect(params.get('dueDate')).toBe('2027-01-04');
  });
});

it('ticks the change that was made, with its day (FR-107-16)', async () => {
  const entry: CriticismEntry = { id: 5, entryDate: '2026-12-10', source: 'Dara', whatSaid: 'Too long', changePlanned: 'Cut it' };
  vi.mocked(growthApi.listCriticism).mockResolvedValueOnce([entry]).mockResolvedValue([{ ...entry, changeMadeOn: '2026-12-20' }]);
  vi.mocked(growthApi.setCriticismChangeMade).mockRejectedValueOnce(new Error('Server down')).mockResolvedValue(entry);
  inApp(<CriticismLogPage />);
  await userEvent.click(await screen.findByRole('checkbox', { name: 'I made this change' }));
  expect(await screen.findByText('This could not be saved. Server down')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('checkbox', { name: 'I made this change' }));
  expect(growthApi.setCriticismChangeMade).toHaveBeenLastCalledWith('token', 5, true, expect.stringMatching(/^\d{4}-/));
  await userEvent.click(await screen.findByRole('checkbox', { name: 'I made this change. Made on 20 Dec 2026' }));
  expect(growthApi.setCriticismChangeMade).toHaveBeenLastCalledWith('token', 5, false, undefined);
});

describe('Chain Plans (FR-107-17, FR-107-18)', () => {
  const plan = (more: Partial<ChainPlan>): ChainPlan => ({
    id: 1, chainKey: 'fearScore', number: 2, focus: false, score: 8, limitingBelief: null, counterStatement: null, weekAction: null,
    status: 'NOT_STARTED', innerBlockers: [], weekStart: '2026-12-21', ...more,
  });
  const fear = plan({ weekAction: 'Ask one person', weekActionId: 11, status: 'IN_PROGRESS' });
  const vision = plan({ chainKey: 'visionScore', number: 6, lastWeekAction: 'Write one page',
    earlierWeeks: [{ id: 9, weekStart: '2026-12-14', actionText: 'Write one page', done: false }] });

  it('opens one plan and shows the others in one line, with one solid button', async () => {
    vi.mocked(growthApi.listChainPlans).mockResolvedValue([vision, fear]);
    inApp(<ChainPlansPage />);
    const open = within(await screen.findByTestId('chain-plan-fearScore'));
    expect(open.getByRole('textbox', { name: "This week's action (Week of 21 Dec 2026)" })).toHaveValue('Ask one person');
    expect(screen.getAllByRole('button', { name: 'Save plan' })).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: /^6\. Unclear vision/ }));
    expect(open.getByText('In progress · Ask one person')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Save plan' })).toHaveLength(1);

    const other = within(screen.getByTestId('chain-plan-visionScore'));
    expect(other.getByText('Last week: Write one page')).toBeInTheDocument();
    await userEvent.click(other.getByRole('button', { name: 'Use again' }));
    expect(other.getByRole('textbox', { name: /^This week's action/ })).toHaveValue('Write one page');
    // Not saved yet, so there is nothing to tick.
    expect(other.queryByRole('checkbox', { name: 'Done' })).not.toBeInTheDocument();
    await userEvent.click(other.getByRole('button', { name: /^Earlier weeks/ }));
    expect(other.getByText('Week of 14 Dec 2026: Write one page · Not done')).toBeInTheDocument();
    // Closing keeps what was typed, and does not offer it as if it were lost.
    await userEvent.click(other.getByRole('button', { name: /^6\./ }));
    await userEvent.click(other.getByRole('button', { name: /^6\./ }));
    expect(other.getByRole('textbox', { name: /^This week's action/ })).toHaveValue('Write one page');
    expect(screen.queryByTestId('draft-restore')).not.toBeInTheDocument();
  });

  it('ticks this week\'s action and shows a refusal', async () => {
    vi.mocked(growthApi.listChainPlans).mockResolvedValue([fear]);
    vi.mocked(growthApi.setWeekActionDone).mockRejectedValueOnce(new Error('Server down')).mockResolvedValue([{ ...fear, weekActionDone: true }]);
    inApp(<ChainPlansPage />);
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Done' }));
    expect(await screen.findByText('This could not be saved. Server down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Done' }));
    expect(growthApi.setWeekActionDone).toHaveBeenLastCalledWith('token', 11, true);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Done' })).toBeChecked());
  });
});

describe('The line on a goal (FR-107-20)', () => {
  it('counts the entries of this goal and leads to them', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1), setback(2, { status: 'COMPLETE' }), setback(3, { goalId: 8 })]);
    renderPage(<GoalSetbacksLine token="token" goalId={7} />);
    expect(await screen.findByRole('link', { name: 'Setbacks and attempts: 2, 1 open' })).toHaveAttribute('href', '/setbacks?goalId=7');
  });

  it('is not there without an entry, or when the log cannot be read', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValueOnce([setback(3, { goalId: 8 })]).mockRejectedValue(new Error('Down'));
    renderPage(<><GoalSetbacksLine token="token" goalId={7} /><GoalSetbacksLine token="token" goalId={9} /></>);
    await waitFor(() => expect(growthApi.listSetbacks).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

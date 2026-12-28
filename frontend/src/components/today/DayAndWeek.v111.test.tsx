import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDailyPlan } from '../../api/dailyPlanApi';
import { getDailyLog } from '../../api/growthApi';
import { getReview } from '../../api/reviewApi';
import { getTask, planTasksWeek, updateTask } from '../../api/taskApi';
import { ToastProvider } from '../../context/ToastContext';
import type { DailyPlan, DailyPlanItem, DayHours, TaskItem } from '../../types/vision';
import { CloseDayDialog } from './CloseDayDialog';
import { DayLoad } from './DayLoad';
import { DayPanel } from './DayPanel';
import { PlanMyDayDialog } from './PlanMyDayDialog';
import { comingUpLabel, dayFill, EMPTY_GROUPS, planCandidates, type DayGroups } from './todayModel';
import { TodayRow } from './TodayRow';
import { useTodayDay } from './useTodayDay';
import { WeekStrip } from './WeekStrip';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { id: 1, fullName: 'Me' } }) }));
vi.mock('../../hooks/useHideWisdom', () => ({ useHideWisdom: () => ({ hidden: false }) }));
vi.mock('../../api/dailyPlanApi', () => ({ getDailyPlan: vi.fn(), saveDailyFocus: vi.fn() }));
vi.mock('../../api/stepApi', () => ({ getStep: vi.fn(), updateStep: vi.fn(), updateStepStatus: vi.fn() }));
vi.mock('../../api/taskApi', () => ({ getTask: vi.fn(), updateTask: vi.fn(), updateTaskStatus: vi.fn(), planTasksWeek: vi.fn() }));
vi.mock('../../api/aiPlanApi', () => ({ savePlanCapacity: vi.fn() }));
vi.mock('../../api/gratitudeEntryApi', () => ({ createGratitudeEntry: vi.fn() }));
vi.mock('../../api/growthApi', () => ({ getDailyLog: vi.fn(), saveDailyLog: vi.fn() }));
vi.mock('../../api/reviewApi', () => ({ createReview: vi.fn(), getReview: vi.fn(), updateReview: vi.fn() }));

/** Tuesday 5 January 2027; its Thursday, its Saturday, and the Monday after. */
const TODAY = '2027-01-05';
const THURSDAY = '2027-01-07';
const SATURDAY = '2027-01-09';
const MONDAY = '2027-01-04';

const item = (id: number, title: string, more: Partial<DailyPlanItem> = {}): DailyPlanItem => ({
  kind: 'TASK', id, code: `T-${id}`, title, owner: 'Me', priority: 'MEDIUM', dueDate: '2027-01-26', status: 'NOT_STARTED', overdue: false,
  dreamId: 1, dreamTitle: 'Own a home', details: { helpers: 0, helpersAsked: 0 }, ...more,
});
const hours = (value: number) => ({ details: { helpers: 0, helpersAsked: 0, estimatedHours: value } });
const day = (date: string, due: number, plannedHours: number, workDay = true): DayHours => ({ date, due, plannedHours, unestimated: 0, workDay });
const wrap = (node: React.ReactNode) => render(<MemoryRouter><ToastProvider>{node}</ToastProvider></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
});

describe('Planned work on Today (V111, FR-111-09 to FR-111-13)', () => {
  it('counts what is planned in the folded line', () => {
    expect(comingUpLabel([item(1, 'A', { plannedThisWeek: true }), item(2, 'B')])).toBe('2 coming up this week · 1 planned');
    expect(comingUpLabel([item(2, 'B')])).toBe('1 coming up this week');
  });

  it('offers planned work in Plan my day after late and due, before the rest', () => {
    const groups: DayGroups = { ...EMPTY_GROUPS,
      late: [item(1, 'Late', { dueDate: '2027-01-02' })], dueToday: [item(2, 'Due', { dueDate: TODAY })],
      inProgress: [item(3, 'Started, due soon', { dueDate: '2027-01-06' })],
      comingUp: [item(4, 'Planned, due later', { plannedThisWeek: true }), item(5, 'Soon', { dueDate: '2027-01-08' })] };
    expect(planCandidates(groups).map((row) => row.id)).toEqual([1, 2, 4, 3, 5]);
  });

  it('marks a planned row and takes it out, or plans it, from its menu; Undo gives the week back', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ date: TODAY, items: [], habits: [], weeklyReviewDue: false, undatedStepCount: 0,
      late: [], dueToday: [], doneToday: [],
      groups: { focus: [], stuck: [], waiting: [], inProgress: [], comingUp: [item(4, 'Order the sign', { plannedThisWeek: true, plannedWeek: MONDAY }),
        item(5, 'Paint', { kind: 'STEP', plannedWeek: '2027-01-11' })] } } as unknown as DailyPlan);
    vi.mocked(planTasksWeek).mockResolvedValue(undefined);
    function Rows() {
      const today = useTodayDay('token', TODAY);
      return (
        <ul>
          {today.groups.comingUp.map((row) => (
            <TodayRow key={row.id} item={row} today={TODAY} group="comingUp" busy={false} onDone={vi.fn()} onStart={vi.fn()} onMove={vi.fn()}
              onMoveInDialog={vi.fn()} onBlocked={vi.fn()} onOpen={vi.fn()} onPlanWeek={today.planForWeek} error={today.rowErrors[`${row.kind}-${row.id}`]} />
          ))}
        </ul>
      );
    }
    wrap(<Rows />);
    const row = (await screen.findByText('Order the sign')).closest('li')!;
    expect(within(row).getByText('Planned this week')).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: /More|actions/i }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Take out of this week' }));
    expect(planTasksWeek).toHaveBeenLastCalledWith('token', [4], '', []);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(planTasksWeek).toHaveBeenLastCalledWith('token', [4], MONDAY, []);

    const step = screen.getByText('Paint').closest('li')!;
    expect(within(step).queryByText('Planned this week')).not.toBeInTheDocument();
    await userEvent.click(within(step).getByRole('button', { name: /More|actions/i }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Plan for this week' }));
    expect(planTasksWeek).toHaveBeenLastCalledWith('token', [], MONDAY, [5]);
  });
});

describe('The coming days (V111, FR-111-14 to FR-111-17)', () => {
  const week = ['2027-01-04', TODAY, '2027-01-06', THURSDAY, '2027-01-08', SATURDAY, '2027-01-10']
    .map((date, index) => ({ date, done: index, closed: index === 0, items: [], due: date === THURSDAY ? 4 : 0 }));

  it('reads a coming day as one sentence and opens it; a past day still opens its done list', async () => {
    const onOpenDay = vi.fn();
    wrap(<WeekStrip week={week} today={TODAY} onOpenDay={onOpenDay} />);
    expect(screen.getByRole('heading')).toHaveTextContent('4 still due');
    await userEvent.click(screen.getByRole('button', { name: /^Thursday.*January 7.*: 4 due$/ }));
    expect(onOpenDay).toHaveBeenCalledWith(THURSDAY);
    await userEvent.click(screen.getByRole('button', { name: /^Monday.*: 0 done, day closed$/ }));
    expect(screen.getByText('Nothing marked done that day.')).toBeInTheDocument();
    expect(onOpenDay).toHaveBeenCalledTimes(1);
  });

  it('keeps a coming day quiet while the server sends no number', () => {
    wrap(<WeekStrip week={week.map(({ due: _due, ...rest }) => rest)} today={TODAY} onOpenDay={vi.fn()} />);
    expect(screen.getByRole('button', { name: /^Thursday/ })).toBeDisabled();
  });

  it('says how full a day is in words', () => {
    expect(dayFill(day(THURSDAY, 2, 7), 4)).toBe('Full: about 7 h of 4 h');
    expect(dayFill(day(THURSDAY, 2, 3), 4)).toBe('about 3 h of 4 h');
    expect(dayFill(day(SATURDAY, 1, 3, false), 4)).toBe('about 3 h planned');
    expect(dayFill(day(THURSDAY, 1, 3), null)).toBe('about 3 h planned');
  });

  const planOf = (more: object) => ({ date: THURSDAY, items: [], habits: [], weeklyReviewDue: false, undatedStepCount: 0,
    late: [item(9, 'Late by then', { dueDate: '2027-01-06' })], dueToday: [item(1, 'Call the bank', { dueDate: THURSDAY, ...hours(5) })], doneToday: [],
    groups: { focus: [], stuck: [item(2, 'Get the letter', { dueDate: THURSDAY, status: 'BLOCKED' })], waiting: [], inProgress: [], comingUp: [] },
    load: { plannedHours: 0, unestimated: 0, dailyHours: 4 }, dayHours: day(THURSDAY, 2, 5), ...more }) as unknown as DailyPlan;

  it('shows everything due that day with its hours, and a move tells the page under it (FR-111-15)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(planOf({}));
    vi.mocked(getTask).mockResolvedValue({ id: 1, title: 'Call the bank', dueDate: THURSDAY } as TaskItem);
    vi.mocked(updateTask).mockResolvedValue({} as TaskItem);
    const onChanged = vi.fn();
    wrap(<DayPanel token="token" date={THURSDAY} today={TODAY} onOpen={vi.fn()} onChanged={onChanged} />);
    expect(await screen.findByTestId('day-hours')).toHaveTextContent('Full: about 5 h of 4 h · 1 item without an estimate');
    const list = screen.getByTestId('tomorrow-list');
    expect(within(list).getByText('Get the letter')).toBeInTheDocument();
    expect(within(list).queryByText('Late by then')).not.toBeInTheDocument();
    await userEvent.click(within(within(list).getByText('Call the bank').closest('li')!).getByRole('button', { name: /Move|More|actions/i }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Move to the next day' }));
    await waitFor(() => expect(updateTask).toHaveBeenCalledWith('token', 1, expect.objectContaining({ dueDate: '2027-01-08' })));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());

    // Said in the panel, where the keyboard reaches it. A refused Undo says why there too.
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Moved to Fri/));
    vi.mocked(updateTask).mockRejectedValueOnce(new Error('Server busy'));
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Server busy'));
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('gives a moved item its day back from the panel (NFR-111-03)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(planOf({}));
    vi.mocked(getTask).mockResolvedValue({ id: 1, title: 'Call the bank', dueDate: THURSDAY } as TaskItem);
    vi.mocked(updateTask).mockResolvedValue({} as TaskItem);
    const onChanged = vi.fn();
    wrap(<DayPanel token="token" date={THURSDAY} today={TODAY} onOpen={vi.fn()} onChanged={onChanged} />);
    await userEvent.click(within((await screen.findByText('Call the bank')).closest('li')!).getByRole('button', { name: /Move|More|actions/i }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Move to the next day' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(2));
    expect(updateTask).toHaveBeenLastCalledWith('token', 1, expect.objectContaining({ dueDate: THURSDAY }));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('names a day off, and an empty day (FR-111-16)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(planOf({ dayHours: day(SATURDAY, 0, 0, false) }));
    wrap(<DayPanel token="token" date={SATURDAY} today={TODAY} onOpen={vi.fn()} />);
    expect(await screen.findByText(/^Saturday.* · not a working day$/)).toBeInTheDocument();
    expect(screen.getByText('Nothing is due that day.')).toBeInTheDocument();
  });

  it('says in Move some how full the days are, and offers the coming seven (FR-111-17)', async () => {
    const onMove = vi.fn();
    const late = item(1, 'Sort receipts', { dueDate: '2027-01-02' });
    const comingDays = ['2027-01-06', THURSDAY, '2027-01-08', SATURDAY, '2027-01-10', '2027-01-11', '2027-01-12']
      .map((date) => day(date, 1, date === '2027-01-06' ? 7 : 2, date !== SATURDAY && date !== '2027-01-10'));
    wrap(<DayLoad token="token" today={TODAY} plannedHours={9} unestimated={0} dailyHours={4} comingDays={comingDays} movable={[late]}
      busy={new Set()} onMove={onMove} onHoursSaved={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Move some' }));
    expect(screen.getByTestId('move-some-fill')).toHaveTextContent('Tomorrow: Full: about 7 h of 4 h');
    expect(screen.getByTestId('move-some-fill')).toHaveTextContent(/Next week, Mon.*11.*: about 2 h of 4 h/);
    await userEvent.click(screen.getByRole('button', { name: 'Pick a day for Sort receipts' }));
    const days = within(screen.getByRole('list', { name: 'Pick a day for Sort receipts' })).getAllByRole('button');
    expect(days).toHaveLength(7);
    expect(days[3]).toHaveTextContent('about 2 h planned · not a working day');
    await userEvent.click(days[1]);
    expect(onMove).toHaveBeenCalledWith(late, THURSDAY);
    expect(screen.queryByRole('list', { name: 'Pick a day for Sort receipts' })).not.toBeInTheDocument();
  });
});

describe('Nothing typed or picked is lost (V111, FR-111-27)', () => {
  const groups: DayGroups = { ...EMPTY_GROUPS, dueToday: [item(1, 'Call the bank', { dueDate: TODAY }), item(2, 'Buy paint', { dueDate: TODAY })] };

  it('keeps the picks of Plan my day until they are saved', async () => {
    const dialog = (onSave = vi.fn().mockResolvedValue(undefined)) => wrap(
      <PlanMyDayDialog date={TODAY} groups={groups} yesterdayFocus={[]} onSave={onSave} onClose={vi.fn()} />);
    const first = dialog();
    await userEvent.click(screen.getByRole('checkbox', { name: /Buy paint/ }));
    first.unmount();

    const onSave = vi.fn().mockResolvedValue(undefined);
    const second = dialog(onSave);
    expect(screen.getByRole('checkbox', { name: /Buy paint/ })).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Restore my picks' }));
    expect(screen.getByRole('checkbox', { name: /Buy paint/ })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: /^(Save|Start)/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith([{ kind: 'TASK', id: 2 }]));
    second.unmount();
    dialog();
    expect(screen.queryByTestId('draft-restore')).not.toBeInTheDocument();
  });

  const record = { done: [], late: [], blocked: [], movedOrStarted: [], firstTomorrow: null };
  const close = (reviewId?: number) => wrap(<CloseDayDialog token="token" date={TODAY} reviewId={reviewId} day={record} onClose={vi.fn()} onSaved={vi.fn()} />);

  it('keeps one changed answer of Close the day, and nothing when nothing changed', async () => {
    vi.mocked(getDailyLog).mockRejectedValue(new Error('off'));
    const untouched = close();
    await screen.findByRole('textbox', { name: 'What is blocked?' });
    untouched.unmount();
    expect(sessionStorage).toHaveLength(0);

    const first = close();
    await userEvent.type(await screen.findByRole('textbox', { name: 'What is blocked?' }), 'The loan');
    first.unmount();
    close();
    await userEvent.click(await screen.findByRole('button', { name: 'Restore what you typed' }));
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'What is blocked?' }).value).toContain('The loan');
  });

  it('keeps a changed answer of a day that was closed already', async () => {
    vi.mocked(getDailyLog).mockRejectedValue(new Error('off'));
    vi.mocked(getReview).mockResolvedValue({ id: 7, summary: 'Saved words', reviewType: 'DAILY' } as never);
    const first = close(7);
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'What task moved forward?' })).toHaveValue('Saved words'));
    expect(sessionStorage).toHaveLength(0);
    await userEvent.type(screen.getByRole('textbox', { name: 'What task moved forward?' }), ' and more');
    first.unmount();
    close(7);
    await userEvent.click(await screen.findByRole('button', { name: 'Restore what you typed' }));
    expect(screen.getByRole('textbox', { name: 'What task moved forward?' })).toHaveValue('Saved words and more');
  });
});

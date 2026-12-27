import { act, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { ToastProvider } from '../context/ToastContext';
import { aDream, aGoal, aStep, aTask } from '../test/builders';
import { useTimelineReschedule } from './useTimelineReschedule';

vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');

const wrapper = ({ children }: { children: ReactNode }) => <ToastProvider>{children}</ToastProvider>;
const task = aTask({ id: 30, stepId: 20, title: 'Search PubMed', startDate: '2026-12-01', dueDate: '2026-12-10', owner: 'Mony', progressPercent: 40 });
const step = aStep({ id: 20, goalId: 10, title: 'Search literature', targetDate: '2027-01-31' });

describe('useTimelineReschedule (TL-FR-39 to TL-FR-41)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(taskApi.updateTask).mockResolvedValue(task);
    vi.mocked(stepApi.updateStep).mockResolvedValue(step);
  });

  it('saves a task’s new dates with everything else unchanged, then offers Undo', async () => {
    const reload = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], reload), { wrapper });

    await act(() => result.current({ kind: 'task', id: 30, startDate: '2026-12-03', dueDate: '2026-12-12' }));

    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 30, expect.objectContaining({
      stepId: 20, title: 'Search PubMed', owner: 'Mony', progressPercent: 40, startDate: '2026-12-03', dueDate: '2026-12-12',
    }));
    expect(reload).toHaveBeenCalledTimes(1);
    // FR-49-11: the date in words, not 2026-12-12.
    expect(screen.getByText(/^Moved Search PubMed to Sat, Dec 12(, 2026)?\.$/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(taskApi.updateTask).toHaveBeenLastCalledWith('token', 30, expect.objectContaining({ startDate: '2026-12-01', dueDate: '2026-12-10' }));
  });

  it('saves a step’s new target date', async () => {
    const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn()), { wrapper });
    await act(() => result.current({ kind: 'step', id: 20, targetDate: '2027-02-10' }));
    expect(stepApi.updateStep).toHaveBeenCalledWith('token', 20, expect.objectContaining({ goalId: 10, title: 'Search literature', targetDate: '2027-02-10' }));
  });

  it('lets a refusal reach the timeline, so the bar can go back and say why', async () => {
    vi.mocked(stepApi.updateStep).mockRejectedValue(new Error('Too late for its goal.'));
    const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn()), { wrapper });
    await expect(result.current({ kind: 'step', id: 20, targetDate: '2027-12-31' })).rejects.toThrow('Too late for its goal.');
  });

  describe('V49: goals, dreams and moving a step whole', () => {
    const goal = aGoal({ id: 10, dreamId: 1, title: 'Prepare a concept note', targetDate: '2027-03-31' });
    const dream = aDream({ id: 1, title: 'Become a researcher', targetDate: '2027-06-30' });
    const second = aTask({ id: 31, stepId: 20, title: 'Summarise', startDate: undefined, dueDate: '2026-12-20' });

    beforeEach(() => {
      vi.mocked(goalApi.updateGoal).mockResolvedValue(goal);
      vi.mocked(dreamApi.updateDream).mockResolvedValue(dream);
    });

    it('saves a goal’s and a dream’s target date (FR-49-07, FR-49-08)', async () => {
      const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn(), { goals: [goal], dreams: [dream] }), { wrapper });
      await act(() => result.current({ kind: 'goal', id: 10, targetDate: '2027-04-30' }));
      expect(goalApi.updateGoal).toHaveBeenCalledWith('token', 10, expect.objectContaining({ title: 'Prepare a concept note', targetDate: '2027-04-30' }));
      await act(() => result.current({ kind: 'dream', id: 1, targetDate: '2027-07-31' }));
      expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 1, expect.objectContaining({ title: 'Become a researcher', targetDate: '2027-07-31' }));
    });

    it('moves a step and its tasks later, step first, and one Undo puts all back child first (FR-49-10)', async () => {
      const reload = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() => useTimelineReschedule('token', [step], [task, second], reload, { goals: [goal] }), { wrapper });
      await act(() => result.current({ kind: 'shift', target: 'step', id: 20, days: 5, withChildren: true }));

      expect(vi.mocked(stepApi.updateStep).mock.calls[0][2]).toEqual(expect.objectContaining({ targetDate: '2027-02-05' }));
      const taskCalls = vi.mocked(taskApi.updateTask).mock.calls;
      expect(taskCalls[0][2]).toEqual(expect.objectContaining({ startDate: '2026-12-06', dueDate: '2026-12-15' }));
      // A task with no start date of its own keeps none.
      expect(taskCalls[1][2]).toEqual(expect.objectContaining({ startDate: undefined, dueDate: '2026-12-25' }));
      expect(vi.mocked(stepApi.updateStep).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(taskApi.updateTask).mock.invocationCallOrder[0]);
      expect(screen.getByText('Moved Search literature and 2 items under it 5 days later.')).toBeInTheDocument();

      vi.clearAllMocks();
      vi.mocked(taskApi.updateTask).mockResolvedValue(task);
      vi.mocked(stepApi.updateStep).mockResolvedValue(step);
      await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
      await vi.waitFor(() => expect(stepApi.updateStep).toHaveBeenCalledWith('token', 20, expect.objectContaining({ targetDate: '2027-01-31' })));
      expect(vi.mocked(taskApi.updateTask).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(stepApi.updateStep).mock.invocationCallOrder[0]);
    });

    it('moves only the step when asked, earlier', async () => {
      const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn()), { wrapper });
      await act(() => result.current({ kind: 'shift', target: 'step', id: 20, days: -3, withChildren: false }));
      expect(stepApi.updateStep).toHaveBeenCalledWith('token', 20, expect.objectContaining({ targetDate: '2027-01-28' }));
      expect(taskApi.updateTask).not.toHaveBeenCalled();
      expect(screen.getByText('Moved Search literature 3 days earlier.')).toBeInTheDocument();
    });

    it('moves a goal with its steps and tasks earlier, tasks first, goal last', async () => {
      const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn(), { goals: [goal] }), { wrapper });
      await act(() => result.current({ kind: 'shift', target: 'goal', id: 10, days: -2, withChildren: true }));
      expect(goalApi.updateGoal).toHaveBeenCalledWith('token', 10, expect.objectContaining({ targetDate: '2027-03-29' }));
      const order = [
        vi.mocked(taskApi.updateTask).mock.invocationCallOrder[0],
        vi.mocked(stepApi.updateStep).mock.invocationCallOrder[0],
        vi.mocked(goalApi.updateGoal).mock.invocationCallOrder[0],
      ];
      expect(order).toEqual([...order].sort((a, b) => a - b));
    });

    it('changes nothing when one move is refused, and names it (R-01)', async () => {
      vi.mocked(taskApi.updateTask).mockResolvedValueOnce(task).mockRejectedValueOnce(new Error('The due date is after the step.'));
      const reload = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() => useTimelineReschedule('token', [step], [task, second], reload), { wrapper });
      await expect(result.current({ kind: 'shift', target: 'step', id: 20, days: 5, withChildren: true }))
        .rejects.toThrow('Summarise could not move: The due date is after the step. Nothing was changed.');
      // The step and the first task were put back, newest first.
      expect(taskApi.updateTask).toHaveBeenLastCalledWith('token', 30, expect.objectContaining({ startDate: '2026-12-01', dueDate: '2026-12-10' }));
      expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ targetDate: '2027-01-31' }));
      expect(reload).toHaveBeenCalled();
    });

    describe('V124: start dates and Undo', () => {
      const startGoal = { ...goal, startDate: '2026-12-01' };
      const startStep = { ...step, startDate: '2026-12-05' };

      it('moves the start and the target of a goal and its steps together, and one Undo puts both back (FR-124-26, FR-124-27)', async () => {
        const { result } = renderHook(() => useTimelineReschedule('token', [startStep], [task], vi.fn(), { goals: [startGoal] }), { wrapper });
        await act(() => result.current({ kind: 'shift', target: 'goal', id: 10, days: 3, withChildren: true }));
        expect(goalApi.updateGoal).toHaveBeenLastCalledWith('token', 10, expect.objectContaining({ startDate: '2026-12-04', targetDate: '2027-04-03' }));
        expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ startDate: '2026-12-08', targetDate: '2027-02-03' }));

        await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
        await vi.waitFor(() => expect(goalApi.updateGoal).toHaveBeenLastCalledWith('token', 10, expect.objectContaining({ startDate: '2026-12-01', targetDate: '2027-03-31' })));
        expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ startDate: '2026-12-05', targetDate: '2027-01-31' }));
      });

      it('moves a start date without a target date, and leaves an empty date empty', async () => {
        const onlyStart = { ...step, startDate: '2026-12-05', targetDate: undefined };
        const { result } = renderHook(() => useTimelineReschedule('token', [onlyStart], [], vi.fn()), { wrapper });
        await act(() => result.current({ kind: 'shift', target: 'step', id: 20, days: 2, withChildren: false }));
        expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ startDate: '2026-12-07', targetDate: undefined }));
      });

      it('changes only the start date of a goal, a step or a dream, and says so (FR-124-23, FR-124-25)', async () => {
        const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn(), { goals: [goal], dreams: [dream] }), { wrapper });
        await act(() => result.current({ kind: 'step', id: 20, startDate: '2026-12-08' }));
        expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ startDate: '2026-12-08', targetDate: '2027-01-31' }));
        expect(screen.getByText(/^Search literature now starts on Tue, Dec 8(, 2026)?\.$/)).toBeInTheDocument();
        await act(() => result.current({ kind: 'goal', id: 10, startDate: null }));
        expect(goalApi.updateGoal).toHaveBeenLastCalledWith('token', 10, expect.objectContaining({ startDate: null, targetDate: '2027-03-31' }));
        expect(screen.getByText('Prepare a concept note now has no start date of its own.')).toBeInTheDocument();
        await act(() => result.current({ kind: 'dream', id: 1, startDate: '2026-12-01' }));
        expect(dreamApi.updateDream).toHaveBeenLastCalledWith('token', 1, expect.objectContaining({ startDate: '2026-12-01', targetDate: '2027-06-30' }));
      });

      it('refuses a start after the end before anything is sent (AC-124-08)', async () => {
        const { result } = renderHook(() => useTimelineReschedule('token', [step], [task], vi.fn()), { wrapper });
        await expect(result.current({ kind: 'task', id: 30, startDate: '2026-12-11', dueDate: '2026-12-10' })).rejects.toThrow('The start date must be on or before the due date.');
        await expect(result.current({ kind: 'step', id: 20, startDate: '2027-02-01' })).rejects.toThrow('The start date must be on or before the target date.');
        expect(taskApi.updateTask).not.toHaveBeenCalled();
        expect(stepApi.updateStep).not.toHaveBeenCalled();
      });

      it('says so when there is no date to move, and saves nothing', async () => {
        const bare = { ...step, targetDate: undefined };
        const { result } = renderHook(() => useTimelineReschedule('token', [bare], [], vi.fn()), { wrapper });
        await expect(result.current({ kind: 'shift', target: 'step', id: 20, days: 2, withChildren: false }))
          .rejects.toThrow('Search literature has no date of its own to move.');
        expect(stepApi.updateStep).not.toHaveBeenCalled();
      });

      it('keeps undoing the others when one cannot be put back, and names that one with its date', async () => {
        const reload = vi.fn();
        const { result } = renderHook(() => useTimelineReschedule('token', [startStep], [task, second], reload), { wrapper });
        await act(() => result.current({ kind: 'shift', target: 'step', id: 20, days: 5, withChildren: true }));
        vi.mocked(taskApi.updateTask).mockRejectedValueOnce(new Error('No.'));
        await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
        expect(await screen.findByText(/^These could not be put back: Summarise \(now Fri, Dec 25(, 2026)?\)\.$/)).toBeInTheDocument();
        expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ startDate: '2026-12-05' }));
        expect(reload).toHaveBeenCalledTimes(2);
      });

      it('does not say "Nothing was changed" when a refused move could not be put back', async () => {
        vi.mocked(taskApi.updateTask).mockRejectedValueOnce(new Error('Too late.'));
        vi.mocked(stepApi.updateStep).mockResolvedValueOnce(step).mockRejectedValueOnce(new Error('No.'));
        const { result } = renderHook(() => useTimelineReschedule('token', [startStep], [task], vi.fn()), { wrapper });
        await expect(result.current({ kind: 'shift', target: 'step', id: 20, days: 5, withChildren: true }))
          .rejects.toThrow(/^Search PubMed could not move: Too late\. These could not be put back: Search literature \(now /);
      });
    });
  });

  it('puts a step back when one of its tasks was already due after it (V112, FR-112-05)', async () => {
    const due = aStep({ id: 20, goalId: 10, title: 'Search literature', targetDate: '2027-01-31' });
    const after = aTask({ id: 33, stepId: 20, title: 'Late one', startDate: undefined, dueDate: '2027-02-05' });
    // The server's rule: a step may not end before a task of it.
    let taskDue = after.dueDate;
    vi.mocked(taskApi.updateTask).mockImplementation(async (_token, _id, request) => { taskDue = request.dueDate; return after; });
    let saved = due.targetDate;
    vi.mocked(stepApi.updateStep).mockImplementation(async (_token, _id, request) => {
      if (request.targetDate! < taskDue) throw new Error('Earlier than a task.');
      saved = request.targetDate;
      return due;
    });
    const { result } = renderHook(() => useTimelineReschedule('token', [due], [after], vi.fn()), { wrapper });

    await act(() => result.current({ kind: 'shift', target: 'step', id: 20, days: 14, withChildren: true }));
    expect(saved).toBe('2027-02-14');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(saved).toBe('2027-01-31');
    expect(taskDue).toBe('2027-02-05');
    expect(screen.queryByText(/could not be put back/i)).not.toBeInTheDocument();
  });

  it('puts a goal back when a step already ended after it, and names what cannot get its date back (V112)', async () => {
    const goal = aGoal({ id: 10, dreamId: 1, title: 'Concept note', startDate: '2026-12-01', targetDate: '2027-01-31' });
    const past = aStep({ id: 20, goalId: 10, title: 'Overrun', startDate: '2027-02-02', targetDate: '2027-02-10' });
    const late = aTask({ id: 33, stepId: 20, title: 'Late one', startDate: '2027-02-09', dueDate: '2027-02-09' });
    let refuse = false;
    vi.mocked(goalApi.updateGoal).mockImplementation(async () => {
      if (refuse) { refuse = false; throw new Error('Earlier than a step.'); }
      return goal;
    });
    let stepRefuses = false;
    vi.mocked(stepApi.updateStep).mockImplementation(async (_token, _id, request) => {
      if (stepRefuses && request.targetDate === goal.targetDate) { stepRefuses = false; throw new Error('Earlier than a task.'); }
      return past;
    });
    const { result } = renderHook(() => useTimelineReschedule('token', [past], [late], vi.fn(), { goals: [goal] }), { wrapper });

    await act(() => result.current({ kind: 'goal', id: 10, targetDate: '2027-03-31' }));
    refuse = true;
    stepRefuses = true;
    // The task takes its date back first, then cannot.
    vi.mocked(taskApi.updateTask).mockResolvedValueOnce(late).mockRejectedValueOnce(new Error('Offline'));
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(goalApi.updateGoal).toHaveBeenLastCalledWith('token', 10, expect.objectContaining({ targetDate: '2027-01-31' }));
    expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 20, expect.objectContaining({ targetDate: '2027-02-10' }));
    expect(await screen.findByText(/Late one/)).toBeInTheDocument();
  });

  it('still names a goal whose refusal has nothing to do with its steps', async () => {
    const goal = aGoal({ id: 10, dreamId: 1, title: 'Concept note', targetDate: '2027-01-31' });
    vi.mocked(goalApi.updateGoal).mockResolvedValueOnce(goal).mockRejectedValue(new Error('No.'));
    const { result } = renderHook(() => useTimelineReschedule('token', [], [], vi.fn(), { goals: [goal] }), { wrapper });
    await act(() => result.current({ kind: 'goal', id: 10, targetDate: '2027-03-31' }));
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Could not undo the change.')).toBeInTheDocument();
  });
});

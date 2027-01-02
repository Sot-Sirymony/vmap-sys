import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listSteps } from '../../api/stepApi';
import { setGapNextAction } from '../../api/strengthsApi';
import { listTasks } from '../../api/taskApi';
import { aGoal, aStep, aTask } from '../../test/builders';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import type { SelfAssessmentItem } from '../../types/vision';
import { GapActionDialog } from './GapActionDialog';

vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/strengthsApi');

const gap = { id: 7, dreamId: 2, kind: 'WEAKNESS', description: 'SQL', relevance: 'HIGH', source: 'MANUAL', outsideMismatch: false, archived: false } as SelfAssessmentItem;
const goals = [aGoal({ id: 30, dreamId: 2, title: 'Find work' }), aGoal({ id: 31, dreamId: 2, title: 'Learn' })];
const onSaved = vi.fn(async () => undefined);
const onClose = vi.fn();
const show = (own = goals) => renderPage(<GapActionDialog token="token" item={gap} goals={own} onSaved={onSaved} onClose={onClose} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listSteps).mockResolvedValue([aStep({ id: 5, goalId: 30, title: 'Take a course' }), aStep({ id: 6, goalId: 99, title: 'Elsewhere' })]);
  vi.mocked(listTasks).mockResolvedValue([aTask({ id: 8, stepId: 5, title: 'Lesson 1' }), aTask({ id: 9, stepId: 6, title: 'Not mine' })]);
  vi.mocked(setGapNextAction).mockResolvedValue(gap);
});

describe('V134: the next action of a gap (FR-134-22)', () => {
  it('adds a step only with a name and a date, and keeps the window when it is refused', async () => {
    vi.mocked(setGapNextAction).mockRejectedValueOnce(new Error('Choose a later date.'));
    show();
    fireEvent.change(screen.getByLabelText(/^What will you do\?/), { target: { value: 'Practise SQL' } });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/^By when/), { target: { value: '2027-02-01' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await expectErrorInDialog('Choose a later date.');
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(setGapNextAction).toHaveBeenLastCalledWith('token', 7, { goalId: 30, title: 'Practise SQL', targetDate: '2027-02-01' });
    expect(onSaved).toHaveBeenCalled();
  });

  it('offers only the open steps and tasks of the dream', async () => {
    show();
    await screen.findByRole('combobox', { name: 'Next action' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Next action' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Task: Lesson 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(setGapNextAction).toHaveBeenCalledWith('token', 7, { taskId: 8 });
    expect(screen.queryByRole('option', { name: 'Step: Elsewhere' })).not.toBeInTheDocument();
  });

  it('says that an action needs a goal', () => {
    show([]);
    expect(screen.getByText(/This dream has no goals yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});

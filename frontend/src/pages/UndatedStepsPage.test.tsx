import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setDates } from '../api/dateMoveApi';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import type { Dream, Goal, VisionStep } from '../types/vision';
import { UndatedStepsPage } from './UndatedStepsPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('../api/dateMoveApi', () => ({ setDates: vi.fn(), undoDateMove: vi.fn() }));
vi.mock('../api/dreamApi', () => ({ listDreams: vi.fn() }));
vi.mock('../api/goalApi', () => ({ listGoals: vi.fn() }));
vi.mock('../api/stepApi', () => ({ listSteps: vi.fn() }));
vi.mock('../api/taskApi', () => ({ listTasks: vi.fn() }));

const dream = { id: 1, code: 'D-001', title: 'Own a home', status: 'ACTIVE', targetDate: '2099-12-31', archived: false } as Dream;
const goal = { id: 2, code: 'G-001', dreamId: 1, title: 'Save a deposit', status: 'IN_PROGRESS', targetDate: '2099-06-30', archived: false } as Goal;
const step = { id: 3, code: 'S-001', goalId: 2, title: 'Old step', sequenceNumber: 1, status: 'NOT_STARTED', archived: false } as VisionStep;
const saved = { saved: true, days: 0, lastDay: null, items: [], leftOut: [], conflicts: [], commitmentStartDate: null, undoToken: 'u' };

function page() {
  render(<MemoryRouter><UndatedStepsPage /></MemoryRouter>);
}

describe('Items with no date (V112, FR-112-22 to 25)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(listDreams).mockResolvedValue([dream]);
    vi.mocked(listGoals).mockResolvedValue([goal]);
    vi.mocked(listSteps).mockResolvedValue([step, { ...step, id: 4, title: 'Done step', status: 'COMPLETED' }]);
    vi.mocked(listTasks).mockResolvedValue([]);
    vi.mocked(setDates).mockResolvedValue(saved);
  });

  it('suggests the end of the parent, says why, and saves only on a press', async () => {
    page();
    expect(await screen.findByRole('link', { name: 'Old step' })).toHaveAttribute('href', '/steps/3');
    expect(screen.queryByText('Done step')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Date for Old step')).toHaveValue('2099-06-30');
    expect(screen.getByText(/Suggested: the end of the goal/)).toBeInTheDocument();
    expect(setDates).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(setDates).toHaveBeenCalledWith('token', [{ kind: 'STEP', id: 3, endDate: '2099-06-30' }]));
  });

  it('saves all lines together and keeps an error at its line', async () => {
    vi.mocked(listSteps).mockResolvedValue([step, { ...step, id: 5, code: 'S-002', title: 'Next step', sequenceNumber: 2 }]);
    vi.mocked(setDates).mockResolvedValue({ ...saved, saved: false, conflicts: [{ blocking: true, fixedSchedule: false, canExtend: false, canInclude: false,
      parent: { kind: 'GOAL', id: 2, title: 'Save a deposit', endDate: '2099-06-30' }, child: { kind: 'STEP', id: 3, title: 'Old step', endDate: '2099-07-30' } }] });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Save all 2' }));
    expect(await screen.findByText('Nothing was saved. See the lines marked below.')).toBeInTheDocument();
    expect(screen.getByText(/“Old step” would end/)).toBeInTheDocument();
  });

  it('hides a line for now, and says so when nothing is left', async () => {
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Not now' }));
    expect(screen.getByText('Every item has a date.')).toBeInTheDocument();
  });

  it('names each kind of reason', async () => {
    vi.mocked(listSteps).mockResolvedValue([
      { ...step, id: 6, title: 'First', targetDate: '2099-01-01' }, { ...step, id: 7, title: 'Middle', sequenceNumber: 2 },
      { ...step, id: 8, title: 'Third', sequenceNumber: 3, targetDate: '2099-03-01' }, { ...step, id: 9, title: 'Fourth', sequenceNumber: 4 },
    ]);
    vi.mocked(listGoals).mockResolvedValue([{ ...goal, sortOrder: 2 }, { ...goal, id: 12, sortOrder: 1, title: 'No date goal', targetDate: undefined }]);
    page();
    expect(await screen.findByText(/between First .* and Third/)).toBeInTheDocument();
    expect(screen.getByText(/between Third .* and the end/)).toBeInTheDocument();
    expect(screen.getByText(/the end of the dream/)).toBeInTheDocument();
  });

  it('says when a save is refused, at the line or above the list', async () => {
    vi.mocked(listSteps).mockResolvedValue([step, { ...step, id: 5, title: 'Next step', sequenceNumber: 2 }]);
    vi.mocked(setDates).mockRejectedValue(new Error('A fixed date cannot change.'));
    page();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Save' }))[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent('A fixed date cannot change.');
    await userEvent.click(screen.getByRole('button', { name: 'Save all 2' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A fixed date cannot change.');
  });

  it('saves all lines and reads the plan again', async () => {
    vi.mocked(listSteps).mockResolvedValue([step, { ...step, id: 5, title: 'Next step', sequenceNumber: 2 }]);
    page();
    fireEvent.change(await screen.findByLabelText('Date for Old step'), { target: { value: '2099-05-05' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save all 2' }));
    await waitFor(() => expect(listSteps).toHaveBeenCalledTimes(2));
  });

  it('offers to try again when the plan cannot be read', async () => {
    vi.mocked(listDreams).mockRejectedValue(new Error('Offline'));
    page();
    expect(await screen.findByText('Offline')).toBeInTheDocument();
  });
});

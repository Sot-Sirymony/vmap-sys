import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDreamCustomProgress, setDreamProgress, updateDream } from '../../api/dreamApi';
import { clearGoalCustomProgress, setGoalProgress } from '../../api/goalApi';
import { createProgressLog } from '../../api/progressLogApi';
import { clearStepCustomProgress, setStepProgress } from '../../api/stepApi';
import type { Dream } from '../../types/vision';
import { ArchiveProvider } from '../../context/ArchiveContext';
import { VisionMapTree } from './VisionMapTree';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { fullName: 'Tester', role: 'USER' } }) }));
vi.mock('../../context/ToastContext', () => ({ useToast: () => ({ showToast: vi.fn(), show: vi.fn() }), useOptionalToast: () => ({ showToast: vi.fn(), show: vi.fn() }) }));
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/progressLogApi');

const dream = {
  id: 5, code: 'D-005', title: 'Own a home', visionAreaId: 1, status: 'ACTIVE', priority: 'HIGH', dreamType: 'LONG_TERM',
  whyImportant: 'Family', successDefinition: 'Keys in hand', archived: false, progressPercent: 0,
} as unknown as Dream;

function renderTree(onDataChange = vi.fn().mockResolvedValue(undefined)) {
  render(
    <MemoryRouter><ArchiveProvider>
      <VisionMapTree dream={dream} visionAreaName="Home" goals={[]} steps={[]} tasks={[]} token="token" onDataChange={onDataChange} />
    </ArchiveProvider></MemoryRouter>,
  );
  return onDataChange;
}

describe('VisionMapTree', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('offers Streamline on a goal and on a step (BRD 27 SR-FR-11)', async () => {
    const goal = { id: 3, code: 'G-003', dreamId: 5, title: 'Save a deposit', status: 'IN_PROGRESS', priority: 'HIGH', archived: false,
      progressPercent: 0 } as unknown as import('../../types/vision').Goal;
    const step = { id: 8, code: 'S-008', goalId: 3, title: 'Compare loans', status: 'NOT_STARTED', priority: 'HIGH', archived: false,
      sequenceNumber: 1, complex: false, progressPercent: 0 } as unknown as import('../../types/vision').VisionStep;
    render(
      <MemoryRouter><ArchiveProvider>
        <VisionMapTree dream={dream} visionAreaName="Home" goals={[goal]} steps={[step]} tasks={[]} token="token" onDataChange={vi.fn()} />
      </ArchiveProvider></MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Goal actions' }));
    expect(screen.getByRole('menuitem', { name: 'Streamline' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Step actions' }));
    expect(screen.getByRole('menuitem', { name: 'Streamline' })).toBeInTheDocument();
  });

  it('is a tree that can take focus from code without adding a tab stop', () => {
    renderTree();
    expect(screen.getByRole('tree', { name: 'Vision map for Own a home' })).toHaveAttribute('tabindex', '-1');
  });

  it('puts focus in the rename box when Enter is pressed on the row, and saves the new title on Enter', async () => {
    vi.mocked(updateDream).mockResolvedValue({ ...dream, title: 'Own a family home' });
    const onDataChange = renderTree();

    screen.getByText('Own a home', { selector: '.map-title' }).closest<HTMLElement>('[role="treeitem"]')?.focus();
    await userEvent.keyboard('{Enter}');
    const rename = screen.getByRole('textbox', { name: 'Rename' });
    expect(rename).toHaveFocus();

    await userEvent.clear(rename);
    await userEvent.type(rename, 'Own a family home{Enter}');
    expect(updateDream).toHaveBeenCalledWith('token', 5, expect.objectContaining({ title: 'Own a family home' }));
    expect(onDataChange).toHaveBeenCalled();
  });

  it('shows progress in blue and, when done, in green, with a legend under ? (FR-47-15, V122 D-122-7)', async () => {
    renderTree();
    expect(screen.queryByRole('list', { name: 'Progress colours' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Tree help' }));
    const legend = screen.getByRole('list', { name: 'Progress colours' });
    expect(within(legend).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Under way 0–99%', 'Done 100%',
    ]);
    // V38.6: a dream with no goals yet has its progress typed in a box.
    expect(screen.getByLabelText('Progress 0%')).not.toHaveClass('progress-bar--low');
    const box = screen.getByRole('spinbutton', { name: 'Progress of Own a home (%)' });
    expect(box).toHaveValue(0);
    expect(box.closest('.map-rail')).not.toHaveClass('map-rail--done');
  });

  it('colours each status in the dropdown with the same hue as its status badge', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('combobox', { name: 'Status of Own a home' }));
    const dot = (name: string) => screen.getByRole('option', { name }).querySelector('.status-dot') as HTMLElement;
    // theme.ts statusColors (BRD 25 tokens): Active is blue (#2855D9), Completed is green (#0E6B0E).
    expect(dot('Active').style.backgroundColor).toBe('rgb(40, 85, 217)');
    expect(dot('Completed').style.backgroundColor).toBe('rgb(14, 107, 14)');
  });

  describe('progress boxes (V38.6)', () => {
    const goalWithStep = { id: 3, code: 'G-003', dreamId: 5, title: 'Save a deposit', status: 'IN_PROGRESS', priority: 'HIGH',
      archived: false, progressPercent: 40 } as unknown as import('../../types/vision').Goal;
    const emptyGoal = { id: 4, code: 'G-004', dreamId: 5, title: 'Pick a city', status: 'NOT_STARTED', priority: 'LOW',
      archived: false, progressPercent: 20 } as unknown as import('../../types/vision').Goal;
    const stepWithTask = { id: 8, code: 'S-008', goalId: 3, title: 'Compare loans', status: 'IN_PROGRESS', priority: 'HIGH',
      archived: false, sequenceNumber: 1, complex: false, progressPercent: 40 } as unknown as import('../../types/vision').VisionStep;
    const emptyStep = { id: 9, code: 'S-009', goalId: 3, title: 'Ask the bank', status: 'NOT_STARTED', priority: 'HIGH',
      archived: false, sequenceNumber: 2, complex: false, progressPercent: 40 } as unknown as import('../../types/vision').VisionStep;
    const task = { id: 12, code: 'T-012', stepId: 8, title: 'List three banks', status: 'IN_PROGRESS', priority: 'MEDIUM', owner: 'Me',
      archived: false, progressPercent: 40 } as unknown as import('../../types/vision').TaskItem;

    function renderPlan(onDataChange = vi.fn().mockResolvedValue(undefined)) {
      render(
        <MemoryRouter><ArchiveProvider>
          <VisionMapTree dream={dream} visionAreaName="Home" goals={[goalWithStep, emptyGoal]} steps={[stepWithTask, emptyStep]}
            tasks={[task]} token="token" onDataChange={onDataChange} />
        </ArchiveProvider></MemoryRouter>,
      );
      return onDataChange;
    }

    it('works out a parent from its children and lets a row with none be typed', () => {
      renderPlan();
      // The dream has goals, the first goal has steps, the first step has a task: no boxes for them.
      for (const title of ['Own a home', 'Save a deposit', 'Compare loans']) {
        expect(screen.queryByRole('spinbutton', { name: `Progress of ${title} (%)` })).not.toBeInTheDocument();
      }
      // The dream is the average of its goals: (40 + 20) / 2.
      expect(screen.getByRole('button', { name: '30%. How is this worked out?' })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: '40%. How is this worked out?' })).toHaveLength(2);
      // A goal, a step and a task with nothing under them each get a box.
      expect(screen.getByRole('spinbutton', { name: 'Progress of Pick a city (%)' })).toHaveValue(20);
      expect(screen.getByRole('spinbutton', { name: 'Progress of Ask the bank (%)' })).toHaveValue(40);
      expect(screen.getByRole('spinbutton', { name: 'Progress of List three banks (%)' })).toHaveValue(40);
    });

    it('saves a typed goal, step and task progress on Enter or leaving the box, then reloads', async () => {
      vi.mocked(setGoalProgress).mockResolvedValue(emptyGoal);
      vi.mocked(setStepProgress).mockResolvedValue(emptyStep);
      vi.mocked(createProgressLog).mockResolvedValue({} as never);
      const onDataChange = renderPlan();

      const goalBox = screen.getByRole('spinbutton', { name: 'Progress of Pick a city (%)' });
      await userEvent.clear(goalBox);
      await userEvent.type(goalBox, '65{Enter}');
      expect(setGoalProgress).toHaveBeenCalledWith('token', 4, 65);

      const stepBox = screen.getByRole('spinbutton', { name: 'Progress of Ask the bank (%)' });
      await userEvent.clear(stepBox);
      await userEvent.type(stepBox, '10');
      await userEvent.tab();
      expect(setStepProgress).toHaveBeenCalledWith('token', 9, 10);

      const taskBox = screen.getByRole('spinbutton', { name: 'Progress of List three banks (%)' });
      await userEvent.clear(taskBox);
      await userEvent.type(taskBox, '100{Enter}');
      expect(createProgressLog).toHaveBeenCalledWith('token', { relatedTaskId: 12, progressPercentBefore: 40, progressPercentAfter: 100 });
      expect(onDataChange).toHaveBeenCalledTimes(3);
    });

    it('saves a dream with no goals, ignores an unchanged value, refuses one outside 0 to 100, and Escape undoes', async () => {
      vi.mocked(setDreamProgress).mockResolvedValue(dream);
      renderTree();
      const box = screen.getByRole('spinbutton', { name: 'Progress of Own a home (%)' });
      await userEvent.click(box);
      await userEvent.tab();
      expect(setDreamProgress).not.toHaveBeenCalled();

      await userEvent.clear(box);
      await userEvent.type(box, '150{Enter}');
      expect(box).toHaveAttribute('aria-invalid', 'true');
      expect(setDreamProgress).not.toHaveBeenCalled();

      await userEvent.clear(box);
      await userEvent.type(box, '35{Escape}');
      expect(box).toHaveValue(0);

      await userEvent.clear(box);
      await userEvent.type(box, '35{Enter}');
      expect(setDreamProgress).toHaveBeenCalledWith('token', 5, 35);
    });

    it('shows the server\'s refusal and puts the box back', async () => {
      vi.mocked(setDreamProgress).mockRejectedValue(new Error("This dream's progress is worked out from its goals."));
      renderTree();
      const box = screen.getByRole('spinbutton', { name: 'Progress of Own a home (%)' });
      await userEvent.clear(box);
      await userEvent.type(box, '50{Enter}');
      expect(await screen.findByRole('alert')).toHaveTextContent("This dream's progress is worked out from its goals.");
      expect(box).toHaveValue(0);
    });
  });
  describe('custom progress on parents (V38.13)', () => {
    const goal = { id: 3, code: 'G-003', dreamId: 5, title: 'Save a deposit', status: 'IN_PROGRESS', priority: 'HIGH',
      archived: false, progressPercent: 40 } as unknown as import('../../types/vision').Goal;
    const step = { id: 8, code: 'S-008', goalId: 3, title: 'Compare loans', status: 'IN_PROGRESS', priority: 'HIGH',
      archived: false, sequenceNumber: 1, complex: false, progressPercent: 40 } as unknown as import('../../types/vision').VisionStep;
    const task = { id: 12, code: 'T-012', stepId: 8, title: 'List three banks', status: 'IN_PROGRESS', priority: 'MEDIUM', owner: 'Me',
      archived: false, progressPercent: 40 } as unknown as import('../../types/vision').TaskItem;

    function renderPlan(planDream: Dream, planGoal = goal, planStep = step, onDataChange = vi.fn().mockResolvedValue(undefined)) {
      render(
        <MemoryRouter><ArchiveProvider>
          <VisionMapTree dream={planDream} visionAreaName="Home" goals={[planGoal]} steps={[planStep]}
            tasks={[task]} token="token" onDataChange={onDataChange} />
        </ArchiveProvider></MemoryRouter>,
      );
      return onDataChange;
    }

    it('opens a box on a parent with Type my own and saves the typed value', async () => {
      vi.mocked(setGoalProgress).mockResolvedValue({ ...goal, progressPercent: 70, progressCustom: true });
      const onDataChange = renderPlan(dream);

      await userEvent.click(screen.getByRole('button', { name: 'Type my own progress for Save a deposit' }));
      const box = screen.getByRole('spinbutton', { name: 'Progress of Save a deposit (%)' });
      expect(box).toHaveFocus();
      await userEvent.clear(box);
      await userEvent.type(box, '70{Enter}');
      expect(setGoalProgress).toHaveBeenCalledWith('token', 3, 70);
      expect(onDataChange).toHaveBeenCalled();
    });

    it('Enter keeps the worked-out value as custom; leaving or Escape closes the box without saving', async () => {
      vi.mocked(setStepProgress).mockResolvedValue({ ...step, progressCustom: true });
      renderPlan(dream);

      await userEvent.click(screen.getByRole('button', { name: 'Type my own progress for Compare loans' }));
      await userEvent.tab();
      expect(setStepProgress).not.toHaveBeenCalled();
      expect(screen.queryByRole('spinbutton', { name: 'Progress of Compare loans (%)' })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Type my own progress for Compare loans' }));
      await userEvent.keyboard('{Escape}');
      expect(setStepProgress).not.toHaveBeenCalled();
      expect(screen.queryByRole('spinbutton', { name: 'Progress of Compare loans (%)' })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Type my own progress for Compare loans' }));
      await userEvent.keyboard('{Enter}');
      expect(setStepProgress).toHaveBeenCalledWith('token', 8, 40);
    });

    it('marks a custom value, uses it for the dream, and Use 40% removes it', async () => {
      vi.mocked(clearDreamCustomProgress).mockResolvedValue(dream);
      vi.mocked(clearGoalCustomProgress).mockResolvedValue(goal);
      vi.mocked(clearStepCustomProgress).mockResolvedValue(step);
      const onDataChange = renderPlan({ ...dream, progressPercent: 85, progressCustom: true } as Dream,
        { ...goal, progressPercent: 90, progressCustom: true }, { ...step, progressPercent: 15, progressCustom: true });

      // The dream shows its custom 85, not its goal's 90.
      expect(screen.getByRole('spinbutton', { name: 'Progress of Own a home (%)' })).toHaveValue(85);
      expect(screen.getByRole('spinbutton', { name: 'Progress of Save a deposit (%)' })).toHaveValue(90);
      expect(screen.getByRole('spinbutton', { name: 'Progress of Compare loans (%)' })).toHaveValue(15);
      // V122 (FR-122-05), V115 (FR-115-28): it says in words that it was typed, and where it would stand.
      expect(screen.getAllByRole('button', { name: 'Typed. How is this worked out?' })).toHaveLength(3);

      await userEvent.click(screen.getByRole('button', { name: 'Use 90%, worked out for Own a home' }));
      expect(clearDreamCustomProgress).toHaveBeenCalledWith('token', 5);
      // On a row there is no room for that button: it stands in the window behind "Typed".
      const why = screen.getAllByRole('button', { name: 'Typed. How is this worked out?' });
      await userEvent.click(why[1]);
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Use 15%' }));
      expect(clearGoalCustomProgress).toHaveBeenCalledWith('token', 3);
      await userEvent.click(why[2]);
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Use 40%' }));
      expect(clearStepCustomProgress).toHaveBeenCalledWith('token', 8);
      expect(onDataChange).toHaveBeenCalledTimes(3);
    });

    it('offers no button to type on a row with nothing under it', () => {
      renderPlan(dream);
      expect(screen.queryByRole('button', { name: 'Type my own progress for List three banks' })).not.toBeInTheDocument();
    });
  });
});

import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHelperAction } from '../../api/obstacleApi';
import { anObstacle } from '../../test/builders';
import type { HelperAction, Obstacle, ObstacleHelperLink } from '../../types/vision';
import { suggestedActionTitle } from './HelperAction';
import { ObstacleHelperPicker } from './ObstacleHelperPicker';

vi.mock('../../api/obstacleApi', () => ({ createHelperAction: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ createHelper: vi.fn() }));

const course: ObstacleHelperLink = {
  helperId: 52, code: 'H-052', name: 'Agile Crash Course', kind: 'COURSE', category: 'SKILL', partnerId: null,
  helpStatus: 'TO_ASK', note: null, archived: false,
};
const task: HelperAction = {
  kind: 'TASK', id: 90, title: 'Complete Agile Crash Course', status: 'NOT_STARTED', progressPercent: 0, archived: false,
  stepId: 7, goalId: 3, dreamId: 1,
};

function Harness({ saved, links, onActionCreated }: Readonly<{ saved: Obstacle | null; links: ObstacleHelperLink[]; onActionCreated?: (o: Obstacle) => void }>) {
  const [value, setValue] = useState(links);
  return (
    <MemoryRouter>
      <ObstacleHelperPicker token="token" obstacleType="SKILL" value={value} onChange={setValue} helpers={[]} onHelperCreated={vi.fn()}
        title="Never ran a sprint" description="" solution="" savedObstacle={saved} defaultOwner="Sok Dara" severity="HIGH"
        onActionCreated={onActionCreated} />
    </MemoryRouter>
  );
}

describe('helper actions (V38.9)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('suggests a first title from what the helper is', () => {
    expect(suggestedActionTitle('COURSE', 'Agile Crash Course')).toBe('Complete Agile Crash Course');
    expect(suggestedActionTitle('PERSON', 'Dr Sok')).toBe('Ask Dr Sok for help');
    expect(suggestedActionTitle('FUNDING', 'Research fund')).toBe('Apply for Research fund');
    expect(suggestedActionTitle('ACCESS', 'Library')).toBe('Get access to Library');
  });

  it('adds a task for a saved helper, then shows it and the help status it set', async () => {
    const saved = anObstacle({ id: 44, status: 'OPEN', helpers: [course] });
    vi.mocked(createHelperAction).mockResolvedValue({ ...saved, helpers: [{ ...course, helpStatus: 'ASKED', action: task }] });
    const onActionCreated = vi.fn();
    render(<Harness saved={saved} links={[course]} onActionCreated={onActionCreated} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add task' }));
    const dialog = await screen.findByRole('dialog', { name: 'Take action with Agile Crash Course' });
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Complete Agile Crash Course');
    expect(within(dialog).getByRole('textbox', { name: 'Owner' })).toHaveValue('Sok Dara');
    expect(within(dialog).getByRole('combobox', { name: 'Priority' })).toHaveTextContent('High');
    expect(within(dialog).getByRole('button', { name: 'Task' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));

    expect(createHelperAction).toHaveBeenCalledWith('token', 44, 52, expect.objectContaining({
      kind: 'TASK', title: 'Complete Agile Crash Course', owner: 'Sok Dara', priority: 'HIGH',
    }));
    expect(await screen.findByRole('link', { name: 'Complete Agile Crash Course' })).toHaveAttribute('href', '/dreams/1?edit=task-90');
    expect(screen.getByText(/Task:/)).toHaveTextContent('Task: Complete Agile Crash Course · Not Started · 0%');
    expect(screen.getByRole('combobox', { name: 'Help status for Agile Crash Course' })).toHaveTextContent('Asked');
    expect(screen.queryByRole('button', { name: 'Add task' })).not.toBeInTheDocument();
    expect(onActionCreated).toHaveBeenCalled();
  });

  it('can switch the action to a step, and shows why it could not be added', async () => {
    const saved = anObstacle({ id: 44, status: 'OPEN', helpers: [course] });
    vi.mocked(createHelperAction).mockRejectedValue(new Error('Put this obstacle on a step first, so the action has a place in your plan.'));
    render(<Harness saved={saved} links={[course]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add task' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Step' }));
    expect(within(dialog).getByText('A step of its own, just before the step this obstacle blocks.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add step' }));
    expect(createHelperAction).toHaveBeenCalledWith('token', 44, 52, expect.objectContaining({ kind: 'STEP' }));
    expect(await within(dialog).findByText('Put this obstacle on a step first, so the action has a place in your plan.')).toBeInTheDocument();
  });

  it('waits for a new obstacle or a new helper to be saved, and offers nothing on a closed obstacle', () => {
    const { unmount } = render(<Harness saved={null} links={[course]} />);
    expect(screen.queryByRole('button', { name: 'Add task' })).not.toBeInTheDocument();
    expect(screen.getByText('Save the obstacle to add a task or step for a helper.')).toBeInTheDocument();
    unmount();

    const notYetSaved = render(<Harness saved={anObstacle({ id: 44, status: 'OPEN', helpers: [] })} links={[course]} />);
    expect(screen.queryByRole('button', { name: 'Add task' })).not.toBeInTheDocument();
    notYetSaved.unmount();

    render(<Harness saved={anObstacle({ id: 44, status: 'RESOLVED', helpers: [course] })} links={[course]} />);
    expect(screen.queryByRole('button', { name: 'Add step' })).not.toBeInTheDocument();
  });
});

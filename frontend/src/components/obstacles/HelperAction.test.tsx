import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listCommunicationMessages } from '../../api/communicationApi';
import { createHelper } from '../../api/helperApi';
import { createHelperAction } from '../../api/obstacleApi';
import { anObstacle, aPartner } from '../../test/builders';
import type { HelperAction, Obstacle, ObstacleHelperLink } from '../../types/vision';
import { suggestedActionTitle } from './HelperAction';
import { ObstacleHelperPicker } from './ObstacleHelperPicker';

vi.mock('../../api/obstacleApi', () => ({ createHelperAction: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ createHelper: vi.fn() }));
vi.mock('../../api/communicationApi', () => ({ listCommunicationMessages: vi.fn() }));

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
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listCommunicationMessages).mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 100 } as never);
  });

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
    expect(screen.getByText(/Task:/)).toHaveTextContent('Task: Complete Agile Crash Course · Not started · 0%');
    expect(screen.getByRole('combobox', { name: 'Help status for Agile Crash Course' })).toHaveTextContent('Asked');
    expect(screen.queryByRole('button', { name: 'Add task' })).not.toBeInTheDocument();
    expect(onActionCreated).toHaveBeenCalled();
  });

  it('says the linked partner follows the action too (V38.12)', async () => {
    const person = { ...course, helperId: 60, name: 'Dr Sok', kind: 'PERSON' as const, partnerId: 9 };
    render(<Harness saved={anObstacle({ id: 44, status: 'OPEN', helpers: [person, course] })} links={[person, course]} />);
    const [personTask, courseTask] = screen.getAllByRole('button', { name: 'Add task' });
    await userEvent.click(personTask);
    expect(await screen.findByText(/Its partner follows it too: Contacted once it is in progress, Active when it is completed\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(courseTask);
    await screen.findByRole('dialog', { name: 'Take action with Agile Crash Course' });
    expect(screen.queryByText(/Its partner follows it too/)).not.toBeInTheDocument();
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

  describe('person helper, message, follow-up (V38.12)', () => {
    function Where() {
      const location = useLocation();
      return <p data-testid="where">{location.pathname}{location.search}</p>;
    }

    function FlowHarness({ saved, links }: Readonly<{ saved: Obstacle | null; links: ObstacleHelperLink[] }>) {
      const [value, setValue] = useState(links);
      return (
        <MemoryRouter initialEntries={['/obstacles']}>
          <Routes>
            <Route path="*" element={(
              <>
                <ObstacleHelperPicker token="token" obstacleType="KNOWLEDGE" value={value} onChange={setValue} helpers={[]} onHelperCreated={vi.fn()}
                  title="Never ran a sprint" description="I have no practice" solution="Ask a mentor" savedObstacle={saved}
                  defaultOwner="Sok Dara" partners={[aPartner({ id: 9, name: 'Dr Sok' })]} />
                <Where />
              </>
            )} />
          </Routes>
        </MemoryRouter>
      );
    }

    it('adds a new person helper that stands for an existing partner', async () => {
      vi.mocked(createHelper).mockResolvedValue({ id: 61, code: 'H-061', name: 'Dr Sok', kind: 'PERSON', category: 'KNOWLEDGE',
        partnerId: 9, partnerArchived: false, archived: false, openObstacles: 0, toAsk: 0, asked: 0, helping: 0, done: 0 });
      render(<FlowHarness saved={null} links={[]} />);
      await userEvent.click(screen.getByRole('button', { name: 'Add a new helper' }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Helper name' }), 'Dr Sok');
      expect(screen.getByRole('checkbox', { name: 'Also add as a partner' })).toBeChecked();
      await userEvent.click(screen.getByRole('combobox', { name: 'Partner' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Dr Sok' }));
      expect(screen.queryByRole('checkbox', { name: 'Also add as a partner' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Save helper' }));
      expect(createHelper).toHaveBeenCalledWith('token', expect.objectContaining({ kind: 'PERSON', partnerId: 9, alsoAddAsPartner: false }), expect.any(String));
    });

    it('writes a message that remembers the obstacle and helper, and shows the latest message under the helper', async () => {
      const person = { ...course, helperId: 61, name: 'Dr Sok', kind: 'PERSON' as const, category: 'KNOWLEDGE' as const, partnerId: 9 };
      vi.mocked(listCommunicationMessages).mockResolvedValue({ content: [
        { id: 3, subject: 'First try', status: 'SENT', relatedObstacleId: 44, relatedHelperId: 61, archived: false },
        { id: 5, subject: 'Review request', status: 'DRAFT', relatedObstacleId: 44, relatedHelperId: 61, archived: false },
      ], totalElements: 2, totalPages: 1, number: 0, size: 100 } as never);
      render(<FlowHarness saved={anObstacle({ id: 44, status: 'OPEN', helpers: [person] })} links={[person]} />);
      expect(await screen.findByText(/Message: Review request · Draft/)).toBeInTheDocument();
      expect(listCommunicationMessages).toHaveBeenCalledWith('token', 0, 100, false, 'id,desc', undefined, { obstacleId: 44 });

      await userEvent.click(screen.getByRole('button', { name: 'Write a message' }));
      const where = screen.getByTestId('where').textContent ?? '';
      expect(where).toContain('/communication?');
      const params = new URLSearchParams(where.split('?')[1]);
      expect(params.get('partnerId')).toBe('9');
      expect(params.get('obstacleId')).toBe('44');
      expect(params.get('helperId')).toBe('61');
    });
  });
});

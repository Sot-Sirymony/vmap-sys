import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateObstacle } from '../../api/obstacleApi';
import { anObstacle, aStep } from '../../test/builders';
import type { ObstacleHelperLink } from '../../types/vision';
import { CONFLICT_CHECKLIST_QUESTIONS } from '../../utils/enumLabels';
import { CloseObstacleDialog } from './CloseObstacleDialog';
import { ObstacleNextStepAction, nextStepName } from './ObstacleNextStepAction';
import { ObstacleQuickAdd } from './ObstacleQuickAdd';

vi.mock('../../api/obstacleApi', () => ({ updateObstacle: vi.fn() }));

const dara: ObstacleHelperLink = {
  helperId: 8, code: 'H-008', name: 'Dara', kind: 'PERSON', category: 'KNOWLEDGE', partnerId: 3,
  helpStatus: 'ASKED', note: null, archived: false,
};

async function choose(field: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: field }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

describe('quick add (V80 FR-80-06)', () => {
  const steps = [
    aStep({ id: 1, title: 'Old step', updatedAt: '2026-01-01T00:00:00Z' }),
    aStep({ id: 2, title: 'Recent step', updatedAt: '2026-12-01T00:00:00Z' }),
    aStep({ id: 3, title: 'Done step', status: 'COMPLETED' }),
    aStep({ id: 4, title: 'Archived step', archived: true }),
  ];

  it('adds with Enter, offers recent open steps first, then clears the text and keeps the step', async () => {
    const onAdd = vi.fn().mockResolvedValue(true);
    render(<ObstacleQuickAdd steps={steps} saving={false} onAdd={onAdd} />);
    const add = screen.getByRole('button', { name: 'Add' });
    expect(add).toBeDisabled();

    await userEvent.click(screen.getByRole('combobox', { name: 'Which step does it block?' }));
    const options = screen.getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual(['Which step does it block?', 'Recent step', 'Old step']);
    await userEvent.click(screen.getByRole('option', { name: 'Recent step' }));

    const box = screen.getByRole('textbox', { name: 'What is blocking you?' });
    await userEvent.type(box, '  No tax know-how {Enter}');
    expect(onAdd).toHaveBeenCalledWith('No tax know-how', 2, expect.any(String));
    await waitFor(() => expect(box).toHaveValue(''));
    expect(box).toHaveFocus();
    expect(screen.getByRole('combobox', { name: 'Which step does it block?' })).toHaveTextContent('Recent step');
  });

  it('keeps the text when adding fails, and says to add a step when there is none', async () => {
    const onAdd = vi.fn().mockResolvedValue(false);
    const { unmount } = render(<ObstacleQuickAdd steps={steps} saving={false} onAdd={onAdd} />);
    await choose('Which step does it block?', 'Old step');
    await userEvent.type(screen.getByRole('textbox', { name: 'What is blocking you?' }), 'No money');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).toHaveBeenCalledWith('No money', 1, expect.any(String));
    expect(screen.getByRole('textbox', { name: 'What is blocking you?' })).toHaveValue('No money');
    unmount();

    render(<ObstacleQuickAdd steps={[]} saving={false} onAdd={onAdd} />);
    expect(screen.getByRole('combobox', { name: 'Which step does it block?' })).toHaveTextContent('Add a step first');
  });
});

describe('next step on a row (V80 FR-80-03)', () => {
  const handlers = () => ({ onFindHelp: vi.fn(), onAsk: vi.fn(), onFollowUp: vi.fn(), onAnswer: vi.fn(), onClose: vi.fn() });

  it('shows one action in words for each next step', async () => {
    const calls = handlers();
    const { rerender } = render(<ObstacleNextStepAction obstacle={anObstacle({ nextStep: 'FIND_HELP' })} {...calls} />);
    await userEvent.click(screen.getByRole('button', { name: 'Find help for No time on weekdays' }));
    expect(calls.onFindHelp).toHaveBeenCalled();

    const withDara = { helpers: [dara], nextStepHelperId: 8 };
    rerender(<ObstacleNextStepAction obstacle={anObstacle({ ...withDara, nextStep: 'ASK' })} {...calls} />);
    expect(screen.getByRole('button', { name: 'Ask for help with No time on weekdays' })).toHaveTextContent('Ask Dara');
    await userEvent.click(screen.getByRole('button', { name: 'Ask for help with No time on weekdays' }));
    expect(calls.onAsk).toHaveBeenCalled();

    rerender(<ObstacleNextStepAction obstacle={anObstacle({ ...withDara, nextStep: 'FOLLOW_UP' })} {...calls} />);
    expect(screen.getByRole('button', { name: 'Follow up on No time on weekdays' })).toHaveTextContent('Follow up with Dara');
    await userEvent.click(screen.getByRole('button', { name: 'Follow up on No time on weekdays' }));
    expect(calls.onFollowUp).toHaveBeenCalled();

    rerender(<ObstacleNextStepAction obstacle={anObstacle({ ...withDara, nextStep: 'WAITING' })} {...calls} />);
    expect(screen.getByText('Waiting on Dara')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(<ObstacleNextStepAction obstacle={anObstacle({ nextStep: 'CLOSE' })} {...calls} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close No time on weekdays' }));
    expect(calls.onClose).toHaveBeenCalled();
  });

  it('falls back to plain words without a name, and shows nothing once closed', () => {
    const calls = handlers();
    const { rerender, container } = render(<ObstacleNextStepAction obstacle={anObstacle({ nextStep: 'ASK' })} {...calls} />);
    expect(screen.getByRole('button')).toHaveTextContent('Ask for help');
    rerender(<ObstacleNextStepAction obstacle={anObstacle({ nextStep: 'FOLLOW_UP' })} {...calls} />);
    expect(screen.getByRole('button')).toHaveTextContent('Follow up');
    rerender(<ObstacleNextStepAction obstacle={anObstacle({ nextStep: 'WAITING' })} {...calls} />);
    expect(screen.getByText('Waiting')).toBeInTheDocument();
    rerender(<ObstacleNextStepAction obstacle={anObstacle({ status: 'RESOLVED', nextStep: null })} {...calls} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<ObstacleNextStepAction obstacle={anObstacle({ archived: true, nextStep: 'ASK' })} {...calls} />);
    expect(container).toBeEmptyDOMElement();
    expect(nextStepName(anObstacle({ helpers: [dara], nextStepHelperId: 99 }))).toBe('');
  });
});

describe('closing an obstacle (V80 FR-80-20 to FR-80-23)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('marks it solved with the real cause', async () => {
    const obstacle = anObstacle({ id: 5, relatedStepId: 7 });
    vi.mocked(updateObstacle).mockResolvedValue({ ...obstacle, status: 'RESOLVED' });
    const onClosed = vi.fn();
    render(<CloseObstacleDialog token="token" obstacle={obstacle} onClose={vi.fn()} onClosed={onClosed} />);
    const dialog = screen.getByRole('dialog', { name: 'Close: No time on weekdays' });
    const solve = within(dialog).getByRole('button', { name: 'Mark solved' });
    expect(solve).toBeDisabled();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /What was the real cause\?/ }), 'Said yes to everything');
    await userEvent.click(solve);
    await waitFor(() => expect(onClosed).toHaveBeenCalled());
    expect(updateObstacle).toHaveBeenCalledWith('token', 5, expect.objectContaining({
      status: 'RESOLVED', rootCause: 'Said yes to everything', relatedStepId: 7, title: 'No time on weekdays',
    }));
  });

  it('asks the four questions for a conflict with a person before it can be solved', async () => {
    const obstacle = anObstacle({ id: 6, obstacleType: 'PARTNER', title: 'Co-author missed the deadline' });
    vi.mocked(updateObstacle).mockResolvedValue({ ...obstacle, status: 'RESOLVED' });
    render(<CloseObstacleDialog token="token" obstacle={obstacle} onClose={vi.fn()} onClosed={vi.fn()} />);
    await userEvent.type(screen.getByRole('textbox', { name: /What was the real cause\?/ }), 'No shared plan');
    const solve = screen.getByRole('button', { name: 'Mark solved' });
    expect(solve).toBeDisabled();
    for (const [index, question] of CONFLICT_CHECKLIST_QUESTIONS.entries()) {
      const group = screen.getByRole('group', { name: question.label });
      await userEvent.click(within(group).getByRole('button', { name: index === 0 ? 'No' : 'Yes' }));
    }
    expect(solve).toBeEnabled();
    await userEvent.click(solve);
    await waitFor(() => expect(updateObstacle).toHaveBeenCalledWith('token', 6, expect.objectContaining({
      status: 'RESOLVED', conflictNoCharacterAttacks: false, conflictStayedOnIncident: true,
      conflictNoThreatsOrSarcasm: true, conflictDefinedWinWin: true,
    })));
  });

  it('accepts it after three other ways forward, and shows a refusal without losing the text', async () => {
    vi.mocked(updateObstacle).mockRejectedValue(new Error('Not allowed right now.'));
    const onClose = vi.fn();
    render(<CloseObstacleDialog token="token" obstacle={anObstacle({ id: 7 })} onClose={onClose} onClosed={vi.fn()} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Accept it and move on' }));
    const ways = screen.getByRole('textbox', { name: /Three other ways forward/ });
    await userEvent.type(ways, 'Hire help{Enter}Ask a friend');
    expect(screen.getByText(/^2 of 3\./)).toBeInTheDocument();
    const accept = screen.getByRole('button', { name: 'Accept it' });
    expect(accept).toBeDisabled();
    await userEvent.type(ways, '{Enter}Do it later');
    await userEvent.click(accept);
    expect(await screen.findByText('Not allowed right now.')).toBeInTheDocument();
    expect(updateObstacle).toHaveBeenCalledWith('token', 7, expect.objectContaining({
      status: 'ACCEPTED', creativeAlternatives: 'Hire help\nAsk a friend\nDo it later',
    }));
    expect(ways).toHaveValue('Hire help\nAsk a friend\nDo it later');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});

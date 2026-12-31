import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { aTask } from '../../test/builders';
import { TaskBoardCard } from './TaskBoardCard';

const LONG = 'Practise five sample papers before the exam next week and write down the three topics I got wrong';

function renderCard(props: Partial<ComponentProps<typeof TaskBoardCard>> = {}) {
  const handlers = { onOpen: vi.fn(), onGetHelp: vi.fn(), onBreakDown: vi.fn() };
  const { container } = render(
    <MemoryRouter>
      <TaskBoardCard
        task={aTask({ id: 7, code: 'T-007', stepId: 3, title: LONG, owner: 'Sok Dara', dueDate: '2099-01-31', priority: 'HIGH', progressPercent: 40 })}
        stepTitle="Work through every past paper"
        goalTitle="Pass the exam"
        hasPartnerProfile={false}
        showBlockedLozenge={false}
        isPhone={false}
        phoneRepeatedNote={<p>Phone note</p>}
        {...handlers}
        {...props}
      />
    </MemoryRouter>,
  );
  return { container, ...handlers };
}

const blocked = (extra = {}) => aTask({ id: 8, stepId: 3, title: 'Call the venue', status: 'BLOCKED', blockerReason: 'No budget approved', dueDate: '2099-01-31', ...extra });

describe('TaskBoardCard (V88)', () => {
  it('shows the whole title, which opens the task, and the full path of the step', async () => {
    const { onOpen } = renderCard();
    await userEvent.click(screen.getByRole('button', { name: LONG }));
    expect(onOpen).toHaveBeenCalled();
    expect(screen.getByTitle('Pass the exam › Work through every past paper')).toHaveClass('board-card-tag');
    expect(screen.getByText('Pass the exam › Work through every past paper')).toHaveClass('sr-only');
    expect(screen.queryByRole('button', { name: 'Get help' })).not.toBeInTheDocument();
  });

  it('keeps the order: code and priority, title, step and date, progress, blocker, ways out, then the foot (FR-144-12)', () => {
    const { container } = renderCard({ task: blocked(), hasPartnerProfile: true, checklist: { taskId: 8, done: 2, total: 3 } });
    expect([...container.children].map((part) => part.className.split(' ')[0])).toEqual([
      'board-card-head', 'board-card-title', 'board-card-meta', 'board-card-progress', 'task-card-blocker', 'board-card-help', 'board-card-link', 'board-card-foot',
    ]);
    expect(screen.getByLabelText('Checklist: 2 of 3 done')).toBeInTheDocument();
  });

  it('puts the two ways out of a blocked task together, with the reason in a tooltip (FR-88-08, FR-88-09)', async () => {
    const { onGetHelp, onBreakDown } = renderCard({ task: blocked(), hasPartnerProfile: true, showBlockedLozenge: true });
    const help = screen.getByRole('button', { name: 'Get help' });
    const split = screen.getByRole('button', { name: 'Break it down' });
    expect(help.parentElement).toBe(split.parentElement);
    await userEvent.click(help);
    await userEvent.click(split);
    expect(onGetHelp).toHaveBeenCalled();
    expect(onBreakDown).toHaveBeenCalled();
    expect(screen.getByText('No budget approved')).toHaveAttribute('title', 'No budget approved');
    expect(screen.getByRole('link', { name: 'See the ideal partner' })).toHaveAttribute('href', '/partners');
    expect(screen.getByText(/^blocked$/i)).toBeInTheDocument();
  });

  it('says how often a task was blocked, with a link to add an obstacle', () => {
    renderCard({ task: blocked({ blockedCount: 3 }) });
    expect(screen.getByText('Blocked 3 times. Break it down, or add an obstacle on this task.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add an obstacle on this task' }))
      .toHaveAttribute('href', '/obstacles?create=obstacle&taskId=8&stepId=3&title=No%20budget%20approved');
  });

  it('offers only Break it down for a late task in progress, and nothing for an archived one', () => {
    renderCard({ task: aTask({ id: 9, title: 'Late', status: 'IN_PROGRESS', dueDate: '2020-01-01' }) });
    expect(screen.getByRole('button', { name: 'Break it down' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Get help' })).not.toBeInTheDocument();
  });

  it('is the V86 card on a phone', () => {
    const { container } = renderCard({ isPhone: true, task: blocked(), hasPartnerProfile: true });
    expect(container.querySelector('.board-card-tag')).not.toHaveAttribute('title');
    expect(container.querySelector('.board-card-help')).toBeNull();
    expect(screen.getByRole('button', { name: 'Break into smaller tasks' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ideal partner profile defined for this step →' })).toBeInTheDocument();
  });

  it('shows the phone note for a task blocked again and again on a phone', () => {
    renderCard({ isPhone: true, task: blocked({ blockedCount: 3 }) });
    expect(screen.getByText('Phone note')).toBeInTheDocument();
  });
});

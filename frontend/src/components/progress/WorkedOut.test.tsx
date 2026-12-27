import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../../api/goalApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import { explainProgress, type ParentKind, type ProgressPlan } from './progressParts';
import { WorkedOutButton } from './WorkedOut';

vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');

const plan: ProgressPlan = {
  goals: [
    aGoal({ id: 1, dreamId: 1, title: 'Find a place to teach', progressPercent: 100, sortOrder: 0 }),
    aGoal({ id: 2, dreamId: 1, title: 'Find the first students', progressPercent: 0, sortOrder: 1 }),
    aGoal({ id: 3, dreamId: 1, title: 'Print the books', progressPercent: 0, sortOrder: 2, progressCustom: true, hidden: true }),
  ],
  steps: [
    aStep({ id: 10, goalId: 1, title: 'Agree on the rent', progressPercent: 100, sequenceNumber: 1 }),
    aStep({ id: 11, goalId: 3, title: 'Ask a printer', progressPercent: 45, sequenceNumber: 1 }),
    aStep({ id: 12, goalId: 3, title: 'Choose the paper', progressPercent: 44, sequenceNumber: 2 }),
  ],
  tasks: Array.from({ length: 7 }, (_x, at) => aTask({ id: 20 + at, stepId: 11, title: `Task ${at}`, progressPercent: 50, sortOrder: at })),
};

describe('How is this worked out? (V115, FR-115-25 to FR-115-30)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(goalApi.listGoals).mockResolvedValue([...plan.goals, aGoal({ id: 9, dreamId: 1, archived: true })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 90, goalId: 3, archived: true }), aStep({ id: 91, goalId: 3, archived: true })]);
    vi.mocked(taskApi.listTasks).mockRejectedValue(new Error('No connection'));
  });

  async function open(kind: ParentKind, record: Parameters<typeof explainProgress>[1], onUse?: () => Promise<unknown>) {
    const explain = () => explainProgress(kind, record, plan);
    renderPage(<WorkedOutButton token="token" explain={explain} onUse={onUse} text="33%" />);
    await userEvent.click(screen.getByRole('button', { name: '33%. How is this worked out?' }));
    return screen.findByRole('dialog', { name: 'How is this worked out?' });
  }

  it('lists the goals of a dream, the rule and the exact value (AC-115-12)', async () => {
    const window = await open('dream', aDream({ id: 1, title: 'Open a school' }), vi.fn());
    expect(window).toHaveTextContent('Open a school: 33%');
    expect(window).toHaveTextContent('The average of its 3 goals: 100%, 0% and 0%. Each counts the same.');
    expect(window).toHaveTextContent('Exactly 33.33%, shown as 33%.');
    expect(await within(window).findByText('1 archived item does not count.')).toBeInTheDocument();
    const [first, students, books] = within(window).getAllByRole('listitem');
    expect(first).toHaveTextContent('Find a place to teach100%');
    expect(students).toHaveTextContent('No steps yet: counts as 0%. Add a step');
    expect(within(students).getByRole('link', { name: 'Add a step' })).toHaveAttribute('href', '/steps?create=step&parent=2');
    expect(books).toHaveTextContent('Typed by you. Hidden');
    await userEvent.click(within(first).getByRole('link', { name: 'Find a place to teach' }));
    expect(currentLocation()).toBe('/goals/1');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows both numbers of a typed value, and uses the worked-out one (AC-115-13)', async () => {
    const onUse = vi.fn().mockRejectedValueOnce(new Error('The goal was changed.')).mockResolvedValue(undefined);
    const window = await open('goal', { ...plan.goals[2], progressPercent: 80 }, onUse);
    expect(window).toHaveTextContent('Typed by you: 80%. Worked out from its steps: 44.5%.');
    expect(await within(window).findByText('2 archived items do not count.')).toBeInTheDocument();
    await userEvent.click(within(window).getByRole('button', { name: 'Use 44.5%' }));
    await expectErrorInDialog('The goal was changed.');
    await userEvent.click(within(window).getByRole('button', { name: 'Use 44.5%' }));
    expect(onUse).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('leaves the numbers to the list when there are many, and changes nothing where nothing can be changed', async () => {
    const window = await open('step', { ...plan.steps[1], progressPercent: 50, progressCustom: true });
    expect(window).toHaveTextContent('The average of its 7 tasks. Each counts the same.');
    expect(within(window).getAllByRole('listitem')).toHaveLength(7);
    expect(within(window).queryByRole('button', { name: /^Use/ })).not.toBeInTheDocument();
  });

  it('says so when there is only one', async () => {
    const window = await open('goal', plan.goals[0]);
    expect(window).toHaveTextContent('It has one step, so it shows the same.');
    expect(within(window).queryByRole('link', { name: 'Add a task' })).not.toBeInTheDocument();
  });
});

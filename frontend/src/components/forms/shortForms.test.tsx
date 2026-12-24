import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import type { Dream, Goal, TaskItem, VisionArea, VisionStep } from '../../types/vision';
import { EMPTY_DECISION_ANSWERS } from '../../utils/enumLabels';
import { fieldFailure } from '../../utils/formErrors';
import { FormErrorScope } from '../common/formErrorScope';
import { GoalFormFields, goalFormValues, NEW_GOAL, type GoalFormValues } from './GoalFormFields';
import { DreamFormFields, dreamFormValues, NEW_DREAM, type DreamFormValues } from './DreamFormFields';
import { NEW_STEP, StepFormFields, stepFormValues, type StepFormValues } from './StepFormFields';
import { NEW_TASK, TaskFormFields, taskFormValues, type TaskFormValues } from './TaskFormFields';

const area = { id: 1, name: 'Career' } as VisionArea;
const dream = { id: 2, title: 'Speak', visionAreaId: 1 } as Dream;
const goal = { id: 3, title: 'One talk', dreamId: 2 } as Goal;
const step = { id: 4, title: 'Find a topic', goalId: 3 } as VisionStep;
const details = () => screen.getByRole('button', { name: /^More details/ });
/** The labels of the fields on the screen, in their order. */
const fields = (container: HTMLElement) => [...container.querySelectorAll('label')].map((label) => label.firstChild?.textContent);

function TaskForm({ start = {}, editing = false, failure = null }: Readonly<{ start?: Partial<TaskFormValues>; editing?: boolean; failure?: ReturnType<typeof fieldFailure> | null }>) {
  const [values, setValues] = useState<TaskFormValues>({ ...NEW_TASK, ...start });
  return (
    <FormErrorScope failure={failure}>
      <button type="button" onClick={() => setValues((current) => ({ ...current, nextAction: 'Call' }))}>Restore</button>
      <TaskFormFields values={values} change={(patch) => setValues((current) => ({ ...current, ...patch }))}
        steps={[step]} editing={editing} leavesBlocked={false} hasPartnerProfile={false} />
    </FormErrorScope>
  );
}

function DreamForm() {
  const [values, setValues] = useState<DreamFormValues>(NEW_DREAM);
  return <DreamFormFields values={values} change={(patch) => setValues((current) => ({ ...current, ...patch }))} visionAreas={[area]}
    editingId={null} asksDecision={false} decisions={EMPTY_DECISION_ANSWERS} onDecisions={vi.fn()} />;
}

function GoalForm({ start = {} }: Readonly<{ start?: Partial<GoalFormValues> }>) {
  const [values, setValues] = useState<GoalFormValues>({ ...NEW_GOAL, ...start });
  return <GoalFormFields values={values} change={(patch) => setValues((current) => ({ ...current, ...patch }))} dreams={[dream]} visionAreas={[area]}
    editingId={null} />;
}

function StepForm({ start = {} }: Readonly<{ start?: Partial<StepFormValues> }>) {
  const [values, setValues] = useState<StepFormValues>({ ...NEW_STEP, ...start });
  return <StepFormFields values={values} change={(patch) => setValues((current) => ({ ...current, ...patch }))} goals={[goal]} />;
}

describe('The first fields of each form (FR-99-03, BR-99-1)', () => {
  it('dream', () => {
    const { container } = render(<DreamForm />);
    expect(fields(container)).toEqual(['Title', 'Vision Area', 'Why Important', 'Success Definition', 'Target Date', 'Priority']);
  });

  it('goal', () => {
    const { container } = render(<GoalForm />);
    expect(fields(container)).toEqual(['Title', 'Dream', "How you'll know it's done", 'Target Date', 'Priority']);
  });

  it('step', () => {
    const { container } = render(<StepForm />);
    expect(fields(container)).toEqual(['Title', 'Goal', 'Target Date', 'Owner', 'Priority']);
  });

  it('task', () => {
    const { container } = render(<TaskForm />);
    expect(fields(container)).toEqual(['Title', 'Step', 'Due Date', 'Owner', 'Priority']);
  });
});

describe('More details (FR-99-04, FR-99-05, FR-99-10)', () => {
  it('starts closed and names its fields', () => {
    render(<TaskForm />);
    expect(details()).toHaveAttribute('aria-expanded', 'false');
    expect(details()).toHaveAccessibleName(/next action, start date/);
  });

  it('hides progress and actual hours for a new task, and shows them when it is edited (FR-99-06)', async () => {
    const first = render(<TaskForm />);
    await userEvent.click(details());
    expect(screen.getByLabelText(/^Estimated Hours/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Actual Hours/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Progress/)).not.toBeInTheDocument();
    first.unmount();
    render(<TaskForm editing start={taskFormValues({ stepId: 4, title: 'Call', status: 'NOT_STARTED', priority: 'HIGH', progressPercent: 0, estimatedHours: 3 } as TaskItem)} />);
    expect(details()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText(/^Actual Hours/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Progress/)).toBeInTheDocument();
  });

  it('stays closed for a record with only starting values', () => {
    render(<TaskForm editing start={taskFormValues({ stepId: 4, title: 'Call', status: 'NOT_STARTED', priority: 'LOW', progressPercent: 0 } as TaskItem)} />);
    expect(details()).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens when a restored draft fills one of its fields', async () => {
    render(<TaskForm />);
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(details()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: /^Next Action/ })).toHaveValue('Call');
  });

  it('opens when a refused save marks one of its fields', () => {
    const { rerender } = render(<TaskForm />);
    rerender(<TaskForm failure={fieldFailure({ nextAction: 'Use 20 characters or fewer.' })} />);
    expect(details()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: /^Next Action/ })).toBeInvalid();
  });

  it('opens for a complex step, which still asks what is missing (FR-99-11)', () => {
    render(<StepForm start={stepFormValues({ goalId: 3, title: 'Hard', complex: true, status: 'NOT_STARTED', priority: 'HIGH', sequenceNumber: 2 } as VisionStep)} />);
    expect(details()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('What is missing, and who or what could supply it?')).toBeInTheDocument();
  });

  it('does not open a dream or goal that holds only starting values', () => {
    const base = { title: 'A', status: 'ACTIVE', priority: 'LOW', scheduleMode: 'BOTTOM_UP', moonshot: false, visionAreaId: 1 };
    expect(dreamFormValues({ ...base, dreamType: 'LONG_TERM' } as Dream)).toEqual({ ...NEW_DREAM, title: 'A', visionAreaId: '1', priority: 'LOW' });
    expect(goalFormValues({ ...base, dreamId: 2 } as Goal)).toMatchObject({ title: 'A', dreamId: '2', priority: 'LOW', description: '', letterRank: '' });
  });
});

describe('Hints (FR-99-07, FR-99-08)', () => {
  it('explains the rank only when asked', async () => {
    render(<TaskForm />);
    await userEvent.click(details());
    const explain = screen.getByRole('button', { name: 'What is this?' });
    expect(screen.getByText(/assigned after listing everything/)).not.toBeVisible();
    await userEvent.click(explain);
    expect(explain).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/assigned after listing everything/)).toBeVisible();
    await userEvent.type(screen.getByLabelText(/^Rank/), 'b');
    expect(screen.getByLabelText(/^Rank/)).toHaveValue('B');
  });

  it('ticks a clarity question below its field, in words too', async () => {
    render(<DreamForm />);
    const question = screen.getByText('What exactly do you want to achieve?', { selector: 'p' });
    expect(within(question).getByText('Not answered yet')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /^Title/ }), 'Speak at a conference');
    expect(within(question).getByText('Answered')).toBeInTheDocument();
  });
});

describe('useKeyboardInset (FR-99-01, NFR-99-01)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('tells how much of the page the keyboard covers, and ignores small bars and zoom', () => {
    const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 });
    vi.stubGlobal('visualViewport', viewport);
    const { result, unmount } = renderHook(() => useKeyboardInset());
    const resize = (height: number, scale = 1) => act(() => {
      Object.assign(viewport, { height, scale });
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBe(0);
    resize(window.innerHeight - 300);
    expect(result.current).toBe(300);
    resize(window.innerHeight - 60);
    expect(result.current).toBe(0);
    resize(window.innerHeight / 2, 2);
    expect(result.current).toBe(0);
    unmount();
  });

  it('is 0 where the browser does not tell', () => {
    vi.stubGlobal('visualViewport', undefined);
    expect(renderHook(() => useKeyboardInset()).result.current).toBe(0);
  });
});

import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDreams, updateDream } from '../../api/dreamApi';
import { aVisionArea } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { Dream } from '../../types/vision';
import { EMPTY_DECISION_ANSWERS } from '../../utils/enumLabels';
import { EditDreamDialog } from '../growth/EditDreamDialog';
import { DreamEditDialog } from '../vision-map/DreamEditDialog';
import { DreamFormFields, NEW_DREAM } from './DreamFormFields';
import { DreamWizard } from './DreamWizard';
import { GoalFormFields, NEW_GOAL } from './GoalFormFields';
import { NEW_STEP, StepFormFields } from './StepFormFields';
import { NEW_TASK, TaskFormFields } from './TaskFormFields';

vi.mock('../../api/dreamApi', () => ({ createDream: vi.fn(), listDreams: vi.fn(), updateDream: vi.fn() }));

const DATES = { startDate: '2027-01-04', targetDate: '2027-03-01' };
const dream = {
  id: 4, code: 'D-004', visionAreaId: 1, title: 'Own a home', description: '', whyImportant: 'Family', successDefinition: 'Keys in hand',
  dreamType: 'LONG_TERM', priority: 'HIGH', status: 'IDEA', moonshot: false, scheduleMode: 'BOTTOM_UP', archived: false, ...DATES,
} as unknown as Dream;

/** A form's fields with the page's own state behind them. */
function Held<T extends object>({ start, children }: Readonly<{ start: T; children: (values: T, change: (patch: Partial<T>) => void) => ReactElement }>) {
  const [values, setValues] = useState(start);
  return children(values, (patch) => setValues((current) => ({ ...current, ...patch })));
}

/** Presses Clear for one field, then checks that the field still takes a date. */
async function clear(name: string, field: RegExp | string) {
  await userEvent.click(screen.getByRole('button', { name: `Clear ${name}` }));
  expect(screen.getByLabelText(field, { selector: 'input' })).toHaveValue('');
  expect(screen.queryByRole('button', { name: `Clear ${name}` })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(field, { selector: 'input' }), { target: { value: '2027-01-05' } });
  expect(screen.getByLabelText(field, { selector: 'input' })).toHaveValue('2027-01-05');
}

describe('clearing a date in each create and edit window (BRD V129, FR-129-05)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.mocked(listDreams).mockResolvedValue([dream]);
    vi.mocked(updateDream).mockResolvedValue(dream);
  });

  it('task: the start date, and not the required due date', async () => {
    renderPage(
      <Held start={{ ...NEW_TASK, startDate: '2027-01-04', dueDate: '2027-02-01' }}>
        {(values, change) => <TaskFormFields values={values} change={change} steps={[]} editing={false} leavesBlocked={false} hasPartnerProfile={false} />}
      </Held>,
    );
    expect(screen.queryByRole('button', { name: 'Clear Due Date' })).not.toBeInTheDocument();
    await clear('Start Date', 'Start Date');
  });

  it.each([
    ['dream', () => (
      <Held start={{ ...NEW_DREAM, ...DATES }}>
        {(values, change) => <DreamFormFields values={values} change={change} visionAreas={[]} editingId={null} asksDecision={false}
          decisions={EMPTY_DECISION_ANSWERS} onDecisions={vi.fn()} />}
      </Held>
    )],
    ['goal', () => (
      <Held start={{ ...NEW_GOAL, ...DATES }}>
        {(values, change) => <GoalFormFields values={values} change={change} dreams={[]} visionAreas={[]} editingId={null} />}
      </Held>
    )],
    ['step', () => <Held start={{ ...NEW_STEP, ...DATES }}>{(values, change) => <StepFormFields values={values} change={change} goals={[]} />}</Held>],
  ])('%s: the target and the start date', async (_name, form) => {
    renderPage(form());
    await clear('Target Date', 'Target Date');
    await clear('Start Date', 'Start Date');
  });

  it('a dream on the Vision Map', async () => {
    renderPage(<DreamEditDialog token="token" dream={dream} onClose={vi.fn()} onSaved={vi.fn()} />);
    await clear('Target Date', 'Target Date (optional)');
    await clear('Start Date', 'Start Date (optional)');
  });

  it('the vision of a dream saves without the date', async () => {
    renderPage(<EditDreamDialog token="token" dreamId={4} onClose={vi.fn()} onSaved={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Clear Target date' }));
    const date = screen.getByLabelText('Target date', { selector: 'input' });
    fireEvent.change(date, { target: { value: '2027-04-01' } });
    await userEvent.click(screen.getByRole('button', { name: 'Clear Target date' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(updateDream).toHaveBeenCalledWith('token', 4, expect.objectContaining({ targetDate: '' })));
  });

  it('the dream guide', async () => {
    renderPage(<DreamWizard token="token" visionAreas={[aVisionArea({ id: 1, name: 'Career' })]} initialVisionAreaId="1"
      onClose={vi.fn()} onSkip={vi.fn()} onCreated={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/What exactly do you want to achieve/), 'Run a marathon');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await userEvent.type(screen.getByLabelText(/Why does this matter to you/), 'Health');
    await userEvent.type(screen.getByLabelText(/What will success look like/), 'Finish');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await userEvent.type(screen.getByLabelText(/When do you want to achieve it/, { selector: 'input' }), '2027-10-10');
    await userEvent.click(screen.getByRole('button', { name: 'Clear Target date' }));
    expect(screen.getByLabelText('Target date', { selector: 'input' })).toHaveValue('');
  });
});

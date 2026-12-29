import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listHelpers } from '../../api/helperApi';
import { getDreamMoney } from '../../api/moneyApi';
import { listPartners } from '../../api/partnerApi';
import type { Dream, PlanDraftContent } from '../../types/vision';
import { aMoney } from '../../test/money';
import { mergeWithNext } from './draftArrange';
import { type DraftUpdate, addSteps, emptyGoal, emptyStep } from './draftModel';
import { StepsStage } from './StepsStage';

vi.mock('../../api/aiPlanApi');
vi.mock('../../api/helperApi');
vi.mock('../../api/moneyApi');
vi.mock('../../api/partnerApi');

const draft = (steps: object[]) => addSteps({ goals: [{ ...emptyGoal(), key: 'g1', title: 'Find work' }] }, 'g1',
  steps.map((patch, index) => ({ ...emptyStep(), key: `s${index + 1}`, title: `Step ${index + 1}`, ...patch })));

function Harness() {
  const [content, setContent] = useState<PlanDraftContent>(draft([{}]));
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      <StepsStage dream={{ id: 5, title: 'Own a home' } as Dream} content={content} onChange={change} existingSteps={[]} planGoals={[]} token="t"
        language="en" aiReady={false} activeGoalKey={null} onActiveGoal={vi.fn()} problems={[]} />
      <output data-testid="cost">{String(content.goals[0].steps[0].estimatedCost)}</output>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.mocked(listPartners).mockResolvedValue({ content: [] } as never);
  vi.mocked(listHelpers).mockResolvedValue({ content: [] } as never);
});

describe('V134: the cost of a step in Build my plan (FR-134-25)', () => {
  it('is typed in the currency of the dream, and empty means not known', async () => {
    vi.mocked(getDreamMoney).mockResolvedValue(aMoney({ currency: 'KHR' }));
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'More details' }));
    const field = await screen.findByLabelText('Estimated cost (KHR)');
    fireEvent.change(field, { target: { value: '40000' } });
    expect(screen.getByTestId('cost')).toHaveTextContent('40000');
    fireEvent.change(field, { target: { value: '' } });
    expect(screen.getByTestId('cost')).toHaveTextContent('null');
  });

  it('is not asked while the currency is not known', async () => {
    vi.mocked(getDreamMoney).mockRejectedValue(new Error('down'));
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'More details' }));
    await waitFor(() => expect(getDreamMoney).toHaveBeenCalled());
    expect(screen.queryByLabelText(/^Estimated cost/)).not.toBeInTheDocument();
  });

  it('is added up when two steps are joined', () => {
    const joined = (steps: object[]) => mergeWithNext(draft(steps), { goalKey: 'g1', stepKey: 's1' }).goals[0].steps[0].estimatedCost;
    expect(joined([{ estimatedCost: 0.1 }, { estimatedCost: 0.2 }])).toBe(0.3);
    expect(joined([{}, { estimatedCost: 5 }])).toBe(5);
    expect(joined([{}, {}])).toBeNull();
  });
});

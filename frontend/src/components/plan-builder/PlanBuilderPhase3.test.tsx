import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clarifyDream, saveClarifiedField, suggestGoals } from '../../api/aiPlanApi';
import type { Dream, PlanDraftContent } from '../../types/vision';
import { ClarifyStage } from './ClarifyStage';
import { GoalsStage } from './GoalsStage';
import { type DraftUpdate, goalFromSuggestion } from './draftModel';

vi.mock('../../api/aiPlanApi', () => ({
  clarifyDream: vi.fn(), saveClarifiedField: vi.fn(), suggestGoals: vi.fn(), ratePlanAnswer: vi.fn(), restateDream: vi.fn(),
}));
vi.mock('../../api/visionAreaApi', () => ({ listVisionAreas: vi.fn().mockResolvedValue([]) }));

const dream = { id: 5, title: 'Own a home', whyImportant: '', successDefinition: 'Keys', archived: false } as Dream;

/** Holds the draft like the page does, so updates flow back into the stage. */
function Harness({ initial, stage, onDream = vi.fn() }: {
  initial: PlanDraftContent;
  stage: 'clarify' | 'goals';
  onDream?: (dream: Dream) => void;
}) {
  const [content, setContent] = useState(initial);
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      {stage === 'clarify'
        ? <ClarifyStage dream={dream} content={content} onChange={change} onDreamChange={onDream} token="t" language="en" aiReady onDone={vi.fn()} />
        : <GoalsStage dream={dream} content={content} onChange={change} token="t" language="en" aiReady />}
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const draft = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;

describe('Build my plan, phase 3', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Queued answers survive clearAllMocks; start each test with none.
    vi.mocked(suggestGoals).mockReset();
    vi.mocked(clarifyDream).mockReset();
  });

  it('asks about the dream one question at a time, under its part, and fills the part when ticked (PB-FR-08, FR-56-07, FR-56-08)', async () => {
    vi.mocked(clarifyDream)
      .mockResolvedValueOnce({ question: 'Why does a home matter now?', field: 'WHY_IMPORTANT', done: false })
      .mockResolvedValueOnce({ question: 'By when?', field: 'TARGET_DATE', done: false })
      .mockResolvedValueOnce({ done: true });
    vi.mocked(saveClarifiedField).mockResolvedValue({ ...dream, whyImportant: 'Room for the kids' });
    const onDream = vi.fn();
    render(<Harness initial={{ goals: [] }} stage="clarify" onDream={onDream} />);

    await userEvent.click(screen.getByRole('button', { name: 'Help me make it clearer' }));
    const why = screen.getByTestId('dream-part-WHY_IMPORTANT');
    expect(await within(why).findByText('Why does a home matter now?')).toBeInTheDocument();
    // Why is missing, so its answer fills it by default.
    expect(within(why).getByRole('checkbox', { name: 'Use as Why it matters' })).toBeChecked();
    await userEvent.type(within(why).getByRole('textbox', { name: 'Your answer' }), 'Room for the kids');
    await userEvent.click(within(why).getByRole('button', { name: 'Answer' }));

    expect(saveClarifiedField).toHaveBeenCalledWith('t', 5, 'WHY_IMPORTANT', 'Room for the kids');
    expect(onDream).toHaveBeenCalledWith(expect.objectContaining({ whyImportant: 'Room for the kids' }));
    expect(clarifyDream).toHaveBeenLastCalledWith('t', 5, 'en', [{ question: 'Why does a home matter now?', answer: 'Room for the kids' }],
      expect.any(Array));
    const when = screen.getByTestId('dream-part-TARGET_DATE');
    expect(await within(when).findByText('By when?')).toBeInTheDocument();
    expect(draft().clarifications).toHaveLength(1);

    // Unticked: kept as a note, the dream is not changed.
    await userEvent.click(within(when).getByRole('checkbox', { name: 'Use as When' }));
    await userEvent.type(within(when).getByLabelText('Your answer'), '2028-06-01');
    await userEvent.click(within(when).getByRole('button', { name: 'Answer' }));
    expect(saveClarifiedField).toHaveBeenCalledTimes(1);
    expect(draft().clarifications?.[1]).toEqual({ question: 'By when?', answer: '2028-06-01' });
    // FR-56-12: never "clear enough" when parts are still unclear.
    expect(await screen.findByText(/could still be clearer; you can plan anyway/)).toBeInTheDocument();
    expect(screen.queryByText('Your dream is clear enough to plan.')).not.toBeInTheDocument();
  });

  it('answers a goal question in place, then suggests with the answer, or suggests anyway (PB-FR-09, PB-FR-11)', async () => {
    vi.mocked(suggestGoals)
      .mockResolvedValueOnce({ goals: [], clarifyingQuestion: 'Which city?', requestId: 1 })
      .mockResolvedValueOnce({ goals: [{ title: 'Save for Phnom Penh', priority: 'HIGH', moonshot: false }], requestId: 2 })
      .mockResolvedValueOnce({ goals: [], clarifyingQuestion: 'Which street?', requestId: 3 })
      .mockResolvedValueOnce({ goals: [{ title: 'Near a school', priority: 'LOW', moonshot: false }], requestId: 6 });
    render(<Harness initial={{ goals: [], clarifications: [{ question: 'Why?', answer: 'Kids' }] }} stage="goals" />);

    await userEvent.click(screen.getByRole('button', { name: 'Suggest goals' }));
    expect(suggestGoals).toHaveBeenLastCalledWith('t', 5, 'en', false, { answers: [{ question: 'Why?', answer: 'Kids' }] });
    await userEvent.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Phnom Penh');
    await userEvent.click(screen.getByRole('button', { name: 'Answer and suggest' }));

    expect(suggestGoals).toHaveBeenLastCalledWith('t', 5, 'en', false, { answers: [
      { question: 'Why?', answer: 'Kids' }, { question: 'Which city?', answer: 'Phnom Penh' },
    ] });
    expect(await screen.findByText('Save for Phnom Penh')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Suggest goals' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Suggest anyway' }));
    expect(suggestGoals).toHaveBeenLastCalledWith('t', 5, 'en', false, expect.objectContaining({ suggestAnyway: true }));
    expect(await screen.findByText('Near a school')).toBeInTheDocument();
  });

  it('refines only untouched suggestions and swaps one for another option (PB-FR-19 to PB-FR-21)', async () => {
    const kept = { ...goalFromSuggestion({ title: 'Kept', priority: 'HIGH', moonshot: false }, 1), locked: true };
    const loose = goalFromSuggestion({ title: 'Loose', priority: 'HIGH', moonshot: false }, 1);
    const other = goalFromSuggestion({ title: 'Other', priority: 'HIGH', moonshot: false }, 1);
    vi.mocked(suggestGoals)
      .mockResolvedValueOnce({ goals: [{ title: 'Smaller one', priority: 'LOW', moonshot: false }], requestId: 4 })
      .mockResolvedValueOnce({ goals: [{ title: 'Swapped', priority: 'LOW', moonshot: false }], requestId: 5 });
    render(<Harness initial={{ goals: [kept, loose, other] }} stage="goals" />);

    // V58 (FR-58-09): Change suggestions says what each choice does and how many will change.
    await userEvent.click(screen.getByRole('button', { name: 'Change suggestions' }));
    expect(screen.getByText('Changes 2 suggestions you have not edited or kept')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /Smaller goals/ }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Anything else? (optional)' }), 'one month each');
    await userEvent.click(screen.getByRole('button', { name: 'Change them' }));

    expect(suggestGoals).toHaveBeenLastCalledWith('t', 5, 'en', false, {
      answers: [], refine: 'SMALLER', note: 'one month each', keep: ['Kept'], replace: ['Loose', 'Other'],
    });
    expect(await screen.findByText('Smaller one')).toBeInTheDocument();
    expect(draft().goals.map((goal) => goal.title)).toEqual(['Kept', 'Smaller one']);

    await userEvent.click(screen.getByRole('button', { name: 'Another option' }));
    expect(suggestGoals).toHaveBeenLastCalledWith('t', 5, 'en', false, expect.objectContaining({
      refine: 'ANOTHER', replace: ['Smaller one'], keep: ['Kept'],
    }));
    expect(await screen.findByText('Swapped')).toBeInTheDocument();
    expect(draft().goals.map((goal) => goal.title)).toEqual(['Kept', 'Swapped']);
  });
});

import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clarifyDream, restateDream, saveClarifiedField } from '../../api/aiPlanApi';
import { updateDream } from '../../api/dreamApi';
import { listVisionAreas } from '../../api/visionAreaApi';
import type { ClarityState, Dream, DreamClarity, DreamPart, PlanDraftContent } from '../../types/vision';
import { ClarifyStage } from './ClarifyStage';
import type { DraftUpdate } from './draftModel';
import { dateHelp, fallbackClarity, unclearParts } from './dreamClarity';
import { planProblems, stageMarks } from './problems';

vi.mock('../../api/aiPlanApi', () => ({
  clarifyDream: vi.fn(), saveClarifiedField: vi.fn(), restateDream: vi.fn(),
}));
vi.mock('../../api/dreamApi', () => ({ updateDream: vi.fn() }));
vi.mock('../../api/visionAreaApi', () => ({ listVisionAreas: vi.fn() }));

const base = {
  id: 5, code: 'D-005', title: 'Get fit', whyImportant: 'yes', priority: 'MEDIUM', visionAreaId: 3, dreamType: 'LONG_TERM',
  status: 'IDEA', moonshot: false, scheduleMode: 'BOTTOM_UP', scheduleOverrun: false, archived: false,
} as unknown as Dream;

function clarityOf(states: Partial<Record<DreamPart, ClarityState>>): DreamClarity {
  const parts = (['TITLE', 'WHY_IMPORTANT', 'SUCCESS_DEFINITION', 'TARGET_DATE', 'PRIORITY'] as DreamPart[])
    .map((part) => ({ part, state: states[part] ?? 'CLEAR' }));
  return { dreamId: 5, partCount: 4, parts,
    clearCount: parts.filter((item) => item.part !== 'PRIORITY' && item.state === 'CLEAR').length };
}

const vague = clarityOf({ TITLE: 'COULD_BE_CLEARER', WHY_IMPORTANT: 'COULD_BE_CLEARER', SUCCESS_DEFINITION: 'MISSING', TARGET_DATE: 'MISSING' });
const clear = clarityOf({});

type HarnessProps = {
  dream?: Dream;
  clarity?: DreamClarity | null;
  aiReady?: boolean;
  aiUsedUp?: boolean;
  initial?: PlanDraftContent;
  onDone?: () => void;
  onPlanAnyway?: () => void;
  onDreamChange?: (dream: Dream) => void;
  registerFlush?: (flush: (() => Promise<boolean> | null) | null) => void;
};

function Harness({ dream = base, clarity = vague, aiReady = false, aiUsedUp = false, initial = { goals: [] }, onDone = vi.fn(),
  onPlanAnyway = vi.fn(), onDreamChange = vi.fn(), registerFlush }: HarnessProps) {
  const [content, setContent] = useState(initial);
  const [current, setCurrent] = useState(dream);
  const change = (update: DraftUpdate) => setContent((value) => (typeof update === 'function' ? update(value) : update));
  return (
    <MemoryRouter>
      <ClarifyStage dream={current} content={content} onChange={change} token="t" language="en" aiReady={aiReady} aiUsedUp={aiUsedUp}
        clarity={clarity} onDone={onDone} onPlanAnyway={onPlanAnyway} registerFlush={registerFlush}
        onDreamChange={(next) => {
          setCurrent(next);
          onDreamChange(next);
        }} />
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const draft = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;
const part = (name: DreamPart) => screen.getByTestId(`dream-part-${name}`);

describe('Build my plan, V56: a dream clear enough to plan', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clarifyDream).mockReset();
    vi.mocked(listVisionAreas).mockResolvedValue([{ id: 3, code: 'VA-003', name: 'Health', priority: 'HIGH', status: 'ACTIVE', archived: false }]);
    vi.mocked(updateDream).mockImplementation(async (_token, _id, request) => ({ ...base, ...request }) as Dream);
  });

  it('shows each part with its state, a hint and an example, and the clarity line (AC-56-01, FR-56-01)', async () => {
    render(<Harness />);
    expect(screen.getByTestId('dream-clarity-line')).toHaveTextContent('0 of 4 parts clear');
    expect(within(part('TITLE')).getByTestId('dream-part-TITLE-state')).toHaveTextContent('Could be clearer');
    expect(within(part('WHY_IMPORTANT')).getByTestId('dream-part-WHY_IMPORTANT-state')).toHaveTextContent('Could be clearer');
    expect(within(part('SUCCESS_DEFINITION')).getByTestId('dream-part-SUCCESS_DEFINITION-state')).toHaveTextContent('Missing');
    expect(within(part('TARGET_DATE')).getByTestId('dream-part-TARGET_DATE-state')).toHaveTextContent('Missing');
    expect(within(part('SUCCESS_DEFINITION')).getByText(/A number or a clear test helps/)).toBeInTheDocument();
    expect(within(part('SUCCESS_DEFINITION')).getByText('Example: Run 5 km without stopping')).toBeInTheDocument();
    // The hint is linked to the part's field (NFR-56-02).
    expect(screen.getByRole('button', { name: /^What success looks like/ })).toHaveAttribute('aria-describedby', 'pb-dream-success-hint');
    // The context line: area, type and priority.
    expect(await screen.findByRole('button', { name: 'Health' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Long Term' })).toBeInTheDocument();
    // No old controls.
    expect(screen.queryByText('Questions to think about')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit the dream here' })).not.toBeInTheDocument();
  });

  it('edits a part in place, saves on Enter with Undo, and keeps the text when the save fails (AC-56-03, FR-56-02)', async () => {
    const onDreamChange = vi.fn();
    render(<Harness onDreamChange={onDreamChange} />);
    await userEvent.click(screen.getByRole('button', { name: /^What you want/ }));
    const field = screen.getByRole('textbox', { name: 'What you want' });
    await userEvent.clear(field);
    await userEvent.type(field, 'Run a 5 km race{Enter}');
    expect(updateDream).toHaveBeenCalledWith('t', 5, expect.objectContaining({ title: 'Run a 5 km race', whyImportant: 'yes' }));
    expect(await within(part('TITLE')).findByText('Saved')).toBeInTheDocument();
    await userEvent.click(within(part('TITLE')).getByRole('button', { name: 'Undo' }));
    expect(updateDream).toHaveBeenLastCalledWith('t', 5, expect.objectContaining({ title: 'Get fit' }));

    vi.mocked(updateDream).mockRejectedValueOnce(new Error('Server is down.'));
    await userEvent.click(screen.getByRole('button', { name: /^Why it matters/ }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Why it matters' }), ' and more');
    await userEvent.tab();
    expect(await within(part('WHY_IMPORTANT')).findByText('Server is down.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Why it matters' })).toHaveValue('yes and more');
    expect(within(part('WHY_IMPORTANT')).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('lets the page save a changed field before moving on (AC-56-14)', async () => {
    let flush: (() => Promise<boolean> | null) | null = null;
    render(<Harness registerFlush={(fn) => { flush = fn; }} />);
    expect(flush!()).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /^Why it matters/ }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Why it matters' }), ' because my children need me');
    let ok: boolean | null | undefined;
    await act(async () => {
      ok = await flush!();
    });
    expect(ok).toBe(true);
    expect(updateDream).toHaveBeenCalledWith('t', 5, expect.objectContaining({ whyImportant: 'yes because my children need me' }));
  });

  it('without AI, each unclear part offers the method question, whose answer fills it (AC-56-09, FR-56-10)', async () => {
    render(<Harness />);
    expect(within(part('PRIORITY')).queryByRole('button', { name: 'Answer a question' })).not.toBeInTheDocument();
    await userEvent.click(within(part('SUCCESS_DEFINITION')).getByRole('button', { name: 'Answer a question' }));
    expect(within(part('SUCCESS_DEFINITION')).getByText('How will you know you have done it? What could you count or show?')).toBeInTheDocument();
    await userEvent.type(within(part('SUCCESS_DEFINITION')).getByRole('textbox', { name: 'Your answer' }), 'Run 5 km without stopping');
    await userEvent.click(within(part('SUCCESS_DEFINITION')).getByRole('button', { name: 'Use as What success looks like' }));
    expect(updateDream).toHaveBeenCalledWith('t', 5, expect.objectContaining({ successDefinition: 'Run 5 km without stopping' }));
    expect(await within(part('SUCCESS_DEFINITION')).findByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it('says when AI questions are used up and still offers the method questions (AC-56-10)', () => {
    render(<Harness aiUsedUp />);
    expect(screen.getByText(/AI questions are used up for this draft/)).toBeInTheDocument();
    expect(within(part('WHY_IMPORTANT')).getByRole('button', { name: 'Answer a question' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Help me make it clearer' })).not.toBeInTheDocument();
  });

  it('asks about the most unclear part first, ticks Use as only for unclear parts, and stops honestly (AC-56-04, AC-56-05, AC-56-07)', async () => {
    vi.mocked(clarifyDream)
      .mockResolvedValueOnce({ question: 'What would you count?', field: 'SUCCESS_DEFINITION', done: false })
      .mockResolvedValueOnce({ question: 'Anything else?', field: null, done: false });
    vi.mocked(saveClarifiedField).mockImplementation(async () => ({ ...base, successDefinition: 'Run 5 km' }) as Dream);
    render(<Harness aiReady clarity={clarityOf({ WHY_IMPORTANT: 'COULD_BE_CLEARER', SUCCESS_DEFINITION: 'MISSING' })} />);
    expect(screen.getByText('Up to 3 short questions. Uses your AI allowance.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Help me make it clearer' }));
    // Missing parts first, then the ones that could be clearer.
    expect(clarifyDream).toHaveBeenCalledWith('t', 5, 'en', [], ['SUCCESS_DEFINITION', 'WHY_IMPORTANT']);
    const success = part('SUCCESS_DEFINITION');
    expect(await within(success).findByText('What would you count?')).toBeInTheDocument();
    expect(within(success).getByRole('textbox', { name: 'Your answer' })).toHaveFocus();
    expect(within(success).getByRole('checkbox', { name: 'Use as What success looks like' })).toBeChecked();
    await userEvent.type(within(success).getByRole('textbox', { name: 'Your answer' }), 'Run 5 km');
    await userEvent.click(within(success).getByRole('button', { name: 'Answer' }));
    expect(saveClarifiedField).toHaveBeenCalledWith('t', 5, 'SUCCESS_DEFINITION', 'Run 5 km');
    expect(draft().clarifications).toEqual([{ question: 'What would you count?', answer: 'Run 5 km' }]);
    expect(await within(success).findByRole('button', { name: 'Undo' })).toBeInTheDocument();

    // A question about no part shows under the card and is kept as a note only.
    expect(await screen.findByText('Anything else?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: "That's enough questions" }));
    // The page refreshes the check after a save; here it still says two parts.
    expect(screen.getByText('OK. 2 parts could still be clearer; you can plan anyway.')).toBeInTheDocument();
    expect(screen.queryByText(/clear enough/)).not.toBeInTheDocument();
  });

  it('leaves Use as unticked when the part is already clear (FR-56-08)', async () => {
    vi.mocked(clarifyDream).mockResolvedValueOnce({ question: 'Who else is it for?', field: 'WHY_IMPORTANT', done: false });
    render(<Harness aiReady clarity={clarityOf({ SUCCESS_DEFINITION: 'COULD_BE_CLEARER' })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Help me make it clearer' }));
    expect(await within(part('WHY_IMPORTANT')).findByRole('checkbox', { name: 'Use as Why it matters' })).not.toBeChecked();
  });

  it('edits and removes notes for the plan (AC-56-06, FR-56-09)', async () => {
    render(<Harness initial={{ goals: [], clarifications: [{ question: 'Why now?', answer: 'Doctor said so' }, { question: 'Who?', answer: 'Me' }] }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Your notes for the plan (2)' }));
    expect(screen.getByText('These shape your goal suggestions.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit note: Why now?' }));
    const box = screen.getByRole('textbox', { name: 'Your answer' });
    await userEvent.clear(box);
    await userEvent.type(box, 'My doctor asked me to');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(draft().clarifications?.[0]).toEqual({ question: 'Why now?', answer: 'My doctor asked me to' });
    await userEvent.click(screen.getByRole('button', { name: 'Remove note: Who?' }));
    expect(draft().clarifications).toHaveLength(1);
  });

  it('restates the dream, and changes the title only on Use (AC-56-08, FR-56-11)', async () => {
    vi.mocked(restateDream).mockResolvedValueOnce({ sentence: 'Run 5 km without stopping by June', rejected: false });
    render(<Harness aiReady />);
    await userEvent.click(screen.getByRole('button', { name: 'Say it in one sentence' }));
    expect(await screen.findByText('Run 5 km without stopping by June')).toBeInTheDocument();
    expect(updateDream).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Use as my dream title' }));
    expect(updateDream).toHaveBeenCalledWith('t', 5, expect.objectContaining({ title: 'Run 5 km without stopping by June' }));
    expect(await within(part('TITLE')).findByRole('button', { name: 'Undo' })).toBeInTheDocument();

    vi.mocked(restateDream).mockResolvedValueOnce({ sentence: null, rejected: true });
    await userEvent.click(screen.getByRole('button', { name: 'Say it in one sentence' }));
    expect(await screen.findByText(/added a detail you did not give/)).toBeInTheDocument();
  });

  it('confirms an already clear dream in one tap (AC-56-11, FR-56-14)', async () => {
    const onDone = vi.fn();
    render(<Harness clarity={clear} onDone={onDone} dream={{ ...base, targetDate: '2099-01-01' }} />);
    expect(screen.getByText('Your dream is clear.')).toBeInTheDocument();
    expect(screen.queryByTestId('dream-end-line')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Looks good, plan it' }));
    expect(onDone).toHaveBeenCalled();
  });

  it('ends with one line: Keep improving or Plan anyway (AC-56-12, FR-56-13)', async () => {
    const onPlanAnyway = vi.fn();
    render(<Harness onPlanAnyway={onPlanAnyway} clarity={clarityOf({ WHY_IMPORTANT: 'COULD_BE_CLEARER', TARGET_DATE: 'MISSING' })} />);
    const end = screen.getByTestId('dream-end-line');
    expect(end).toHaveTextContent('2 parts could be clearer.');
    await userEvent.click(within(end).getByRole('button', { name: 'Keep improving' }));
    // The first unclear part (missing first) opens for typing.
    expect(document.getElementById('pb-dream-date-input')).toHaveFocus();
    await userEvent.click(within(end).getByRole('button', { name: 'Plan anyway' }));
    expect(onPlanAnyway).toHaveBeenCalled();
  });

  it('says how far away the date is, and when it has passed (AC-56-13, FR-56-15)', () => {
    expect(dateHelp('2026-11-14', '2026-12-14')).toEqual({ text: 'That date has passed.' });
    expect(dateHelp('2026-12-14', '2026-12-14')).toEqual({ text: 'That date is today.' });
    expect(dateHelp('2027-06-14', '2026-12-14')).toMatchObject({ text: 'In {count} months', values: { count: 6 } });
    expect(dateHelp('2027-01-04', '2026-12-14')).toMatchObject({ text: 'In {count} weeks', values: { count: 3 } });
    expect(dateHelp('2028-12-14', '2026-12-14', 'SHORT_TERM')).toMatchObject({ text: 'In {count} years', values: { count: 2 }, shortTermFar: true });
    expect(dateHelp(undefined, '2026-12-14')).toBeNull();
  });

  it('orders unclear parts and falls back to empty checks before the server answers (FR-56-07, NFR-56-01)', () => {
    expect(unclearParts(vague)).toEqual(['SUCCESS_DEFINITION', 'TARGET_DATE', 'TITLE', 'WHY_IMPORTANT']);
    const fallback = fallbackClarity(base);
    expect(fallback.clearCount).toBe(2);
    expect(fallback.parts.find((item) => item.part === 'TARGET_DATE')?.state).toBe('MISSING');
  });

  it('marks Your dream from the clarity check, or Done (planned anyway) (FR-56-06, FR-56-16, Q-56-2)', () => {
    const content: PlanDraftContent = { goals: [] };
    expect(stageMarks(content, base, [], [], false).DREAM.state).toBe('todo');
    expect(stageMarks(content, base, [], [], true).DREAM).toMatchObject({ state: 'done' });
    expect(stageMarks({ ...content, dreamPlannedAnyway: true }, base, [], [], false).DREAM)
      .toMatchObject({ state: 'done', plannedAnyway: true });
  });

  it('sends Show me on a dream check to its part (FR-56-04)', () => {
    const problems = planProblems({ goals: [] }, [
      { kind: 'DREAM_SHORT_WHY', itemType: 'DREAM', itemKey: 'dream', problem: 'Short', fromAi: false, rule: 'R-02', level: 'SHOULD' },
      { kind: 'DREAM_DATE_PASSED', itemType: 'DREAM', itemKey: 'dream', problem: 'Passed', fromAi: false, rule: 'R-02', level: 'SHOULD' },
    ]);
    expect(problems.map((problem) => `${problem.stage} ${problem.target.itemKey}:${problem.target.field}`))
      .toEqual(['DREAM dream:why', 'DREAM dream:date']);
  });
});

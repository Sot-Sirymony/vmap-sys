import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { suggestDraftGoalSteps, suggestHelpersAndRisks, suggestSteps } from '../../api/aiPlanApi';
import { listHelpers } from '../../api/helperApi';
import { listPartners } from '../../api/partnerApi';
import type { DraftGap, Dream, Goal, PlanDraftContent, VisionStep } from '../../types/vision';
import { type DraftUpdate, addSteps, emptyGoal, emptyStep } from './draftModel';
import { FocusContext, type FocusRequest, useFocusField } from './focus';
import { GapsSummary } from './GapsSummary';
import { StepsStage } from './StepsStage';
import { planProblems } from './problems';

vi.mock('../../api/aiPlanApi', () => ({
  suggestSteps: vi.fn(), suggestDraftGoalSteps: vi.fn(), suggestHelpersAndRisks: vi.fn(), ratePlanAnswer: vi.fn(),
}));
vi.mock('../../api/partnerApi', () => ({ listPartners: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ listHelpers: vi.fn() }));

const dream = { id: 5, title: 'Own a home', targetDate: '2027-12-31' } as Dream;
const gap: DraftGap = { key: 'p1', kind: 'MONEY', note: 'A deposit', couldStop: true, helpers: [] };

const draft = (steps: object[] = [{}], rest: Partial<PlanDraftContent> = {}): PlanDraftContent => addSteps(
  { goals: [{ ...emptyGoal(), key: 'g1', title: 'Save a deposit', successCriteria: '$10,000 saved' }], ...rest }, 'g1',
  steps.map((patch, index) => ({ ...emptyStep(), key: `s${index + 1}`, title: `Step ${index + 1}`, ...patch })));

function Harness({ initial, aiReady = false, existingSteps = [], planGoals = [], start = null }: {
  initial: PlanDraftContent; aiReady?: boolean; existingSteps?: VisionStep[]; planGoals?: Goal[]; start?: FocusRequest | null;
}) {
  const [content, setContent] = useState(initial);
  const [focus, setFocus] = useState<FocusRequest | null>(start);
  useFocusField(focus);
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      <FocusContext.Provider value={focus}>
        <StepsStage dream={dream} content={content} onChange={change} existingSteps={existingSteps} planGoals={planGoals} token="t" language="en"
          aiReady={aiReady} activeGoalKey={null} onActiveGoal={vi.fn()} problems={planProblems(content, [])} />
        <GapsSummary content={content} onChange={change} onOpenGap={(goalKey, itemKey) => setFocus((current) => ({
          target: { stage: 'STEPS', goalKey, itemKey, field: 'gap' }, seq: (current?.seq ?? 0) + 1 }))} />
      </FocusContext.Provider>
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const current = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;
const firstStep = () => current().goals[0].steps[0];
const gapsLabel = (count: number) => screen.getByRole('button', { name: `Gaps and help for this dream (${count})` });

describe('Build my plan, V76 gaps and helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listPartners).mockResolvedValue({ content: [
      { id: 11, name: 'Sokha Chan', role: 'Banker', supportType: 'FINANCIAL', status: 'ACTIVE' },
      { id: 12, name: 'Dara Kim', role: 'Coach', supportType: 'MENTOR', status: 'ACTIVE' },
      { id: 13, name: 'No Thanks', supportType: 'FINANCIAL', status: 'DECLINED' },
    ] } as never);
    vi.mocked(listHelpers).mockResolvedValue({ content: [
      { id: 21, name: 'Home fund', kind: 'FUNDING', category: 'MONEY' },
      { id: 22, name: 'Sokha Chan', kind: 'PERSON', category: 'MONEY', partnerId: 11 },
      { id: 23, name: 'SQL book', kind: 'BOOK', category: 'KNOWLEDGE' },
    ] } as never);
  });

  it('says what the words mean and asks what each step needs (FR-76-01, FR-76-05, AC-76-01)', async () => {
    render(<Harness initial={draft()} />);
    expect(screen.getByText(/^A step is an action\. A gap is something a step needs/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Something is missing' }));
    const sheet = await screen.findByRole('dialog', { name: 'What is missing for "Step 1"?' });

    // Nothing is saved until the kind and the note are there.
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));
    expect(within(sheet).getByText('Choose a kind.')).toBeInTheDocument();
    expect(within(sheet).getByText('Say what exactly is missing.')).toBeInTheDocument();

    await userEvent.click(within(sheet).getByRole('combobox', { name: /What kind of thing is missing/ }));
    expect(await screen.findAllByRole('option')).toHaveLength(9);
    await userEvent.click(screen.getByRole('option', { name: /^Money/ }));
    await userEvent.type(within(sheet).getByRole('textbox', { name: /What exactly/ }), 'A deposit');
    await userEvent.click(within(sheet).getByRole('radio', { name: 'Yes, it could stop it' }));
    expect(within(sheet).getByText('Money: a financial partner, sponsor or fund usually helps')).toBeInTheDocument();

    // The partner that fits, then the library helper of that kind; the helper that stands for the partner is not repeated.
    const offered = within(sheet).getByRole('list', { name: 'Your partners and helpers' });
    expect(within(offered).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Use Sokha Chan', 'Use Home fund']);
    await userEvent.click(within(offered).getByRole('button', { name: 'Use Sokha Chan' }));
    await userEvent.type(within(sheet).getByRole('searchbox', { name: 'Find in your partners and helpers' }), 'coach');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Use Dara Kim' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Remove Dara Kim' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(firstStep()).toMatchObject({ needsAnswer: 'MISSING', gaps: [{ kind: 'MONEY', note: 'A deposit', couldStop: true, helpers: [{ partnerId: 11 }] }] });
    expect(screen.getByText('Missing: Money · could stop it · 1 helper')).toBeInTheDocument();
  });

  it('adds someone and something new, and offers what is already there by that name (FR-76-08)', async () => {
    render(<Harness initial={draft([{ gaps: [gap], needsAnswer: 'MISSING' }])} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit A deposit' }));
    const sheet = await screen.findByRole('dialog');
    await within(sheet).findByRole('button', { name: 'Use Sokha Chan' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'New person or organisation' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Add helper' }));
    expect(within(sheet).getByText('Enter a name.')).toBeInTheDocument();
    await userEvent.type(within(sheet).getByRole('textbox', { name: /Name, or how/ }), 'sokha chan');
    expect(within(sheet).getByText('You already have Sokha Chan')).toBeInTheDocument();
    await userEvent.click(within(sheet).getByRole('button', { name: 'Use it' }));

    await userEvent.click(within(sheet).getByRole('button', { name: 'New book, course, tool or other' }));
    await userEvent.type(within(sheet).getByRole('textbox', { name: /^Name/ }), 'Saving course');
    await userEvent.type(within(sheet).getByRole('textbox', { name: 'Link (optional)' }), 'javascript:alert(1)');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Add helper' }));
    expect(within(sheet).getByText('Use a web link that starts with http:// or https://.')).toBeInTheDocument();
    await userEvent.clear(within(sheet).getByRole('textbox', { name: 'Link (optional)' }));
    await userEvent.type(within(sheet).getByRole('textbox', { name: 'Link (optional)' }), 'https://example.org/course');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Add helper' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));
    expect(firstStep().gaps?.[0].helpers).toMatchObject([{ partnerId: 11 }, { kind: 'BOOK', name: 'Saving course', url: 'https://example.org/course' }]);
    expect(screen.getByText('Missing: Money · could stop it · 2 helpers')).toBeInTheDocument();
  });

  it('keeps the gap when Cancel is chosen, and asks before Yes removes the gaps', async () => {
    render(<Harness initial={draft([{ gaps: [gap], needsAnswer: 'MISSING' }])} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit A deposit' }));
    await userEvent.type(await screen.findByRole('textbox', { name: /What exactly/ }), ' soon');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(firstStep().gaps?.[0].note).toBe('A deposit');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Does this step have everything it needs?' })).getByRole('radio', { name: 'Yes' }));
    expect(firstStep().gaps).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Remove the gaps' }));
    expect(firstStep()).toMatchObject({ needsAnswer: 'YES', gaps: [] });
  });

  it('still takes someone new when the lists cannot be loaded', async () => {
    vi.mocked(listPartners).mockRejectedValue(new Error('down'));
    render(<Harness initial={draft([{ gaps: [gap] }])} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit A deposit' }));
    expect(await screen.findByText('Your partners and helpers could not be loaded. You can still add someone new.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New person or organisation' })).toBeInTheDocument();
  });

  it('lets a step start after any other step, saved or new, and shows a loop (FR-76-03, AC-76-03)', async () => {
    const saved = { id: 9, goalId: 1, title: 'Ask the bank', sequenceNumber: 1, archived: false } as VisionStep;
    const initial = draft([{}, { startsAfterKey: 's1' }]);
    initial.goals[0].existingId = 1;
    render(<Harness initial={initial} existingSteps={[saved]} planGoals={[{ id: 1, successCriteria: 'Twelve payments made' } as Goal]} />);
    await userEvent.click(screen.getAllByRole('button', { name: 'More details' })[0]);
    await userEvent.click(screen.getByRole('combobox', { name: 'Starts after' }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['Can start any time', 'Ask the bank', 'Step 2']);
    await userEvent.click(screen.getByRole('option', { name: 'Step 2' }));
    expect(screen.getAllByText('These steps wait for each other.')).toHaveLength(2);
    await userEvent.click(screen.getByRole('combobox', { name: 'Starts after' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Ask the bank' }));
    expect(firstStep().startsAfterKey).toBe('saved:9');
    expect(screen.queryByText('These steps wait for each other.')).not.toBeInTheDocument();
  });

  it('checks the steps against the goal and asks for a step for what is missing (FR-76-04, AC-76-04)', async () => {
    vi.mocked(suggestDraftGoalSteps).mockResolvedValue({ requestId: 8, clarifyingQuestion: null,
      steps: [{ title: 'Open a savings account', owner: 'Me', reason: 'Money needs a place to grow', people: 'Banker' }] } as never);
    render(<Harness initial={draft()} aiReady />);
    const group = screen.getByRole('radiogroup', { name: "When these steps are done, will '$10,000 saved' be met?" });
    await userEvent.click(within(group).getByRole('radio', { name: 'Not yet' }));
    expect(current().goals[0]).toMatchObject({ coverAnswer: 'NOT_YET' });
    await userEvent.click(within(screen.getByTestId('steps-coverage')).getByRole('button', { name: 'Suggest a step for this' }));
    expect(vi.mocked(suggestDraftGoalSteps).mock.calls[0][4]?.answers).toMatchObject([{ answer: '$10,000 saved' }]);

    // FR-76-02: the reason stays in view until the step is approved; its people are a suggested gap.
    expect(await screen.findByText('Why this step: Money needs a place to grow')).toBeInTheDocument();
    expect(screen.getByText('It may need: Banker')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve Open a savings account' }));
    expect(screen.queryByText(/^Why this step/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve Banker' }));
    expect(current().goals[0].steps[1].gaps?.[0]).toMatchObject({ approved: true, kind: 'PARTNER' });
    expect(suggestSteps).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByTestId('steps-coverage')).getByRole('button', { name: 'Add a step' }));
    expect(current().goals[0].steps).toHaveLength(3);
  });

  it('suggests helpers for one gap and keeps the ideas in the draft (FR-76-09, AC-76-05)', async () => {
    vi.mocked(suggestHelpersAndRisks).mockResolvedValue({ requestId: 3, helpers: [], risks: [],
      resources: [{ kind: 'COURSE', name: 'Saving basics', why: 'Free and short', url: 'https://example.org', checkBeforeUse: true }] });
    render(<Harness initial={draft([{ gaps: [gap] }])} aiReady />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit A deposit' }));
    const sheet = await screen.findByRole('dialog');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Suggest helpers' }));
    const idea = await within(sheet).findByRole('button', { name: 'Use Saving basics for this gap' });
    expect(vi.mocked(suggestHelpersAndRisks).mock.calls[0][3]).toMatchObject({ useFears: false,
      items: [{ key: 'g1' }, { kind: 'STEP', title: 'Step 1', resources: 'Money: A deposit' }] });
    expect(within(sheet).getByText('Check before use')).toBeInTheDocument();
    expect(within(sheet).getByRole('link', { name: 'Saving basics' })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(firstStep().gaps?.[0].ideas).toMatchObject([{ name: 'Saving basics' }]);
    await userEvent.click(idea);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));
    expect(firstStep().gaps?.[0]).toMatchObject({ helpers: [{ name: 'Saving basics', checkBeforeUse: true }], ideas: [] });
  });

  it('shows an error on a failed request and keeps the gap', async () => {
    vi.mocked(suggestHelpersAndRisks).mockRejectedValue(new Error('AI is busy'));
    render(<Harness initial={draft([{ gaps: [gap] }])} aiReady />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit A deposit' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Suggest helpers' }));
    // V113 (FR-113-15): what happened to the plan, and Try again.
    expect(await screen.findByText('AI could not answer. Nothing in your plan changed.')).toBeInTheDocument();
    expect(firstStep().gaps).toHaveLength(1);
    vi.mocked(suggestHelpersAndRisks).mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(suggestHelpersAndRisks).toHaveBeenCalledTimes(1);
  });

  it('finds gaps in new and saved steps, each to approve, with fears only when ticked (FR-76-09)', async () => {
    const saved = { id: 9, goalId: 1, title: 'Ask the bank', owner: 'Me', priority: 'HIGH', sequenceNumber: 1, archived: false } as VisionStep;
    const initial = draft();
    initial.goals[0].existingId = 1;
    vi.mocked(suggestHelpersAndRisks).mockResolvedValue({ requestId: 3, helpers: [], resources: [], risks: [
      { title: 'No time after work', obstacleType: 'TIME', severity: 'LOW', helperType: 'COLLEAGUE', fromFears: true, forKey: 's1' },
      { title: 'Forms to fill in', obstacleType: 'KNOWLEDGE', severity: 'HIGH', helperType: 'MENTOR', fromFears: false, forKey: 'saved:9' },
      { title: 'Not one of these steps', obstacleType: 'TIME', severity: 'LOW', helperType: 'OTHER', fromFears: false, forKey: 'g1' },
    ] });
    render(<Harness initial={initial} existingSteps={[saved]} aiReady />);
    await userEvent.click(screen.getByRole('checkbox', { name: /^Also look at my fear journal/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Find gaps in these steps' }));
    expect(await screen.findByText('Look at the suggested gaps on the steps. Approve, edit or remove each one.')).toBeInTheDocument();
    expect(vi.mocked(suggestHelpersAndRisks).mock.calls[0][3]).toMatchObject({ useFears: true, items: [{ key: 'g1' }, { key: 'saved:9' }, { key: 's1' }] });
    expect(screen.getByText('From your fear journal')).toBeInTheDocument();
    expect(gapsLabel(0)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve No time after work' }));
    expect(gapsLabel(1)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Already in your plan (1)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Forms to fill in' }));
    expect(current().goals[0].steps.find((step) => step.existingId === 9)?.gaps).toEqual([]);

    vi.mocked(suggestHelpersAndRisks).mockResolvedValue({ requestId: 4, helpers: [], resources: [], risks: [] });
    await userEvent.click(screen.getByRole('button', { name: 'Find gaps in these steps' }));
    expect(await screen.findByText('No new gaps found.')).toBeInTheDocument();
  });

  it('lists every gap, filters those with no helper, and opens one from its row (FR-76-10)', async () => {
    const helped = { ...gap, key: 'p2', note: 'A guide', kind: 'KNOWLEDGE' as const, couldStop: false, helpers: [{ key: 'h1', name: 'Dara' }] };
    render(<Harness initial={draft([{ gaps: [gap] }, { gaps: [helped] }])} />);
    await userEvent.click(gapsLabel(2));
    const rows = within(screen.getByRole('list', { name: 'Gaps' }));
    expect(rows.getAllByRole('button')).toHaveLength(2);
    expect(rows.getByRole('button', { name: /Step 2.*Dara/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'No helper yet (1)' }));
    expect(rows.getAllByRole('button')).toHaveLength(1);
    await userEvent.click(rows.getByRole('button', { name: /A deposit/ }));
    expect(await screen.findByRole('dialog', { name: 'What is missing for "Step 1"?' })).toBeInTheDocument();
  });

  it('keeps helpers for the whole dream under More, and asks an old risk for its step (FR-76-13, FR-76-14)', async () => {
    const risk = { key: 'r1', title: 'Prices go up', obstacleType: 'MONEY', severity: 'HIGH', linkKey: null, fromFears: true };
    render(<Harness initial={draft([{}], { risks: [risk] })}
      start={{ target: { stage: 'STEPS', itemKey: 'r1', field: 'link' }, seq: 1 }} />);
    // Show me opened the summary.
    await userEvent.click(await screen.findByRole('combobox', { name: 'Step' }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent))
      .toEqual(['Choose its step', 'A new step for this risk, in: Save a deposit', '— Step 1']);
    await userEvent.click(screen.getByRole('option', { name: '— Step 1' }));
    expect(current().risks).toEqual([]);
    expect(firstStep().gaps).toMatchObject([{ note: 'Prices go up', couldStop: true }]);

    await userEvent.click(screen.getByRole('button', { name: 'More: helpers for the whole dream' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a helper' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Role' }), 'Mentor');
    expect(current().helpers).toMatchObject([{ role: 'Mentor' }]);
  });
});

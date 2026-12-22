import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import type {
  StreamlineBelief, StreamlineGround as Ground, StreamlineItem, StreamlineOption, StreamlineReview,
} from '../../types/streamline';

vi.mock('../../api/streamlineApi');
vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn() }));
const api = await import('../../api/streamlineApi');
const { getAiStatus } = await import('../../api/aiApi');
const { StreamlineGround, GroundStepLink } = await import('./StreamlineGround');

/** V82 Boil it down: editing each part, removing with Undo, and the states around it (FR-82-13 to FR-82-19). */

function ground(overrides: Partial<Ground> = {}): Ground {
  return {
    state: 'PENDING', reason: null, realGoal: null, usualCost: null, costUnit: null, beliefs: [], parts: [], options: [],
    partsTotal: null, gap: null, sharePercent: null, missing: [], ...overrides,
  };
}

const task = { id: 2, kind: 'TASK', stepId: null, taskId: 11, parentStepId: 5, code: 'T-005', title: 'Book three bank meetings',
  status: 'NOT_STARTED', archived: false } as StreamlineItem;
const step = { id: 3, kind: 'STEP', stepId: 8, taskId: null, parentStepId: null, code: 'S-008', title: 'Compare banks',
  status: 'IN_PROGRESS', archived: false } as StreamlineItem;

function review(overrides: Partial<Ground> = {}, extra: Partial<StreamlineReview> = {}): StreamlineReview {
  return {
    id: 9, code: 'SR-001', anchorType: 'STEP', goalId: 3, stepId: 5, anchorCode: 'S-001', anchorTitle: 'Get a mortgage', status: 'OPEN',
    currentStage: 1, stages: [], items: [task, step], ground: ground(overrides), ...extra,
  } as unknown as StreamlineReview;
}

function belief(overrides: Partial<StreamlineBelief> = {}): StreamlineBelief {
  return { id: 1, text: 'Rent is fixed', basis: null, limit: false, limitSource: null, ownerName: null, ownerUnnamed: false,
    itemId: null, itemCode: null, ...overrides };
}

function option(overrides: Partial<StreamlineOption> = {}): StreamlineOption {
  return { id: 4, text: 'Ask for a smaller deposit', nobodyUses: false, testTaskId: null, testStepId: null, testCode: null,
    testStatus: null, testDueDate: null, ...overrides };
}

function renderGround(value: StreamlineReview, { readOnly = false, ai = false } = {}) {
  const onReview = vi.fn();
  const onFinished = vi.fn();
  renderPage(<StreamlineGround token="t" review={value} readOnly={readOnly} onReview={onReview} onFinished={onFinished} ai={ai} />);
  return { onReview, onFinished };
}

async function goTo(part: number) {
  const user = userEvent.setup();
  for (let index = 0; index < part; index++) await user.click(screen.getByRole('button', { name: 'Next' }));
  return user;
}

async function choose(user: ReturnType<typeof userEvent.setup>, label: string, value: string) {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: value }));
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 } as never);
  vi.mocked(api.getSavedStreamlineSuggestions).mockResolvedValue(null);
});

describe('Boil it down beliefs (FR-82-15, FR-82-16)', () => {
  beforeEach(() => vi.mocked(api.updateStreamlineBelief).mockResolvedValue(review()));

  it('edits the text, puts back an emptied line, marks it and links it to an item', async () => {
    renderGround(review({ beliefs: [belief()] }));
    const user = await goTo(1);
    const line = screen.getByLabelText('Belief 1');
    await user.clear(line);
    await user.type(line, 'Rent goes up each year');
    await user.tab();
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1, expect.objectContaining({ text: 'Rent goes up each year' }));
    await user.clear(line);
    await user.tab();
    expect(line).toHaveValue('Rent is fixed');
    await user.click(screen.getByLabelText('Checked fact'));
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1, expect.objectContaining({ basis: 'CHECKED' }));
    await choose(user, 'Link to an item', 'T-005 · Book three bank meetings');
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1, expect.objectContaining({ itemId: 2 }));
  });

  it('turns a limit on and off, and keeps a person limit until it has a name or a role', async () => {
    renderGround(review({ beliefs: [belief({ limit: true, limitSource: 'NOT_SURE' })] }));
    const user = await goTo(1);
    await choose(user, 'Where the limit comes from', 'Habit');
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1, expect.objectContaining({ limitSource: 'HABIT' }));
    vi.mocked(api.updateStreamlineBelief).mockClear();
    await choose(user, 'Where the limit comes from', 'A person');
    expect(api.updateStreamlineBelief).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Who set it'), 'Vanna');
    await user.tab();
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1,
      expect.objectContaining({ limitSource: 'PERSON', ownerName: 'Vanna', ownerUnnamed: false }));
    await user.click(screen.getByLabelText('A role, not a person'));
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1,
      expect.objectContaining({ limitSource: 'PERSON', ownerUnnamed: true, ownerName: null }));
    await user.click(screen.getByLabelText('This is a limit'));
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1, expect.objectContaining({ limit: false }));
  });

  it('marks a new limit as Not sure until a source is chosen', async () => {
    renderGround(review({ beliefs: [belief()] }));
    const user = await goTo(1);
    await user.click(screen.getByLabelText('This is a limit'));
    expect(api.updateStreamlineBelief).toHaveBeenLastCalledWith('t', 9, 1, expect.objectContaining({ limit: true, limitSource: 'NOT_SURE' }));
  });

  it('removes a belief and brings it back with Undo', async () => {
    vi.mocked(api.archiveStreamlineGroundAnswer).mockResolvedValue(review());
    vi.mocked(api.restoreStreamlineGroundAnswer).mockResolvedValue(review({ beliefs: [belief()] }));
    renderGround(review({ beliefs: [belief()] }));
    const user = await goTo(1);
    await user.click(screen.getByRole('button', { name: 'Remove belief 1' }));
    expect(api.archiveStreamlineGroundAnswer).toHaveBeenCalledWith('t', 9, 'beliefs', 1);
    expect(await screen.findByText('Belief removed.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(api.restoreStreamlineGroundAnswer).toHaveBeenCalledWith('t', 9, 'beliefs', 1));
  });

  it('stops adding at 30 beliefs and says why', async () => {
    const beliefs = Array.from({ length: 30 }, (_, index) => belief({ id: index + 1, text: `Belief text ${index + 1}` }));
    renderGround(review({ beliefs }));
    await goTo(1);
    expect(screen.getByLabelText('A belief')).toBeDisabled();
    expect(screen.getByText('Up to 30 beliefs. Remove one to add another.')).toBeInTheDocument();
  });

  it('shows a read-only belief with its person and linked item', async () => {
    renderGround(review({ beliefs: [belief({ basis: 'INHERITED', limit: true, limitSource: 'PERSON', ownerName: 'Vanna', itemId: 2 })] }),
      { readOnly: true });
    await goTo(1);
    expect(screen.getByTestId('belief-row')).toHaveTextContent('Rent is fixed · Inherited · Limit: A person (Vanna) · Linked to T-005');
  });

  it('says no beliefs were written to a coach', async () => {
    renderGround(review(), { readOnly: true });
    await goTo(1);
    expect(screen.getByText('No beliefs written.')).toBeInTheDocument();
  });
});

describe('Boil it down parts (FR-82-17)', () => {
  beforeEach(() => {
    vi.mocked(api.saveStreamlineGround).mockResolvedValue(review());
    vi.mocked(api.addStreamlinePart).mockResolvedValue(review());
    vi.mocked(api.updateStreamlinePart).mockResolvedValue(review());
  });

  it('saves the usual cost with its unit, and changes the unit', async () => {
    renderGround(review({ realGoal: 'Own a home' }));
    const user = await goTo(2);
    await user.type(screen.getByLabelText('Usual cost'), '40');
    await user.tab();
    expect(api.saveStreamlineGround).toHaveBeenLastCalledWith('t', 9, { realGoal: 'Own a home', usualCost: 40, costUnit: 'MONEY' });
    await choose(user, 'In', 'Hours');
    expect(api.saveStreamlineGround).toHaveBeenLastCalledWith('t', 9, { realGoal: 'Own a home', usualCost: 40, costUnit: 'HOURS' });
  });

  it('adds a part with Enter from the cost, or with the Add button', async () => {
    renderGround(review());
    const user = await goTo(2);
    await user.type(screen.getByRole('textbox', { name: 'A part' }), 'Fees');
    await user.type(screen.getByLabelText('Cost'), '80{Enter}');
    expect(api.addStreamlinePart).toHaveBeenLastCalledWith('t', 9, { name: 'Fees', cost: 80 });
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'A part' })).toHaveValue(''));
    await user.type(screen.getByRole('textbox', { name: 'A part' }), 'Survey{Enter}');
    expect(api.addStreamlinePart).toHaveBeenLastCalledWith('t', 9, { name: 'Survey', cost: null });
    await user.type(screen.getByRole('textbox', { name: 'A part' }), 'Lawyer');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(api.addStreamlinePart).toHaveBeenLastCalledWith('t', 9, { name: 'Lawyer', cost: null });
  });

  it('edits and removes a part', async () => {
    vi.mocked(api.archiveStreamlineGroundAnswer).mockResolvedValue(review());
    renderGround(review({ parts: [{ id: 6, name: 'Fees', cost: 80 }] }));
    const user = await goTo(2);
    const name = screen.getByRole('textbox', { name: 'Part' });
    await user.clear(name);
    await user.type(name, 'Bank fees');
    await user.tab();
    expect(api.updateStreamlinePart).toHaveBeenLastCalledWith('t', 9, 6, { name: 'Bank fees', cost: 80 });
    await user.click(screen.getByRole('button', { name: 'Remove part Fees' }));
    expect(api.archiveStreamlineGroundAnswer).toHaveBeenCalledWith('t', 9, 'parts', 6);
  });

  it('stops adding at 12 parts', async () => {
    const parts = Array.from({ length: 12 }, (_, index) => ({ id: index + 1, name: `Part ${index + 1}`, cost: null }));
    renderGround(review({ parts }));
    await goTo(2);
    expect(screen.getByText('Up to 12 parts. Remove one to add another.')).toBeInTheDocument();
  });

  it('lists the parts read-only for a coach', async () => {
    renderGround(review({ usualCost: 600, costUnit: 'MONEY', parts: [{ id: 6, name: 'Fees', cost: 80 }, { id: 7, name: 'Survey', cost: null }] }),
      { readOnly: true });
    await goTo(2);
    expect(screen.getByText('Fees · 80')).toBeInTheDocument();
    expect(screen.getByText('Survey')).toBeInTheDocument();
    expect(screen.getByTestId('ground-gap')).toHaveTextContent('The parts come to 80 of a usual 600: 13%.');
  });
});

describe('Boil it down new answers (FR-82-18, FR-82-06)', () => {
  beforeEach(() => {
    vi.mocked(api.addStreamlineOption).mockResolvedValue(review());
    vi.mocked(api.updateStreamlineOption).mockResolvedValue(review());
  });

  it('adds, edits, marks and removes a new answer', async () => {
    vi.mocked(api.archiveStreamlineGroundAnswer).mockResolvedValue(review());
    renderGround(review({ options: [option()] }));
    const user = await goTo(3);
    await user.type(screen.getByLabelText('A new answer'), 'Rent a room out{Enter}');
    expect(api.addStreamlineOption).toHaveBeenCalledWith('t', 9, { text: 'Rent a room out', nobodyUses: false });
    const text = screen.getByLabelText('New answer');
    await user.clear(text);
    await user.type(text, 'Ask for a 10% deposit');
    await user.tab();
    expect(api.updateStreamlineOption).toHaveBeenLastCalledWith('t', 9, 4, { text: 'Ask for a 10% deposit', nobodyUses: false });
    await user.click(screen.getByLabelText('Nobody I know does it this way'));
    expect(api.updateStreamlineOption).toHaveBeenLastCalledWith('t', 9, 4, { text: 'Ask for a smaller deposit', nobodyUses: true });
    await user.click(screen.getByRole('button', { name: 'Remove answer Ask for a smaller deposit' }));
    expect(api.archiveStreamlineGroundAnswer).toHaveBeenCalledWith('t', 9, 'options', 4);
  });

  it('tests an answer of a goal on a chosen step, and closes the dialog with Cancel', async () => {
    vi.mocked(api.testStreamlineOption).mockResolvedValue(review());
    renderGround(review({ options: [option()] }, { anchorType: 'GOAL' } as Partial<StreamlineReview>));
    const user = await goTo(3);
    await user.click(screen.getByRole('button', { name: 'Test it small' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Add the trial' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Test it small' }));
    await user.type(screen.getByLabelText(/Due date/), '2026-12-28');
    await choose(user, 'On which step?', 'S-008 · Compare banks');
    await user.click(screen.getByRole('button', { name: 'Add the trial' }));
    expect(api.testStreamlineOption).toHaveBeenCalledWith('t', 9, 4, { dueDate: '2026-12-28', stepId: 8 });
  });

  it('stops adding at 5 answers', async () => {
    const options = Array.from({ length: 5 }, (_, index) => option({ id: index + 1, text: `Answer ${index + 1}` }));
    renderGround(review({ options }));
    await goTo(3);
    expect(screen.getByText('Up to 5 new answers. Remove one to add another.')).toBeInTheDocument();
  });

  it('shows answers to a coach with their test', async () => {
    renderGround(review({ options: [option({ nobodyUses: true, testCode: 'T-070', testStatus: 'NOT_STARTED', testDueDate: '2026-12-28' })] }),
      { readOnly: true });
    await goTo(3);
    expect(screen.getByText('Ask for a smaller deposit · Nobody I know does it this way')).toBeInTheDocument();
    expect(screen.getByTestId('option-test')).toHaveTextContent('Test T-070: Not started, due 2026-12-28');
  });

  it('says no new answers were written to a coach', async () => {
    renderGround(review(), { readOnly: true });
    await goTo(3);
    expect(screen.getByText('No new answers written.')).toBeInTheDocument();
  });
});

describe('Boil it down states (FR-82-07, FR-82-08, FR-82-13)', () => {
  it('finishes with Done and moves on', async () => {
    vi.mocked(api.completeStreamlineGround).mockResolvedValue(review({ state: 'DONE' }));
    const { onReview, onFinished } = renderGround(review());
    const user = await goTo(3);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(onFinished).toHaveBeenCalled());
    expect(onReview).toHaveBeenCalled();
  });

  it('goes back a part, and offers Go to stage 1 once it is done', async () => {
    const { onFinished } = renderGround(review({ state: 'DONE' }));
    expect(screen.getByText('Done')).toBeInTheDocument();
    const user = await goTo(3);
    await user.click(screen.getByRole('button', { name: 'Go to stage 1' }));
    expect(onFinished).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByTestId('ground-part-title')).toHaveTextContent('What it is made of (optional)');
    expect(screen.queryByRole('button', { name: 'Skip Boil it down…' })).not.toBeInTheDocument();
  });

  it('says why it was skipped', () => {
    renderGround(review({ state: 'NOT_NEEDED', reason: 'Small problem: went straight to Question.' }));
    expect(screen.getByText('Skipped: Small problem: went straight to Question.')).toBeInTheDocument();
  });

  it('closes the skip dialog with Cancel, and a refusal that is not a message says to try again', async () => {
    vi.mocked(api.completeStreamlineGround).mockRejectedValue('offline');
    renderGround(review());
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Skip Boil it down…' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Why skip Boil it down?')).not.toBeInTheDocument();
    for (let index = 0; index < 3; index++) await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(await screen.findByTestId('ground-done-refused')).toHaveTextContent('That did not work. Try again.');
  });

  it('shows a failed save, which can be closed', async () => {
    vi.mocked(api.addStreamlineOption).mockRejectedValue('offline');
    renderGround(review());
    const user = await goTo(3);
    await user.type(screen.getByLabelText('A new answer'), 'Rent a room out{Enter}');
    expect(await screen.findByText('That did not work. Try again.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('That did not work. Try again.')).not.toBeInTheDocument();
  });

  it('starts with empty lines when the saved drafts cannot be read', async () => {
    localStorage.setItem('vms-streamline-ground-9', '{not json');
    renderGround(review());
    await goTo(1);
    expect(screen.getByLabelText('A belief')).toHaveValue('');
  });

  it('offers AI help on beliefs and parts only while it is open and editable', async () => {
    renderGround(review(), { ai: true });
    const user = await goTo(1);
    expect(await screen.findByTestId('ground-ai-off')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByTestId('ground-ai-off')).toBeInTheDocument();
  });

  it('adds a suggested belief as Not sure and a suggested part without a cost', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ available: true, reason: null, consentGiven: true, dailyLimit: 20, messagesLeftToday: 20 } as never);
    vi.mocked(api.addStreamlineBelief).mockResolvedValue(review());
    vi.mocked(api.addStreamlinePart).mockResolvedValue(review());
    const card = (action: 'BELIEF' | 'PART', detail: string, itemId: number | null = null) =>
      ({ itemId, code: '', title: '', action, detail, reason: '', targetItemId: null, verdict: null, lever: null, cadence: null });
    vi.mocked(api.suggestStreamline).mockResolvedValue({ requestId: 1, stage: 0, savedAt: null, draftedBeforeChanges: false,
      suggestions: [card('BELIEF', 'A deposit must be 20%', 2), card('PART', 'Legal fees')] } as never);
    renderGround(review(), { ai: true });
    const user = await goTo(1);
    await user.click(await screen.findByRole('button', { name: 'Suggest beliefs to check' }));
    await user.click(await screen.findByRole('button', { name: 'Add "A deposit must be 20%"' }));
    expect(api.addStreamlineBelief).toHaveBeenCalledWith('t', 9, { text: 'A deposit must be 20%', basis: 'NOT_SURE', limit: false, itemId: 2 });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('button', { name: 'Suggest parts' }));
    await user.click(await screen.findByRole('button', { name: 'Add "Legal fees"' }));
    expect(api.addStreamlinePart).toHaveBeenCalledWith('t', 9, { name: 'Legal fees', cost: null });
  });
});

describe('The Boil it down entry in the stage list (FR-82-13)', () => {
  it('says its state in words, and nothing for an older review', () => {
    const { unmount } = renderPage(<GroundStepLink review={review({ state: 'NOT_NEEDED' })} selected onChoose={vi.fn()} />);
    expect(screen.getByTestId('ground-state')).toHaveTextContent('Skipped');
    expect(screen.getByRole('button', { name: 'Before you start: Boil it down' })).toHaveAttribute('aria-current', 'step');
    unmount();
    renderPage(<GroundStepLink review={review()} selected={false} onChoose={vi.fn()} />);
    expect(screen.getByTestId('ground-state')).toHaveTextContent('Not started');
  });

  it('is empty for a review started before V82', () => {
    renderPage(<GroundStepLink review={{ ...review(), ground: null } as unknown as StreamlineReview} selected={false} onChoose={vi.fn()} />);
    expect(screen.queryByTestId('ground-state')).not.toBeInTheDocument();
  });
});

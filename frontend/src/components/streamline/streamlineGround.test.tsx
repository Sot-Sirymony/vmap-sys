import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import type { StreamlineGround as Ground, StreamlineItem, StreamlinePreview, StreamlineReview } from '../../types/streamline';
import { gapSentence, sizeWords, startsWithTool } from './groundLabels';

vi.mock('../../api/streamlineApi');
const api = await import('../../api/streamlineApi');
const { ApiError } = await import('../../api/apiClient');
const { StreamlineGround } = await import('./StreamlineGround');
const { StreamlinePreviewPanel } = await import('./StreamlineStart');

function ground(overrides: Partial<Ground> = {}): Ground {
  return {
    state: 'PENDING', reason: null, realGoal: null, usualCost: null, costUnit: null, beliefs: [], parts: [], options: [],
    partsTotal: null, gap: null, sharePercent: null, missing: ['the real goal', 'at least 3 beliefs', 'at least one new answer'], ...overrides,
  };
}

const task = { id: 2, kind: 'TASK', stepId: null, taskId: 11, parentStepId: 5, code: 'T-005', title: 'Book three bank meetings', status: 'NOT_STARTED',
  archived: false } as StreamlineItem;

function review(overrides: Partial<Ground> = {}, anchorType: 'GOAL' | 'STEP' = 'STEP'): StreamlineReview {
  return {
    id: 9, code: 'SR-001', anchorType, goalId: 3, stepId: 5, anchorCode: 'S-001', anchorTitle: 'Get a mortgage', status: 'OPEN',
    currentStage: 1, stages: [], items: [task], ground: ground(overrides),
  } as unknown as StreamlineReview;
}

function renderGround(value: StreamlineReview, readOnly = false) {
  const onReview = vi.fn();
  const onFinished = vi.fn();
  renderPage(<StreamlineGround token="t" review={value} readOnly={readOnly} onReview={onReview} onFinished={onFinished} />);
  return { onReview, onFinished };
}

describe('V82 words (FR-82-10, FR-82-14, FR-82-17)', () => {
  it('joins sizes in words', () => {
    expect(sizeWords(['BIG'])).toBe('Big');
    expect(sizeWords(['BIG', 'STUCK'])).toBe('Big and stuck');
    expect(sizeWords(['BIG', 'NEW', 'STUCK'])).toBe('Big, new and stuck');
  });

  it('spots a tool word at the start', () => {
    expect(startsWithTool('Buy a faster laptop')).toBe(true);
    expect(startsWithTool('Reports go out on Friday')).toBe(false);
  });

  it('says the gap in words (AC-82-04)', () => {
    expect(gapSentence(80, 600, 13)).toBe('The parts come to 80 of a usual 600: 13%. The other 87% is where to look for assumptions.');
  });
});

describe('Start preview with the size check (FR-82-10, FR-82-11, AC-82-01)', () => {
  const preview: StreamlinePreview = {
    anchorType: 'GOAL', anchorId: 3, anchorCode: 'G-001', anchorTitle: 'Save a deposit', steps: 2, tasks: 15, estimatedHours: 30,
    minutes: 15, openReviewId: null, startable: true, reason: null, size: ['BIG'], sizeReasons: ['17 open items'],
  };
  beforeEach(() => vi.mocked(api.startStreamlineReview).mockResolvedValue(review()));

  it('a big problem starts with Boil it down', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue(preview);
    renderPage(<StreamlinePreviewPanel token="t" anchor={{ goalId: 3 }} origin="PLAN" onOpen={vi.fn()} onNotNow={vi.fn()} />);
    expect(await screen.findByTestId('streamline-size')).toHaveTextContent('Size: Big · 17 open items');
    expect(screen.getByTestId('streamline-size-advice')).toHaveTextContent('Worth boiling it down first.');
    expect(screen.queryByRole('button', { name: 'Boil it down first' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start review' }));
    expect(api.startStreamlineReview).toHaveBeenCalledWith('t', expect.objectContaining({ goalId: 3, boilItDown: true }));
  });

  it('a small problem goes straight to Question, with Boil it down first as a text button', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue({ ...preview, size: ['SMALL'], sizeReasons: [] });
    renderPage(<StreamlinePreviewPanel token="t" anchor={{ stepId: 5 }} origin="PLAN" onOpen={vi.fn()} onNotNow={vi.fn()} />);
    expect(await screen.findByTestId('streamline-size-advice')).toHaveTextContent('A small problem: the usual five stages are enough.');
    await user.click(screen.getByRole('button', { name: 'Start review' }));
    expect(api.startStreamlineReview).toHaveBeenLastCalledWith('t', expect.objectContaining({ boilItDown: false }));
    await user.click(screen.getByRole('button', { name: 'Boil it down first' }));
    expect(api.startStreamlineReview).toHaveBeenLastCalledWith('t', expect.objectContaining({ boilItDown: true }));
  });
});

describe('Boil it down (FR-82-13 to FR-82-19)', () => {
  beforeEach(() => localStorage.clear());

  it('goes through four parts with one solid button and focus on the part title', async () => {
    const user = userEvent.setup();
    renderGround(review());
    expect(screen.getByTestId('ground-part-title')).toHaveTextContent('The real goal');
    expect(screen.getByText('1 of 4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByTestId('ground-part-title')).toHaveTextContent('What you believe');
    expect(screen.getByTestId('ground-part-title')).toHaveFocus();
    expect(screen.getByText('Only checked facts may limit your plan.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('button', { name: 'Skip this part' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Skip this part' }));
    expect(screen.getByTestId('ground-part-title')).toHaveTextContent('A new answer');
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  it('hints, without blocking, when the real goal starts with a tool', async () => {
    const user = userEvent.setup();
    vi.mocked(api.saveStreamlineGround).mockResolvedValue(review({ realGoal: 'Buy a new van' }));
    renderGround(review());
    await user.type(screen.getByLabelText('The real goal'), 'Buy a new van');
    expect(screen.getByText('Is that the result, or one way to get it?')).toBeInTheDocument();
    await user.tab();
    expect(api.saveStreamlineGround).toHaveBeenCalledWith('t', 9, { realGoal: 'Buy a new van', usualCost: null, costUnit: null });
  });

  it('adds a belief with Enter, keeps an unsaved line in the browser and shows inherited in words', async () => {
    const user = userEvent.setup();
    const inherited = { id: 1, text: 'The bank needs three meetings', basis: 'INHERITED' as const, limit: false, limitSource: null,
      ownerName: null, ownerUnnamed: false, itemId: 2, itemCode: 'T-005' };
    vi.mocked(api.addStreamlineBelief).mockResolvedValue(review({ beliefs: [inherited] }));
    renderGround(review({ beliefs: [inherited] }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByTestId('belief-basis')).toHaveTextContent('Inherited');
    await user.click(screen.getByRole('button', { name: 'Who set this requirement?' }));
    expect(screen.getByLabelText('A belief')).toHaveValue('Who set this requirement? ');
    expect(localStorage.getItem('vms-streamline-ground-9')).toContain('Who set this requirement?');
    await user.type(screen.getByLabelText('A belief'), 'the bank{Enter}');
    expect(api.addStreamlineBelief).toHaveBeenCalledWith('t', 9, { text: 'Who set this requirement? the bank', basis: null, limit: false });
    await waitFor(() => expect(screen.getByLabelText('A belief')).toHaveValue(''));
  });

  it('keeps the typed line when saving fails and says why', async () => {
    const user = userEvent.setup();
    vi.mocked(api.addStreamlineBelief).mockRejectedValue(new ApiError('Up to 30 beliefs. Remove one to add another.', 400));
    renderGround(review());
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.type(screen.getByLabelText('A belief'), 'Rent is fixed{Enter}');
    expect(await screen.findByText('Up to 30 beliefs. Remove one to add another.')).toBeInTheDocument();
    expect(screen.getByLabelText('A belief')).toHaveValue('Rent is fixed');
  });

  it('shows the gap as the cost is typed (AC-82-04)', async () => {
    const user = userEvent.setup();
    const parts = [30, 20, 30].map((cost, index) => ({ id: index + 1, name: `Part ${index + 1}`, cost }));
    renderGround(review({ parts }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.type(screen.getByLabelText('Usual cost'), '600');
    expect(screen.getByTestId('ground-gap')).toHaveTextContent('The parts come to 80 of a usual 600: 13%.');
  });

  it('says what Done still needs, and tests a new answer small', async () => {
    const user = userEvent.setup();
    const option = { id: 4, text: 'Ask for a smaller deposit', nobodyUses: false, testTaskId: null, testStepId: null, testCode: null, testStatus: null, testDueDate: null };
    vi.mocked(api.completeStreamlineGround).mockRejectedValue(new ApiError('Boil it down still needs at least 3 beliefs.', 400));
    vi.mocked(api.testStreamlineOption).mockResolvedValue(review({ options: [{ ...option, testTaskId: 70, testCode: 'T-070', testStatus: 'NOT_STARTED', testDueDate: '2026-12-28' }] }));
    const { onReview } = renderGround(review({ options: [option] }));
    for (let index = 0; index < 3; index++) await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(await screen.findByTestId('ground-done-refused')).toHaveTextContent('at least 3 beliefs');
    await user.click(screen.getByRole('button', { name: 'Test it small' }));
    await user.type(screen.getByLabelText(/Due date/), '2026-12-28');
    await user.click(screen.getByRole('button', { name: 'Add the trial' }));
    expect(api.testStreamlineOption).toHaveBeenCalledWith('t', 9, 4, { dueDate: '2026-12-28', stepId: undefined });
    await waitFor(() => expect(onReview).toHaveBeenCalled());
  });

  it('skips with a reason and moves on', async () => {
    const user = userEvent.setup();
    vi.mocked(api.skipStreamlineGround).mockResolvedValue(review({ state: 'NOT_NEEDED', reason: 'We know the real goal already' }));
    const { onFinished } = renderGround(review());
    await user.click(screen.getByRole('button', { name: 'Skip Boil it down…' }));
    const submit = screen.getByRole('button', { name: 'Skip Boil it down' });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText('Reason (at least 10 characters)'), 'We know the real goal already');
    await user.click(submit);
    await waitFor(() => expect(onFinished).toHaveBeenCalled());
  });

  it('is read-only for a coach (FR-82-24)', async () => {
    const user = userEvent.setup();
    renderGround(review({ realGoal: 'Own a home by June', beliefs: [{ id: 1, text: 'Rent is fixed', basis: 'CHECKED', limit: true, limitSource: 'LAW_OR_SAFETY',
      ownerName: null, ownerUnnamed: false, itemId: null, itemCode: null }] }), true);
    expect(screen.getByText('Own a home by June')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByTestId('belief-row')).toHaveTextContent('Rent is fixed · Checked fact · Limit: Law or safety');
    expect(screen.queryByRole('button', { name: 'Skip Boil it down…' })).not.toBeInTheDocument();
  });
});

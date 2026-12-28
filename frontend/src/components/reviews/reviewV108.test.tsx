import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../../api/aiApi';
import * as followUpApi from '../../api/followUpApi';
import * as goalApi from '../../api/goalApi';
import * as growthApi from '../../api/growthApi';
import * as innerBlockerApi from '../../api/innerBlockerApi';
import * as recordChangeApi from '../../api/recordChangeApi';
import * as reviewApi from '../../api/reviewApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { aReview } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { FollowUp, Goal, Review, ReviewFollowUp, ReviewPeriod, TaskItem, VisionStep } from '../../types/vision';
import type { WeeklySummary } from '../../types/growth';
import { WeekTopThree } from '../today/WeekTopThree';
import { FollowUpSourceLink, sourcePath, sourceSentence } from '../follow-ups/FollowUpSource';
import { GuidedWeeklyReview } from './GuidedWeeklyReview';
import { actionLines, endOfNextWeek, withTasks } from './nextActions';
import { NextActionsEditor } from './NextActionsEditor';
import { fromReviewWords, reviewTime, spanOf } from './reviewTime';
import { nameObstaclePath } from './WeeklyReviewSections';

vi.mock('../../api/aiApi');
vi.mock('../../api/followUpApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/growthApi');
vi.mock('../../api/innerBlockerApi');
vi.mock('../../api/recordChangeApi');
vi.mock('../../api/reviewApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');

const made = (overrides: Partial<ReviewFollowUp> = {}): ReviewFollowUp => ({
  id: 70, line: 'Call the printer', kind: 'TASK', recordId: 31, code: 'T-031', title: 'Call the printer', status: 'NOT_STARTED',
  date: '2027-01-03', done: false, archived: false, ...overrides,
});

const PREVIOUS = aReview({
  id: 5, weekStart: '2026-12-07', nextActions: 'Call the printer\nThink about winter',
  topItems: [
    { kind: 'TASK', id: 21, code: 'T-021', title: 'Write the plan', status: 'COMPLETED', done: true, archived: false },
    { kind: 'STEP', id: 3, code: 'S-003', title: 'Choose a venue', status: 'IN_PROGRESS', done: false, archived: false },
  ],
  followUps: [made()],
});

const PERIOD: ReviewPeriod = {
  reviewType: 'WEEKLY', start: '2026-12-14', end: '2026-12-20', completed: [],
  stuck: [{ kind: 'TASK', id: 7, code: 'T-007', title: 'Get approval', status: 'BLOCKED', reason: 'Waiting for the board', line: 'T-007 Get approval' }],
  overdue: [{ kind: 'TASK', id: 9, code: 'T-009', title: 'Summarize findings', status: 'IN_PROGRESS', dueDate: '2026-12-18', line: 'T-009 Summarize findings' }],
  waitingRequests: [], previous: PREVIOUS,
};

describe('the words and lines of a review (V108)', () => {
  it('names the time each kind of review is about (FR-108-10)', () => {
    expect(reviewTime({ reviewType: 'WEEKLY', reviewDate: '2026-12-24T10:00:00' })).toBe('Dec 21 – 27, 2026');
    expect(reviewTime({ reviewType: 'WEEKLY', reviewDate: '2027-01-04T10:00:00', weekStart: '2026-12-28' })).toBe('Dec 28, 2026 – Jan 3, 2027');
    expect(reviewTime({ reviewType: 'MONTHLY', reviewDate: '2026-12-31T12:00:00' })).toBe('December 2026');
    expect(reviewTime({ reviewType: 'DAILY', reviewDate: '2026-12-24T10:00:00' })).toBe('Dec 24, 2026');
    expect(spanOf({ reviewType: 'QUARTERLY', reviewDate: '2026-11-02T10:00:00' })).toEqual({ type: 'QUARTERLY', start: '2026-10-01', end: '2026-12-31' });
  });

  it('says from which review a task came (FR-108-03)', () => {
    const from = { reviewStart: '2026-12-01', reviewEnd: '2026-12-31' } as const;
    expect(fromReviewWords({ reviewType: 'WEEKLY', reviewStart: '2026-12-21', reviewEnd: '2026-12-27' })).toBe('From your weekly review of Dec 21 – 27, 2026');
    expect(fromReviewWords({ ...from, reviewType: 'MONTHLY' })).toBe('From your monthly review of December 2026');
    expect(fromReviewWords({ ...from, reviewType: 'QUARTERLY' })).toMatch(/^From your quarterly review of /);
    expect(fromReviewWords({ ...from, reviewType: 'DAILY' })).toMatch(/^From your daily review of /);
    expect(fromReviewWords({})).toBe('From a review');
  });

  it('shows the source of a task as a sentence with a link', () => {
    const followUp = { sourceType: 'REVIEW', sourceId: 5, sourceLabel: 'x', sourceArchived: false, reviewType: 'WEEKLY',
      reviewStart: '2026-12-21', reviewEnd: '2026-12-27' } as FollowUp;
    expect(sourceSentence(followUp)).toBe('From your weekly review of Dec 21 – 27, 2026');
    renderPage(<FollowUpSourceLink followUp={followUp} />);
    expect(screen.getByRole('link', { name: 'From your weekly review of Dec 21 – 27, 2026' })).toHaveAttribute('href', sourcePath(followUp));
  });

  it('reads older text as lines and finds the task of each, also for equal lines (FR-108-01)', () => {
    expect(actionLines(' One \n\nTwo\n')).toEqual(['One', 'Two']);
    const both = withTasks(['A', 'A', 'B'], [made({ id: 1, line: 'A' })]);
    expect(both.map((line) => line.made?.id)).toEqual([1, undefined, undefined]);
    expect(endOfNextWeek('2026-12-24')).toBe('2027-01-03');
    expect(endOfNextWeek('2026-12-27')).toBe('2027-01-03');
  });

  it('opens the form of an obstacle on the blocked task or step (FR-108-06)', () => {
    expect(nameObstaclePath(PERIOD.stuck[0], () => 2)).toBe('/obstacles?create=obstacle&taskId=7&stepId=2&title=Waiting+for+the+board');
    expect(nameObstaclePath({ kind: 'STEP', id: 4, title: 'x', line: 'x' }, () => undefined)).toBe('/obstacles?create=obstacle&stepId=4');
  });
});

function Editor({ start, onMake = vi.fn(), onText }: { start: string; onMake?: (line: string) => void; onText?: (text: string) => void }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <NextActionsEditor label="Next actions" value={value} made={[]} onMake={onMake} onChange={(text) => { setValue(text); onText?.(text); }} />
      <button type="button" onClick={() => setValue('From elsewhere')}>Replace</button>
    </>
  );
}

describe('NextActionsEditor (FR-108-01)', () => {
  it('starts the next line with Enter, takes an empty one away with Backspace, and offers Make a task for each', async () => {
    const onText = vi.fn();
    const onMake = vi.fn();
    renderPage(<Editor start="One" onText={onText} onMake={onMake} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Next action 1' }), '{Enter}Two');
    expect(onText).toHaveBeenLastCalledWith('One\nTwo');
    await userEvent.click(screen.getByRole('button', { name: 'Make a task: Two' }));
    expect(onMake).toHaveBeenCalledWith('Two');
    await userEvent.click(screen.getByRole('button', { name: 'Add a line' }));
    expect(screen.getByRole('textbox', { name: 'Next action 3' })).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    expect(screen.queryByRole('textbox', { name: 'Next action 3' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Next action 2' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Replace' }));
    expect(screen.getByRole('textbox', { name: 'Next action 1' })).toHaveValue('From elsewhere');
  });

  it('says when the text is full instead of losing it', async () => {
    renderPage(<Editor start={['a'.repeat(490), ...Array.from({ length: 5 }, () => 'a'.repeat(499)), 'ccccc'].join('\n')} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Next action 1' }), 'bbbbbbb');
    expect(screen.getByRole('alert')).toHaveTextContent('The next actions are full.');
  });
});

describe('the focus of the week on Today (FR-108-07)', () => {
  it('stands above the top 3, and nothing shows without one', () => {
    const { unmount } = renderPage(<WeekTopThree items={PREVIOUS.topItems!} focus="Finish the draft" onOpen={vi.fn()} />);
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['This week\'s focus', 'This week\'s top 3']);
    unmount();
    renderPage(<WeekTopThree items={[]} focus={null} onOpen={vi.fn()} />);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});

describe('a weekly review that ends in the plan (V108)', { timeout: 30000 }, () => {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  let followUps: ReviewFollowUp[];

  beforeEach(() => {
    vi.clearAllMocks();
    followUps = [];
    vi.mocked(reviewApi.getReviewPeriod).mockResolvedValue(PERIOD);
    vi.mocked(reviewApi.createReview).mockImplementation(async (_token, request) => aReview({ id: 12, draft: request.draft }));
    vi.mocked(reviewApi.updateReview).mockImplementation(async (_token, id, request) => aReview({ id, draft: request.draft }));
    vi.mocked(reviewApi.getReview).mockImplementation(async () => aReview({ id: 12, draft: true, followUps }) as Review);
    vi.mocked(followUpApi.createFollowUp).mockImplementation(async (_token, request) => {
      followUps = [made({ line: request.sourceText, title: request.title })];
      return { id: 70, kind: 'TASK', recordId: 31 } as FollowUp;
    });
    vi.mocked(followUpApi.undoFollowUp).mockImplementation(async () => { followUps = []; });
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue({ weekStart: '2026-12-14', sundayOpen: false, verses: [] } as unknown as WeeklySummary);
    vi.mocked(taskApi.listTasks).mockResolvedValue([{ id: 7, code: 'T-007', stepId: 2, title: 'Get approval', status: 'BLOCKED', priority: 'LOW', archived: false } as TaskItem]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([{ id: 1, title: 'Print it', archived: false } as Goal]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([{ id: 2, goalId: 1, code: 'S-002', title: 'Layout', status: 'IN_PROGRESS', priority: 'LOW', archived: false } as VisionStep]);
    vi.mocked(innerBlockerApi.listInnerBlockers).mockResolvedValue([]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
  });

  async function open(existing: Review | null = null) {
    renderPage(<GuidedWeeklyReview token="token" weekStart="2026-12-14" existing={existing} onClose={onClose} onSaved={onSaved} />);
    const dialog = await screen.findByRole('dialog', { name: /^Weekly review/ });
    await within(dialog).findByRole('heading', { name: 'What moved' });
    return dialog;
  }
  const next = (dialog: HTMLElement) => userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));

  async function makeTask(dialog: HTMLElement, line: string) {
    await userEvent.click(within(dialog).getByRole('button', { name: `Make a task: ${line}` }));
    const form = await screen.findByRole('form', { name: 'Make a task' });
    await userEvent.click(within(form).getByRole('combobox', { name: 'On step' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Layout' }));
    await userEvent.type(within(form).getByLabelText(/^Owner/), 'Me');
    await userEvent.click(within(form).getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Make a task' })).not.toBeInTheDocument());
  }

  it('starts with what last week planned, and takes an open item over with one press (FR-108-09)', async () => {
    const dialog = await open();
    const planned = within(dialog).getByRole('region', { name: 'What you planned last week' });
    expect(planned).toHaveTextContent('T-021 Write the plan · Done');
    expect(planned).toHaveTextContent('Think about winter · A note');
    expect(within(planned).queryByRole('button', { name: 'Take into next week: Write the plan' })).not.toBeInTheDocument();
    await userEvent.click(within(planned).getByRole('button', { name: 'Take into next week: Choose a venue' }));
    await userEvent.click(within(planned).getByRole('button', { name: 'Take into next week: Think about winter' }));
    expect(within(planned).getAllByText('Taken into next week')).toHaveLength(2);
    await next(dialog);
    await next(dialog);
    await next(dialog);
    expect(within(dialog).getByText('1 of 3 chosen')).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: 'Next action 1' })).toHaveValue('Think about winter');
  });

  it('makes a task of a line, puts it in the top 3, and names it at the end (FR-108-02 to 04, FR-108-08)', async () => {
    const dialog = await open();
    await next(dialog);
    await next(dialog);
    await next(dialog);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Next action 1' }), 'Call the printer{Enter}Only a thought');
    await makeTask(dialog, 'Call the printer');
    // The review was saved unfinished first, because the task names it.
    expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({ draft: true, nextActions: 'Call the printer\nOnly a thought' }), expect.any(String));
    expect(followUpApi.createFollowUp).toHaveBeenCalledWith('token', expect.objectContaining({
      sourceType: 'REVIEW', sourceId: 12, sourceText: 'Call the printer', kind: 'TASK', stepId: 2,
    }));
    expect(await within(dialog).findByRole('link', { name: /T-031 Call the printer/ })).toHaveAttribute('href', '/tasks?open=31');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add to top 3: Call the printer' }));
    expect(within(dialog).getByText('In your top 3')).toBeInTheDocument();
    await next(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));

    expect(await within(dialog).findByRole('heading', { name: 'Review finished' })).toHaveFocus();
    expect(reviewApi.updateReview).toHaveBeenCalledWith('token', 12, expect.objectContaining({ draft: false, topItems: [{ kind: 'TASK', id: 31 }] }));
    expect(within(dialog).getByRole('region', { name: 'Made from this review' })).toHaveTextContent('T-031 Call the printer');
    expect(within(dialog).getByRole('region', { name: 'Your top 3 for next week' })).toHaveTextContent('T-031 Call the printer');
    expect(within(dialog).getByRole('region', { name: 'Still a note' })).toHaveTextContent('Only a thought');
    expect(onSaved).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 12 }), true);
  });

  it('takes a task back with Undo, also out of the top 3, and tells the page about the review it saved', async () => {
    const dialog = await open();
    await next(dialog);
    await next(dialog);
    await next(dialog);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Next action 1' }), 'Call the printer');
    await makeTask(dialog, 'Call the printer');
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Add to top 3: Call the printer' }));
    expect(within(dialog).getByText('Task created from your review.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Undo: Call the printer' }));
    expect(await within(dialog).findByText('Undone.')).toBeInTheDocument();
    expect(await within(dialog).findByRole('button', { name: 'Make a task: Call the printer' })).toBeInTheDocument();
    expect(within(dialog).getByText('0 of 3 chosen')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close without saving' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 12 }), false, true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('says why when the plan cannot be loaded for a new task', async () => {
    const dialog = await open(aReview({ id: 12, draft: false, weekStart: '2026-12-14', nextActions: 'Call the printer' }));
    vi.mocked(goalApi.listGoals).mockRejectedValueOnce(new Error('No connection.'));
    await next(dialog);
    await next(dialog);
    await next(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Make a task: Call the printer' }));
    expect(await screen.findByText('No connection.')).toBeInTheDocument();
    // A finished review is not saved again for a task (BR-108-2).
    await makeTask(dialog, 'Call the printer');
    expect(reviewApi.updateReview).not.toHaveBeenCalled();
  });

  it('keeps a made task when the review cannot be read again, and says when Undo is refused', async () => {
    const dialog = await open();
    vi.mocked(reviewApi.getReview).mockRejectedValue(new Error('No connection.'));
    vi.mocked(followUpApi.createFollowUp).mockResolvedValue({ id: 70, kind: 'TASK', recordId: 31, recordCode: 'T-031', title: 'Call the printer', status: 'NOT_STARTED' } as FollowUp);
    vi.mocked(followUpApi.undoFollowUp).mockRejectedValue(new Error('It is too late to undo this. Archive the task instead.'));
    await next(dialog);
    await next(dialog);
    await next(dialog);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Next action 1' }), 'Call the printer');
    await makeTask(dialog, 'Call the printer');
    expect(await within(dialog).findByRole('link', { name: /T-031 Call the printer/ })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Undo: Call the printer' }));
    expect(await within(dialog).findByText('It is too late to undo this. Archive the task instead.')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: /T-031 Call the printer/ })).toBeInTheDocument();
  });

  it('gives late work a new date or marks it done inside the review (FR-108-05, FR-108-06)', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockImplementation(async (_token, [change]) => [{
      kind: 'TASK', id: change.id, saved: true, undo: 'u1',
      record: { id: change.id, status: change.field === 'STATUS' ? change.to : 'IN_PROGRESS', dueDate: change.field === 'DATE' ? change.to : '2026-12-30', archived: false },
    }]);
    const dialog = await open();
    await next(dialog);
    expect(within(dialog).getByRole('link', { name: 'Name the obstacle (opens in a new tab)' }))
      .toHaveAttribute('href', '/obstacles?create=obstacle&taskId=7&stepId=2&title=Waiting+for+the+board');
    const late = within(dialog).getByRole('region', { name: 'Late' });
    expect(within(late).getByRole('link', { name: /T-009 Summarize findings/ })).toHaveAttribute('href', '/tasks?open=9');
    await userEvent.click(within(late).getByText('New date'));
    const dates = await screen.findByRole('dialog', { name: 'Due date: Summarize findings' });
    await userEvent.clear(within(dates).getByLabelText('Due date', { selector: 'input' }));
    await userEvent.type(within(dates).getByLabelText('Due date', { selector: 'input' }), '2026-12-30');
    await userEvent.click(within(dates).getByRole('button', { name: 'Set' }));
    expect(await within(late).findByText(/now due/)).toBeInTheDocument();
    vi.mocked(recordChangeApi.undoRecordChanges).mockResolvedValue([{ kind: 'TASK', id: 9, saved: true, record: { id: 9, status: 'IN_PROGRESS', dueDate: '2026-12-18', archived: false } } as never]);
    await userEvent.click(within(late).getByRole('button', { name: 'Undo: Summarize findings' }));
    expect(await within(late).findByText(/was due Dec 18/)).toBeInTheDocument();
    expect(within(late).queryByRole('button', { name: 'Undo: Summarize findings' })).not.toBeInTheDocument();
    await userEvent.click(within(late).getByRole('button', { name: 'Done: Summarize findings' }));
    await waitFor(() => expect(within(late).queryByText('New date')).not.toBeInTheDocument());
    await next(dialog);
    await next(dialog);
    await next(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    expect(await within(dialog).findByRole('region', { name: 'Late work you dealt with' })).toHaveTextContent('T-009 Summarize findings: Done');
  });
});

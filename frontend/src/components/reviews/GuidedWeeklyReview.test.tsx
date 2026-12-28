import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../../api/aiApi';
import * as aiDailyApi from '../../api/aiDailyApi';
import * as growthApi from '../../api/growthApi';
import * as innerBlockerApi from '../../api/innerBlockerApi';
import * as reviewApi from '../../api/reviewApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { ApiError } from '../../api/apiClient';
import { aReview } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { ReviewPeriod, TaskItem } from '../../types/vision';
import type { WeeklySummary } from '../../types/growth';
import { GuidedWeeklyReview } from './GuidedWeeklyReview';

vi.mock('../../api/aiApi');
vi.mock('../../api/aiDailyApi');
vi.mock('../../api/growthApi');
vi.mock('../../api/innerBlockerApi');
vi.mock('../../api/reviewApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');

const PERIOD: ReviewPeriod = {
  reviewType: 'WEEKLY', start: '2026-12-14', end: '2026-12-20',
  completed: [
    { kind: 'TASK', id: 4, code: 'T-004', title: 'Search PubMed', status: 'COMPLETED', line: 'T-004 Search PubMed' },
    { kind: 'TASK', id: 5, code: 'T-005', title: 'Save 15 articles', status: 'COMPLETED', line: 'T-005 Save 15 articles' },
  ],
  stuck: [
    { kind: 'STEP', id: 2, code: 'S-002', title: 'Define the gap', status: 'IN_PROGRESS', reason: 'No access to the data', obstacleId: 44, line: 'S-002 Define the gap' },
    { kind: 'TASK', id: 7, code: 'T-007', title: 'Get approval', status: 'BLOCKED', reason: 'Waiting for the board', line: 'T-007 Get approval' },
  ],
  overdue: [{ kind: 'TASK', id: 9, code: 'T-009', title: 'Summarize findings', status: 'IN_PROGRESS', dueDate: '2026-12-18', line: 'T-009 Summarize findings' }],
  waitingRequests: [
    { id: 3, subject: 'Ask for the dataset', partnerName: 'Dr Lim', status: 'SENT', followUpDate: '2026-12-19', followUpDue: true },
    { id: 4, subject: 'Mentor meeting', partnerName: 'Ms Dara', status: 'SENT', followUpDate: '2027-01-05', followUpDue: false },
  ],
};

function openTask(id: number, title: string, dueDate: string): TaskItem {
  return { id, code: `T-0${id}`, stepId: 1, title, owner: 'Me', priority: 'MEDIUM', dueDate, status: 'NOT_STARTED', progressPercent: 0, archived: false } as TaskItem;
}

const onSaved = vi.fn();
const onClose = vi.fn();

function open(existing = null as ReturnType<typeof aReview> | null) {
  renderPage(<GuidedWeeklyReview token="token" weekStart="2026-12-14" existing={existing} relatedDreamId={8}
    onClose={onClose} onSaved={onSaved} />);
  return screen.findByRole('dialog', { name: 'Weekly review: Dec 14 – 20, 2026' });
}

async function next(dialog: HTMLElement, times = 1) {
  for (let step = 0; step < times; step += 1) {
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
  }
}

describe('GuidedWeeklyReview (V81 phase 3)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(reviewApi.getReviewPeriod).mockResolvedValue(PERIOD);
    vi.mocked(reviewApi.createReview).mockImplementation(async (_token, request) => aReview({ id: 12, reviewType: 'WEEKLY', draft: request.draft }));
    vi.mocked(reviewApi.updateReview).mockImplementation(async (_token, id, request) => aReview({ id, reviewType: 'WEEKLY', draft: request.draft }));
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue({ weekStart: '2026-12-14', weekEnd: '2026-12-20', sundayOpen: false, daysComplete: 4,
      tasksDonePercent: 50, stepsDonePercent: null, requests: 2, verses: [] } as unknown as WeeklySummary);
    vi.mocked(taskApi.listTasks).mockResolvedValue([
      openTask(11, 'Draft objectives', '2026-12-01'), openTask(12, 'Write rationale', '2099-01-01'),
      openTask(13, 'Book the room', '2099-02-01'), openTask(14, 'Call the printer', '2099-03-01'),
    ]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([]);
    vi.mocked(innerBlockerApi.listInnerBlockers).mockResolvedValue([]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
  });

  it('walks five sections, fills what moved from the plan, and saves one line per ticked item (AC-81-01, AC-81-02)', async () => {
    const dialog = await open();
    expect(await within(dialog).findByRole('heading', { name: 'What moved' })).toHaveFocus();
    expect(within(dialog).getByText('1 of 5')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Your week in numbers' }));
    expect(within(dialog).getByText(/Requests sent/)).toHaveTextContent('Requests sent: 2');
    expect(within(dialog).getByRole('checkbox', { name: 'T-004 Search PubMed' })).toBeChecked();
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'T-005 Save 15 articles' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Anything else that moved?' }), 'Called Dr Lim');

    await next(dialog);
    expect(within(dialog).getByRole('heading', { name: 'What is stuck' })).toHaveFocus();
    expect(within(dialog).getByRole('link', { name: 'Open the obstacle (opens in a new tab)' })).toHaveAttribute('href', '/obstacles?edit=44');
    expect(within(dialog).getByRole('link', { name: 'Open the obstacle (opens in a new tab)' })).toHaveAttribute('target', '_blank');
    expect(within(dialog).getByText(/Blocked: Waiting for the board/)).toBeInTheDocument();
    expect(within(dialog).getByText(/was due Dec 18/)).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Follow up with Dr Lim (opens in a new tab)' }).getAttribute('href')).toMatch(/^\/communication\?open=\d+&openKind=message$/);
    expect(within(dialog).getByText(/Waiting for Ms Dara until 2027-01-05/)).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What is in the way?' }), 'No time on Tuesdays');

    await next(dialog);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What would you do differently?' }), 'Start earlier');
    await next(dialog);
    await userEvent.click((await within(dialog).findAllByRole('button', { name: 'Choose' }))[0]);
    await next(dialog);
    expect(within(dialog).getByText('5 of 5')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));

    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      reviewType: 'WEEKLY', draft: false, weekStart: '2026-12-14', relatedDreamId: 8,
      completedTasks: 'T-004 Search PubMed\nCalled Dr Lim',
      blockedTasks: 'S-002 Define the gap: No access to the data\nT-007 Get approval: Waiting for the board\nNo time on Tuesdays',
      delayedTasks: 'T-009 Summarize findings',
      lessonsLearned: 'Start earlier',
      topItems: [{ kind: 'TASK', id: 11 }],
    }), expect.any(String)));
    // V108 (FR-108-08): the review ends on what it did; the page is told once the person leaves.
    expect(await within(dialog).findByRole('heading', { name: 'Review finished' })).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 12 }), true);
  });

  it('is finished by keyboard alone with nothing typed and no checkup (AC-81-01, AC-81-05, NFR-81-04)', async () => {
    const dialog = await open();
    expect(await within(dialog).findByRole('heading', { name: 'What moved' })).toHaveFocus();
    // Tab to a button and press Enter, as a keyboard user would.
    const press = async (name: string) => {
      const target = within(dialog).getByRole('button', { name });
      for (let tab = 0; tab < 60 && document.activeElement !== target; tab += 1) {
        await userEvent.tab();
      }
      expect(target).toHaveFocus();
      await userEvent.keyboard('{Enter}');
    };
    await press('Next');
    expect(within(dialog).getByRole('heading', { name: 'What is stuck' })).toHaveFocus();
    await press('Back');
    expect(within(dialog).getByRole('heading', { name: 'What moved' })).toHaveFocus();
    for (const title of ['What is stuck', 'What I learned', "Next week's top 3", 'Go deeper (optional)']) {
      await press('Next');
      expect(within(dialog).getByRole('heading', { name: title })).toHaveFocus();
    }
    await press('Finish review');

    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledTimes(1));
    const request = vi.mocked(reviewApi.createReview).mock.calls[0][1];
    expect(request).toEqual(expect.objectContaining({ reviewType: 'WEEKLY', draft: false, completedTasks: 'T-004 Search PubMed\nT-005 Save 15 articles' }));
    expect(request.diligenceClearVision).toBeUndefined();
  });

  it('chooses at most three, the late one first (AC-81-03)', async () => {
    const dialog = await open();
    await within(dialog).findByRole('heading', { name: 'What moved' });
    await next(dialog, 3);
    const open4 = await within(dialog).findByRole('list', { name: 'Open work' });
    expect(within(open4).getAllByRole('listitem')[0]).toHaveTextContent(/Draft objectives · Late/);
    for (let pick = 0; pick < 3; pick += 1) {
      await userEvent.click(within(dialog).getAllByRole('button', { name: 'Choose' })[0]);
    }
    expect(within(dialog).getByText('3 of 3 chosen')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Choose' })).not.toBeInTheDocument();
    expect(within(dialog).getByText('Remove one to choose another.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove Write rationale' }));
    expect(within(dialog).getByText('2 of 3 chosen')).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Find a task or step' }), 'printer');
    expect(within(dialog).getAllByRole('button', { name: 'Choose' })).toHaveLength(1);
  });

  it('refuses a half-answered checkup and says why (AC-81-05)', async () => {
    const dialog = await open();
    await within(dialog).findByRole('heading', { name: 'What moved' });
    await next(dialog, 4);
    await userEvent.click(within(dialog).getByRole('button', { name: /Diligence checkup/ }));
    await userEvent.click(within(within(dialog).getByRole('group', { name: /vision for this area/ })).getByRole('button', { name: 'Yes' }));
    expect(within(dialog).getByText('1 of 10 answered so far')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    expect(await within(dialog).findByText('Answer every diligence question, or skip the whole checklist.')).toBeInTheDocument();
    expect(reviewApi.createReview).not.toHaveBeenCalled();
  });

  it('saves a draft to finish later, and continues it (AC-81-06)', async () => {
    const dialog = await open();
    await within(dialog).findByRole('heading', { name: 'What moved' });
    await next(dialog, 2);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What would you do differently?' }), 'Plan Mondays');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save and finish later' }));
    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      draft: true, lessonsLearned: 'Plan Mondays',
    }), expect.any(String)));
    expect(onSaved).toHaveBeenCalledWith(expect.anything(), false);
    expect(vi.mocked(reviewApi.createReview).mock.calls[0][1].gratitudeNote).toBeUndefined();
  });

  it('opens a saved draft with its answers and finishes it with an update', async () => {
    const draft = aReview({ id: 30, reviewType: 'WEEKLY', draft: true, weekStart: '2026-12-14', lessonsLearned: 'Plan Mondays',
      completedTasks: 'T-005 Save 15 articles', topItems: [{ kind: 'TASK', id: 12, code: 'T-012', title: 'Write rationale', done: false, archived: false }] });
    const dialog = await open(draft);
    expect(await within(dialog).findByRole('checkbox', { name: 'T-005 Save 15 articles' })).toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'T-004 Search PubMed' })).not.toBeChecked();
    await next(dialog, 2);
    expect(within(dialog).getByRole('textbox', { name: 'What would you do differently?' })).toHaveValue('Plan Mondays');
    await next(dialog);
    expect(within(dialog).getByRole('list', { name: 'Your top 3' })).toHaveTextContent('T-012 Write rationale');
    await next(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    await waitFor(() => expect(reviewApi.updateReview).toHaveBeenCalledWith('token', 30, expect.objectContaining({
      draft: false, completedTasks: 'T-005 Save 15 articles', topItems: [{ kind: 'TASK', id: 12 }],
    })));
  });

  it('shows a refusal from the server in the dialog and keeps every answer', async () => {
    vi.mocked(reviewApi.createReview).mockRejectedValue(new ApiError('You already have an unfinished weekly review for this week. Continue that one.', 400));
    const dialog = await open();
    await within(dialog).findByRole('heading', { name: 'What moved' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Anything else that moved?' }), 'Called Dr Lim');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save and finish later' }));
    expect(await within(dialog).findByText(/already have an unfinished weekly review/)).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: 'Anything else that moved?' })).toHaveValue('Called Dr Lim');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('offers unsaved answers back after a reload (V110 AC-110-19)', async () => {
    const view = renderPage(<GuidedWeeklyReview token="token" weekStart="2026-12-14" existing={null} onClose={onClose} onSaved={onSaved} />);
    await userEvent.type(await screen.findByRole('textbox', { name: 'Anything else that moved?' }), 'Met the mentor');
    // The page goes away as in a reload: nothing is closed or saved.
    window.dispatchEvent(new Event('pagehide'));
    view.unmount();
    const dialog = await open();
    expect(await within(dialog).findByRole('textbox', { name: 'Anything else that moved?' })).toHaveValue('');
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Restore what you typed' }));
    expect(within(dialog).getByRole('textbox', { name: 'Anything else that moved?' })).toHaveValue('Met the mentor');
  });

  it('asks before closing with unsaved answers', async () => {
    const dialog = await open();
    await within(dialog).findByRole('heading', { name: 'What moved' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Anything else that moved?' }), 'x');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    const confirm = await screen.findByRole('dialog', { name: 'Close this review?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Keep writing' }));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Close this review?' })).getByRole('button', { name: 'Close without saving' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('fills the sections from the AI draft when AI is on (FR-81-15)', async () => {
    vi.mocked(aiDailyApi.draftWeeklyReview).mockResolvedValue({ summary: 'Good week', completedTasks: 'Two chapters', delayedTasks: 'Ethics form',
      blockedTasks: 'Data access', lessonsLearned: 'Start earlier', nextActions: 'Email the board' });
    const dialog = await open();
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Draft with AI' }));
    expect(await within(dialog).findByRole('textbox', { name: 'Anything else that moved?' })).toHaveValue('Two chapters');
    await next(dialog);
    expect(within(dialog).getByRole('textbox', { name: 'What is in the way?' })).toHaveValue('Data access\nEthics form');
  });

  it('offers the review with the assistant instead of the one-shot draft while its tools are on (FR-84-12, FR-84-18)', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK', available: true, assistantTools: true } as never);
    vi.mocked(aiApi.listAiConversations).mockResolvedValue([]);
    const dialog = await open();
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Review my week with the assistant' }));
    expect(within(dialog).queryByRole('button', { name: 'Draft with AI' })).not.toBeInTheDocument();
    expect(await within(dialog).findByRole('region', { name: 'Review my week with the assistant' })).toBeInTheDocument();
    expect(aiApi.listAiConversations).toHaveBeenCalledWith('token', { pageSection: 'REVIEW:WEEKLY:2026-12-14' });
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as growthApi from '../../api/growthApi';
import * as reviewApi from '../../api/reviewApi';
import * as stepApi from '../../api/stepApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { aDream, aGoal, aReview, aVisionArea } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { ReviewPeriod } from '../../types/vision';
import { GuidedMonthlyReview } from './GuidedMonthlyReview';

vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/growthApi');
vi.mock('../../api/reviewApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/visionAreaApi');

const PERIOD: ReviewPeriod = {
  reviewType: 'MONTHLY', start: '2026-11-01', end: '2026-11-30', completed: [], stuck: [], overdue: [], waitingRequests: [],
  missing: [
    { kind: 'GAP', id: 5, title: 'Statistics', dreamId: 1, dreamTitle: 'Become a researcher' },
    { kind: 'OBSTACLE', id: 44, title: 'No access to the data' },
  ],
};

const onSaved = vi.fn();
const onClose = vi.fn();

function open(existing = null as ReturnType<typeof aReview> | null) {
  renderPage(<GuidedMonthlyReview token="token" month="2026-11" existing={existing} onClose={onClose} onSaved={onSaved} />);
  return screen.findByRole('dialog', { name: 'Monthly review: November 2026' });
}

async function next(dialog: HTMLElement, times = 1) {
  for (let step = 0; step < times; step += 1) {
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
  }
}

function decisionGroup(dialog: HTMLElement, dream: string) {
  return within(dialog).getByRole('group', { name: `What to do with ${dream}` });
}

describe('GuidedMonthlyReview (V81 phase 4)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(reviewApi.getReviewPeriod).mockResolvedValue(PERIOD);
    vi.mocked(reviewApi.createReview).mockImplementation(async (_token, request) => aReview({ id: 21, reviewType: 'MONTHLY', draft: request.draft }));
    vi.mocked(reviewApi.updateReview).mockImplementation(async (_token, id, request) => aReview({ id, reviewType: 'MONTHLY', draft: request.draft }));
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue({
      month: '2026-11', versesByLifeArea: [], taskDiligencePercent: 80, stepsDone: 3, completeDays: 12,
      profileRetakeDue: false, chainRetakeDue: false, goalUpdates: [],
    });
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, code: 'D-001', title: 'Become a researcher' }),
      aDream({ id: 2, code: 'D-002', title: 'Run a marathon', progressPercent: 30 }),
      aDream({ id: 3, code: 'D-003', title: 'Old idea', status: 'IDEA' }),
    ]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([
      aGoal({ id: 7, code: 'G-007', dreamId: 1, title: 'Publish the paper', progressPercent: 40 }),
      aGoal({ id: 8, code: 'G-008', dreamId: 1, title: 'Learn R', progressPercent: 60 }),
    ]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
  });

  it('decides on each active dream, lists what is missing, picks one to streamline and saves it all (FR-81-17 to FR-81-20)', async () => {
    const dialog = await open();
    expect(await within(dialog).findByRole('heading', { name: 'Your dreams' })).toHaveFocus();
    expect(within(dialog).getByText('1 of 4')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Your month in numbers' }));
    expect(within(dialog).getByText('Complete Daily Log days: 12')).toBeInTheDocument();
    // Active dreams only, with progress from their goals (or their own when they have none).
    const dreams = within(dialog).getByRole('list', { name: 'Your dreams' });
    expect(within(dreams).getAllByRole('listitem')).toHaveLength(2);
    expect(dreams).toHaveTextContent('D-001 Become a researcher50% done');
    expect(dreams).toHaveTextContent('D-002 Run a marathon30% done');

    await userEvent.click(within(decisionGroup(dialog, 'D-001 Become a researcher')).getByRole('button', { name: 'Keep' }));
    expect(within(dialog).getByText('Nothing changes on the dream.')).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Note (optional)' }), 'Still the one');

    // Pause asks first; keeping it as it is chooses nothing.
    await userEvent.click(within(decisionGroup(dialog, 'D-002 Run a marathon')).getByRole('button', { name: 'Pause' }));
    let confirm = await screen.findByRole('dialog', { name: 'Pause D-002 Run a marathon?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Keep it as it is' }));
    expect(within(decisionGroup(dialog, 'D-002 Run a marathon')).getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(within(decisionGroup(dialog, 'D-002 Run a marathon')).getByRole('button', { name: 'Pause' }));
    confirm = await screen.findByRole('dialog', { name: 'Pause D-002 Run a marathon?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Pause the dream' }));
    expect(within(decisionGroup(dialog, 'D-002 Run a marathon')).getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');

    await next(dialog);
    expect(within(dialog).getByRole('heading', { name: 'What is missing' })).toHaveFocus();
    expect(within(dialog).getByRole('link', { name: 'Cover it (opens in a new tab)' })).toHaveAttribute('href', '/strengths?dreamId=1');
    expect(within(dialog).getByRole('link', { name: 'Add a helper (opens in a new tab)' })).toHaveAttribute('href', '/obstacles?edit=44');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What else is missing?' }), 'A statistician');

    await next(dialog);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Find a goal or step' }), 'paper');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Choose G-007 Publish the paper' }));
    expect(within(dialog).getByText('Chosen: G-007 Publish the paper')).toBeInTheDocument();

    await next(dialog);
    expect(within(dialog).getByText('4 of 4')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: /Inner blockers/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));

    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      reviewType: 'MONTHLY', draft: false, reviewDate: '2026-11-30T12:00:00',
      summary: 'D-001 Become a researcher: Keep (Still the one)\nD-002 Run a marathon: Pause',
      dreamDecisions: [{ dreamId: 1, decision: 'KEEP', note: 'Still the one' }, { dreamId: 2, decision: 'PAUSE', note: undefined }],
      blockedTasks: 'Gap: Statistics (Become a researcher)\nObstacle with no helper: No access to the data\nA statistician',
      nextActions: 'Streamline: G-007 Publish the paper',
    }), expect.any(String)));
    // The Streamline review is offered once the review is saved.
    expect(await within(dialog).findByRole('heading', { name: 'Review finished' })).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start the Streamline review' }));
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 21 }), true);
  });

  it('offers to revise a dream right after finishing (D-81-4)', async () => {
    vi.mocked(dreamApi.updateDream).mockResolvedValue(aDream({ id: 1 }));
    const dialog = await open();
    await userEvent.click(within(decisionGroup(await within(dialog).findByRole('list', { name: 'Your dreams' }), 'D-001 Become a researcher'))
      .getByRole('button', { name: 'Revise' }));
    await next(dialog, 3);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Revise D-001 Become a researcher' }));
    const edit = await screen.findByRole('dialog', { name: 'Edit the dream' });
    await userEvent.clear(await within(edit).findByRole('textbox', { name: 'Dream' }));
    await userEvent.type(within(edit).getByRole('textbox', { name: 'Dream' }), 'Become a lead researcher');
    await userEvent.click(within(edit).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 1, expect.objectContaining({ title: 'Become a lead researcher' })));
    expect(await within(dialog).findByText('D-001 Become a researcher: revised')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(onSaved).toHaveBeenCalledWith(expect.anything(), true);
  });

  it('adds a new dream from the review and shows it to decide on', async () => {
    const dialog = await open();
    await within(dialog).findByRole('heading', { name: 'Your dreams' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add a new dream' }));
    expect(await screen.findByRole('dialog', { name: 'New dream — the what' })).toBeInTheDocument();
    expect(visionAreaApi.listVisionAreas).toHaveBeenCalled();
  });

  it('continues a draft with its decisions, its own lines and its streamline choice (AC-81-06)', async () => {
    const draft = aReview({
      id: 40, reviewType: 'MONTHLY', draft: true, reviewDate: '2026-11-20T09:00:00',
      dreamDecisions: [{ dreamId: 2, dreamCode: 'D-002', dreamTitle: 'Run a marathon', decision: 'REVISE', note: 'Half marathon first' }],
      summary: 'D-002 Run a marathon: Revise (Half marathon first)\nA calm month',
      blockedTasks: 'Gap: Statistics (Become a researcher)\nA statistician',
      nextActions: 'Streamline: G-007 Publish the paper\nCall the coach',
    });
    const dialog = await open(draft);
    const group = decisionGroup(await within(dialog).findByRole('list', { name: 'Your dreams' }), 'D-002 Run a marathon');
    expect(within(group).getByRole('button', { name: 'Revise' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(dialog).getByRole('textbox', { name: 'Note (optional)' })).toHaveValue('Half marathon first');
    await next(dialog);
    expect(within(dialog).getByRole('textbox', { name: 'What else is missing?' })).toHaveValue('A statistician');
    await next(dialog);
    expect(within(dialog).getByText('Chosen: G-007 Publish the paper')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    await next(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save and finish later' }));
    await waitFor(() => expect(reviewApi.updateReview).toHaveBeenCalledWith('token', 40, expect.objectContaining({
      draft: true,
      summary: 'D-002 Run a marathon: Revise (Half marathon first)\nA calm month',
      blockedTasks: 'Gap: Statistics (Become a researcher)\nObstacle with no helper: No access to the data\nA statistician',
      nextActions: 'Call the coach',
    })));
    expect(vi.mocked(reviewApi.updateReview).mock.calls[0][2]).not.toHaveProperty('reviewDate');
    expect(onSaved).toHaveBeenCalledWith(expect.anything(), false);
  });

  it('offers unsaved decisions back after a reload (V110 AC-110-19)', async () => {
    const keep = async (dialog: HTMLElement) => within(decisionGroup(
      await within(dialog).findByRole('list', { name: 'Your dreams' }), 'D-001 Become a researcher')).getByRole('button', { name: 'Keep' });
    const view = renderPage(<GuidedMonthlyReview token="token" month="2026-11" existing={null} onClose={onClose} onSaved={onSaved} />);
    await userEvent.click(await keep(await screen.findByRole('dialog', { name: 'Monthly review: November 2026' })));
    window.dispatchEvent(new Event('pagehide'));
    view.unmount();
    const dialog = await open();
    expect(await keep(dialog)).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Restore what you typed' }));
    expect(await keep(dialog)).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks before closing with unsaved answers', async () => {
    const dialog = await open();
    await userEvent.click(within(decisionGroup(await within(dialog).findByRole('list', { name: 'Your dreams' }), 'D-001 Become a researcher'))
      .getByRole('button', { name: 'Keep' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Close this review?' })).getByRole('button', { name: 'Close without saving' }));
    expect(onClose).toHaveBeenCalled();
    expect(reviewApi.createReview).not.toHaveBeenCalled();
  });
});

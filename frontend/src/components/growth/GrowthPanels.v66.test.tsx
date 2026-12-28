import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../../api/goalApi';
import * as growthApi from '../../api/growthApi';
import * as helperApi from '../../api/helperApi';
import * as partnerApi from '../../api/partnerApi';
import { aGoal, aPartner, aStep } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import type { GrowthDashboard, MonthlySummary, TopThree, WeeklySummary } from '../../types/growth';
import { FULL_CHECK_STATEMENTS } from '../../utils/growthContent';
import { resetHideWisdom } from '../../hooks/useHideWisdom';
import { DailyLogTodayCard } from './DailyLogTodayCard';
import { FullChainCheck } from './FullChainCheck';
import { GapsByGoalPanel } from './GapsByGoalPanel';
import { CurrentDream } from '../dashboard/CurrentDream';
import { GrowthDashboardPanel } from './GrowthDashboardPanel';
import { MonthlySummaryPanel } from './MonthlySummaryPanel';
import { StepPathDialog } from './StepPathDialog';
import { TopThreeScores } from './TopThreeScores';
import { WeeklySummaryPanel } from './WeeklySummaryPanel';
import { localDateIso } from '../../utils/localDate';

vi.mock('../../api/growthApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/partnerApi');
vi.mock('../../api/helperApi');

beforeAll(() => {
  // recharts' ResponsiveContainer measures its box; jsdom has no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  vi.clearAllMocks();
  resetHideWisdom();
  vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
  // V68 GM-FR-04: the gap source can be a helper.
  vi.mocked(helperApi.listHelpers).mockResolvedValue({ content: [], totalElements: 0, totalPages: 1, number: 0, size: 200 } as never);
});

function aWeek(overrides: Partial<WeeklySummary> = {}): WeeklySummary {
  return {
    weekStart: '2026-12-14', weekEnd: '2026-12-20', sundayOpen: false, daysComplete: 3, versesSaved: 4, taskDiligencePercent: 75,
    stepsPlanned: 2, stepsDone: 1, stepsDonePercent: 50, minutesOnDream: 90, sessionsDone: 1, partnerUpdates: 2, requests: 1,
    attempts: 2, criticismEntries: 1, characterEntries: 0, openConflicts: 1, openSetbacks: 1,
    engines: { productivity: true, partnering: true, persuasion: false, persistence: true, time: false, used: 3, total: 5 },
    passionEnergy: 4, stepsWithoutBackup: [], gapsWithoutSource: [], verses: [], ...overrides,
  };
}

describe('WeeklySummaryPanel (GS-FR-30, V67 GW-FR-17)', () => {
  it('shows This week open, the other groups folded with counts, and moves between weeks', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek({
      streak: 4, currentWeek: true,
      stepsWithoutBackup: [{ id: 1, title: 'Visit' }], gapsWithoutSource: [{ id: 2, title: 'Loan' }, { id: 3, title: 'Skill' }],
    }));
    const onWeekChange = vi.fn();
    renderPage(<WeeklySummaryPanel token="token" onWeekChange={onWeekChange} reviewAction={(start) => <button>{`Review ${start}`}</button>} />);
    expect(await screen.findByText('Week of Dec 14 – 20, 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'This week' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('3 of 7')).toBeInTheDocument();
    expect(screen.getByText('Streak today: 4 days')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 · 50%')).toBeInTheDocument();
    expect(screen.getByText('1 h 30 min')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dream and barriers · 2' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Partners and gaps · 5' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wisdom · 5' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Setbacks and passion · 3' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dream and barriers · 2' }));
    expect(screen.getByText('3 of 5')).toBeInTheDocument();
    expect(screen.getByText('✓ Productivity')).toBeInTheDocument();
    expect(screen.getByText('○ Time')).toBeInTheDocument();
    expect(screen.getByText(/1 open step of your current dream has no backup path/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Partners and gaps · 5' }));
    expect(screen.getByText(/2 gaps still need a source/)).toBeInTheDocument();
    expect(screen.getByText("The top verse and next week's focus open on Sunday.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(onWeekChange).toHaveBeenCalledWith('2026-12-07');
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(onWeekChange).toHaveBeenCalledWith('2026-12-21');
    expect(screen.getByRole('button', { name: 'Review 2026-12-14' })).toBeInTheDocument();
  });

  it('lists open conflicts oldest first with a link to each entry (GW-FR-10)', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek({
      openConflictList: [{ id: 12, person: 'Dara', entryDate: '2026-12-01', daysOpen: 16 }],
    }));
    renderPage(<WeeklySummaryPanel token="token" onWeekChange={vi.fn()} reviewAction={() => null} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Wisdom · 5' }));
    expect(screen.getByRole('link', { name: 'Dara' })).toHaveAttribute('href', '/relationship-log?entry=12');
    expect(screen.getByText(/16 days open/)).toBeInTheDocument();
  });

  it('shows unscored values on Sunday, a past week streak, no conflicts, and an error', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValueOnce(aWeek({
      sundayOpen: true, taskDiligencePercent: null, passionEnergy: null, stepsDonePercent: null, streak: 2, currentWeek: false, openConflictList: [],
    }));
    const { unmount } = renderPage(<WeeklySummaryPanel token="token" weekStart="2026-12-14" onWeekChange={vi.fn()} reviewAction={() => null} />);
    expect(await screen.findByText('Not scored yet')).toBeInTheDocument();
    expect(screen.getByText('No steps planned')).toBeInTheDocument();
    expect(screen.getByText('Streak on Sunday: 2 days')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Setbacks and passion · 3' }));
    expect(screen.getByText('Not done')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Wisdom · 5' }));
    expect(screen.getByText('No open conflicts.')).toBeInTheDocument();
    expect(screen.queryByText(/open on Sunday/)).not.toBeInTheDocument();
    expect(growthApi.getWeeklySummary).toHaveBeenCalledWith('token', '2026-12-14');
    unmount();
    vi.mocked(growthApi.getWeeklySummary).mockRejectedValueOnce(new Error('Down'));
    renderPage(<WeeklySummaryPanel token="token" onWeekChange={vi.fn()} reviewAction={() => null} />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });

  it('hides the Wisdom group when the wisdom tools are hidden (GW-FR-15)', async () => {
    vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: true });
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(aWeek());
    renderPage(<WeeklySummaryPanel token="hide-token" onWeekChange={vi.fn()} reviewAction={() => null} />);
    expect(await screen.findByText('Week of Dec 14 – 20, 2026')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Wisdom · 5' })).not.toBeInTheDocument());
  });
});

describe('MonthlySummaryPanel (GS-FR-31)', () => {
  const month: MonthlySummary = {
    month: '2026-12', versesByLifeArea: [{ visionAreaId: 1, name: 'Career', count: 3 }, { visionAreaId: null, name: null, count: 1 }],
    taskDiligencePercent: 80, stepsDone: 4, completeDays: 12, profileRetakeOn: '2026-12-01', profileRetakeDue: true,
    chainRetakeOn: null, chainRetakeDue: true,
    goalUpdates: [{ id: 1, title: 'Find a building', status: 'COMPLETED', progressPercent: 100 }, { id: 2, title: 'Raise money', status: 'IN_PROGRESS', progressPercent: null }],
  };

  it('shows the month, retakes and goal updates, and moves between months', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue(month);
    renderPage(<MonthlySummaryPanel token="token" reviewAction={(month) => <button>{`Review ${month}`}</button>} />);
    expect(await screen.findByText('December 2026')).toBeInTheDocument();
    expect(screen.getByText('Complete Daily Log days: 12')).toBeInTheDocument();
    expect(screen.getByText('Task diligence: 80%')).toBeInTheDocument();
    expect(screen.getByText('Verses by life area: Career (3), No life area (1)')).toBeInTheDocument();
    expect(screen.getByText('Find a building: Completed, 100%')).toBeInTheDocument();
    expect(screen.getByText('Raise money: In progress')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Take it' }).map((link) => link.getAttribute('href'))).toEqual(['/profile-assessment', '/assessment']);
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    await waitFor(() => expect(growthApi.getMonthlySummary).toHaveBeenLastCalledWith('token', '2026-11'));
    expect(screen.getByRole('button', { name: 'Review 2026-12' })).toBeInTheDocument();
  });

  it('moves on to the present month and not past it (V110 FR-110-21)', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue({ ...month, month: '2020-01' });
    const { unmount } = renderPage(<MonthlySummaryPanel token="token" reviewAction={() => null} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Next month' }));
    await waitFor(() => expect(growthApi.getMonthlySummary).toHaveBeenLastCalledWith('token', '2020-02'));
    unmount();
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue({ ...month, month: localDateIso().slice(0, 7) });
    renderPage(<MonthlySummaryPanel token="token" reviewAction={() => null} />);
    expect(await screen.findByRole('button', { name: 'Next month' })).toBeDisabled();
  });

  it('shows an empty month and an error', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValueOnce({
      ...month, versesByLifeArea: [], taskDiligencePercent: null, goalUpdates: [], profileRetakeDue: false, chainRetakeDue: false,
    });
    const { unmount } = renderPage(<MonthlySummaryPanel token="token" reviewAction={() => null} />);
    expect(await screen.findByText('Verses by life area: none yet')).toBeInTheDocument();
    expect(screen.getByText('Task diligence: Not scored yet')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Take it' })).not.toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.getMonthlySummary).mockRejectedValueOnce(new Error('Down'));
    renderPage(<MonthlySummaryPanel token="token" reviewAction={() => null} />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });
});

describe('TopThreeScores (GS-FR-15, GS-FR-17)', () => {
  const top: TopThree = {
    date: '2026-12-16', weekStart: '2026-12-14', taskDiligencePercent: 50, rightThingCount: 2, rightThingFinished: 1,
    items: [{ kind: 'TASK', id: 4, code: 'T-004', title: 'Call the bank', status: 'IN_PROGRESS', position: 1, rightThing: true, quality: null, finished: null }],
  };

  it('scores right thing, quality and finished for each item', async () => {
    vi.mocked(growthApi.getTopThree).mockResolvedValue(top);
    vi.mocked(growthApi.scoreTopItem).mockResolvedValue(top);
    renderPage(<TopThreeScores token="token" />);
    expect(await screen.findByText('Task diligence this week: 50% (1 of 2 right things finished)')).toBeInTheDocument();
    // V98 (FR-98-04): one line until the person opens the scores.
    expect(screen.queryByRole('group', { name: 'Quality of Call the bank' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Score today' }));
    expect(screen.getByRole('button', { name: 'Hide the scores' })).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(within(screen.getByRole('group', { name: 'Quality of Call the bank' })).getByRole('button', { name: '4' }));
    expect(growthApi.scoreTopItem).toHaveBeenLastCalledWith('token', '2026-12-16', {
      kind: 'TASK', itemId: 4, rightThing: true, quality: 4, finished: null,
    });
    await userEvent.click(within(screen.getByRole('group', { name: 'Finished?' })).getByRole('button', { name: 'Yes' }));
    expect(growthApi.scoreTopItem).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ finished: true }));
    await userEvent.click(within(screen.getByRole('group', { name: 'Right thing?' })).getByRole('button', { name: 'No' }));
    expect(growthApi.scoreTopItem).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ rightThing: false }));
  });

  it('links to Today when there is no top 3, and shows errors', async () => {
    vi.mocked(growthApi.getTopThree).mockResolvedValueOnce({ ...top, items: [{ ...top.items[0], rightThing: null }], taskDiligencePercent: null });
    vi.mocked(growthApi.scoreTopItem).mockRejectedValue(new Error('Not in your top 3'));
    const { unmount } = renderPage(<TopThreeScores token="token" />);
    expect(await screen.findByText('Task diligence this week: not scored yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Score today' }));
    await userEvent.click(within(screen.getByRole('group', { name: 'Right thing?' })).getByRole('button', { name: 'Yes' }));
    expect(await screen.findByText('Not in your top 3')).toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.getTopThree).mockResolvedValueOnce({ ...top, items: [] });
    const second = renderPage(<TopThreeScores token="token" />);
    expect(await screen.findByRole('link', { name: 'Plan my day on Today' })).toHaveAttribute('href', '/today');
    second.unmount();
    vi.mocked(growthApi.getTopThree).mockRejectedValueOnce(new Error('Down'));
    renderPage(<TopThreeScores token="token" />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });
});

describe('DailyLogTodayCard', () => {
  const log = {
    date: '2026-12-16', today: '2026-12-16', timeZone: 'UTC', timeZoneSaved: true, chapter: 16, chapterText: [],
    read: true, captured: true, planned: false, reflected: false, complete: false, streak: 5,
  };

  it('shows how much of today is done and opens the Daily Log', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(log);
    renderPage(<DailyLogTodayCard token="token" />);
    expect(await screen.findByText('Daily Log: 2 of 4 required steps done (read, capture, plan, reflect). Streak: 5 days.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open the Daily Log' }));
    expect(currentLocation()).toBe('/daily-log');
  });

  it('says when today is complete and hides on error', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValueOnce({ ...log, complete: true });
    const { unmount } = renderPage(<DailyLogTodayCard token="token" />);
    expect(await screen.findByText('Daily Log: today is complete. Streak: 5 days.')).toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.getDailyLog).mockRejectedValueOnce(new Error('Down'));
    renderPage(<DailyLogTodayCard token="token" />);
    await waitFor(() => expect(growthApi.getDailyLog).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('region', { name: 'Daily Log' })).not.toBeInTheDocument();
  });
});

describe('FullChainCheck (GS-FR-24)', () => {
  const take = {
    id: 1, takenOn: '2026-12-01', answers: FULL_CHECK_STATEMENTS.map(() => 5), focusChain: 'fearScore' as const,
    scores: [{ chainKey: 'fearScore' as const, number: 2, score: 9 }, { chainKey: 'visionScore' as const, number: 6, score: 4 }],
  };

  it('takes the 18-statement check and shows the focus chain', async () => {
    vi.mocked(growthApi.getChainFullCheck).mockResolvedValue({ takes: [], canTake: true });
    vi.mocked(growthApi.takeChainFullCheck).mockResolvedValue({ takes: [take], canTake: false, nextRetakeOn: '2026-12-31' });
    renderPage(<FullChainCheck token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Take the full check' }));
    const save = screen.getByRole('button', { name: 'Save my answers' });
    expect(save).toBeDisabled();
    for (const statement of FULL_CHECK_STATEMENTS) {
      await userEvent.click(within(screen.getByRole('group', { name: statement.text })).getByRole('button', { name: '5' }));
    }
    expect(screen.getByText('18 of 18 answered')).toBeInTheDocument();
    await userEvent.click(save);
    expect(growthApi.takeChainFullCheck).toHaveBeenCalledWith('token', FULL_CHECK_STATEMENTS.map(() => 5));
    expect(await screen.findByText(/Taken on 1 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to the plan for "Fear of failure"' })).toHaveClass('MuiButton-contained');
    expect(screen.getByText(/Your first check. Your next one opens on 31 Dec 2026/)).toBeInTheDocument();
  });

  it('offers a retake, cancels, and shows save and load errors', async () => {
    vi.mocked(growthApi.getChainFullCheck).mockResolvedValueOnce({ takes: [take], canTake: true });
    vi.mocked(growthApi.takeChainFullCheck).mockRejectedValue(new Error('Too soon'));
    const { unmount } = renderPage(<FullChainCheck token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Take the full check again' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Take the full check again' }));
    for (const statement of FULL_CHECK_STATEMENTS) {
      await userEvent.click(within(screen.getByRole('group', { name: statement.text })).getByRole('button', { name: '1' }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'Save my answers' }));
    expect(await screen.findByText('Too soon')).toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.getChainFullCheck).mockRejectedValueOnce(new Error('Down'));
    renderPage(<FullChainCheck token="token" />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });
});

describe('GapsByGoalPanel (GS-FR-20, GS-FR-21)', () => {
  function page<T>(content: T[]) {
    return { content, totalElements: content.length, totalPages: 1, number: 0, size: 200 } as never;
  }

  it('lists gaps per goal, adds one, sets a source and archives', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 2, dreamId: 7, title: 'Find a building' }), aGoal({ id: 3, dreamId: 8, title: 'Other' })]);
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([
      { id: 9, goalId: 2, gapType: 'RESOURCE', description: 'A loan', source: null, sourceNeeded: true },
    ]);
    vi.mocked(partnerApi.listPartners).mockResolvedValue(page([
      aPartner({ id: 1, name: 'Bank officer', relatedDreamId: 7, status: 'IN_TALKS', brings: 'Loans', iOffer: 'A clear plan' }),
      aPartner({ id: 2, name: 'Linked to goal', relatedGoalId: 2, status: 'TO_CONTACT' }),
      aPartner({ id: 3, name: 'Elsewhere', relatedDreamId: 8 }),
    ]));
    vi.mocked(growthApi.createGoalGap).mockResolvedValue({} as never);
    vi.mocked(growthApi.updateGoalGap).mockResolvedValue({} as never);
    vi.mocked(growthApi.archiveGoalGap).mockResolvedValue(undefined as never);
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    expect(await screen.findByText('Find a building')).toBeInTheDocument();
    expect(screen.queryByText('Other')).not.toBeInTheDocument();
    expect(screen.getByText('Source needed')).toBeInTheDocument();
    expect(screen.getByText('In talks')).toBeInTheDocument();
    expect(screen.getByText('Brings: Loans · I offer: A clear plan')).toBeInTheDocument();
    expect(screen.getByText('Identified')).toBeInTheDocument();
    expect(screen.queryByText('Elsewhere')).not.toBeInTheDocument();

    const source = screen.getByRole('textbox', { name: 'Source text' });
    await userEvent.type(source, 'Bank officer');
    await userEvent.tab();
    expect(growthApi.updateGoalGap).toHaveBeenCalledWith('token', 9, { goalId: 2, gapType: 'RESOURCE', description: 'A loan', source: 'Bank officer',
      partnerId: null, helperId: null, resourceType: '' });

    await userEvent.click(screen.getByRole('button', { name: 'Add a gap' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'What is missing' }), 'Building law');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(growthApi.createGoalGap).toHaveBeenCalledWith('token', { goalId: 2, gapType: 'SKILL', description: 'Building law', source: null,
      resourceType: '' });

    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(growthApi.archiveGoalGap).toHaveBeenCalledWith('token', 9);
  });

  it('asks for goals and partners when there are none, and shows errors', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValueOnce([]);
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([]);
    vi.mocked(partnerApi.listPartners).mockResolvedValue(page([]));
    const { unmount } = renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    expect(await screen.findByText('This dream has no goals yet.')).toBeInTheDocument();
    expect(screen.getByText('No partner is linked to this dream yet.')).toBeInTheDocument();
    unmount();
    vi.mocked(goalApi.listGoals).mockRejectedValueOnce(new Error('Down'));
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });

  it('shows a gap save error', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 2, dreamId: 7 })]);
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([]);
    vi.mocked(partnerApi.listPartners).mockResolvedValue(page([]));
    vi.mocked(growthApi.createGoalGap).mockRejectedValue(new Error('Too long'));
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    expect(await screen.findByText('No gaps written for this goal.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add a gap' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Type' }));
    await userEvent.click(screen.getByRole('option', { name: 'Resource' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'What is missing' }), 'Money');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Too long')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Add a gap' })).toBeInTheDocument();
  });
});

describe('StepPathDialog (GS-FR-06, GS-FR-07)', () => {
  it('saves a backup path, the path in use and the week as its Monday', async () => {
    vi.mocked(growthApi.updateStepPath).mockResolvedValue({} as never);
    const onSaved = vi.fn();
    const onClose = vi.fn();
    renderPage(<StepPathDialog token="token" step={aStep({ id: 5, title: 'Visit the site' })} onSaved={onSaved} onClose={onClose} />);
    expect(screen.getByText('Backup path for "Visit the site"')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Backup path' }), 'Send a cousin');
    await userEvent.type(screen.getByRole('textbox', { name: 'Switch when' }), 'No car by Friday');
    await userEvent.click(screen.getByRole('combobox', { name: 'Path in use' }));
    await userEvent.click(screen.getByRole('option', { name: 'Backup path' }));
    await userEvent.type(screen.getByLabelText('Planned week'), '2026-12-17');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.updateStepPath).toHaveBeenCalledWith('token', 5, {
      backupPath: 'Send a cousin', switchTrigger: 'No car by Friday', activePath: 'BACKUP', plannedWeek: '2026-12-14',
    });
    expect(onSaved).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps the main path without a backup and shows a save error', async () => {
    vi.mocked(growthApi.updateStepPath).mockRejectedValue(new Error('Write a backup path first'));
    renderPage(<StepPathDialog token="token" step={aStep({ activePath: 'BACKUP', backupPath: '' } as never)} onSaved={vi.fn()} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.updateStepPath).toHaveBeenCalledWith('token', 1, { backupPath: '', switchTrigger: '', activePath: 'MAIN', plannedWeek: '' });
    expect(await screen.findByText('Write a backup path first')).toBeInTheDocument();
  });
});

describe('GrowthDashboardPanel (GS-FR-32)', () => {
  const dashboard: GrowthDashboard = {
    currentDreamId: 7, currentDreamTitle: 'Open a clinic',
    launchStage: { stage: 'CLIMB', goalsDone: 2, goalsTotal: 4, percent: 50 },
    thisWeek: aWeek(), streak: 5,
    wisdom: [{ key: 'daysComplete', value: 3, target: 7 }, { key: 'newKey', value: null, target: null }],
    mentoring: [{ key: 'sessionsDone', value: 1, target: 2 }],
    dreamConversion: [{ key: 'stepsWithoutBackup', value: 0, target: null }],
    profileBand: 'PURSUER', focusChain: 'fearScore',
    weeks: [{ weekStart: '2026-12-07', taskDiligencePercent: 60, stepsDonePercent: null, completeDays: 4 },
      { weekStart: '2026-12-14', taskDiligencePercent: null, stepsDonePercent: 50, completeDays: 3 }],
    longestStreak: 9,
  };

  it('shows this week and the three panels', async () => {
    renderPage(<GrowthDashboardPanel data={dashboard} hideWisdom={false} />);
    expect(await screen.findByText('This week: 3 complete days, diligence 75%, 1 of 2 planned steps done')).toBeInTheDocument();
    expect(screen.getByText(/Profile: Pursuer · Focus barrier:/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wisdom-based management' })).toHaveAttribute('href', '/daily-log');
    expect(screen.getByText('Complete Daily Log days this week')).toBeInTheDocument();
    expect(screen.getByText('3, target 7')).toBeInTheDocument(); // V78 FR-78-04: in words, not "3 / 7"
    expect(screen.getByText(/^1 figure starts when you plan .* week: newKey\.$/, { exact: false })).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Complete Daily Log days per week, last 12 weeks' })).toBeInTheDocument();
    expect(screen.getByText('Streak: 5 days · Longest streak: 9 days')).toBeInTheDocument();
  });

  it('hides the Wisdom panel and the Routine chart with the wisdom tools hidden (GW-FR-15)', () => {
    renderPage(<GrowthDashboardPanel data={dashboard} hideWisdom />);
    expect(screen.queryByRole('link', { name: 'Wisdom-based management' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Routine' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Super-achiever management' })).toBeInTheDocument();
  });

  it('says so when diligence has no score', () => {
    renderPage(<GrowthDashboardPanel data={{ ...dashboard, profileBand: null, focusChain: null, thisWeek: aWeek({ taskDiligencePercent: null }) }} hideWisdom={false} />);
    expect(screen.getByText(/diligence not scored/)).toBeInTheDocument();
  });
});

describe('CurrentDream (V102, FR-102-16)', () => {
  const launchStage = { stage: 'CLIMB', goalsDone: 2, goalsTotal: 4, percent: 50 };

  it('shows the dream, its launch stage and its goals', () => {
    renderPage(<CurrentDream growth={{ currentDreamId: 7, currentDreamTitle: 'Open a clinic', launchStage } as GrowthDashboard} />);
    expect(screen.getByRole('link', { name: 'Current dream: Open a clinic' })).toHaveAttribute('href', '/dreams/7');
    expect(screen.getByText('Climb: 2 of 4 goals done')).toBeInTheDocument();
  });

  it('asks for a current dream, and shows nothing without the figures', () => {
    const { unmount } = renderPage(<CurrentDream growth={{ currentDreamId: null, currentDreamTitle: null, launchStage } as unknown as GrowthDashboard} />);
    expect(screen.getByText('No current dream yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose your current dream' })).toHaveAttribute('href', '/dreams');
    unmount();
    renderPage(<CurrentDream growth={null} />);
    expect(screen.queryByText('No current dream yet')).not.toBeInTheDocument();
  });
});

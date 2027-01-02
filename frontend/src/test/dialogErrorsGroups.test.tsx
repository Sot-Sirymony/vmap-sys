import { aCost, aMoney } from './money';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConnectedAppsCard } from '../components/common/ConnectedAppsCard';
import { LifeAreaSelect } from '../components/growth/LifeAreaSelect';
import { InnerBlockerList } from '../components/inner-blockers/InnerBlockerList';
import { useLastPlanNotice } from '../components/plan-builder/UndoLastAdd';
import { PageNotices } from '../components/common/PageNotices';
import { RecordDetail } from '../components/record-detail/RecordDetail';
import { BehaviourCheckCard } from '../components/security/BehaviourCheckCard';
import { StreamlineGround } from '../components/streamline/StreamlineGround';
import { HelpersPage } from '../pages/HelpersPage';
import { IssueReportsPage } from '../pages/IssueReportsPage';
import { SavedReportPage } from '../pages/SavedReportPage';
import { StepsPage } from '../pages/StepsPage';
import { StreamlineReviewPage } from '../pages/StreamlineReviewPage';
import { StrengthsPage } from '../pages/StrengthsPage';
import { TodayPage } from '../pages/TodayPage';
import { addDaysIso } from '../components/today/todayModel';
import type { StreamlineReview } from '../types/streamline';
import type { VisionArea } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { aDream, aGoal, aStep, aTask, aVisionArea } from './builders';
import { alertsSaying, expectErrorInDialog, serve } from './dialogErrors';
import { renderPage } from './render';

/**
 * V94 (FR-94-40): the dialogs of groups A, B and C that are not one of the nine
 * record forms (those are in `pages/crudDialogErrors.test.tsx`). Each one is
 * opened, its request is refused, and the reason must be inside it with
 * everything still filled in; the second try then closes it.
 * `dialogErrorsList.test.ts` checks that no dialog is missing.
 */
const TODAY = localDateIso();
const TIMES = { createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' };

const report = {
  id: 3, code: 'R-003', name: 'November progress', status: 'DRAFT', archived: false, scopeKind: 'DREAM', areaId: null, dreamId: 7,
  scopeLabel: 'Publish a study', periodKind: 'THIS_MONTH', periodFrom: null, periodTo: null,
  filters: { priorities: [], owner: null, healths: [], includeCompleted: true },
  commentary: { highlights: null, risks: null, decisionsNeeded: null, nothingNeeded: false, nextFocus: null, goalNotes: {} },
  language: 'en', compareToReportId: null, sections: [], finalizedAt: null, verified: null, ...TIMES,
  report: {
    scope: { kind: 'DREAM', dreamId: 7, label: 'Publish a study' }, asOf: '2026-11-17',
    period: { kind: 'THIS_MONTH', from: '2026-11-01', to: '2026-11-17', statusAsOfToday: false, closedBeforeRecording: false },
    periodFigures: { tasksCompleted: 2, progressGained: 5, blockersOpened: 0, blockersClosed: 1, tasksBecameOverdue: 0 },
    headline: { overallProgress: 40, goalsByHealth: { RED: 0, AMBER: 0, DONE_OPEN_WORK: 0, GREEN: 1, DONE: 0 }, totalTasks: 3,
      completedTasks: 2, overdueTasks: 0, blockedTasks: 0, openBlockers: 0, dueSoonTasks: 0 },
    tasksByStatus: { NOT_STARTED: 1, IN_PROGRESS: 0, WAITING: 0, BLOCKED: 0, COMPLETED: 2, PAUSED: 0 },
    openTasksByPriority: [], blockersByKind: {}, unplacedObstacles: 0, goals: [], attention: [], trend: [],
    filters: { priorities: [], owner: null, healths: [], includeCompleted: true }, owners: [],
  },
};
const REPORT = {
  'reports/saved/3': report, 'reports/saved/series': [{ id: 4, name: 'Weekly', archived: false, reports: [] }],
  'ai/status': { available: false }, 'reports/saved/3/coach-share': { available: false, shared: false, sections: [] },
  'PUT reports/saved/3': report, 'PUT reports/saved/3/series': report, 'POST reports/saved/3/finalize': report,
  'PUT reports/saved/3/commentary': report, 'PATCH reports/saved/3/archive': { ...report, archived: true },
};

const streamlineItem = {
  id: 1, kind: 'STEP', stepId: 5, taskId: null, parentStepId: null, code: 'S-001', title: 'Search literature', status: 'NOT_STARTED',
  archived: false, estimatedHours: 2, verdict: null, decision: null, simplified: false, speedLevers: [], archivedWithParent: false,
  waitingDays: 0, blockedDays: 0, repeatCandidate: false,
};
const streamline = {
  id: 9, code: 'SR-001', anchorType: 'GOAL', goalId: 3, stepId: null, anchorCode: 'G-001', anchorTitle: 'Prepare a concept note',
  status: 'OPEN', currentStage: 1,
  stages: [1, 2, 3, 4, 5].map((number) => ({ number, state: 'PENDING', reason: null, unlocked: number === 1 })),
  baselineCycleDays: null, targetCycleDays: null, currentCycleDays: null, waitingDays: 0, blockedDays: 0,
  startedAt: '2026-11-24T00:00:00Z', completedAt: null, items: [streamlineItem], cancellable: false, hasCompletedReview: true,
  ground: { state: 'PENDING', reason: null, realGoal: null, usualCost: null, costUnit: null, beliefs: [], parts: [],
    options: [{ id: 4, text: 'Ask for a smaller deposit', nobodyUses: false, testCode: null }],
    partsTotal: null, gap: null, sharePercent: null, missing: [] },
  summary: { deleted: 0, kept: 0, merged: 0, addedBack: 0, stepsBefore: 1, stepsAfter: 1, tasksBefore: 0, tasksAfter: 0, hoursBefore: 2,
    hoursAfter: 2, cycleBefore: null, cycleTarget: null, cycleNow: null, repeating: 0, reminders: 0, delegated: 0, addBackHint: false },
};
const streamlineRecords = (review: object) => ({
  'streamline-reviews/9': review, 'ai/status': { available: false, reason: 'OFF' },
  'streamline-reviews/9/drafts': { stages: [], canDraftAll: true, unavailableReason: null },
  'streamline-reviews/9/stages/1/suggestions': null,
  ...Object.fromEntries(['cancel', 'abandon', 'stages/1/not-needed'].map((action) => [`POST streamline-reviews/9/${action}`, review])),
});

const blocker = {
  id: 1, blocker: 'Inconsistency', showsUp: null, practice: 'Never miss twice', chainKey: null, dreamId: null, dreamTitle: null, habitId: null,
  habitName: null, habitArchived: false, habitStreak: null, status: 'ACTIVE', resolvedAt: null, archived: false, lastAnswers: [],
  practiceNotHelping: false, ...TIMES,
};

const planItem = { kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', owner: 'Me', priority: 'HIGH', dueDate: TODAY,
  status: 'NOT_STARTED', overdue: false, dreamId: 1, dreamTitle: 'Own a home', progressPercent: 0 };
const TODAY_RECORDS = {
  'daily-plan': { date: TODAY, items: [planItem], late: [], dueToday: [planItem], doneToday: [], nextDue: null, dailyReviewId: null, attitude: null,
    habits: [{ id: 5, name: 'Walk', checkedOnDate: false, currentStreak: 2, archived: false, lastSevenDays: [false, false, false, false, false, true, true] }],
    weeklyReviewDue: false, lastWeeklyReviewDate: null, undatedStepCount: 0 },
  'today-preferences': { hiddenBlocks: [], startOnToday: false }, 'ai/status': { reason: 'OFF' },
  'tasks/7': aTask({ id: 7, title: 'Call the bank', dueDate: TODAY }),
};

const strength = { id: 1, dreamId: 2, kind: 'STRENGTH', description: 'Builds trust fast', evidence: 'Kept 9 of 10 clients', relevance: 'HIGH',
  source: 'MANUAL', outsideMismatch: false, archived: false, ...TIMES };
const coveredGap = { ...strength, id: 7, kind: 'WEAKNESS', description: 'Bookkeeping', coverMethod: 'PARTNER', linkedPartnerId: 40 };
const STRENGTHS = {
  dreams: [aDream({ id: 2, title: 'Start a business' })],
  'strengths-profiles/2': { dreamId: 2, dreamTitle: 'Start a business', whatIBring: [strength], whatILack: [coveredGap], recordedOnly: [],
    complete: false, uncoveredGaps: 0, missingExamples: 0, learnInUse: 0, learnLimit: 2, lastSavedOn: null, comparedWith: null,
    retakeSuggested: false, changes: [] },
  'work-style-profile': { dominant: null, secondary: null }, 'chain-assessments': { assessments: [], retakeSuggested: false },
  helpers: { content: [] }, partners: { content: [] },
};

const app = { id: 7, appName: 'Claude', scopes: ['plan.read', 'reflections', 'sharing', 'criticism'], connectedAt: TIMES.createdAt, lastUsedAt: null };
const CONNECTOR = {
  'connector/status': { available: true, mcpUrl: 'https://vms.example/mcp', apps: [app], recentChanges: [
    { id: 9, appName: 'Claude', tool: 'update_step', recordKind: 'STEP', recordId: 2, recordCode: 'S-002', action: 'updated',
      changedAt: TIMES.createdAt, canUndo: true, undoneAt: null, batchId: null }] },
  'POST connector/changes/9/undo': { changes: 1, items: ['S-002'], batch: null },
};

const PLAN = {
  dreams: [aDream()], goals: [aGoal()], steps: [aStep({ complex: true })], tasks: [aTask({ id: 5, status: 'IN_PROGRESS' })], 'vision-areas': [aVisionArea()],
  'dreams/1/money': aMoney(), 'steps/1/cost': aCost(),
};
const issue = { id: 1, code: 'IR-001', reporterId: 1, reporterName: 'Test Participant', reporterEmail: 'p@example.com', reportType: 'BUG',
  title: 'Save button does nothing', description: 'Every time.', severity: 'HIGH', contextRoute: '/goals', appVersion: '1', status: 'OPEN', archived: false, ...TIMES };

const click = async (name: string | RegExp, role = 'button') => userEvent.click((await screen.findAllByRole(role, { name }, { timeout: 5000 }))[0]);
const menu = async (button: string | RegExp, item: string | RegExp) => {
  await click(button);
  await click(item, 'menuitem');
};
/** A field by its label; a label can also hold a hint, or an adornment without text. */
const field = (label: string | RegExp) => {
  const dialog = within(screen.getByRole('dialog'));
  return dialog.queryByRole('textbox', { name: label }) ?? dialog.getByLabelText(label);
};
const type = async (label: string | RegExp, text: string) => {
  await screen.findByRole('dialog');
  const box = field(label);
  await userEvent.clear(box);
  await userEvent.type(box, text);
};

function PlanNotice() {
  return <PageNotices notices={[useLastPlanNotice({ dreamId: 5, dreamTitle: 'Own a home', token: 't', onUndone: () => undefined })]} />;
}

function LifeAreas() {
  const [areas, setAreas] = useState<VisionArea[]>([aVisionArea({ name: 'Work' })]);
  return <LifeAreaSelect token="t" areas={areas} value="" onChange={() => undefined} onAreasAdded={(added) => setAreas([...areas, ...added])} />;
}

type Case = {
  name: string;
  page: ReactElement;
  records: Record<string, unknown>;
  at?: { route: string; path: string };
  open: () => Promise<void>;
  /** The button that sends it. */
  send: string;
  /** What was typed, by its label; it must still be there after the refusal. */
  kept?: [string | RegExp, string];
};

const savedReport = { page: <SavedReportPage />, records: REPORT, at: { route: '/vision-map/reports/3', path: '/vision-map/reports/:id' } };
const review = { page: <StreamlineReviewPage />, records: streamlineRecords(streamline), at: { route: '/streamline/9', path: '/streamline/:id' } };
const ground = {
  page: <StreamlineGround token="t" review={streamline as unknown as StreamlineReview} readOnly={false} onReview={() => undefined} onFinished={() => undefined} />,
  records: { 'POST streamline-reviews/9/ground/skip': streamline },
};
const strengths = { page: <StrengthsPage />, records: STRENGTHS };
const apps = { page: <ConnectedAppsCard token="t" />, records: CONNECTOR };
const today = { page: <TodayPage />, records: TODAY_RECORDS };
/** V112: what moving one item answers, for the Move dates window. */
const MOVE = { saved: false, days: 20, lastDay: addDaysIso(TODAY, 20), leftOut: [], conflicts: [], commitmentStartDate: null, undoToken: null,
  items: [{ kind: 'TASK', id: 5, title: 'Call the bank', fromStart: null, toStart: null, fromEnd: TODAY, toEnd: addDaysIso(TODAY, 20) }] };
const ONE_MOVE = { 'POST date-moves/preview': MOVE, 'POST date-moves': { ...MOVE, saved: true, undoToken: 'token' } };

const CASES: Case[] = [
  { name: 'A-10 Ideal partner profile, save', page: <StepsPage />, records: PLAN, send: 'Save profile',
    open: async () => {
      await menu('Step actions', 'Define ideal partner profile');
      await type('Required experience', 'Systematic reviews');
    }, kept: ['Required experience', 'Systematic reviews'] },
  { name: 'A-10 Ideal partner profile, remove', page: <StepsPage />, send: 'Remove profile',
    records: { ...PLAN, 'ideal-partner-profiles': [{ id: 70, stepId: aStep().id, requiredExperience: 'Systematic reviews', archived: false }] },
    open: () => menu('Step actions', 'Edit ideal partner profile') },
  { name: 'Archive a step and its partner', page: <StepsPage />, send: 'Archive step and partner',
    records: { ...PLAN, steps: [aStep({ createdPartnerId: 4 })] },
    open: async () => {
      await menu('Step actions', 'Archive');
      await click('Archive');
      await screen.findByRole('button', { name: 'Archive step and partner' });
    } },
  { name: 'A-11 Strength, edit', ...strengths, send: 'Save changes', kept: [/One real example/, 'Won 3 contracts'],
    open: async () => {
      await click('Edit Builds trust fast');
      await type(/One real example/, 'Won 3 contracts');
    } },
  { name: 'A-12 Test it small', ...ground, send: 'Add the trial', kept: [/Due date/, '2027-02-01'],
    open: async () => {
      await click('Next');
      await click('Next');
      await click('Skip this part');
      await click('Test it small');
      fireEvent.change(screen.getByLabelText(/Due date/), { target: { value: '2027-02-01' } });
    } },
  { name: 'A-13 Disconnect an app', ...apps, send: 'Disconnect', open: () => click('Disconnect') },
  { name: 'B-5 Helper, delete', page: <HelpersPage />, send: 'Delete permanently',
    records: { helpers: [{ id: 1, code: 'H-001', category: 'KNOWLEDGE', kind: 'BOOK', details: null, linkUrl: null, partnerId: null, name: 'Old book', archived: true, ...TIMES }], 'helpers/summary': { KNOWLEDGE: 1 } },
    at: { route: '/helpers?category=knowledge', path: '/helpers' },
    open: async () => {
      await click(/Show archived/, 'checkbox');
      await menu('Actions for Old book', 'Delete permanently');
    } },
  { name: 'B-6 Report, rename', ...savedReport, send: 'Save', kept: ['Report name', 'December progress'],
    open: async () => {
      await menu('More actions', 'Rename');
      await type('Report name', 'December progress');
    } },
  { name: 'B-6 Report, move to a series', ...savedReport, send: 'Move', kept: ['Series', 'NEW'],
    open: async () => {
      await menu('More actions', 'Move to series');
      await userEvent.selectOptions(await screen.findByLabelText('Series'), 'NEW');
    } },
  { name: 'B-6 Report, archive', ...savedReport, send: 'Archive', open: () => menu('More actions', 'Archive') },
  { name: 'B-6 Report, delete', ...savedReport, send: 'Delete', open: () => menu('More actions', /^Delete/) },
  { name: 'B-6 Report, finalise', ...savedReport, send: 'Finalise anyway', open: () => click(/^Finalise/) },
  { name: 'B-7 Streamline, skip a stage', ...review, records: streamlineRecords({ ...streamline, ground: null }), send: 'Skip this stage', kept: [/Reason/, 'Nothing to question here'],
    open: async () => {
      await click('Skip this stage…');
      await type(/Reason/, 'Nothing to question here');
    } },
  { name: 'B-7 Streamline, stop', ...review, send: 'Stop this review', open: () => click('Stop this review') },
  { name: 'B-7 Streamline, cancel', ...review, records: streamlineRecords({ ...streamline, cancellable: true }), send: 'Cancel this review',
    open: () => click('Cancel this review') },
  { name: 'B-8 Boil it down, skip', ...ground, send: 'Skip Boil it down', kept: ['Reason (at least 10 characters)', 'We know the real goal'],
    open: async () => {
      await click('Skip Boil it down…');
      await type('Reason (at least 10 characters)', 'We know the real goal');
    } },
  { name: 'B-9 Inner blocker, make a habit', page: <InnerBlockerList token="t" dreams={[]} />, records: { 'inner-blockers': [blocker] },
    send: 'Add habit', kept: ['Habit name', 'Write daily'],
    open: async () => {
      await click('Make it a daily habit');
      await type('Habit name', 'Write daily');
    } },
  { name: 'B-9 Inner blocker, stop the habit too', page: <InnerBlockerList token="t" dreams={[]} />,
    records: { 'inner-blockers': [{ ...blocker, habitId: 3, habitName: 'Write daily' }] }, send: 'Keep the habit',
    open: async () => { await click('Archive'); await screen.findByRole('dialog'); } },
  { name: 'B-10 Habit, archive', ...today, send: 'Archive', open: () => menu('More actions for Walk', 'Archive') },
  { name: 'B-11 Today, move to a date (V112 Move dates window)', ...today, records: { ...TODAY_RECORDS, ...ONE_MOVE }, send: 'Move 1 item', kept: ['New date', addDaysIso(TODAY, 20)],
    open: async () => {
      await menu(/ctions for Call the bank/, /pick a date/);
      fireEvent.change(within(await screen.findByRole('dialog')).getByLabelText('New date'), { target: { value: addDaysIso(TODAY, 20) } });
      await within(screen.getByRole('dialog')).findByRole('button', { name: 'Move 1 item' });
    } },
  { name: 'B-12 Gap, archive', ...strengths, send: 'Keep it', open: () => click('Archive Bookkeeping') },
  { name: 'B-13 Stop sharing reflections', ...apps, send: 'Stop sharing', open: () => click(/^Stop sharing reflections/) },
  { name: 'B-13 Stop creating share links', ...apps, send: 'Stop', open: () => click(/^Stop creating share links/) },
  { name: 'B-13 Undo a change', ...apps, send: 'Undo', open: () => click('Undo') },
  { name: 'B-14 Add the wisdom life areas', page: <LifeAreas />, records: { 'POST vision-areas': aVisionArea({ id: 9, name: 'Money' }) }, send: 'Add',
    open: async () => {
      await userEvent.click(screen.getByRole('combobox'));
      await click(/wisdom life areas/, 'option');
    } },
  { name: 'B-15 Undo the last plan', page: <PlanNotice />, send: 'Undo plan only', open: () => click('Undo'),
    records: { 'ai/plan/dreams/5/last-add': { addedAt: TIMES.createdAt, undoUntil: '2099-01-17T09:00:00Z', goals: 1, steps: 2, tasks: 0, coachDream: true } } },
  { name: 'B-16 Issue report, archive', page: <IssueReportsPage />, records: { 'issue-reports': [issue] }, send: 'Confirm',
    open: () => menu('Report actions', 'Archive') },
  { name: 'B-17 Complete the goal anyway', page: <RecordDetail kind="goal" id={1} token="t" variant="page" onClose={() => undefined} />, records: PLAN, send: 'Complete anyway',
    open: () => menu(/^Status: In progress/, 'Completed') },
  { name: 'C-1 What is blocking this task?', page: <RecordDetail kind="task" id={5} token="t" variant="page" onClose={() => undefined} />, records: PLAN, send: 'Mark blocked',
    kept: ['Blocker reason', 'No library access'],
    open: async () => {
      await menu(/^Status: In progress/, 'Blocked');
      await type('Blocker reason', 'No library access');
    } },
  { name: 'Behaviour check, delete my data', page: <BehaviourCheckCard token="t" />, send: 'Delete',
    records: { 'account/behaviour-check': { visible: true, available: true, state: 'READY', learningPercent: 100, pausedUntil: null, collect: true,
      sessionLearns: true, verifyRequired: false, textVersion: '1' } },
    open: () => click('Turn off and delete my data') },
];

describe('an action refused in its dialog (V94, FR-94-40)', () => {
  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() { return undefined; }
      unobserve() { return undefined; }
      disconnect() { return undefined; }
    } as unknown as typeof ResizeObserver;
  });
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it.each(CASES)('$name', async ({ page, records, at, open, send, kept }) => {
    const server = serve(records);
    renderPage(page, at);
    await open();
    server.refuse('The server said no.');
    const before = server.sent.mock.calls.length;
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: send }));
    const dialog = await expectErrorInDialog('The server said no.');
    expect(server.sent.mock.calls.length).toBe(before + 1);
    if (kept) expect(field(kept[0])).toHaveValue(kept[1]);

    server.accept();
    await userEvent.click(dialog.getByRole('button', { name: send }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(alertsSaying('The server said no.')).toEqual([]);
  }, 20_000);
});

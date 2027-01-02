import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as growthApi from '../api/growthApi';
import { FullChainCheck } from '../components/growth/FullChainCheck';
import { MonthlySummaryPanel } from '../components/growth/MonthlySummaryPanel';
import { WeeklySummaryPanel } from '../components/growth/WeeklySummaryPanel';
import { NextDreamStepCard } from '../components/today/NextDreamStepCard';
import { renderPage } from '../test/render';
import type { ChainFullTake, ChainPlan, CriticismEntry, MonthlySummary, NextDreamStep, StepRef, WeeklySummary } from '../types/growth';
import { generateMessageBody, type MessageGeneratorFields } from '../utils/communicationMessageGenerator';
import { ChainPlansPage } from './ChainPlansPage';
import { CriticismLogPage } from './CriticismLogPage';

vi.mock('../api/growthApi');

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
  vi.mocked(growthApi.listEntryTasks).mockResolvedValue([]);
  vi.mocked(growthApi.getEntryPrivacy).mockResolvedValue({
    coachName: null, coachReadsJournals: false, dreamCoachReadsJournals: false, assistantReadsPlan: false,
    assistantReadsReflections: false, assistantReadsCriticism: false, planApps: [], reflectionApps: [], criticismApps: [],
  });
});

const take = (id: number, fear: number): ChainFullTake => ({
  id, takenOn: '2026-12-01', answers: [], focusChain: 'fearScore', scores: [{ chainKey: 'fearScore', number: 2, score: fear }],
});

describe('Barrier change (DC-FR-01)', () => {
  it.each([
    [[5, 8], 'Fear of failure: 8 → 5 · 3 points lower. This barrier is losing its hold.', '8 · 5'],
    [[8, 6], 'Fear of failure: 6 → 8 · 2 points higher. Worth a look in your plan.', '6 · 8'],
    [[7, 7], 'Fear of failure: 7 · Same as your first check.', '7 · 7'],
  ])('reads the takes %j', async ([latest, first], line, history) => {
    vi.mocked(growthApi.getChainFullCheck).mockResolvedValue({ takes: [take(2, latest), take(1, first)], canTake: false, nextRetakeOn: '2026-12-31' });
    renderPage(<FullChainCheck token="token" />);
    expect(await screen.findByText(line)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: `Fear of failure: ${history.replace(' · ', ', ')}` })).toHaveTextContent(history);
  });
});

const plan: ChainPlan = {
  chainKey: 'fearScore', number: 2, focus: true, status: 'NOT_STARTED', innerBlockers: [], scoreHistory: [8, 5],
};

describe('Chain plan prompts (DC-FR-03)', () => {
  it('gives each field its prompt, and opens and closes its example', async () => {
    vi.mocked(growthApi.listChainPlans).mockResolvedValue([plan]);
    renderPage(<ChainPlansPage />);
    expect(await screen.findByText('What do you believe will happen if you try and it does not work?')).toBeInTheDocument();
    expect(screen.getByText('One low-risk try you can finish this week.')).toBeInTheDocument();
    const example = screen.getByText('Send a one-page draft to one person I trust and ask what is unclear.');
    expect(example).not.toBeVisible();
    await userEvent.click(screen.getAllByRole('button', { name: 'Show an example' })[2]);
    expect(example).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Hide example' }));
    expect(example).not.toBeVisible();
  });
});

const step = (id: number, title: string): StepRef => ({ id, code: `S-00${id}`, title, goalTitle: 'Funding', status: 'NOT_STARTED' });
const next = (more: Partial<NextDreamStep> = {}): NextDreamStep => ({
  date: '2026-12-28', dreamId: 3, dreamTitle: 'Open a clinic', step: step(1, 'Call the bank'), goalTitle: 'Funding',
  plannedThisWeek: true, chosen: false, openSteps: [step(1, 'Call the bank'), step(2, 'Write the plan')], hasSteps: true, ...more,
});

describe('Next dream step on Today (DC-FR-05)', () => {
  const card = () => renderPage(<NextDreamStepCard token="token" reloadOn={null} onChanged={vi.fn()} />);

  it('marks the step done, moves on, and can be undone', async () => {
    vi.mocked(growthApi.getNextDreamStep).mockResolvedValueOnce(next()).mockResolvedValue(next({ step: step(2, 'Write the plan') }));
    card();
    await userEvent.click(await screen.findByRole('button', { name: 'Done' }));
    expect(growthApi.saveDailyLog).toHaveBeenCalledWith('token', '2026-12-28', { topStepId: 1, stepDone: true });
    expect(await screen.findByText('S-002 Write the plan')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-28', { stepDone: false });
  });

  it('keeps the step picked with Choose another for the day', async () => {
    vi.mocked(growthApi.getNextDreamStep).mockResolvedValue(next({ plannedThisWeek: false }));
    card();
    expect(await screen.findByText('Not planned for this week')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Choose another' }));
    await userEvent.click(screen.getByRole('menuitem', { name: /Write the plan/ }));
    expect(growthApi.saveDailyLog).toHaveBeenCalledWith('token', '2026-12-28', { topStepId: 2 });
  });

  it.each([
    [{ dreamId: null, dreamTitle: null, step: null, openSteps: [] }, 'Choose your current dream to see your next step.', '/dreams'],
    [{ step: null, openSteps: [] }, 'Every step of Open a clinic is done. Add the next step.', '/dreams/3'],
    [{ step: null, openSteps: [], hasSteps: false }, 'Open a clinic has no steps yet. Add the first one.', '/dreams/3'],
  ])('leads on from an empty card', async (state, words, href) => {
    vi.mocked(growthApi.getNextDreamStep).mockResolvedValue(next(state));
    card();
    expect(await screen.findByRole('link', { name: words })).toHaveAttribute('href', href);
  });
});

describe('The next step on requests (DC-FR-06)', () => {
  const fields: MessageGeneratorFields = {
    recipient: 'Sophea', hook: '', purpose: '', problem: '', wordPicture: '', objectionsAndAnswers: '', socialProof: '',
    valueComparison: '', request: 'reading my draft', expectedOutcome: '', benefitToPartner: '', callToAction: '',
  };

  it('shows after the request, and nothing when empty', () => {
    const body = generateMessageBody({ ...fields, nextStep: 'A short call' }, 'DEFAULT', 'en');
    expect(body.indexOf('next step would be this: a short call')).toBeGreaterThan(body.indexOf('reading my draft'));
    expect(generateMessageBody(fields, 'DEFAULT', 'en')).not.toContain('next step');
  });
});

const week = {
  weekStart: '2026-12-21', weekEnd: '2026-12-27', sundayOpen: true, daysComplete: 0, versesSaved: 0, stepsPlanned: 0, stepsDone: 0,
  minutesOnDream: 135, sessionsDone: 0, partnerUpdates: 0, requests: 0, attempts: 0, criticismEntries: 2, characterEntries: 0,
  openConflicts: 0, openSetbacks: 0, stepsWithoutBackup: [], gapsWithoutSource: [], verses: [],
  engines: { productivity: true, partnering: false, persuasion: false, persistence: false, time: true, used: 2, total: 5 },
  criticismChangesMade: 1,
} satisfies WeeklySummary;

describe('Barriers in the weekly summary (DC-FR-07, DC-FR-08)', () => {
  const panel = () => renderPage(<WeeklySummaryPanel token="token" onWeekChange={vi.fn()} reviewAction={() => null} />);
  const openDreamGroup = async () => userEvent.click(await screen.findByRole('button', { name: /Dream and barriers/ }));

  it('shows each barrier with its change and the week’s actions', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue({
      ...week, chains: [{ chainKey: 'fearScore', number: 2, first: 8, latest: 5, focus: true }], chainActionsDone: 1, chainActionsCount: 2,
    });
    panel();
    await openDreamGroup();
    expect(screen.getByText('Fear of failure (Focus)').nextSibling).toHaveTextContent('8 → 5 · 3 lower');
    expect(screen.getByText('Barrier actions done').nextSibling).toHaveTextContent('1 of 2');
    expect(screen.getByText('2 h 15 min')).toBeInTheDocument();
  });

  it('leads to the full check before the first take, and counts the changes made', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue({ ...week, chains: [] });
    panel();
    await openDreamGroup();
    expect(screen.getByRole('link', { name: 'Take the full check to see your barriers here.' })).toHaveAttribute('href', '/assessment');
    await userEvent.click(screen.getByRole('button', { name: /Setbacks and passion/ }));
    expect(screen.getByText('2 entries · 1 change made')).toBeInTheDocument();
  });
});

describe('Engines this month (DC-FR-09)', () => {
  const month = (used: number): MonthlySummary => ({
    month: '2026-12', versesByLifeArea: [], stepsDone: 0, completeDays: 0, profileRetakeDue: false, chainRetakeDue: false, goalUpdates: [],
    enginesThisMonth: { productivity: used > 0, partnering: used > 0, persuasion: false, persistence: false, time: used > 0, used, total: 5 },
  });

  it.each([
    [3, 'Engines used this month: 3 of 5 (Productivity, Partnering, Time)'],
    [0, 'No engines used yet this month.'],
  ])('says which of %i ran', async (used, words) => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue(month(used));
    renderPage(<MonthlySummaryPanel token="token" reviewAction={() => null} />);
    expect(await screen.findByText(words)).toBeInTheDocument();
  });
});

describe('The day a change was made (DC-FR-08)', () => {
  it('can be changed', async () => {
    const entry: CriticismEntry = {
      id: 4, entryDate: '2026-12-01', whatWasSaid: 'Too slow', saidBy: 'Dara', changePlanned: 'Start earlier',
      changeMadeOn: '2026-12-10', archived: false,
    } as unknown as CriticismEntry;
    vi.mocked(growthApi.listCriticism).mockResolvedValue([entry]);
    renderPage(<CriticismLogPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Change date' }));
    const date = screen.getByLabelText('Made on');
    await userEvent.clear(date);
    await userEvent.type(date, '2026-12-08');
    await userEvent.click(within(date.closest('.MuiStack-root') as HTMLElement).getByRole('button', { name: 'Save date' }));
    await waitFor(() => expect(growthApi.setCriticismChangeMade).toHaveBeenCalledWith('token', 4, true, '2026-12-08'));
  });
});

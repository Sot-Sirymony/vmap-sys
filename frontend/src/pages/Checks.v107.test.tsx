import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as chainAssessmentApi from '../api/chainAssessmentApi';
import * as growthApi from '../api/growthApi';
import { FullChainCheck } from '../components/growth/FullChainCheck';
import { currentLocation, renderPage } from '../test/render';
import type { ChainFullTake } from '../types/growth';
import type { ChainAssessment } from '../types/vision';
import { fullStrength, quickStrength } from '../utils/barrierStrength';
import { FULL_CHECK_STATEMENTS, PROFILE_STATEMENTS } from '../utils/growthContent';
import { AssessmentPage } from './AssessmentPage';
import { ProfileAssessmentPage } from './ProfileAssessmentPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiModuleApi');
vi.mock('../api/chainAssessmentApi');
vi.mock('../api/growthApi');

const quick = (more: Partial<ChainAssessment> = {}): ChainAssessment => ({
  id: 1, takenOn: '2026-08-01', settlingScore: 2, fearScore: 1, criticismScore: 2, visionScore: 3, prioritiesScore: 4, persistenceScore: 5,
  averageScore: 2, ...more,
});
const full = (score: number, id = 1): ChainFullTake => ({
  id, takenOn: '2026-12-01', answers: [], focusChain: 'fearScore', scores: [{ chainKey: 'fearScore', number: 2, score }],
});
const pick = async (statement: string, answer: string) =>
  userEvent.click(within(screen.getByRole('group', { name: statement })).getByRole('button', { name: answer }));

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
  vi.mocked(growthApi.getProfileAssessment).mockResolvedValue({ takes: [], canTake: true } as never);
  vi.mocked(growthApi.getChainFullCheck).mockResolvedValue({ takes: [], canTake: true });
  vi.mocked(chainAssessmentApi.getChainAssessments).mockResolvedValue({ assessments: [], improvementPercent: null, retakeSuggested: false });
});

describe('Answers are kept (FR-107-21)', () => {
  it('offers the answers of an unfinished check, to go on or start again', async () => {
    const first = renderPage(<ProfileAssessmentPage />);
    await screen.findByRole('group', { name: PROFILE_STATEMENTS[0] });
    await pick(PROFILE_STATEMENTS[0], '4');
    await pick(PROFILE_STATEMENTS[2], '2');
    first.unmount();

    const second = renderPage(<ProfileAssessmentPage />);
    expect(await screen.findByText('You answered 2 of 10.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: PROFILE_STATEMENTS[0] })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(within(screen.getByRole('group', { name: PROFILE_STATEMENTS[0] })).getByRole('button', { name: '4' })).toHaveAttribute('aria-pressed', 'true');
    second.unmount();

    const third = renderPage(<ProfileAssessmentPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Start again' }));
    expect(screen.getByText('0 of 10 answered, total so far 0')).toBeInTheDocument();
    third.unmount();
    renderPage(<ProfileAssessmentPage />);
    await screen.findByRole('group', { name: PROFILE_STATEMENTS[0] });
    expect(screen.queryByTestId('check-resume')).not.toBeInTheDocument();
  });

  it('keeps the full check after Cancel, and leaves out answers it cannot have', async () => {
    const first = renderPage(<FullChainCheck token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Take the full check' }));
    await pick(FULL_CHECK_STATEMENTS[0].text, '7');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('You answered 1 of 18.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(screen.getByText('1 of 18 answered')).toBeInTheDocument();
    first.unmount();
    const key = Object.keys(sessionStorage).find((name) => name.endsWith('check:full-check'))!;
    sessionStorage.setItem(key, JSON.stringify([99]));
    renderPage(<FullChainCheck token="token" />);
    expect(await screen.findByRole('button', { name: 'Take the full check' })).toBeInTheDocument();
  });
});

describe('What is missing (FR-107-22)', () => {
  it('names the missing statements and goes to the first', async () => {
    renderPage(<ProfileAssessmentPage />);
    await screen.findByRole('group', { name: PROFILE_STATEMENTS[0] });
    await pick(PROFILE_STATEMENTS[0], '4');
    expect(screen.getByRole('button', { name: 'Still missing: 2, 3, 4, 5, 6 and 4 more' })).toBeInTheDocument();
    for (const index of [1, 2, 4, 5, 6, 7, 8]) await pick(PROFILE_STATEMENTS[index], '3');
    await userEvent.click(screen.getByRole('button', { name: 'Still missing: 4, 10' }));
    expect(within(screen.getByRole('group', { name: PROFILE_STATEMENTS[3] })).getByRole('button', { name: '1' })).toHaveFocus();
    expect(screen.getAllByText('1 = Not like me at all')).toHaveLength(10);
  });
});

describe('Results in words (FR-107-23, FR-107-26, FR-107-27)', () => {
  it.each([[1, 'LOT'], [2, 'LOT'], [3, 'SOME'], [4, 'LITTLE'], [5, 'LITTLE']])('quick check %i', (score, strength) => {
    expect(quickStrength(score)).toBe(strength);
  });
  it.each([[1, 'LITTLE'], [3, 'LITTLE'], [4, 'SOME'], [7, 'SOME'], [8, 'LOT'], [10, 'LOT']])('full check %i', (score, strength) => {
    expect(fullStrength(score)).toBe(strength);
  });

  it('shows the help lines at a hard result until they are closed', async () => {
    vi.mocked(growthApi.getChainFullCheck).mockResolvedValue({ takes: [full(9)], canTake: false, nextRetakeOn: '2026-12-31', helpLines: 'Call 1280' });
    const first = renderPage(<FullChainCheck token="token" />);
    expect(await screen.findByText('Call 1280')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Call 1280')).not.toBeInTheDocument();
    first.unmount();
    const second = renderPage(<FullChainCheck token="token" />);
    expect(await screen.findByText(/Holds you back a lot · 9 of 10/)).toBeInTheDocument();
    expect(screen.queryByTestId('help-lines')).not.toBeInTheDocument();
    second.unmount();
    // The next hard result shows them again, with the default words when the Admin set none.
    vi.mocked(growthApi.getChainFullCheck).mockResolvedValue({ takes: [full(10, 2)], canTake: false, nextRetakeOn: null, helpLines: null });
    renderPage(<FullChainCheck token="token" />);
    expect(await screen.findByText('Talk to your coach or someone you trust.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go to the plan for "Fear of failure"' }));
    expect(currentLocation()).toBe('/chain-plans');
  });

  it('shows no help lines at 8', async () => {
    vi.mocked(growthApi.getChainFullCheck).mockResolvedValue({ takes: [full(8)], canTake: true });
    renderPage(<FullChainCheck token="token" />);
    await screen.findByText(/Holds you back a lot · 8 of 10/);
    expect(screen.queryByTestId('help-lines')).not.toBeInTheDocument();
  });
});

describe('The Assessment page has two parts (FR-107-24)', () => {
  it('opens the statements on request, and leads from the save to the practice', async () => {
    vi.mocked(chainAssessmentApi.getChainAssessments).mockResolvedValue({ assessments: [quick()], improvementPercent: null, retakeSuggested: false });
    vi.mocked(chainAssessmentApi.saveChainAssessment).mockResolvedValue(quick() as never);
    renderPage(<AssessmentPage />);
    expect(await screen.findByRole('heading', { name: 'Quick check: 2 minutes' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Full check' })).toBeInTheDocument();
    expect(screen.getByText(/Taken on 1 Aug 2026/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save assessment' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Take it again' }));
    const barriers = ['Settling for average', 'Fear of failure', 'Avoiding criticism', 'Misplaced priorities', 'Giving up too soon', 'Unclear vision'];
    for (const barrier of barriers.slice(0, 5)) await pick(barrier, '2');
    await userEvent.click(screen.getByRole('button', { name: 'Still missing: Unclear vision' }));
    await pick('Unclear vision', '2');
    await userEvent.click(screen.getByRole('button', { name: 'Save assessment' }));
    await userEvent.click(await screen.findByRole('button', { name: "Go to this week's practice" }));
    expect(screen.getByRole('region', { name: 'Practise this week' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Save assessment' })).not.toBeInTheDocument();
  });

  it('starts again from kept answers with an open form', async () => {
    vi.mocked(chainAssessmentApi.getChainAssessments).mockResolvedValue({ assessments: [quick()], improvementPercent: null, retakeSuggested: false });
    const first = renderPage(<AssessmentPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Take it again' }));
    await pick('Fear of failure', '3');
    first.unmount();
    renderPage(<AssessmentPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Start again' }));
    expect(screen.getByText('0 of 6 answered')).toBeInTheDocument();
  });
});

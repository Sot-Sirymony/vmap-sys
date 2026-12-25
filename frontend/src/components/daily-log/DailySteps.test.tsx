import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dailyPlanApi from '../../api/dailyPlanApi';
import * as goalApi from '../../api/goalApi';
import * as growthApi from '../../api/growthApi';
import * as stepApi from '../../api/stepApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { DailyLogPage } from '../../pages/DailyLogPage';
import { renderPage } from '../../test/render';
import type { DailyLog, TopItem, TopThree } from '../../types/growth';

vi.mock('../../api/growthApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../api/dailyPlanApi');

const verseOfDay = { id: 1, reference: 'Proverbs 24:2', ownWords: 'Choose friends well', ofTheDay: true, verseDate: '2026-12-24' };
const entry = (more = {}) => ({ readDone: true, stepDone: false, routineSeconds: 0, ...more });

function aLog(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: '2026-12-24', today: '2026-12-24', timeZone: 'UTC', timeZoneSaved: true, chapter: 24,
    chapterText: [{ verse: 1, text: 'Do not be envious of evil men.' }, { verse: 2, text: 'For their hearts plot violence.' }],
    entry: null, verseOfDay: null, suggestedStep: null, currentDreamId: null, currentDreamTitle: null,
    read: false, captured: false, planned: false, reflected: false, complete: false, streak: 0, ...overrides,
  };
}

const planned = { read: true, captured: true, planned: true, verseOfDay, entry: entry({ actionText: 'Call my brother' }) };
const task: TopItem = { kind: 'TASK', id: 4, code: 'T-004', title: 'Call the bank', status: 'IN_PROGRESS', position: 1 };
const top = (...items: TopItem[]): TopThree => ({
  date: '2026-12-24', weekStart: '2026-12-21', items, taskDiligencePercent: null, rightThingCount: 0, rightThingFinished: 0,
});

const at = (time: string) => vi.useFakeTimers({ toFake: ['Date'], now: new Date(`2026-12-24T${time}:00Z`) });
const toggle = (number: number) => screen.findByRole('button', { name: new RegExp(`^${number}\\. `) });
const heading = async (number: number) => (await toggle(number)).closest('h2');
const blueButtons = () => [...document.querySelectorAll('.MuiButton-contained.MuiButton-colorPrimary')]
  .filter((button) => !button.closest('[hidden]')).map((button) => button.textContent);

async function openSteps() {
  await screen.findByRole('button', { name: /^1\. / });
  await waitFor(() => expect(growthApi.getTopThree).toHaveBeenCalled());
  return screen.getAllByRole('button').filter((button) => /^\d\. /.test(button.textContent ?? '') && button.getAttribute('aria-expanded') === 'true')
    .map((button) => Number(button.textContent![0]));
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  at('08:00');
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
  vi.mocked(goalApi.listGoals).mockResolvedValue([]);
  vi.mocked(stepApi.listSteps).mockResolvedValue([]);
  vi.mocked(growthApi.getTopThree).mockResolvedValue(top());
  vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the Daily Log, one step at a time (V101 WP2)', () => {
  it('opens at the first step that is not done, with the others as a line in words (AC-101-08)', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({ read: true, captured: true, verseOfDay, streak: 6, entry: entry() }));
    renderPage(<DailyLogPage />);
    expect(await toggle(3)).toHaveAttribute('aria-expanded', 'true');
    expect(await openSteps()).toEqual([3]);
    expect(await toggle(1)).toHaveAccessibleName('1. Read: Proverbs 24 Done');
    expect(await toggle(2)).toHaveAccessibleName('2. Capture: your verse of the day Done: Proverbs 24:2');
    expect(await screen.findByRole('button', { name: '4. Execute: score your top 3 Nothing to score: no top 3 today' })).toBeInTheDocument();
    expect(await toggle(5)).toHaveAccessibleName('5. Reflect: this evening Not done');
    expect(screen.getByText('Today · 2 of 4 done · 6 days in a row')).toBeInTheDocument();
    expect(blueButtons()).toEqual(['Save action']);
    // Opening the page itself does not take the focus.
    expect(document.body).toHaveFocus();
  });

  it('shows the streak from the first day on, with the right word (FR-101-16)', async () => {
    renderPage(<DailyLogPage />);
    expect(await screen.findByText('Today · 0 of 4 done')).toBeInTheDocument();
    vi.mocked(growthApi.saveDailyLog).mockResolvedValue(aLog({ read: true, streak: 1 }));
    await userEvent.click(screen.getByRole('button', { name: 'I have read it' }));
    expect(await screen.findByText('Today · 1 of 4 done · 1 day in a row')).toBeInTheDocument();
  });

  it('goes through the whole day without looking for the next step (AC-101-09, FR-101-09)', async () => {
    renderPage(<DailyLogPage />);
    vi.mocked(growthApi.saveDailyLog).mockResolvedValueOnce(aLog({ read: true, entry: entry() }));
    await userEvent.click(await screen.findByRole('button', { name: /^2 For their hearts/ }));
    expect(blueButtons()).toEqual(['Capture this verse']);
    await userEvent.click(screen.getByRole('button', { name: 'I have read it' }));

    await waitFor(async () => expect(await heading(2)).toHaveFocus());
    expect(await openSteps()).toEqual([2]);
    expect(screen.getByRole('textbox', { name: 'Reference' })).toHaveValue('Proverbs 24:2');
    await userEvent.type(screen.getByRole('textbox', { name: 'In my own words' }), 'Choose friends well');
    vi.mocked(growthApi.createVerse).mockResolvedValue({} as never);
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({ read: true, captured: true, verseOfDay, entry: entry() }));
    await userEvent.click(screen.getByRole('button', { name: 'Save verse' }));

    await waitFor(async () => expect(await heading(3)).toHaveFocus());
    await userEvent.type(screen.getByRole('textbox', { name: 'One action for today from the verse' }), 'Call my brother');
    vi.mocked(growthApi.saveDailyLog).mockResolvedValueOnce(aLog(planned));
    await userEvent.click(screen.getByRole('button', { name: 'Save action' }));

    // Morning and no top 3: Execute is passed over and Reflect waits; the focus stays on the line just done.
    await waitFor(async () => expect(await heading(3)).toHaveFocus());
    expect(await toggle(3)).toHaveAccessibleName('3. Plan: one action for today Done: Call my brother');
    expect(await openSteps()).toEqual([]);

    // AC-101-10: it can still be opened.
    await userEvent.click(await toggle(5));
    vi.mocked(growthApi.saveDailyLog).mockResolvedValueOnce(aLog({
      ...planned, reflected: true, complete: true, streak: 1, entry: entry({ actionText: 'Call my brother', applied: 'PARTLY' }),
    }));
    await userEvent.click(screen.getByRole('button', { name: 'Partly' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save reflection' }));
    expect(await screen.findByText('This day is complete. Well done.')).toBeInTheDocument();
    expect(await toggle(5)).toHaveAccessibleName('5. Reflect: this evening Done: Partly');
  });

  it('opens Reflect by itself from 5 p.m. (D-101-4)', async () => {
    at('17:00');
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog(planned));
    renderPage(<DailyLogPage />);
    await waitFor(async () => expect(await openSteps()).toEqual([5]));
    expect(blueButtons()).toEqual(['Save reflection']);
  });

  it('opens Reflect with the focus from the evening reminder', async () => {
    renderPage(<DailyLogPage />, { route: '/daily-log?part=evening' });
    await waitFor(async () => expect(await heading(5)).toHaveFocus());
    expect(await openSteps()).toEqual([5]);
  });

  it('opens step 2 with the verse from Capture this verse (FR-101-15)', async () => {
    renderPage(<DailyLogPage />);
    const verse = await screen.findByRole('button', { name: '1 Do not be envious of evil men.' });
    expect(screen.queryByRole('button', { name: 'Capture this verse' })).not.toBeInTheDocument();
    await userEvent.click(verse);
    await userEvent.click(screen.getByRole('button', { name: 'Capture this verse' }));
    await waitFor(async () => expect(await heading(2)).toHaveFocus());
    expect(await openSteps()).toEqual([2]);
    expect(screen.getByRole('textbox', { name: 'Reference' })).toHaveValue('Proverbs 24:1');
  });

  it('keeps what was typed when a step is closed, and gives only one step the blue button (FR-101-11)', async () => {
    renderPage(<DailyLogPage />);
    await userEvent.click(await toggle(3));
    expect(await openSteps()).toEqual([1, 3]);
    expect(blueButtons()).toEqual(['I have read it']);
    await userEvent.type(screen.getByRole('textbox', { name: 'One action for today from the verse' }), 'Half a sentence');
    await userEvent.click(await toggle(3));
    expect(screen.queryByRole('textbox', { name: 'One action for today from the verse' })).not.toBeInTheDocument();
    await userEvent.click(await toggle(3));
    expect(screen.getByRole('textbox', { name: 'One action for today from the verse' })).toHaveValue('Half a sentence');
  });

  it('opens and closes nothing while the person types somewhere else (FR-101-09)', async () => {
    let finish: (log: DailyLog) => void = () => undefined;
    vi.mocked(growthApi.saveDailyLog).mockReturnValue(new Promise((resolve) => {
      finish = resolve;
    }));
    renderPage(<DailyLogPage />);
    await userEvent.click(await toggle(3));
    await userEvent.click(screen.getByRole('button', { name: 'I have read it' }));
    const action = screen.getByRole('textbox', { name: 'One action for today from the verse' });
    await userEvent.type(action, 'Call');
    await act(async () => finish(aLog({ read: true })));
    expect(action).toHaveFocus();
    expect(await openSteps()).toEqual([1, 3]);
    expect(await toggle(1)).toHaveAccessibleName('1. Read: Proverbs 24 Done');
  });

  it('shows an error in the step it belongs to, which stays open', async () => {
    vi.mocked(growthApi.saveDailyLog).mockRejectedValue(new Error('Server down'));
    renderPage(<DailyLogPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'I have read it' }));
    const read = (await toggle(1)).closest('section') as HTMLElement;
    expect(await within(read).findByText('Server down')).toBeInTheDocument();
    expect(await openSteps()).toEqual([1]);
  });

  it('opens Execute for a top 3 and goes on to Reflect when it is scored', async () => {
    const scored = { ...task, rightThing: true, quality: 4, finished: true };
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog(planned));
    vi.mocked(growthApi.getTopThree).mockResolvedValue(top(task));
    vi.mocked(growthApi.scoreTopItem).mockResolvedValue(top(scored));
    renderPage(<DailyLogPage />);
    expect(await screen.findByText('Call the bank')).toBeInTheDocument();
    expect(await toggle(4)).toHaveAccessibleName('4. Execute: score your top 3 0 of 1 scored');
    await userEvent.click(within(screen.getByRole('group', { name: 'Finished?' })).getByRole('button', { name: 'Yes' }));
    await waitFor(async () => expect(await toggle(4)).toHaveAccessibleName('4. Execute: score your top 3 1 of 1 scored'));
    // The way on stays the blue button until it is pressed.
    expect(blueButtons()).toEqual(['Done scoring']);
    await userEvent.click(screen.getByRole('button', { name: 'Done scoring' }));
    await waitFor(async () => expect(await heading(5)).toHaveFocus());
    expect(await openSteps()).toEqual([5]);
  });

  it('knows about a top 3 chosen in Plan, and offers Retry when it cannot be loaded', async () => {
    vi.mocked(growthApi.getTopThree).mockRejectedValueOnce(new Error('offline'));
    renderPage(<DailyLogPage />);
    expect(await screen.findByRole('button', { name: /^4\. .*Unable to load your top 3\.$/ })).toBeInTheDocument();
    await userEvent.click(await toggle(4));
    vi.mocked(growthApi.getTopThree).mockResolvedValue(top(task));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: /^4\. .*0 of 1 scored$/ })).toBeInTheDocument();
    vi.mocked(dailyPlanApi.getDailyPlan).mockRejectedValue(new Error('No plan'));
    await userEvent.click(await toggle(3));
    await userEvent.click(screen.getByRole('button', { name: 'Change my top 3' }));
    expect(await screen.findByText('No plan')).toBeInTheDocument();
  });
});

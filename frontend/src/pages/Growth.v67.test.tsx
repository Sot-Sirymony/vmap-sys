import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dailyPlanApi from '../api/dailyPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as stepApi from '../api/stepApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { ApiError } from '../api/apiClient';
import { navGroupsFor } from '../components/layout/nav-items';
import { MonthlySummaryPanel } from '../components/growth/MonthlySummaryPanel';
import { DailyLogTodayCard } from '../components/growth/DailyLogTodayCard';
import { missingWisdomAreas } from '../components/growth/LifeAreaSelect';
import { resetHideWisdom } from '../hooks/useHideWisdom';
import { aDream, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import type { CharacterEntry, DailyLog, MonthlySummary, TopThree, VisionCheck } from '../types/growth';
import { formatDay } from '../utils/formatDay';
import { formatMinutes } from '../utils/formatDuration';
import { CharacterLogPage, lastFourWeeks, qualityOf } from './CharacterLogPage';
import { DailyLogPage } from './DailyLogPage';
import { GrowthMetricsPage } from './GrowthMetricsPage';
import { RelationshipLogPage } from './RelationshipLogPage';
import { VersesPage } from './VersesPage';

vi.mock('../api/growthApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/visionAreaApi');
vi.mock('../api/dailyPlanApi');
vi.mock('../api/dreamApi');

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.clearAllMocks();
  // Eight in the morning of the log's day, so Reflect does not open by itself (D-101-4).
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-02-28T08:00:00Z') });
  resetHideWisdom();
  vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 3, name: 'Health' })]);
  vi.mocked(goalApi.listGoals).mockResolvedValue([]);
  vi.mocked(stepApi.listSteps).mockResolvedValue([]);
});

function aLog(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: '2027-02-28', today: '2027-02-28', timeZone: 'UTC', timeZoneSaved: true, chapter: 28,
    chapterText: [{ verse: 1, text: 'The wicked flee when no one pursues.' }, { verse: 2, text: 'In rebellion, a land has many rulers.' }],
    entry: null, verseOfDay: null, suggestedStep: null, currentDreamId: 7, currentDreamTitle: 'Open a clinic',
    read: false, captured: false, planned: false, reflected: false, complete: false, streak: 2, ...overrides,
  };
}

const top: TopThree = {
  date: '2027-02-28', weekStart: '2027-02-22', taskDiligencePercent: null, rightThingCount: 0, rightThingFinished: 0,
  items: [
    { kind: 'TASK', id: 4, code: 'T-004', title: 'Call the bank', status: 'IN_PROGRESS', position: 1, rightThing: null, quality: null, finished: null },
    { kind: 'STEP', id: 11, code: 'S-011', title: 'Visit the site', status: 'NOT_STARTED', position: 2, rightThing: null, quality: null, finished: null },
  ],
};

describe('Daily Log in five steps (V67 GW-FR-01 to GW-FR-05, GW-FR-09)', () => {
  it('shows five steps, four of them required, and the extra reading of a short month', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({
      extraReading: [{ chapter: 29, lines: [{ verse: 1, text: 'He who is often rebuked.' }] }, { chapter: 30, lines: [] }, { chapter: 31, lines: [] }],
    }));
    vi.mocked(growthApi.getTopThree).mockResolvedValue({ ...top, items: [] });
    renderPage(<DailyLogPage />);
    expect(await screen.findByText('1. Read: Proverbs 28')).toBeInTheDocument();
    expect(screen.getByText('2. Capture: your verse of the day')).toBeInTheDocument();
    expect(screen.getByText('3. Plan: one action for today')).toBeInTheDocument();
    expect(screen.getByText('4. Execute: score your top 3')).toBeInTheDocument();
    expect(screen.getByText('5. Reflect: this evening')).toBeInTheDocument();
    expect(screen.getByText('Today · 0 of 4 done · 2 days in a row')).toBeInTheDocument();
    expect(await screen.findByText('Nothing to score: no top 3 today')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^4\. Execute/ }));
    expect(await screen.findByText('No top 3 for today. Add them in Plan.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Extra reading \(optional\)/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Proverbs 29' }));
    expect(screen.getByText('He who is often rebuked.')).toBeInTheDocument();
  });

  it('captures a verse picked from the chapter with its place in Proverbs', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    vi.mocked(growthApi.getTopThree).mockResolvedValue({ ...top, items: [] });
    vi.mocked(growthApi.createVerse).mockResolvedValue({} as never);
    renderPage(<DailyLogPage />);
    expect(await screen.findByRole('button', { name: /^1\. Read/ })).toHaveAttribute('aria-expanded', 'true');
    const verse = screen.getByRole('button', { name: /^2 / });
    await userEvent.click(verse);
    expect(verse).toHaveAttribute('aria-pressed', 'true');
    // V101 (FR-101-15): the next press opens step 2 with the verse filled in.
    await userEvent.click(screen.getByRole('button', { name: 'Capture this verse' }));
    const form = screen.getByRole('form', { name: 'Verse of the day' });
    expect(within(form).getByRole('textbox', { name: 'Reference' })).toHaveValue('Proverbs 28:2');
    await userEvent.type(within(form).getByRole('textbox', { name: 'In my own words' }), 'Order needs one leader');
    await userEvent.click(within(form).getByRole('button', { name: 'Save verse' }));
    expect(growthApi.createVerse).toHaveBeenCalledWith('token', expect.objectContaining({
      reference: 'Proverbs 28:2', ownWords: 'Order needs one leader', chapter: 28, verseNumber: 2, ofTheDay: true,
    }));
  });

  it('sends no verse location once the reference is typed by hand', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    vi.mocked(growthApi.getTopThree).mockResolvedValue({ ...top, items: [] });
    vi.mocked(growthApi.createVerse).mockResolvedValue({} as never);
    renderPage(<DailyLogPage />);
    expect(await screen.findByRole('button', { name: /^1\. Read/ })).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(screen.getByRole('button', { name: /^1 / }));
    await userEvent.click(screen.getByRole('button', { name: /^2\. Capture/ }));
    const form = screen.getByRole('form', { name: 'Verse of the day' });
    const reference = within(form).getByRole('textbox', { name: 'Reference' });
    await userEvent.clear(reference);
    await userEvent.type(reference, 'Proverbs 3:5');
    expect(screen.getByRole('button', { name: /^1 / })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.type(within(form).getByRole('textbox', { name: 'In my own words' }), 'Trust');
    await userEvent.click(within(form).getByRole('button', { name: 'Save verse' }));
    const request = vi.mocked(growthApi.createVerse).mock.calls[0][1];
    expect(request.reference).toBe('Proverbs 3:5');
    expect(request.chapter).toBeUndefined();
  });

  it('scores a task and ticks a step done with undo in Execute', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    vi.mocked(growthApi.getTopThree).mockResolvedValue(top);
    vi.mocked(growthApi.scoreTopItem).mockResolvedValue(top);
    vi.mocked(stepApi.updateStepStatus).mockResolvedValue({} as never);
    renderPage(<DailyLogPage />);
    const toggle = await screen.findByRole('button', { name: /^4\. Execute/ });
    await userEvent.click(toggle);
    const execute = toggle.closest('section') as HTMLElement;
    await within(execute).findByText('Call the bank');
    await userEvent.click(within(within(execute).getByRole('group', { name: 'Right thing?' })).getByRole('button', { name: 'Yes' }));
    expect(growthApi.scoreTopItem).toHaveBeenCalledWith('token', '2027-02-28', expect.objectContaining({ kind: 'TASK', itemId: 4, rightThing: true }));
    await userEvent.click(within(execute).getByRole('checkbox', { name: 'Done' }));
    expect(stepApi.updateStepStatus).toHaveBeenCalledWith('token', 11, 'COMPLETED');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(stepApi.updateStepStatus).toHaveBeenLastCalledWith('token', 11, 'NOT_STARTED'));
  });

  it('keeps What happened? to 2,000 characters', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({ read: true, captured: true, planned: true }));
    vi.mocked(growthApi.getTopThree).mockResolvedValue({ ...top, items: [] });
    vi.mocked(growthApi.saveDailyLog).mockResolvedValue(aLog());
    renderPage(<DailyLogPage />);
    // From 5 p.m. Reflect opens by itself (V67), so press it only while it is closed.
    const reflect = await screen.findByRole('button', { name: /^5\. Reflect/ });
    if (reflect.getAttribute('aria-expanded') !== 'true') await userEvent.click(reflect);
    const box = await screen.findByRole('textbox', { name: 'What happened? (optional)' });
    fireEvent.change(box, { target: { value: 'x'.repeat(2001) } });
    expect(screen.getByText('Keep it to 2,000 characters.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save reflection' })).toBeDisabled();
    fireEvent.change(box, { target: { value: 'A calm talk' } });
    expect(screen.getByText('11 / 2,000')).toBeInTheDocument();
  });
});

describe('Character Log choices and last 4 weeks (V67 GW-FR-06, GW-FR-07)', () => {
  const entry = (id: number, quality: string, entryDate: string): CharacterEntry => ({ id, quality, situation: 'At work', entryDate });

  it('matches the four qualities with case ignored', () => {
    expect(qualityOf(' honesty ')).toBe('Honesty');
    expect(qualityOf('Patience')).toBeNull();
  });

  it('counts the last 28 days and breaks ties in the fixed order', () => {
    const result = lastFourWeeks([
      entry(1, 'Honesty', '2027-02-28'), entry(2, 'kindness', '2027-02-01'), entry(3, 'Patience', '2027-02-10'),
      entry(4, 'Generosity', '2027-01-31'), entry(5, 'Graciousness', '2027-02-20'),
    ], '2027-02-28');
    expect(result.counts).toEqual({ Honesty: 1, Kindness: 1, Generosity: 0, Graciousness: 1 });
    expect(result.other).toBe(1);
    expect(result.least).toBe('Generosity');
    expect(lastFourWeeks([], '2027-02-28')).toMatchObject({ any: false, least: 'Honesty' });
  });

  it('asks for the quality when Other is picked, and saves the written one', async () => {
    vi.mocked(growthApi.listCharacter).mockResolvedValue([]);
    vi.mocked(growthApi.createCharacter).mockResolvedValue({} as never);
    renderPage(<CharacterLogPage />);
    expect(await screen.findByText('Log a quality to see your last 4 weeks.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Log a moment' }));
    await userEvent.click(screen.getByRole('combobox', { name: /Quality I practised/ }));
    await userEvent.click(screen.getByRole('option', { name: 'Other' }));
    await userEvent.type(screen.getByRole('textbox', { name: /The situation/ }), 'Late bus');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Write the quality, or pick one of the four.')).toBeInTheDocument();
    expect(growthApi.createCharacter).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Other quality' }), 'Patience');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.createCharacter).toHaveBeenCalledWith('token', expect.objectContaining({ quality: 'Patience', situation: 'Late bus' }));
    const request = vi.mocked(growthApi.createCharacter).mock.calls[0][1] as unknown as Record<string, unknown>;
    expect(request.qualityChoice).toBeUndefined();
  });

  it('opens an old entry on its matching choice and shows the last 4 weeks', async () => {
    const today = new Date().toISOString().slice(0, 10);
    vi.mocked(growthApi.listCharacter).mockResolvedValue([entry(1, 'kindness', today)]);
    vi.mocked(growthApi.updateCharacter).mockResolvedValue({} as never);
    renderPage(<CharacterLogPage />);
    const card = await screen.findByRole('region', { name: 'Your last 4 weeks' });
    expect(within(card).getByText('Kindness: 1')).toBeInTheDocument();
    expect(within(card).getByText('Least practised: Honesty. Practise it this week?')).toBeInTheDocument();
    expect(screen.getByText('Kindness: At work')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('combobox', { name: /Quality I practised/ })).toHaveTextContent('Kindness');
    expect(screen.queryByRole('textbox', { name: 'Other quality' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.updateCharacter).toHaveBeenCalledWith('token', 1, expect.objectContaining({ quality: 'Kindness' }));
  });
});

describe('Relationship Log Outcome (V67 GW-FR-08)', () => {
  it('asks for an optional Outcome only once Resolved is chosen, and shows it', async () => {
    vi.mocked(growthApi.listRelationships).mockResolvedValue([{
      id: 2, entryDate: '2027-02-01', person: 'Dara', whatHappened: 'Argued', listenedFirst: true, answeredGently: true,
      admittedPart: true, didGood: true, status: 'RESOLVED', outcome: 'We agreed a budget',
    }]);
    vi.mocked(growthApi.createRelationship).mockResolvedValue({} as never);
    renderPage(<RelationshipLogPage />);
    expect(await screen.findByText('Outcome: We agreed a budget')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Log a moment' }));
    expect(screen.queryByRole('textbox', { name: 'Outcome (optional)' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Person/ }), 'Sokha');
    await userEvent.type(screen.getByRole('textbox', { name: /What happened/ }), 'Late again');
    await userEvent.click(screen.getByRole('combobox', { name: /Status/ }));
    await userEvent.click(screen.getByRole('option', { name: 'Resolved' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Outcome (optional)' }), 'Said sorry');
    expect(screen.getByText('10 / 2,000')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(growthApi.createRelationship).toHaveBeenCalledWith('token', expect.objectContaining({ status: 'RESOLVED', outcome: 'Said sorry' }));
  });

  it('sends no outcome while the entry is open', async () => {
    vi.mocked(growthApi.listRelationships).mockResolvedValue([]);
    vi.mocked(growthApi.createRelationship).mockResolvedValue({} as never);
    renderPage(<RelationshipLogPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Log a moment' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Person/ }), 'Sokha');
    await userEvent.type(screen.getByRole('textbox', { name: /What happened/ }), 'Late again');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const request = vi.mocked(growthApi.createRelationship).mock.calls[0][1] as unknown as Record<string, unknown>;
    expect(request.status).toBe('OPEN');
    expect('outcome' in request).toBe(false);
  });
});

describe('Verse Library and the five wisdom life areas (V67 GW-FR-03, GW-FR-04)', () => {
  it('shows the verse text and adds only the missing wisdom areas after asking', async () => {
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 3, name: 'work' })]);
    vi.mocked(growthApi.listVerses).mockResolvedValue([{
      id: 1, reference: 'Proverbs 16:3', ownWords: 'Plan with God', ofTheDay: false, verseDate: '2027-02-01',
      chapter: 16, verseNumber: 3, verseText: 'Commit your deeds to Yahweh.',
    }]);
    vi.mocked(visionAreaApi.createVisionArea).mockImplementation(async (_token, request) => aVisionArea({ id: 9, name: request.name }));
    renderPage(<VersesPage />);
    expect(await screen.findByText('Commit your deeds to Yahweh.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Life area' }));
    await userEvent.click(screen.getByRole('option', { name: '+ Add the five wisdom life areas' }));
    expect(screen.getByText('Add Money, Relationships, Character and Faith as life areas? You already have Work.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(visionAreaApi.createVisionArea).toHaveBeenCalledTimes(4));
    expect(visionAreaApi.createVisionArea).toHaveBeenCalledWith('token', { name: 'Money', priority: 'MEDIUM', status: 'ACTIVE' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Life area' }));
    expect(screen.queryByRole('option', { name: '+ Add the five wisdom life areas' })).not.toBeInTheDocument();
  });

  it('lists the missing wisdom areas with case ignored', () => {
    expect(missingWisdomAreas([{ name: 'FAITH' }, { name: 'Money ' }])).toEqual(['Work', 'Relationships', 'Character']);
  });
});

describe('Update your vision and Focus next month (V67 GW-FR-11, GW-FR-16)', () => {
  const check: VisionCheck = {
    dreamId: 7, dreamTitle: 'Open a clinic', description: 'A small clinic', successDefinition: '50 patients a week', targetDate: '2028-01-01',
    stillFits: null, checkedOn: null, nextMonthFocus: null, open: true, opensOn: '2027-04-30',
  };
  const month = (visionCheck: VisionCheck | null): MonthlySummary => ({
    month: '2027-04', versesByLifeArea: [], taskDiligencePercent: null, stepsDone: 0, completeDays: 0, profileRetakeDue: false,
    chainRetakeDue: false, goalUpdates: [], visionCheck,
  });

  it('confirms the vision and saves the focus', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue(month(check));
    vi.mocked(growthApi.checkVision).mockResolvedValue(month({ ...check, stillFits: true, checkedOn: '2027-04-30' }));
    vi.mocked(growthApi.saveMonthFocus).mockResolvedValue(month({ ...check, stillFits: true, checkedOn: '2027-04-30', nextMonthFocus: 'Find a site' }));
    renderPage(<MonthlySummaryPanel token="token" onStartReview={vi.fn()} />);
    const card = await screen.findByRole('region', { name: 'Update your vision' });
    expect(within(card).getByText('Success looks like: 50 patients a week')).toBeInTheDocument();
    expect(within(card).getByText('Target date: 1 Jan 2028')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'It still fits' }));
    expect(growthApi.checkVision).toHaveBeenCalledWith('token', '2027-04', true);
    expect(await screen.findByText('You confirmed your vision on 30 Apr 2027.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(screen.getByRole('button', { name: 'It still fits' })).toBeEnabled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Focus next month (optional)' }), 'Find a site');
    await userEvent.click(screen.getByRole('button', { name: 'Save focus' }));
    expect(growthApi.saveMonthFocus).toHaveBeenCalledWith('token', '2027-04', 'Find a site');
    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('records an update only once the edited dream is saved', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue(month(check));
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 7, title: 'Open a clinic' })]);
    vi.mocked(dreamApi.updateDream).mockResolvedValue(aDream({ id: 7 }));
    vi.mocked(growthApi.checkVision).mockResolvedValue(month({ ...check, stillFits: false, checkedOn: '2027-04-30' }));
    renderPage(<MonthlySummaryPanel token="token" onStartReview={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit the dream' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(growthApi.checkVision).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Edit the dream' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit the dream' });
    const success = await within(dialog).findByRole('textbox', { name: 'What will success look like?' });
    await userEvent.clear(success);
    await userEvent.type(success, '80 patients a week');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 7, expect.objectContaining({ id: 7, successDefinition: '80 patients a week' }));
    await waitFor(() => expect(growthApi.checkVision).toHaveBeenCalledWith('token', '2027-04', false));
    expect(await screen.findByText('You updated your vision on 30 Apr 2027.')).toBeInTheDocument();
  });

  it('waits for the last day, and asks for a current dream', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValueOnce(month({ ...check, open: false }));
    const { unmount } = renderPage(<MonthlySummaryPanel token="token" onStartReview={vi.fn()} />);
    expect(await screen.findByRole('button', { name: 'It still fits' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Edit the dream' })).toBeDisabled();
    expect(screen.getAllByText('Opens on 30 Apr 2027')).toHaveLength(2);
    expect(screen.getByRole('textbox', { name: 'Focus next month (optional)' })).toBeDisabled();
    unmount();
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValueOnce(month({ ...check, dreamId: null }));
    renderPage(<MonthlySummaryPanel token="token" onStartReview={vi.fn()} />);
    expect(await screen.findByText(/Choose a current dream to review your vision\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Dreams' })).toHaveAttribute('href', '/dreams');
  });

  it('shows a save error and keeps the focus to 500 characters', async () => {
    vi.mocked(growthApi.getMonthlySummary).mockResolvedValue(month(check));
    vi.mocked(growthApi.checkVision).mockRejectedValue(new Error('Choose a current dream to review your vision.'));
    renderPage(<MonthlySummaryPanel token="token" onStartReview={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'It still fits' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a current dream to review your vision.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Focus next month (optional)' }), { target: { value: 'x'.repeat(501) } });
    expect(screen.getByText('Keep it to 500 characters.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save focus' })).toBeDisabled();
  });
});

describe('Growth metrics (V67 GW-FR-14)', () => {
  it('shows each figure against its target, and too few users', async () => {
    vi.mocked(growthApi.getGrowthMetrics).mockResolvedValue({
      month: '2027-03', updatedAt: '2027-04-02T00:00:00Z', activeUsers: 12,
      sections: [
        { key: 'wisdom', metrics: [
          { key: 'habit', value: 75, unit: 'PERCENT', target: 70, atMost: false, met: true, tooFew: false, base: 12 },
          { key: 'routineTime', value: 12.5, unit: 'MINUTES', target: 10, atMost: true, met: false, tooFew: false, base: 12 },
          { key: 'reflection', value: null, unit: 'PERCENT', target: 60, atMost: false, met: null, tooFew: true, base: 4 },
        ] },
        { key: 'shared', metrics: [{ key: 'activeUsers', value: 12, unit: 'COUNT', target: 40, atMost: false, met: false, tooFew: false, base: 12 }] },
      ],
    });
    renderPage(<GrowthMetricsPage />);
    const wisdom = await screen.findByRole('region', { name: 'Wisdom' });
    expect(within(wisdom).getByText('75%')).toBeInTheDocument();
    expect(within(wisdom).getByText('Target met')).toBeInTheDocument();
    expect(within(wisdom).getByText('12.5 min')).toBeInTheDocument();
    expect(within(wisdom).getByText('Target: ≤ 10 min')).toBeInTheDocument();
    expect(within(wisdom).getByText('Too few users (fewer than 10)')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Shared' })).toBeInTheDocument();
    expect(screen.getByText(/Active users: 12/)).toBeInTheDocument();
  });

  it('says so when the user has no access', async () => {
    vi.mocked(growthApi.getGrowthMetrics).mockRejectedValue(new ApiError('Forbidden', 403));
    renderPage(<GrowthMetricsPage />);
    expect(await screen.findByText('You do not have access to this page.')).toBeInTheDocument();
  });
});

describe('Hide the wisdom tools (V67 GW-FR-15)', () => {
  it('drops the Wisdom-based management group from the sidebar', () => {
    const user = { id: 1, fullName: 'A', email: 'a@b.c', role: 'USER', permissions: [] } as never;
    const ids = (hide: boolean) => navGroupsFor(user, hide).map((group) => group.id);
    expect(ids(false)).toContain('wisdom');
    expect(ids(true)).not.toContain('wisdom');
  });

  it('hides the Daily Log card on Today', async () => {
    vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: true });
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    renderPage(<DailyLogTodayCard token="hidden" />);
    await waitFor(() => expect(growthApi.getGrowthSettings).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Daily Log' })).not.toBeInTheDocument());
  });
});

describe('V67 formatting helpers', () => {
  it('writes days and durations the same in every time zone', () => {
    expect(formatDay('2027-04-30')).toBe('30 Apr 2027');
    expect(formatDay(null)).toBe('');
    expect(formatDay('soon')).toBe('soon');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(120)).toBe('2 h');
    expect(formatMinutes(90)).toBe('1 h 30 min');
  });
});

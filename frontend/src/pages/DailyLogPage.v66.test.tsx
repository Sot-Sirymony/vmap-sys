import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as stepApi from '../api/stepApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { aGoal, aStep, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { DailyLog } from '../types/growth';
import { DailyLogPage } from './DailyLogPage';

vi.mock('../api/growthApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/visionAreaApi');

function aLog(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: '2026-12-16', today: '2026-12-16', timeZone: 'UTC', timeZoneSaved: true, chapter: 16,
    chapterText: [{ verse: 1, text: 'The plans of the heart belong to man.' }],
    entry: null, verseOfDay: null, suggestedStep: null, currentDreamId: 7, currentDreamTitle: 'Open a clinic',
    read: false, captured: false, planned: false, reflected: false, complete: false, streak: 2, ...overrides,
  };
}

const stepRef = { id: 11, code: 'S-011', title: 'Visit the site', goalTitle: 'Find a building', status: 'NOT_STARTED' };

/** V101: a step is opened by its heading. */
async function openStep(name: RegExp) {
  await userEvent.click(await screen.findByRole('button', { name }));
}

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.clearAllMocks();
  // Eight in the morning, so Reflect does not open by itself (D-101-4).
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T08:00:00Z') });
  vi.mocked(growthApi.getTopThree).mockResolvedValue({
    date: '2026-12-16', weekStart: '2026-12-14', items: [], taskDiligencePercent: null, rightThingCount: 0, rightThingFinished: 0,
  });
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 3, name: 'Health' })]);
  vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 2, dreamId: 7 }), aGoal({ id: 5, dreamId: 8 })]);
  vi.mocked(stepApi.listSteps).mockResolvedValue([
    aStep({ id: 12, code: 'S-012', title: 'Call the owner', goalId: 2 }),
    aStep({ id: 13, code: 'S-013', title: 'Finished one', goalId: 2, status: 'COMPLETED' }),
    aStep({ id: 14, code: 'S-014', title: 'Other dream', goalId: 5 }),
  ]);
});

describe('DailyLogPage (GS-FR-08 to GS-FR-14)', () => {
  it('saves the browser time zone first, then reads the chapter', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({ timeZoneSaved: false }));
    vi.mocked(growthApi.saveTimeZone).mockResolvedValue(aLog({ timeZone: 'Asia/Phnom_Penh' }));
    vi.mocked(growthApi.saveDailyLog).mockResolvedValue(aLog({ read: true }));
    renderPage(<DailyLogPage />);
    expect(await screen.findByText('1. Read: Proverbs 16')).toBeInTheDocument();
    expect(growthApi.saveTimeZone).toHaveBeenCalledWith('token', expect.any(String));
    expect(screen.getByText('The plans of the heart belong to man.')).toBeInTheDocument();
    expect(screen.getByText('Today · 0 of 4 done · 2 days in a row')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'I have read it' }));
    expect(growthApi.saveDailyLog).toHaveBeenCalledWith('token', '2026-12-16', expect.objectContaining({ readDone: true, addRoutineSeconds: expect.any(Number) }));
    expect(await screen.findByRole('button', { name: /^1\. Read: Proverbs 16 Done$/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('saves the verse of the day in my own words', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    vi.mocked(growthApi.createVerse).mockResolvedValue({} as never);
    renderPage(<DailyLogPage />);
    await openStep(/^2\. Capture/);
    const form = await screen.findByRole('form', { name: 'Verse of the day' });
    const reference = within(form).getByRole('textbox', { name: 'Reference' });
    expect(reference).toHaveValue('Proverbs 16:');
    await userEvent.type(reference, '3');
    await userEvent.type(within(form).getByRole('textbox', { name: 'In my own words' }), 'Give my work to God');
    await userEvent.click(within(form).getByRole('combobox', { name: 'Life area' }));
    await userEvent.click(screen.getByRole('option', { name: 'Health' }));
    await userEvent.type(within(form).getByRole('textbox', { name: 'Why it matters to me' }), 'I worry');
    await userEvent.click(within(form).getByRole('button', { name: 'Save verse' }));
    expect(growthApi.createVerse).toHaveBeenCalledWith('token', {
      reference: 'Proverbs 16:3', ownWords: 'Give my work to God', visionAreaId: 3, whyMatters: 'I worry', ofTheDay: true, verseDate: '2026-12-16',
    });
    await waitFor(() => expect(growthApi.getDailyLog).toHaveBeenCalledTimes(2));
  });

  it('shows a verse save error', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    vi.mocked(growthApi.createVerse).mockRejectedValue(new Error('One verse of the day only'));
    renderPage(<DailyLogPage />);
    await openStep(/^2\. Capture/);
    const form = await screen.findByRole('form', { name: 'Verse of the day' });
    await userEvent.type(within(form).getByRole('textbox', { name: 'In my own words' }), 'x');
    await userEvent.click(within(form).getByRole('button', { name: 'Save verse' }));
    expect(await screen.findByText('One verse of the day only')).toBeInTheDocument();
  });

  it('plans the action, uses the suggested step and picks another step of the current dream', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({ suggestedStep: stepRef }));
    vi.mocked(growthApi.saveDailyLog).mockResolvedValue(aLog({ suggestedStep: stepRef }));
    renderPage(<DailyLogPage />);
    await openStep(/^3\. Plan/);
    expect(await screen.findByText('Suggested: S-011 Visit the site · Find a building')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use this step' }));
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ topStepId: 11 }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Choose another step' }));
    const options = screen.getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual(['S-012 Call the owner']);
    await userEvent.click(screen.getByRole('option', { name: 'S-012 Call the owner' }));
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ topStepId: 12 }));
    await userEvent.type(await screen.findByRole('textbox', { name: 'One action for today from the verse' }), 'Write the plan');
    await userEvent.click(screen.getByRole('button', { name: 'Save action' }));
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ actionText: 'Write the plan' }));
  });

  it('marks the chosen step done, logs minutes and reflects in the evening', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({
      read: true, captured: true, planned: true,
      verseOfDay: { id: 1, reference: 'Proverbs 16:3', ownWords: 'Give my work to God', visionAreaName: 'Health', whyMatters: 'I worry',
        ofTheDay: true, verseDate: '2026-12-16' },
      entry: { readDone: true, actionText: 'Write the plan', topStep: stepRef, stepDone: false, routineSeconds: 30 },
    }));
    vi.mocked(growthApi.saveDailyLog).mockResolvedValue(aLog({ complete: true, reflected: true }));
    renderPage(<DailyLogPage />);
    await openStep(/^3\. Plan/);
    await openStep(/^5\. Reflect/);
    expect(await screen.findByText('S-011 Visit the site · Find a building')).toBeInTheDocument();
    expect(screen.getByText('Verse: Proverbs 16:3: Give my work to God')).toBeInTheDocument();
    expect(screen.getByText('Action: Write the plan')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark the step done' }));
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ stepDone: true }));
  });

  it('saves minutes and the reflection', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({
      entry: { readDone: true, actionText: 'Write the plan', topStep: stepRef, stepDone: false, routineSeconds: 30 },
    }));
    vi.mocked(growthApi.saveDailyLog).mockImplementation(async () => aLog({
      entry: { readDone: true, actionText: 'Write the plan', topStep: stepRef, stepDone: false, routineSeconds: 30 },
    }));
    renderPage(<DailyLogPage />);
    await openStep(/^3\. Plan/);
    await openStep(/^5\. Reflect/);
    await userEvent.type(await screen.findByRole('spinbutton', { name: 'Minutes on the dream' }), '45');
    await userEvent.click(screen.getByRole('button', { name: 'Save minutes' }));
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ minutes: 45 }));
    const save = screen.getByRole('button', { name: 'Save reflection' });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Partly' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Lesson' }), ' Start earlier ');
    await userEvent.click(save);
    expect(growthApi.saveDailyLog).toHaveBeenLastCalledWith('token', '2026-12-16', expect.objectContaining({ applied: 'PARTLY', lesson: 'Start earlier' }));
  });

  it('shows a complete past day, the no-dream hint and a save error', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({
      date: '2026-12-10', complete: true, read: true, currentDreamId: null, currentDreamTitle: null,
    }));
    renderPage(<DailyLogPage />, { route: '/daily-log?date=2026-12-10' });
    expect(await screen.findByText('2026-12-10 · 1 of 4 done · 2 days in a row')).toBeInTheDocument();
    await openStep(/^3\. Plan/);
    await openStep(/^5\. Reflect/);
    expect(growthApi.getDailyLog).toHaveBeenCalledWith('token', '2026-12-10');
    expect(screen.getByText('This day is complete. Well done.')).toBeInTheDocument();
    expect(screen.getByText('Choose a current dream to get a dream step here.')).toBeInTheDocument();
    vi.mocked(growthApi.saveDailyLog).mockRejectedValue(new Error('Cannot change an old day'));
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save reflection' }));
    expect(await screen.findByText('Cannot change an old day')).toBeInTheDocument();
  });

  it('says when no step is planned this week and opens the verse library', async () => {
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
    renderPage(<DailyLogPage />);
    await openStep(/^3\. Plan/);
    expect(await screen.findByText(/No step is planned for this week/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Verse Library' }));
    expect(currentLocation()).toBe('/verses');
  });

  it('shows a load error', async () => {
    vi.mocked(growthApi.getDailyLog).mockRejectedValue(new Error('Server down'));
    renderPage(<DailyLogPage />);
    expect(await screen.findByText('Server down')).toBeInTheDocument();
  });
});

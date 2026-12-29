import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDailyPlan, getTodayPreferences } from '../api/dailyPlanApi';
import { getAiStatus } from '../api/aiApi';
import { listSlippingSteps } from '../api/aiPlanApi';
import { listMyCoachComments } from '../api/cohortApi';
import { getReminderDevices } from '../api/reminderDeviceApi';
import { addDaysIso } from '../components/today/todayModel';
import { ArchiveProvider } from '../context/ArchiveContext';
import { ToastProvider } from '../context/ToastContext';
import type { DailyPlan, DailyPlanItem } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { TodayPage } from './TodayPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { fullName: 'Me' } }) }));
const look = vi.hoisted(() => ({ style: 'modern', accent: 'blue', highContrast: false }));
vi.mock('../context/ThemeModeContext', () => ({
  useThemeSettings: () => ({ settings: { interfaceStyle: look.style, accent: look.accent, highContrast: look.highContrast }, resolvedMode: 'light' }),
}));
vi.mock('../api/dailyPlanApi', () => ({
  getDailyPlan: vi.fn(), saveAttitudeCheckIn: vi.fn(), saveDailyFocus: vi.fn(),
  getTodayPreferences: vi.fn(), saveTodayPreferences: vi.fn(),
}));
vi.mock('../api/followUpApi', () => ({ listFollowUps: vi.fn().mockResolvedValue([]) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../api/aiPlanApi', () => ({ listSlippingSteps: vi.fn() }));
vi.mock('../api/cohortApi', () => ({ listMyCoachComments: vi.fn() }));
vi.mock('../api/reminderDeviceApi', () => ({ getReminderDevices: vi.fn() }));
vi.mock('../components/common/CoachCommentsCard', () => ({ CoachCommentsCard: () => null }));

const TODAY = localDateIso();
const task: DailyPlanItem = { kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', owner: 'Me', priority: 'CRITICAL', dueDate: TODAY, status: 'NOT_STARTED', overdue: false, dreamId: 1, dreamTitle: 'Own a home', progressPercent: 0 };
const late: DailyPlanItem = { ...task, id: 8, code: 'T-008', title: 'Compare loans', dueDate: addDaysIso(TODAY, -2), overdue: true };
const plan: DailyPlan = {
  date: TODAY, items: [task, late], late: [late], dueToday: [task], doneToday: [], nextDue: null,
  dailyReviewId: null, attitude: null, habits: [], weeklyReviewDue: false, lastWeeklyReviewDate: null, undatedStepCount: 0,
};

const renderPage = () => render(<MemoryRouter><ToastProvider><ArchiveProvider><TodayPage /></ArchiveProvider></ToastProvider></MemoryRouter>);
const solidButtons = () => [...document.querySelectorAll('.MuiButton-contained')].map((button) => button.textContent);

describe('TodayPage (BRD 131)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    look.style = 'modern';
    look.accent = 'blue';
    look.highContrast = false;
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${TODAY}T09:00:00`));
    vi.mocked(getDailyPlan).mockResolvedValue(plan);
    vi.mocked(getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
    vi.mocked(listSlippingSteps).mockResolvedValue([]);
    vi.mocked(getReminderDevices).mockResolvedValue({ nowhere: false, notArriving: false } as never);
    vi.mocked(listMyCoachComments).mockResolvedValue([]);
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: [], startOnToday: false });
  });
  afterEach(() => vi.useRealTimers());

  it('shows only an indicator\'s group on a press, and all again (FR-131-10)', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: '1 late' }));

    expect(screen.getByRole('region', { name: 'Late (1)' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Due today (1)' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show all groups' }));
    expect(screen.getByRole('region', { name: 'Due today (1)' })).toBeInTheDocument();
  });

  it('says that there is nothing under an indicator that counts 0 (FR-131-10)', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: '0 stuck' }));
    expect(screen.getByText('Nothing here.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '0 stuck' }));
    expect(screen.queryByText('Nothing here.')).not.toBeInTheDocument();
  });

  it('remembers a folded group for the day (D-131-7)', async () => {
    const first = renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Late (1)' }));
    expect(screen.queryByText('Compare loans')).not.toBeInTheDocument();
    first.unmount();

    renderPage();
    expect(await screen.findByRole('button', { name: 'Late (1)' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Due today (1)' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('puts the workspace before the practice column, and Close the day after both (FR-131-01, FR-131-03)', async () => {
    renderPage();
    const work = (await screen.findByRole('heading', { name: 'Your day' })).closest('.today-work')!;
    const side = document.querySelector('.today-side')!;
    const close = screen.getByTestId('close-the-day');
    expect(work.compareDocumentPosition(side) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(side.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(side as HTMLElement).getByRole('region', { name: 'Check-in' })).toBeInTheDocument();
  });

  it('leaves the practice column empty when its blocks are turned off (FR-131-04)', async () => {
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: ['DAILY_LOG', 'CHECK_IN', 'HABITS', 'WEEK'], startOnToday: false });
    renderPage();
    await screen.findByRole('heading', { name: 'Your day' });
    await vi.waitFor(() => expect(document.querySelector('.today-side')!.childElementCount).toBe(0));
  });

  it('has one solid button, Plan my day in the morning and Close the day from 17:00 (D-131-5)', async () => {
    const morning = renderPage();
    await screen.findByTestId('plan-invite');
    expect(solidButtons()).toEqual(['Plan my day']);
    morning.unmount();

    vi.setSystemTime(new Date(`${TODAY}T18:00:00`));
    renderPage();
    await screen.findByTestId('plan-invite');
    expect(solidButtons()).toEqual(['Close the day']);
  });

  it('uses its own colours in Modern only, and never over a chosen accent or High contrast (D-131-3)', async () => {
    const own = renderPage();
    await screen.findByTestId('today-hero');
    expect(document.querySelector('.today-look')).not.toBeNull();
    expect(document.documentElement.dataset.todayLook).toBe('on');
    own.unmount();
    expect(document.documentElement.dataset.todayLook).toBeUndefined();

    for (const change of [{ accent: 'teal' }, { highContrast: true }, { style: 'classic' }]) {
      Object.assign(look, { style: 'modern', accent: 'blue', highContrast: false }, change);
      const other = renderPage();
      await screen.findByTestId('today-hero');
      expect(document.querySelector('.today-look')).toBeNull();
      other.unmount();
    }
  });
});

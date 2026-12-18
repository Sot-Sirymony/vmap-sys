import { screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as growthApi from '../../api/growthApi';
import { resetHideWisdom } from '../../hooks/useHideWisdom';
import { renderPage } from '../../test/render';
import type { GrowthDashboard, WeeklySummary } from '../../types/growth';
import { GrowthDashboardPanel } from './GrowthDashboardPanel';

vi.mock('../../api/growthApi');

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
});

const emptyWeek = { daysComplete: 0, taskDiligencePercent: null, stepsPlanned: 0, stepsDone: 0, stepsDonePercent: null } as unknown as WeeklySummary;

function aDashboard(weeks: GrowthDashboard['weeks']): GrowthDashboard {
  return {
    currentDreamId: 7, currentDreamTitle: 'Open a clinic',
    launchStage: { stage: 'CLIMB', goalsDone: 0, goalsTotal: 0, percent: 0 },
    thisWeek: emptyWeek, streak: 0, longestStreak: 0,
    wisdom: [], mentoring: [], dreamConversion: [],
    profileBand: null, focusChain: null, weeks,
  } as unknown as GrowthDashboard;
}

// Design review FINDING-008: twelve empty weeks drew bare axes above the day's tasks.
describe('GrowthDashboardPanel with nothing to chart', () => {
  it('says so in words instead of drawing empty charts', async () => {
    vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue(aDashboard([
      { weekStart: '2026-12-07', taskDiligencePercent: null, stepsDonePercent: null, completeDays: 0 },
      { weekStart: '2026-12-14', taskDiligencePercent: null, stepsDonePercent: null, completeDays: 0 },
    ] as GrowthDashboard['weeks']));
    renderPage(<GrowthDashboardPanel token="empty-token" />);

    expect(await screen.findByText('No complete Daily Log days in the last 12 weeks yet.', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the Daily Log' })).toHaveAttribute('href', '/daily-log');
    expect(screen.getByText('Nothing to chart yet. Lines appear once a week has planned steps or tasks.')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Complete Daily Log days per week, last 12 weeks' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Task diligence and steps done, by week' })).not.toBeInTheDocument();
  });

  it('draws each chart once its own data exists', async () => {
    vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue(aDashboard([
      { weekStart: '2026-12-07', taskDiligencePercent: null, stepsDonePercent: null, completeDays: 2 },
      { weekStart: '2026-12-14', taskDiligencePercent: null, stepsDonePercent: null, completeDays: 0 },
    ] as GrowthDashboard['weeks']));
    renderPage(<GrowthDashboardPanel token="routine-token" />);

    expect(await screen.findByRole('img', { name: 'Complete Daily Log days per week, last 12 weeks' })).toBeInTheDocument();
    expect(screen.getByText('Nothing to chart yet. Lines appear once a week has planned steps or tasks.')).toBeInTheDocument();
  });
});

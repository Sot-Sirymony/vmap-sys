import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubScreen } from '../../test/screenSize';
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

describe('GrowthDashboardPanel on phones and tablets (V89, FR-89-13, FR-89-17, FR-89-18)', () => {
  const weeks = Array.from({ length: 12 }, (_, index) => ({
    weekStart: `2026-10-${String(index + 1).padStart(2, '0')}`, taskDiligencePercent: index * 5, stepsDonePercent: index === 0 ? null : 40, tasksDonePercent: 30, completeDays: 1,
  })) as unknown as GrowthDashboard['weeks'];

  beforeEach(() => window.sessionStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('folds behind the dream and its goals, with each value under its label', async () => {
    stubScreen(360);
    vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue({
      ...aDashboard(weeks), dreamConversion: [{ key: 'stepsDonePercent', value: null, target: 70 }, { key: 'stepsWithoutBackup', value: 2, target: null }],
    } as GrowthDashboard);
    renderPage(<GrowthDashboardPanel token="phone-token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Growth: Open a clinic, 0 of 0 goals done' }));
    expect(screen.getByText('Not measured yet · target 70')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('says so when there is no current dream', async () => {
    stubScreen(360);
    vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue({ ...aDashboard(weeks), currentDreamTitle: null } as GrowthDashboard);
    renderPage(<GrowthDashboardPanel token="phone-token-2" />);
    expect(await screen.findByRole('button', { name: 'Growth: No current dream yet' })).toBeInTheDocument();
  });

  it('hides a line with its chip, and shows the 12 weeks as a table', async () => {
    stubScreen(768);
    vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue(aDashboard(weeks));
    renderPage(<GrowthDashboardPanel token="tablet-token" />);
    const chip = await screen.findByRole('button', { name: 'Steps done %' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'View as table' }));
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(13);
    expect(rows[1]).toHaveTextContent('10-010%–30%');
    expect(rows[12]).toHaveTextContent('This week55%40%30%');
    await userEvent.click(screen.getByRole('button', { name: 'View as chart' }));
    expect(screen.getByRole('img', { name: 'Task diligence and steps done, by week' })).toBeInTheDocument();
  });
});

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubScreen } from '../../test/screenSize';
import { renderPage } from '../../test/render';
import type { GrowthDashboard, WeeklySummary } from '../../types/growth';
import { GrowthDashboardPanel } from './GrowthDashboardPanel';
import { GrowthProgressChart } from './GrowthProgressChart';
import { growthWeeks, hasProgress } from './growthWeeks';
import { PROGRESS_LINES } from './progressLines';

beforeAll(() => {
  // recharts' ResponsiveContainer measures its box; jsdom has no ResizeObserver.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
  const weeks = (days: number) => [
    { weekStart: '2026-12-07', taskDiligencePercent: null, stepsDonePercent: null, completeDays: days },
    { weekStart: '2026-12-14', taskDiligencePercent: null, stepsDonePercent: null, completeDays: 0 },
  ] as GrowthDashboard['weeks'];

  it('says so in words instead of drawing an empty chart', () => {
    renderPage(<GrowthDashboardPanel data={aDashboard(weeks(0))} hideWisdom={false} />);
    expect(screen.getByText('No complete Daily Log days in the last 12 weeks yet.', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the Daily Log' })).toHaveAttribute('href', '/daily-log');
    expect(screen.queryByRole('img', { name: 'Complete Daily Log days per week, last 12 weeks' })).not.toBeInTheDocument();
    expect(hasProgress(growthWeeks(aDashboard(weeks(0))))).toBe(false);
  });

  it('draws the Routine chart once its own data exists', async () => {
    renderPage(<GrowthDashboardPanel data={aDashboard(weeks(2))} hideWisdom={false} />);
    expect(await screen.findByRole('img', { name: 'Complete Daily Log days per week, last 12 weeks' })).toBeInTheDocument();
  });
});

describe('figures with nothing to measure yet (V102, FR-102-20)', () => {
  const measures = { dreamConversion: [
    { key: 'taskDiligencePercent', value: null, target: 80 }, { key: 'stepsDonePercent', value: null, target: 70 }, { key: 'stepsWithoutBackup', value: 2, target: null },
  ] };

  it('are summed up in one line that names them and leads to the week plan', () => {
    renderPage(<GrowthDashboardPanel data={{ ...aDashboard([]), ...measures } as GrowthDashboard} hideWisdom={false} />);
    expect(screen.getByText('2 figures start when you plan your first week: Task diligence % (target 80), Planned steps done % (target 70).', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Plan your week' })).toHaveAttribute('href', '/tasks?view=week');
    expect(screen.queryByText(/Not measured yet/)).not.toBeInTheDocument();
    expect(screen.getByText('Open steps with no backup path')).toBeInTheDocument();
  });

  it('say "this week" to a person who planned an earlier one', () => {
    const weeks = [{ weekStart: '2026-12-07', stepsDonePercent: 50 }, { weekStart: '2026-12-14', stepsDonePercent: null }] as GrowthDashboard['weeks'];
    renderPage(<GrowthDashboardPanel data={{ ...aDashboard(weeks), dreamConversion: [{ key: 'stepsDonePercent', value: null, target: null }] } as GrowthDashboard} hideWisdom={false} />);
    expect(screen.getByText('1 figure starts when you plan this week: Planned steps done %.', { exact: false })).toBeInTheDocument();
  });
});

describe('GrowthProgressChart (V89 FR-89-18, V102 FR-102-19)', () => {
  const weeks = growthWeeks(aDashboard(Array.from({ length: 12 }, (_, index) => ({
    weekStart: `2026-10-${String(index + 1).padStart(2, '0')}`, taskDiligencePercent: index * 5, stepsDonePercent: index === 0 ? null : 40, tasksDonePercent: 30, completeDays: 1,
  })) as unknown as GrowthDashboard['weeks']));

  it('hides and shows a line with its button', async () => {
    renderPage(<GrowthProgressChart weeks={weeks} />);
    const chip = screen.getByRole('button', { name: 'Steps done %' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
  });

  it('gives every line its own colour, mark and dash, and leaves a gap where nothing was planned', () => {
    // jsdom has no layout: the box recharts measures.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 220, top: 0, left: 0, right: 600, bottom: 220, x: 0, y: 0, toJSON: () => ({}) });
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('prefers-reduced-motion'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { container } = renderPage(<GrowthProgressChart weeks={weeks} />);
    for (const field of ['slot', 'shape', 'dash'] as const) expect(new Set(PROGRESS_LINES.map((line) => line[field])).size).toBe(3);
    const chart = container.querySelector('.recharts-surface') as Element;
    expect(chart.querySelectorAll('.recharts-line-dots circle')).toHaveLength(12);
    expect(chart.querySelectorAll('.recharts-line-dots rect')).toHaveLength(11);
    expect(chart.querySelectorAll('.recharts-line-dots path')).toHaveLength(12);
  });

  it('names every third week on a phone', () => {
    stubScreen(360);
    renderPage(<GrowthProgressChart weeks={weeks} />);
    expect(screen.getByRole('img', { name: /^Task diligence and steps done, by week/ })).toBeInTheDocument();
  });

  it('says its latest figures, of the lines that show (V116, FR-116-26)', async () => {
    renderPage(<GrowthProgressChart weeks={weeks} />);
    const start = 'Task diligence and steps done, by week. Latest, This week: Task diligence %: 55, Steps done %: 40';
    expect(screen.getByRole('img', { name: `${start}, Tasks done %: 30` })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tasks done %' }));
    expect(screen.getByRole('img', { name: start })).toBeInTheDocument();
  });

  it('says only what it is when there is nothing to say', () => {
    renderPage(<GrowthProgressChart weeks={[{ week: 'This week', days: 0, diligence: null, steps: null, tasks: null }]} />);
    expect(screen.getByRole('img', { name: 'Task diligence and steps done, by week' })).toBeInTheDocument();
  });
});

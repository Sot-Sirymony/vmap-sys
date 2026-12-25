import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import { stubScreen } from '../../test/screenSize';
import { OverallProgress, TaskFigures } from './OverallProgress';
import { SummaryCard, type PlanSummary } from './SummaryCard';

const plan: PlanSummary = {
  loading: false, progress: 16.6, delta: 3, counts: '3 areas · 4 dreams · 6 goals · 12 open tasks', moonshots: '1 moonshot goals · 0 moonshot dreams', celebration: 0,
  figures: [
    { key: 'due', short: 'Due', full: 'Due this month', value: 8, caption: '7 completed this month', to: '/tasks?dueFrom=a&dueTo=b&visionAreaId=1' },
    { key: 'overdue', short: 'Late', full: 'Overdue Tasks', value: 1, calmWhenZero: true, to: '/tasks?overdue=true&visionAreaId=1' },
    { key: 'blocked', short: 'Blocked', full: 'Blocked Tasks', value: 0, calmWhenZero: true, to: '/tasks?status=BLOCKED&visionAreaId=1' },
  ],
};

describe('SummaryCard (V89, FR-89-09 to FR-89-11)', () => {
  beforeEach(() => stubScreen(360));
  afterEach(() => vi.unstubAllGlobals());

  it('says the overall progress, the change, the counts and the moonshots', () => {
    renderPage(<SummaryCard {...plan} />);
    expect(screen.getByText('17% overall')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Overall progress: 17%' })).toBeInTheDocument();
    expect(screen.getByText('+3 pts')).toBeInTheDocument();
    expect(screen.getByText('over 12 weeks')).toBeInTheDocument();
    expect(screen.getByText(plan.counts)).toBeInTheDocument();
    expect(screen.getByText('1 moonshot goals · 0 moonshot dreams')).toBeInTheDocument();
    expect(screen.getByText('Due: 7 completed this month')).toBeInTheDocument();
  });

  it('shows short labels, says the full ones, and links each with its scope (AC-89-04, AC-89-15)', () => {
    renderPage(<SummaryCard {...plan} />);
    expect(screen.getByTestId('summary-label-overdue')).toHaveTextContent('Late');
    expect(screen.getByRole('link', { name: 'Due this month, 8' })).toHaveAttribute('href', plan.figures[0].to);
    expect(screen.getByRole('link', { name: 'Overdue Tasks, 1 (Late)' })).toHaveAttribute('href', plan.figures[1].to);
  });

  it('turns a zero into a check and "None" (AC-89-05)', () => {
    renderPage(<SummaryCard {...plan} />);
    const blocked = screen.getByRole('link', { name: 'Blocked Tasks, None' });
    expect(within(blocked).getByText('None')).toBeInTheDocument();
    expect(within(blocked).queryByText('0')).not.toBeInTheDocument();
  });

  it('has the full labels on a tablet, and leaves out what there is nothing to say about', () => {
    renderPage(<SummaryCard {...plan} fullLabels delta={null} moonshots={undefined} figures={plan.figures.map((figure) => ({ ...figure, caption: undefined }))} />);
    expect(screen.getByTestId('summary-label-overdue')).toHaveTextContent('Overdue Tasks');
    expect(screen.queryByText('over 12 weeks')).not.toBeInTheDocument();
    expect(screen.queryByText(/moonshot/)).not.toBeInTheDocument();
    expect(screen.queryByText(/completed/)).not.toBeInTheDocument();
  });

  it('shows a fall in progress, and nothing to read while loading', () => {
    const { unmount } = renderPage(<SummaryCard {...plan} delta={-2} />);
    expect(screen.getByText(/2 pts/)).toBeInTheDocument();
    unmount();
    renderPage(<SummaryCard {...plan} loading />);
    expect(screen.queryByRole('region', { name: 'Summary' })).not.toBeInTheDocument();
  });

  it('shows the same figures as the desktop cards', () => {
    renderPage(<><OverallProgress {...plan} /><TaskFigures {...plan} /></>);
    expect(screen.getByRole('img', { name: 'Overall progress: 17%' })).toBeInTheDocument();
    const pressure = screen.getByRole('region', { name: 'Task pressure' });
    expect(within(pressure).getByText('Due this month').closest('a')).toHaveTextContent('8');
    expect(within(pressure).getByText('Blocked Tasks').closest('a')).toHaveTextContent('All clear');
  });
});

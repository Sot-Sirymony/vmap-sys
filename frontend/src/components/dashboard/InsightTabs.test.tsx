import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderPage } from '../../test/render';
import { InsightTabs } from './InsightTabs';

/** BRD 44 (UX Insights, FR-33) — dashboard rows with no next action, and their actions. */
const props = {
  obstaclesByType: { MONEY: 1 }, blockedTasks: 0, partnersByStatus: { CONTACTED: 1 }, reviewCadence: {}, weeksWithDiligence: 0, scope: '',
  obstaclesWithoutNextAction: 1, partnersWithoutNextAction: 1,
  obstaclesNeedingNextAction: [{ id: 4, title: 'No funding', detail: 'MONEY', secondary: 'CRITICAL' }],
  partnersNeedingNextAction: [{ id: 9, title: 'Dr Lina', detail: 'CONTACTED', date: '2026-12-01' }],
};

describe('InsightTabs next-action rows', () => {
  it('offers Convert on obstacles, and Create follow-up and Log contact on partners', async () => {
    renderPage(<InsightTabs {...props} />);
    const obstacles = screen.getByRole('list', { name: 'Obstacles with no next action' });
    expect(within(obstacles).getByText('Money · Critical')).toBeInTheDocument();
    expect(within(obstacles).getByRole('link', { name: 'Convert' })).toHaveAttribute('href', '/obstacles?act=4');
    expect(screen.getByRole('link', { name: /1 open obstacle has no next action/ })).toHaveAttribute('href', '/obstacles?nextAction=none');

    await userEvent.click(screen.getByRole('tab', { name: 'Partners' }));
    const partners = screen.getByRole('list', { name: 'Partners with no next action' });
    expect(within(partners).getByRole('link', { name: 'Create follow-up' })).toHaveAttribute('href', '/partners?act=9');
    expect(within(partners).getByRole('link', { name: 'Log contact' })).toHaveAttribute('href', '/partners/9?log=1');
  });

  it('hides the actions in a read-only view', () => {
    renderPage(<InsightTabs {...props} readOnly />);
    expect(screen.getByText('No funding')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Convert' })).not.toBeInTheDocument();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getNavAttention } from '../../api/navApi';
import { resetNavAttention, useNavAttentionLoader } from '../../hooks/useNavAttention';
import { resetSidebarChoices } from '../../hooks/useSidebarChoices';
import { BottomNav } from './BottomNav';
import { SidebarStateProvider } from './sidebar-context';

vi.mock('../../api/navApi', () => ({
  getNavAttention: vi.fn(),
  getSidebarChoices: vi.fn(async () => ({ hiddenGroups: [], hiddenLinks: [], pinned: [], signalsOff: [] })),
  saveSidebarChoices: vi.fn(),
}));

function Loader() {
  useNavAttentionLoader('token');
  return null;
}

function renderNav() {
  return render(
    <MemoryRouter initialEntries={['/today']}>
      <SidebarStateProvider>
        <Loader />
        <BottomNav />
      </SidebarStateProvider>
    </MemoryRouter>,
  );
}

describe('BottomNav (V77 FR-77-27)', () => {
  beforeEach(() => {
    resetNavAttention();
    resetSidebarChoices();
    vi.mocked(getNavAttention).mockResolvedValue({ today: 0, blockingObstacles: 0, followUpsDue: 0, weeklyReviewDue: false, monthlyReviewDue: false });
  });

  it('lists Today, Tasks, Map and Dashboard in the sidebar order, then More', () => {
    renderNav();
    const names = screen.getAllByRole('link').map((link) => link.textContent);
    expect(names).toEqual(['Today', 'Tasks', 'Map', 'Dashboard']);
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'More navigation' })).toBeInTheDocument();
  });

  it('shows what is due today on the Today tab, and in its name', async () => {
    vi.mocked(getNavAttention).mockResolvedValue({ today: 4, blockingObstacles: 0, followUpsDue: 0, weeklyReviewDue: false, monthlyReviewDue: false });
    renderNav();
    await waitFor(() => expect(screen.getByRole('link', { name: /^Today ?, 4 due$/ })).toHaveTextContent('4'));
  });
});

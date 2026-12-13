import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayPreferences } from '../../api/dailyPlanApi';
import { StartOnToday } from './StartOnToday';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token-a', user: { id: 5 } }) }));
vi.mock('../../api/dailyPlanApi', () => ({ getTodayPreferences: vi.fn() }));

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route index element={<StartOnToday><div>Dashboard</div></StartOnToday>} />
        <Route path="/today" element={<div>Today page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('StartOnToday (V55, FR-55-13)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('opens Today at once when this device knows the choice is on, once per sign-in', () => {
    window.localStorage.setItem('vms.today.startOnToday.5', '1');
    const first = renderHome();
    expect(screen.getByText('Today page')).toBeInTheDocument();
    first.unmount();

    renderHome();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('asks the server on a new device, then opens Today (AC-55-16)', async () => {
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: [], startOnToday: true });
    renderHome();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(await screen.findByText('Today page')).toBeInTheDocument();
    expect(window.localStorage.getItem('vms.today.startOnToday.5')).toBe('1');
  });

  it('stays on the Dashboard when the choice is off (the default)', async () => {
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: [], startOnToday: false });
    renderHome();
    await vi.waitFor(() => expect(window.localStorage.getItem('vms.today.startOnToday.5')).toBe('0'));
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});

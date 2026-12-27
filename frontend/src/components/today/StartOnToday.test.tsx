import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayPreferences } from '../../api/dailyPlanApi';
import { ASKED_FOR_DASHBOARD, forgetTabMemory } from '../../utils/tabMemory';
import { StartOnToday } from './StartOnToday';

const session = vi.hoisted(() => ({ token: 'token-a' }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: session.token, user: { id: 5 } }) }));
vi.mock('../../api/dailyPlanApi', () => ({ getTodayPreferences: vi.fn() }));

function renderHome(at: string | { pathname: string; state: unknown } = '/') {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Link to="/">Go home</Link>
      <Routes>
        <Route index element={<StartOnToday><div>Dashboard</div></StartOnToday>} />
        <Route path="/today" element={<div>Today page</div>} />
        <Route path="/tasks" element={<div>Tasks page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('StartOnToday (V55, FR-55-13)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    session.token = 'token-a';
  });

  it('opens the Dashboard at the first press after a load of another page, also with a renewed token (FR-117-01)', async () => {
    window.localStorage.setItem('vms.today.startOnToday.5', '1');
    renderHome('/tasks');
    session.token = 'token-b';
    await userEvent.click(screen.getByRole('link', { name: 'Go home' }));
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('stays on the Dashboard when that page is loaded again with a renewed token (FR-117-02)', () => {
    window.localStorage.setItem('vms.today.startOnToday.5', '1');
    renderHome().unmount();
    session.token = 'token-b';
    const again = renderHome();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    again.unmount();
    // A new sign-in starts over.
    forgetTabMemory();
    renderHome();
    expect(screen.getByText('Today page')).toBeInTheDocument();
  });

  it('opens the Dashboard when its own address was asked for (BR-117-1)', () => {
    window.localStorage.setItem('vms.today.startOnToday.5', '1');
    renderHome({ pathname: '/', state: ASKED_FOR_DASHBOARD });
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('leaves someone who pressed Dashboard before the answer came where they are', async () => {
    let answer: (saved: { hiddenBlocks: string[]; startOnToday: boolean }) => void = () => undefined;
    vi.mocked(getTodayPreferences).mockReturnValue(new Promise((resolve) => { answer = resolve; }) as never);
    renderHome();
    await userEvent.click(screen.getByRole('link', { name: 'Go home' }));
    answer({ hiddenBlocks: [], startOnToday: true });
    await vi.waitFor(() => expect(window.localStorage.getItem('vms.today.startOnToday.5')).toBe('1'));
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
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

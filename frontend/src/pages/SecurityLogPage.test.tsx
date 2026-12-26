import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pageOf } from '../test/apiMocks';
import { getSecurityLog } from '../api/securityLogApi';
import { SecurityLogPage } from './SecurityLogPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { role: 'ADMIN' } }) }));
vi.mock('../api/securityLogApi', () => ({ getSecurityLog: vi.fn() }));

const event = {
  id: 7, occurredAt: '2026-11-06T09:00:00Z', eventType: 'LOGIN_FAILED', outcome: 'DENIED' as const,
  actorId: 12, ipAddress: '203.0.113.9', targetType: null, targetId: null, detail: 'BadCredentialsException',
};

const page = (at = '/settings/security-log') => render(<MemoryRouter initialEntries={[at]}><SecurityLogPage /></MemoryRouter>);

describe('SecurityLogPage (V10, SEC-09-05)', () => {
  beforeEach(() => {
    vi.mocked(getSecurityLog).mockReset();
    vi.mocked(getSecurityLog).mockResolvedValue({
      events: pageOf([event], 50),
      recentAlerts: ['2026-11-06T09:01:00Z Many failed sign-ins for one account'],
    });
  });

  it('shows events and recent alerts', async () => {
    page();

    expect(await screen.findByText('Login failed')).toBeInTheDocument();
    expect(screen.getByText('203.0.113.9')).toBeInTheDocument();
    expect(screen.getByText('BadCredentialsException')).toBeInTheDocument();
    expect(screen.getByText(/Many failed sign-ins for one account/)).toBeInTheDocument();
  });

  it('opens with the filters of its address: a topic, an account and the dates (V104 FR-104-37, FR-104-38)', async () => {
    page('/settings/security-log?topic=connector&account=214&from=2026-11-01&to=2026-11-07');
    await screen.findByText('Login failed');
    expect(getSecurityLog).toHaveBeenLastCalledWith('token', {
      types: expect.arrayContaining(['CONNECTOR_CONNECTED', 'CONNECTOR_TOOL_CALLED']), accountId: '214', from: '2026-11-01', to: '2026-11-07',
    }, 0);
  });

  it('shows names when the server sends them, and says which account is gone (D-104-6)', async () => {
    vi.mocked(getSecurityLog).mockResolvedValue({
      events: pageOf([event, { ...event, id: 8, actorId: 214 }], 50), recentAlerts: [], accountNames: { 12: 'Sok Dara' },
    });
    page();
    const table = await screen.findByRole('table', { name: 'Security events' });
    expect(within(table).getByText('Sok Dara')).toBeInTheDocument();
    expect(within(table).getByText('Deleted account 214')).toBeInTheDocument();
  });

  it('offers to try again when the log cannot be loaded (BR-104-1)', async () => {
    vi.mocked(getSecurityLog).mockRejectedValueOnce(new Error('Server unavailable'));
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Login failed')).toBeInTheDocument();
    expect(screen.queryByText('No events match these filters.')).not.toBeInTheDocument();
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { disconnectApp, getConnectorStatus } from '../../api/connectorApi';
import type { ConnectorStatus } from '../../types/connector';
import { ConnectedAppsCard } from './ConnectedAppsCard';

vi.mock('../../api/connectorApi', () => ({ getConnectorStatus: vi.fn(), disconnectApp: vi.fn() }));

const connected: ConnectorStatus = {
  available: true,
  mcpUrl: 'https://vms.example/mcp',
  apps: [{ id: 7, appName: 'Claude', scopes: ['plan.read', 'plan.write'], connectedAt: '2026-12-01T08:00:00Z', lastUsedAt: '2026-12-18T08:00:00Z' }],
  recentChanges: [
    { appName: 'Claude', tool: 'add_task', recordKind: 'TASK', recordId: 12, recordCode: 'T-012', action: 'added', changedAt: '2026-12-18T08:00:00Z' },
    { appName: 'Claude', tool: 'add_obstacle', recordKind: 'OBSTACLE', recordId: 3, recordCode: null, action: 'added', changedAt: '2026-12-18T08:00:00Z' },
  ],
};

function renderCard() {
  return render(<MemoryRouter><ConnectedAppsCard token="token" /></MemoryRouter>);
}

describe('ConnectedAppsCard (V72 FR-72-07, FR-72-18)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists the connected app with what it may do and the changes made via Claude', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue(connected);
    renderCard();

    expect(await screen.findByText('Claude')).toBeInTheDocument();
    expect(screen.getByText(/Can read and change your plan/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'T-012 added' })).toHaveAttribute('href', '/tasks/12');
    expect(screen.getByText(/an obstacle added/)).toBeInTheDocument();
  });

  it('disconnects after asking', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValueOnce(connected).mockResolvedValueOnce({ ...connected, apps: [], recentChanges: [] });
    vi.mocked(disconnectApp).mockResolvedValue(undefined);
    renderCard();

    await userEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Disconnect' }));

    await waitFor(() => expect(disconnectApp).toHaveBeenCalledWith('token', 7));
    expect(await screen.findByText('No apps are connected.')).toBeInTheDocument();
  });

  it('says when the connector is not on for this account', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ ...connected, available: false, apps: [], recentChanges: [] });
    renderCard();
    expect(await screen.findByText('The Claude connector is not turned on for your account yet.')).toBeInTheDocument();
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  disconnectApp,
  getConnectorStatus,
  stopCreatingShareLinks,
  stopSharingCriticism,
  stopSharingSituation,
  stopSharingReflections,
  undoConnectorChange,
} from '../../api/connectorApi';
import type { ConnectorStatus } from '../../types/connector';
import { ConnectedAppsCard } from './ConnectedAppsCard';

vi.mock('../../api/connectorApi', () => ({
  getConnectorStatus: vi.fn(), disconnectApp: vi.fn(), undoConnectorChange: vi.fn(), stopSharingReflections: vi.fn(),
  stopCreatingShareLinks: vi.fn(), stopSharingCriticism: vi.fn(), stopSharingSituation: vi.fn(),
}));

const connected: ConnectorStatus = {
  available: true,
  mcpUrl: 'https://vms.example/mcp',
  apps: [{ id: 7, appName: 'Claude', scopes: ['plan.read', 'plan.write'], connectedAt: '2026-12-01T08:00:00Z', lastUsedAt: '2026-12-18T08:00:00Z' }],
  recentChanges: [
    { id: 1, appName: 'Claude', tool: 'add_task', recordKind: 'TASK', recordId: 12, recordCode: 'T-012', action: 'added',
      changedAt: '2026-12-18T08:00:00Z', canUndo: false, undoneAt: null, batchId: null },
    { id: 2, appName: 'Claude', tool: 'add_obstacle', recordKind: 'OBSTACLE', recordId: 3, recordCode: null, action: 'added',
      changedAt: '2026-12-18T08:00:00Z', canUndo: false, undoneAt: null, batchId: null },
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

  it('says how to add archive, and undoes a change after asking (V72.1 FR-72.1-31)', async () => {
    const withUndo: ConnectorStatus = {
      ...connected,
      recentChanges: [{
        id: 9, appName: 'Claude', tool: 'apply_plan_changes', recordKind: 'DREAM', recordId: 4, recordCode: 'D-004', action: 'updated',
        changedAt: '2026-12-18T08:00:00Z', canUndo: true, undoneAt: null, batchId: 'pv_1',
      }],
    };
    vi.mocked(getConnectorStatus).mockResolvedValueOnce(withUndo).mockResolvedValueOnce({
      ...withUndo, recentChanges: [{ ...withUndo.recentChanges[0], canUndo: false, undoneAt: '2026-12-18T09:00:00Z' }],
    });
    vi.mocked(undoConnectorChange).mockResolvedValue({ changes: 3, items: ['D-004', 'G-001', 'S-002'], batch: 'pv_1' });
    renderCard();

    expect(await screen.findByText(/To let Claude archive and restore items/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'D-004 changed' })).toHaveAttribute('href', '/dreams/4');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/made together with others/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Undo' }));

    await waitFor(() => expect(undoConnectorChange).toHaveBeenCalledWith('token', 9));
    expect(await screen.findByText('Undone: 3 changes.')).toBeInTheDocument();
    expect(await screen.findByText(/undone/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('shows why an undo was refused', async () => {
    const withUndo: ConnectorStatus = {
      ...connected,
      apps: [{ ...connected.apps[0], scopes: ['plan.read', 'plan.write', 'plan.archive'] }],
      recentChanges: [{
        id: 5, appName: 'Claude', tool: 'update_step', recordKind: 'STEP', recordId: 2, recordCode: 'S-002', action: 'updated',
        changedAt: '2026-12-18T08:00:00Z', canUndo: true, undoneAt: null, batchId: null,
      }],
    };
    vi.mocked(getConnectorStatus).mockResolvedValue(withUndo);
    vi.mocked(undoConnectorChange).mockRejectedValue(new Error('S-002 was changed again after this.'));
    renderCard();

    expect(await screen.findByText(/Can read, change and archive in your plan/)).toBeInTheDocument();
    expect(screen.queryByText(/To let Claude archive and restore items/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/goes back to how it was/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('S-002 was changed again after this.')).toBeInTheDocument();
  });

  it('says when the connector is not on for this account', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ ...connected, available: false, apps: [], recentChanges: [] });
    renderCard();
    expect(await screen.findByText('The Claude connector is not turned on for your account yet.')).toBeInTheDocument();
  });

  it('stops sharing reflections without disconnecting (V73 FR-73-27)', async () => {
    const reflecting: ConnectorStatus = { ...connected, apps: [{ ...connected.apps[0], scopes: ['plan.read', 'plan.write', 'reflections'] }] };
    vi.mocked(getConnectorStatus).mockResolvedValueOnce(reflecting).mockResolvedValueOnce(connected);
    vi.mocked(stopSharingReflections).mockResolvedValue(connected.apps[0]);
    renderCard();

    expect(await screen.findByText(/Can read your private reflections/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing reflections' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/It keeps its other permissions/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Stop sharing' }));

    await waitFor(() => expect(stopSharingReflections).toHaveBeenCalledWith('token', 7));
    expect(disconnectApp).not.toHaveBeenCalled();
    expect(await screen.findByText('Claude can no longer read your private reflections.')).toBeInTheDocument();
    expect(screen.queryByText(/Can read your private reflections/)).not.toBeInTheDocument();
  });

  it('stops sharing My situation (V150 FR-150-03)', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({
      ...connected, apps: [{ ...connected.apps[0], scopes: ['plan.read', 'situation'] }],
    });
    vi.mocked(stopSharingSituation).mockResolvedValue(connected.apps[0]);
    renderCard();

    expect(await screen.findByText(/Can read My situation and money/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing My situation' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(stopSharingSituation).toHaveBeenCalledWith('token', 7));
    expect(await screen.findByText('Claude can no longer read My situation and money.')).toBeInTheDocument();
  });

  it('stops share links and the criticism log separately (V74 FR-74-27, FR-74-50)', async () => {
    const extra: ConnectorStatus = {
      ...connected, apps: [{ ...connected.apps[0], scopes: ['plan.read', 'plan.write', 'reflections', 'sharing', 'criticism'] }],
    };
    vi.mocked(getConnectorStatus).mockResolvedValue(extra);
    vi.mocked(stopSharingCriticism).mockResolvedValue(connected.apps[0]);
    vi.mocked(stopCreatingShareLinks).mockRejectedValue(new Error('Not now.'));
    renderCard();

    expect(await screen.findByText(/Can read your criticism log/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stop sharing the criticism log' }));
    let dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(stopSharingCriticism).toHaveBeenCalledWith('token', 7));
    expect(await screen.findByText('Claude can no longer read your criticism log.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Stop creating share links' }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Links already made keep working/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Stop' }));
    expect(await screen.findByText('Not now.')).toBeInTheDocument();
    expect(disconnectApp).not.toHaveBeenCalled();
  });

  it('closes the share-link question without stopping', async () => {
    const extra: ConnectorStatus = { ...connected, apps: [{ ...connected.apps[0], scopes: ['plan.read', 'plan.write', 'sharing'] }] };
    vi.mocked(getConnectorStatus).mockResolvedValue(extra);
    vi.mocked(stopCreatingShareLinks).mockRejectedValue('plain');
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: 'Stop creating share links' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Stop' }));
    expect(await screen.findByText('Could not change the permission.')).toBeInTheDocument();
  });

  it('shows why stopping reflections failed', async () => {
    const reflecting: ConnectorStatus = { ...connected, apps: [{ ...connected.apps[0], scopes: ['plan.read', 'reflections'] }] };
    vi.mocked(getConnectorStatus).mockResolvedValue(reflecting);
    vi.mocked(stopSharingReflections).mockRejectedValue(new Error('Connection not found.'));
    renderCard();

    await userEvent.click(await screen.findByRole('button', { name: 'Stop sharing reflections' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Stop sharing' }));
    expect(await screen.findByText('Connection not found.')).toBeInTheDocument();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as connectorApi from '../../api/connectorApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import type { ConnectorAdminSettings } from '../../types/connector';
import { ClaudeConnectorAdminCard, describeConnectorMode, useConnectorMode } from './ClaudeConnectorAdminCard';

vi.mock('../../api/connectorApi');

const settings = (extra: Partial<ConnectorAdminSettings> = {}): ConnectorAdminSettings => ({
  mode: 'PILOT', mcpUrl: 'https://vms.example/mcp', pilotUsers: [{ userId: 4, email: 'dara@example.com', fullName: 'Dara' }], ...extra,
} as ConnectorAdminSettings);
const client = { id: 9, clientId: 'c-9', name: 'Team', redirectUris: [], disabled: false, createdAt: '2026-12-01T00:00:00Z' };

function Card({ canChange = true }: { canChange?: boolean }) {
  return <ClaudeConnectorAdminCard token="t" canChange={canChange} connector={useConnectorMode()} />;
}

/** V119 (FR-119-12 to FR-119-16): the choice waits for Save; the two lists save at once, and ask by name. */
describe('ClaudeConnectorAdminCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(connectorApi.getConnectorAdminSettings).mockResolvedValue(settings());
    vi.mocked(connectorApi.getConnectorClients).mockResolvedValue([client]);
  });

  it('AC-119-12: walking through the choices sends nothing', async () => {
    renderPage(<Card />);
    await userEvent.click(await screen.findByRole('radio', { name: 'Everyone' }));
    await userEvent.keyboard('{ArrowUp}{ArrowDown}');
    await userEvent.click(screen.getByRole('radio', { name: /^Off/ }));
    expect(screen.getByRole('radio', { name: /^Off/ })).toBeChecked();
    expect(connectorApi.setConnectorMode).not.toHaveBeenCalled();
    expect(screen.getByText('Waits for Save')).toBeInTheDocument();
    expect(screen.getAllByText('Saves at once')).toHaveLength(2);
  });

  it('AC-119-14: removing a person asks by name, shows a refusal in the question, then says it is done', async () => {
    vi.mocked(connectorApi.removeConnectorPilotUser).mockRejectedValueOnce(new Error('Not now.'))
      .mockResolvedValue(settings({ pilotUsers: [] }));
    renderPage(<Card />);
    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove Dara from the pilot list?' });
    expect(connectorApi.removeConnectorPilotUser).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    const refused = await expectErrorInDialog('Not now.');
    await userEvent.click(refused.getByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('Saved: Dara is no longer on the pilot list')).toBeInTheDocument();
    expect(screen.getByText('Nobody is on the pilot list yet.')).toBeInTheDocument();
  });

  it('AC-119-14: turning off a client asks by name; Cancel keeps it', async () => {
    vi.mocked(connectorApi.disableConnectorClient).mockResolvedValue(undefined as never);
    renderPage(<Card />);
    await userEvent.click(await screen.findByRole('button', { name: 'Turn off' }));
    const dialog = screen.getByRole('dialog', { name: 'Turn off the client Team?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(connectorApi.disableConnectorClient).not.toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Turn off' }));
    vi.mocked(connectorApi.getConnectorClients).mockResolvedValue([{ ...client, disabled: true }]);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Turn off' }));
    expect(await screen.findByText('Saved: Team is turned off')).toBeInTheDocument();
    expect(connectorApi.disableConnectorClient).toHaveBeenCalledWith('t', 9);
  });

  it('adds a person and makes a client, with a message after each, and shows a refusal', async () => {
    vi.mocked(connectorApi.addConnectorPilotUser).mockRejectedValueOnce(new Error('No account with this email.')).mockResolvedValue(settings());
    vi.mocked(connectorApi.createConnectorClient).mockResolvedValue({ client, clientSecret: 'shown-once' } as never);
    renderPage(<Card />);
    await userEvent.type(await screen.findByLabelText('Email address'), 'sok@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Add to pilot' }));
    expect(await screen.findByText('No account with this email.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveValue('sok@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Add to pilot' }));
    expect(await screen.findByText('Saved: sok@example.com is on the pilot list')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Client name'), 'Team');
    await userEvent.click(screen.getByRole('button', { name: 'Make a client' }));
    expect(await screen.findByText('Saved: Team is made')).toBeInTheDocument();
    expect(screen.getByText('shown-once')).toBeInTheDocument();
  });

  it('is only read without the permission, and says when it cannot be loaded', async () => {
    const { unmount } = renderPage(<Card canChange={false} />);
    expect(await screen.findByRole('radio', { name: 'Everyone' })).toBeDisabled();
    expect(screen.queryByText('Waits for Save')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    unmount();
    vi.mocked(connectorApi.getConnectorAdminSettings).mockRejectedValue(new Error('Server unavailable'));
    renderPage(<Card />);
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument();
  });

  it('says what each choice does', () => {
    expect(describeConnectorMode('OFF')).toBe('Turn the Claude connector off. Connected apps stop at once.');
    expect(describeConnectorMode('PILOT')).toMatch(/pilot list/);
    expect(describeConnectorMode('ALL')).toMatch(/everyone/);
  });
});

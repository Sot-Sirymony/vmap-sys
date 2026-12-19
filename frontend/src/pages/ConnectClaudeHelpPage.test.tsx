import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getConnectorCoverage, getConnectorStatus } from '../api/connectorApi';
import { ConnectClaudeHelpPage } from './ConnectClaudeHelpPage';

vi.mock('../api/connectorApi', () => ({ getConnectorStatus: vi.fn(), getConnectorCoverage: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));

describe('ConnectClaudeHelpPage (V72 FR-72-20, V72.1 FR-72.1-32, V73 FR-73-34)', () => {
  beforeEach(() => {
    vi.mocked(getConnectorCoverage).mockRejectedValue(new Error('not loaded'));
  });

  it('shows the address, what Claude can do, Undo and the prompts to try, with the timeline one', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);

    expect(await screen.findByText('https://vms.example/mcp')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Things to ask Claude' })).toBeInTheDocument();
    expect(screen.getByText(/all my dreams for the next 12 months, preview them, then save/)).toBeInTheDocument();
    expect(screen.getByText(/If you also tick "Archive and restore items"/)).toBeInTheDocument();
    expect(screen.getByText(/A change can be undone for 7 days/)).toBeInTheDocument();
  });

  it('says when the connector is not turned on', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: false, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    expect(await screen.findByText(/not turned on for your account yet/)).toBeInTheDocument();
  });

  it('shows the coverage table from the catalogue, with private reflections marked and what stays out', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    vi.mocked(getConnectorCoverage).mockResolvedValue({
      plan: ['vision areas', 'dreams'],
      records: [
        { name: 'habit', label: 'habit', description: 'A habit', reflection: false, canAdd: true, canChange: true, canArchive: true, actions: ['check', 'uncheck'] },
        { name: 'fear', label: 'fear journal entry', description: 'A fear', reflection: true, canAdd: true, canChange: true, canArchive: false, actions: [] },
      ],
      notReachable: ['Settings: they change how the app works for you', 'Criticism journal and obstacle conflict notes: they name other people'],
    });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Everything Claude can reach' })).toBeInTheDocument();
    expect(screen.getByText('Your plan: vision areas, dreams.')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'habit' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: /archive, 2 more actions/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Yes, needs the reflections box' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Never reachable, and why' })).toBeInTheDocument();
    expect(screen.getByText('Criticism journal and obstacle conflict notes: they name other people')).toBeInTheDocument();
  });

  it('hides the coverage table when it cannot be loaded', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    expect(await screen.findByText('https://vms.example/mcp')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Everything Claude can reach' })).not.toBeInTheDocument();
  });
});

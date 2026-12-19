import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { getConnectorStatus } from '../api/connectorApi';
import { ConnectClaudeHelpPage } from './ConnectClaudeHelpPage';

vi.mock('../api/connectorApi', () => ({ getConnectorStatus: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));

describe('ConnectClaudeHelpPage (V72 FR-72-20, V72.1 FR-72.1-32)', () => {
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
});

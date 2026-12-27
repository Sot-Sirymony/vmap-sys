import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getConnectorCoverage, getConnectorStatus } from '../api/connectorApi';
import { ConnectClaudeHelpPage } from './ConnectClaudeHelpPage';

vi.mock('../api/connectorApi', () => ({ getConnectorStatus: vi.fn(), getConnectorCoverage: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));

const open = (name: string) => userEvent.click(screen.getByRole('button', { name }));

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

    await open('Everything Claude can reach');
    expect(screen.getByRole('heading', { name: 'Everything Claude can reach' })).toBeInTheDocument();
    expect(screen.getByText('Your plan: vision areas, dreams.')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'habit' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: /archive, 2 more actions/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Yes, needs the reflections box' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Never reachable, and why' })).toBeInTheDocument();
    expect(screen.getByText('Criticism journal and obstacle conflict notes: they name other people')).toBeInTheDocument();
  });

  it('shows one section per growth system, the resources and the new prompts (V74 FR-74-28, 29, 57)', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    vi.mocked(getConnectorCoverage).mockResolvedValue({
      plan: ['dreams'],
      records: [],
      notReachable: [],
      resources: ['vms://method', 'vms://today'],
      prompts: ['get_unstuck'],
      growth: [
        { name: 'Dream conversion system', rows: [
          { source: 'FR-04', feature: 'Six-chain full check, every 30 days', reach: 'change', through: 'chain_full_check', reason: null },
          { source: 'FR-16', feature: 'Weekly time check', reach: 'read', through: 'time_check', reason: null },
          { source: 'FR-99', feature: 'Launch dashboard', reach: 'out', through: 'x', reason: 'Not reachable from Claude yet' },
        ] },
      ],
    });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);

    await open('Everything Claude can reach');
    expect(await screen.findByRole('heading', { name: 'Dream conversion system' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Read and change' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Read' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Not reachable: Not reachable from Claude yet' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Resources you can attach in Claude' })).toBeInTheDocument();
    expect(screen.getByText(/vms:\/\/method, vms:\/\/today/)).toBeInTheDocument();
    expect(screen.getByText('Get unstuck')).toBeInTheDocument();
    expect(screen.getByText(/What’s changed since last week/)).toBeInTheDocument();
  });

  it('says that the table could not be loaded, and tries again (V114 FR-114-37)', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    vi.mocked(getConnectorCoverage).mockRejectedValueOnce(new Error('down')).mockResolvedValue({ plan: ['dreams'], records: [], notReachable: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    await screen.findByText('https://vms.example/mcp');
    await open('Everything Claude can reach');
    expect(screen.getByText('This part could not be loaded.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Your plan: dreams.')).toBeInTheDocument();
  });

  it('says that the address could not be loaded, and tries again (V114 FR-114-37)', async () => {
    vi.mocked(getConnectorStatus).mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    await userEvent.click((await screen.findAllByRole('button', { name: 'Try again' }))[0]);
    expect(await screen.findByText('https://vms.example/mcp')).toBeInTheDocument();
  });

  it('opens with the steps and five examples, and folds the rest (V114 FR-114-34)', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    await screen.findByText('https://vms.example/mcp');
    expect(screen.getAllByRole('button', { name: /^Copy: (?!https)/ })).toHaveLength(5);
    for (const name of ['More examples', 'What Claude can and cannot do', 'Everything Claude can reach', 'Privacy and disconnecting']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'false');
      await open(name);
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'true');
    }
    // All 22 examples of before are still there.
    expect(screen.getAllByRole('button', { name: /^Copy: (?!https)/ })).toHaveLength(22);
    expect(screen.getByRole('heading', { name: 'What Claude cannot do' })).toBeInTheDocument();
  });

  it('copies an example, and marks the text when the browser does not allow it (V114 FR-114-35)', async () => {
    vi.mocked(getConnectorStatus).mockResolvedValue({ available: true, mcpUrl: 'https://vms.example/mcp', apps: [], recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    const text = 'Write my weekly review from what I finished this week.';
    const button = await screen.findByRole('button', { name: `Copy: ${text}` });
    const write = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('refused'));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: write } });
    fireEvent.click(button);
    expect(await screen.findByText('Copied.')).toBeInTheDocument();
    expect(write).toHaveBeenCalledWith(text);
    fireEvent.click(button);
    expect(await screen.findByText('Could not copy. The text is marked, so you can copy it yourself.')).toBeInTheDocument();
    expect(window.getSelection()?.toString()).toBe(text);
    vi.unstubAllGlobals();
  });

  it('says since when Claude is connected, with the way to Connected apps, and nothing about steps when it is off (V114 FR-114-36)', async () => {
    const apps = [{ id: 7, appName: 'Claude', scopes: ['plan.read' as const], connectedAt: '2026-12-01T08:00:00Z', lastUsedAt: null }];
    vi.mocked(getConnectorStatus).mockResolvedValueOnce({ available: true, mcpUrl: 'https://vms.example/mcp', apps, recentChanges: [] });
    const first = render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    expect(await screen.findByText(/^Claude is connected since .*Dec/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account → Connected apps' })).toHaveAttribute('href', '/settings/account');
    first.unmount();

    vi.mocked(getConnectorStatus).mockResolvedValue({ available: false, mcpUrl: 'https://vms.example/mcp', apps, recentChanges: [] });
    render(<MemoryRouter><ConnectClaudeHelpPage /></MemoryRouter>);
    expect(await screen.findByText(/not turned on for your account yet/)).toBeInTheDocument();
    expect(screen.queryByText('Copy this address:')).not.toBeInTheDocument();
    expect(screen.queryByText(/is connected since/)).not.toBeInTheDocument();
  });
});

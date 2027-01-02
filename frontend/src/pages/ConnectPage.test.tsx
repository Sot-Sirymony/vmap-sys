import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { approveConsentRequest, denyConsentRequest, getConsentRequest } from '../api/connectorApi';
import { ApiError } from '../api/apiClient';
import { rememberConnectRequest, waitingConnectPath } from '../utils/connectRequest';
import { ConnectPage } from './ConnectPage';

const logout = vi.hoisted(() => vi.fn());
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ logout, token: 'token', user: { id: 1, fullName: 'Dara', email: 'd@example.com', role: 'USER' } }) }));
vi.mock('../api/connectorApi', () => ({ getConsentRequest: vi.fn(), approveConsentRequest: vi.fn(), denyConsentRequest: vi.fn() }));

const KEY = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
const request = {
  appName: 'Claude', scopes: ['plan.read', 'plan.write', 'offline_access'], redirectHost: 'claude.ai',
  expiresAt: '2026-12-19T10:00:00Z', allowed: true, notAllowedReason: null,
} as const;

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><ConnectPage /></MemoryRouter>);
}

describe('ConnectPage (V72 FR-72-04)', () => {
  const assign = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.stubGlobal('location', { ...window.location, assign });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('asks first, keeps changing the plan unticked, and sends Claude only reading when allowed as is', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    vi.mocked(approveConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/api/mcp/auth_callback?code=c' });
    renderAt(`/connect?request=${KEY}`);

    expect(await screen.findByRole('heading', { name: 'Allow Claude to use your plan?' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Add and change items in my plan/ })).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));

    await waitFor(() => expect(approveConsentRequest).toHaveBeenCalledWith('token', KEY, ['plan.read', 'offline_access']));
    expect(assign).toHaveBeenCalledWith('https://claude.ai/api/mcp/auth_callback?code=c');
  });

  it('adds plan.write only when the box is ticked', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    vi.mocked(approveConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/cb' });
    renderAt(`/connect?request=${KEY}`);

    await userEvent.click(await screen.findByRole('checkbox', { name: /Add and change items in my plan/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));

    await waitFor(() => expect(approveConsentRequest).toHaveBeenCalledWith('token', KEY, ['plan.read', 'plan.write', 'offline_access']));
  });

  it('offers archive only after changing is ticked (V72.1 FR-72.1-30)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    vi.mocked(approveConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/cb' });
    renderAt(`/connect?request=${KEY}`);

    const archive = await screen.findByRole('checkbox', { name: /Archive and restore items/ });
    expect(archive).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: /Add and change items in my plan/ }));
    expect(archive).toBeEnabled();
    await userEvent.click(archive);
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));

    await waitFor(() => expect(approveConsentRequest).toHaveBeenCalledWith('token', KEY,
      ['plan.read', 'plan.write', 'plan.archive', 'offline_access']));
  });

  it('groups the plan boxes and offers private reflections unticked, sending them only when ticked (V73 FR-73-23, FR-73-32)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: ['plan.read', 'plan.write', 'reflections', 'offline_access'] });
    vi.mocked(approveConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/cb' });
    renderAt(`/connect?request=${KEY}`);

    expect(await screen.findByRole('heading', { name: 'Your plan' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Private reflections' })).toBeInTheDocument();
    const reflections = screen.getByRole('checkbox', { name: /Read and write my private reflections/ });
    expect(reflections).not.toBeChecked();
    expect(screen.getByText(/Your journals, Daily Log reflections, gratitude/)).toBeInTheDocument();

    // Reflections can be ticked without changing the plan.
    await userEvent.click(reflections);
    expect(screen.getByText(/When Claude reads them, they are sent to Anthropic/)).toBeInTheDocument();
    expect(screen.getByText(/Your criticism journal, obstacle conflict notes/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));

    await waitFor(() => expect(approveConsentRequest).toHaveBeenCalledWith('token', KEY, ['plan.read', 'reflections', 'offline_access']));
  });

  it('offers share links and the criticism log unticked, each only after its parent box (V74 FR-74-27, FR-74-50)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({
      ...request, scopes: ['plan.read', 'plan.write', 'reflections', 'sharing', 'criticism', 'offline_access'],
    });
    vi.mocked(approveConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/cb' });
    renderAt(`/connect?request=${KEY}`);

    const sharing = await screen.findByRole('checkbox', { name: /Create links that show my plan or reports to people outside VMS/ });
    expect(sharing).toBeDisabled();
    expect(screen.getByText('Tick "Add and change items in my plan" first.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Include my criticism log/ })).toBeDisabled();

    await userEvent.click(screen.getByRole('checkbox', { name: /^Add and change items in my plan/ }));
    expect(sharing).toBeEnabled();
    expect(sharing).not.toBeChecked();
    await userEvent.click(sharing);
    await userEvent.click(screen.getByRole('checkbox', { name: /Read and write my private reflections/ }));
    const criticism = screen.getByRole('checkbox', { name: /Include my criticism log/ });
    expect(criticism).not.toBeChecked();
    expect(screen.getByText(/Who said it is never sent/)).toBeInTheDocument();
    await userEvent.click(criticism);
    expect(screen.getByText(/Who said a criticism, obstacle conflict notes/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));

    await waitFor(() => expect(approveConsentRequest).toHaveBeenCalledWith('token', KEY,
      ['plan.read', 'plan.write', 'reflections', 'sharing', 'criticism', 'offline_access']));
  });

  it('offers My situation and money unticked (V150 FR-150-01)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: ['plan.read', 'plan.write', 'situation', 'offline_access'] });
    vi.mocked(approveConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/cb' });
    renderAt(`/connect?request=${KEY}`);

    const situation = await screen.findByRole('checkbox', { name: /Read and change My situation and money/ });
    expect(situation).not.toBeChecked();
    await userEvent.click(situation);
    await userEvent.click(screen.getByRole('button', { name: 'Allow' }));
    await waitFor(() => expect(approveConsentRequest).toHaveBeenCalledWith('token', KEY,
      expect.arrayContaining(['plan.read', 'situation', 'offline_access'])));
  });

  it('does not show the reflections box when Claude does not ask for it', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    renderAt(`/connect?request=${KEY}`);
    expect(await screen.findByRole('heading', { name: 'Your plan' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /private reflections/ })).not.toBeInTheDocument();
  });

  it('says no and goes back to Claude, and the question is used once (V114 FR-114-30, FR-114-33)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    vi.mocked(denyConsentRequest).mockResolvedValue({ redirectUrl: 'https://claude.ai/cb?error=access_denied' });
    rememberConnectRequest('/connect', `?request=${KEY}`);
    renderAt('/connect');

    await userEvent.click(await screen.findByRole('button', { name: "Don't allow" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://claude.ai/cb?error=access_denied'));
    expect(waitingConnectPath()).toBeNull();
  });

  it('uses the request kept before sign-in, and says when the account may not connect', async () => {
    rememberConnectRequest('/connect', `?request=${KEY}`);
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: ['plan.read'], allowed: false,
      notAllowedReason: "The Claude connector isn't turned on for your account yet. Ask your admin." });
    renderAt('/connect');

    expect(await screen.findByText(/isn't turned on for your account/)).toBeInTheDocument();
    expect(getConsentRequest).toHaveBeenCalledWith('token', KEY);
    expect(screen.queryByRole('button', { name: 'Allow' })).not.toBeInTheDocument();
    // V114 (FR-114-33)
    expect(screen.getByRole('button', { name: 'Back to Claude' })).toBeInTheDocument();
  });

  it('shows whose account it is, and lets another person answer the same question (V114 FR-114-31)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    rememberConnectRequest('/connect', `?request=${KEY}`);
    // Signing out forgets the question (AuthContext), like in the app.
    logout.mockImplementation(() => sessionStorage.clear());
    renderAt('/connect');
    expect(await screen.findByText('d@example.com')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use another account' }));
    expect(logout).toHaveBeenCalled();
    expect(waitingConnectPath()).toBe(`/connect?request=${KEY}`);
    expect(denyConsentRequest).not.toHaveBeenCalled();
  });

  it('becomes too old while the page is open (V114 FR-114-32)', async () => {
    vi.mocked(getConsentRequest).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    vi.mocked(approveConsentRequest).mockRejectedValue(new ApiError('This request has expired. Go back to Claude and connect again.', 404));
    renderAt(`/connect?request=${KEY}`);
    await userEvent.click(await screen.findByRole('button', { name: 'Allow' }));
    expect(await screen.findByText(/older than 10 minutes/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Allow' })).not.toBeInTheDocument();
  });

  it('keeps the question when Vision Map cannot be reached, and asks again', async () => {
    vi.mocked(getConsentRequest).mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({ ...request, scopes: [...request.scopes] });
    rememberConnectRequest('/connect', `?request=${KEY}`);
    renderAt('/connect');
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Allow' })).toBeInTheDocument();
    expect(waitingConnectPath()).not.toBeNull();
  });

  it('shows an expired request, and explains where to start without one', async () => {
    vi.mocked(getConsentRequest).mockRejectedValue(new ApiError('This request has expired. Go back to Claude and connect again.', 404));
    rememberConnectRequest('/connect', `?request=${KEY}`);
    const { unmount } = renderAt(`/connect?request=${KEY}`);
    // V114 (FR-114-30, FR-114-32): what to do, two ways on, and the question is forgotten.
    expect(await screen.findByText('This question from Claude is older than 10 minutes. Go back to Claude and choose Connect again.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to Today' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'How to use VMS in Claude' })).toHaveAttribute('href', '/connect/claude');
    expect(waitingConnectPath()).toBeNull();
    unmount();

    sessionStorage.clear();
    renderAt('/connect');
    expect(screen.getByText(/There is no connection request here/)).toBeInTheDocument();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as growthApi from '../api/growthApi';
import { resetHideWisdom } from '../hooks/useHideWisdom';

vi.mock('../api/preferencesApi', () => ({
  getAppearancePreferences: vi.fn().mockResolvedValue({}),
  updateAppearancePreferences: vi.fn().mockResolvedValue({}),
}));
vi.mock('../api/growthApi');
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ token: 'token', appearance: null }),
}));

const { ThemeModeProvider } = await import('../context/ThemeModeContext');
const { AppearanceSettingsPage } = await import('./AppearanceSettingsPage');

describe('Hide the wisdom tools (V67 GW-FR-15)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetHideWisdom();
  });

  it('is off by default and saves the change', async () => {
    vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
    vi.mocked(growthApi.saveGrowthSettings).mockResolvedValue({ hideWisdom: true });
    render(<MemoryRouter initialEntries={['/settings/appearance#menu']}><ThemeModeProvider><AppearanceSettingsPage /></ThemeModeProvider></MemoryRouter>);
    const toggle = screen.getByRole('switch', { name: /Hide the wisdom tools/ });
    await waitFor(() => expect(growthApi.getGrowthSettings).toHaveBeenCalledWith('token'));
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(growthApi.saveGrowthSettings).toHaveBeenCalledWith('token', { hideWisdom: true });
    await waitFor(() => expect(toggle).toBeChecked());
  });

  it('shows a save error', async () => {
    vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
    vi.mocked(growthApi.saveGrowthSettings).mockRejectedValue(new Error('Down'));
    render(<MemoryRouter initialEntries={['/settings/appearance#menu']}><ThemeModeProvider><AppearanceSettingsPage /></ThemeModeProvider></MemoryRouter>);
    await userEvent.click(screen.getByRole('switch', { name: /Hide the wisdom tools/ }));
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });
});

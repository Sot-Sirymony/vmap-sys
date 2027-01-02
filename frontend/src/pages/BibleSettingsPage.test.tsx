import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../api/bibleSettingsApi';
import type { BibleSettings } from '../types/bibleSettings';
import { BibleSettingsPage } from './BibleSettingsPage';

const auth = vi.hoisted(() => ({ permissions: ['MANAGE_AI_SETTINGS'] as string[] }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 't', user: { permissions: auth.permissions } }) }));
vi.mock('../components/step-up/useStepUp', () => ({
  isStepUpCancelled: () => false,
  useStepUp: () => ({ dialog: null, protect: (_action: string, run: (code?: number) => Promise<unknown>) => run(7) }),
}));
vi.mock('../api/bibleSettingsApi');

const EMPTY: BibleSettings = {
  keySource: 'NONE', keyReadable: true, keyLast4: null, keyUpdatedAt: null, keyUpdatedBy: null,
  khmerVersionId: 85, useForKhmer: false, lastTestAt: null, lastTestOk: null, lastTestMessage: null,
};
const SAVED: BibleSettings = { ...EMPTY, keySource: 'DATABASE', keyLast4: 'wxyz', keyUpdatedAt: '2026-12-30T01:00:00Z', keyUpdatedBy: 'Ada' };

describe('V140 Bible settings', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.permissions = ['MANAGE_AI_SETTINGS'];
  });

  it('saves a key once and then shows only its last four characters (FR-140-02, FR-140-03)', async () => {
    vi.mocked(api.getBibleSettings).mockResolvedValue(EMPTY);
    vi.mocked(api.saveBibleAppKey).mockResolvedValue(SAVED);
    render(<BibleSettingsPage />);
    const field = await screen.findByLabelText('New app key');
    fireEvent.change(field, { target: { value: 'yv-test-app-key-0000000000wxyz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save key' }));

    expect(await screen.findByText('…wxyz')).toBeInTheDocument();
    expect(api.saveBibleAppKey).toHaveBeenCalledWith('t', 'yv-test-app-key-0000000000wxyz', 7);
    expect(field).toHaveValue('');
  });

  it('tests, changes the version and removes the key (FR-140-05, FR-140-06)', async () => {
    vi.mocked(api.getBibleSettings).mockResolvedValue(SAVED);
    vi.mocked(api.testBibleConnection).mockResolvedValue({
      ...SAVED, lastTestAt: '2026-12-30T01:00:00Z', lastTestOk: false, lastTestMessage: 'This app key is not licensed for that Bible version.',
    });
    vi.mocked(api.updateBibleSettings).mockResolvedValue({ ...SAVED, khmerVersionId: 1 });
    vi.mocked(api.removeBibleAppKey).mockResolvedValue(EMPTY);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<BibleSettingsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Test connection' }));
    expect(await screen.findByText(/not licensed/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Version ID'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save version' }));
    await waitFor(() => expect(api.updateBibleSettings).toHaveBeenCalledWith('t', 1));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove key' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Remove key' }));
    expect(await screen.findByText('No key yet')).toBeInTheDocument();
  });

  it('turns YouVersion on for Khmer only after a passed test (FR-140-06)', async () => {
    vi.mocked(api.getBibleSettings).mockResolvedValue({ ...SAVED, lastTestOk: true });
    vi.mocked(api.updateBibleSettings).mockResolvedValue({ ...SAVED, lastTestOk: true, useForKhmer: true });
    render(<BibleSettingsPage />);
    const use = await screen.findByRole('switch', { name: 'Use YouVersion for Khmer' });
    fireEvent.click(use);
    await waitFor(() => expect(api.updateBibleSettings).toHaveBeenCalledWith('t', 85, true));
    await waitFor(() => expect(use).toBeChecked());
  });

  it('says why it could not load', async () => {
    vi.mocked(api.getBibleSettings).mockRejectedValue(new Error('boom'));
    render(<BibleSettingsPage />);
    expect(await screen.findByText(/boom|Unable to load/)).toBeInTheDocument();
  });

  it('is closed to everyone else (FR-140-01)', () => {
    auth.permissions = [];
    render(<BibleSettingsPage />);
    expect(screen.getByText('Only an administrator can change Bible settings.')).toBeInTheDocument();
    expect(api.getBibleSettings).not.toHaveBeenCalled();
  });
});

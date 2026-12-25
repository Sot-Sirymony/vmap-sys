import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as twoFactorApi from '../api/twoFactorApi';
import { renderPage } from '../test/render';
import { TwoFactorAdminPage } from './TwoFactorAdminPage';

vi.mock('../api/twoFactorApi');

const rows: twoFactorApi.TwoFactorReportRow[] = [
  { userId: 2, fullName: 'Dara Coach', email: 'dara@example.com', role: 'COACH', enabled: true, method: 'TOTP', overdue: false, biometricDevices: 2 },
  { userId: 4, fullName: 'Sok Participant', email: 'sok@example.com', role: 'USER', enabled: false, overdue: false, biometricDevices: 0 },
];

/** V91 (FR-91-36, FR-91-37): device counts and removing all of a person's devices. */
describe('TwoFactorAdminPage biometric devices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(twoFactorApi.getTwoFactorReport).mockResolvedValue(rows);
  });

  const open = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Remove the fingerprint or face devices of Dara Coach' }));
    return screen.findByRole('dialog');
  };

  it('shows the count, never the devices, and removes them with a reason', async () => {
    vi.mocked(twoFactorApi.removeBiometricDevicesOf).mockResolvedValue(undefined);
    renderPage(<TwoFactorAdminPage />, { role: 'ADMIN' });
    expect(await screen.findByRole('columnheader', { name: 'Biometric devices' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove the fingerprint or face devices of Sok Participant' })).toBeNull();
    const dialog = await open();
    await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Lost phone; called on the number on file');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(twoFactorApi.removeBiometricDevicesOf).toHaveBeenCalledWith(expect.anything(), 2,
      'Lost phone; called on the number on file', undefined));
    expect(await screen.findByText(/devices of Dara Coach were removed/)).toBeInTheDocument();
  });

  it('does nothing without a reason, and shows a refusal', async () => {
    vi.mocked(twoFactorApi.removeBiometricDevicesOf).mockRejectedValueOnce(new Error('This person has no fingerprint or face devices.'));
    renderPage(<TwoFactorAdminPage />, { role: 'ADMIN' });
    const dialog = await open();
    expect(within(dialog).getByRole('button', { name: 'Remove' })).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Asked by the person');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(await within(dialog).findByText('This person has no fingerprint or face devices.')).toBeInTheDocument();
  });

  it('has no column for a server that reports no devices', async () => {
    vi.mocked(twoFactorApi.getTwoFactorReport).mockResolvedValue(rows.map(({ biometricDevices: _ignored, ...row }) => row));
    renderPage(<TwoFactorAdminPage />, { role: 'ADMIN' });
    await screen.findByText('Dara Coach');
    expect(screen.queryByRole('columnheader', { name: 'Biometric devices' })).toBeNull();
  });
});

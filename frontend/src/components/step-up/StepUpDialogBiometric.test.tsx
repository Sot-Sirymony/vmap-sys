import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as biometricApi from '../../api/biometricApi';
import * as stepUpApi from '../../api/stepUpApi';
import { StepUpDialog } from './StepUpDialog';

vi.mock('../../api/stepUpApi', () => ({ requestStepUpCode: vi.fn(), verifyStepUpCode: vi.fn() }));
vi.mock('../../api/biometricApi');
const webauthn = { supported: true, getPasskey: vi.fn() };
vi.mock('../../utils/webauthn', async (original) => ({
  ...(await original<typeof import('../../utils/webauthn')>()),
  passkeysSupported: () => webauthn.supported,
  getPasskey: (...args: unknown[]) => webauthn.getPasskey(...args),
}));
const { PasskeyCancelled } = await import('../../utils/webauthn');

const sent = { challengeId: 41, sentTo: 's*****@g****.com', expiresAt: new Date(Date.now() + 600_000).toISOString(),
  resendAfter: new Date(Date.now() - 1000).toISOString(), delivery: 'EMAIL' as const };
const phone = { id: 1, name: 'Phone', createdAt: '2026-12-01T00:00:00Z', backedUp: false, current: false };

/** V91 (FR-91-33 to FR-91-35): "Verify it's you" with a fingerprint or face device. */
describe('StepUpDialog with a fingerprint or face device', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    webauthn.supported = true;
    vi.mocked(stepUpApi.requestStepUpCode).mockResolvedValue(sent);
    vi.mocked(biometricApi.getBiometricDevices).mockResolvedValue({ allowed: true, maxDevices: 10, devices: [phone] });
    vi.mocked(biometricApi.getBiometricStepUpOptions).mockResolvedValue({ challenge: 'AQ' } as never);
    vi.mocked(biometricApi.verifyBiometricStepUp).mockResolvedValue({ verified: true, challengeId: 77 });
    webauthn.getPasskey.mockResolvedValue({ id: 'x' });
  });

  it('offers the device first, sends no code, and gives the verified id', async () => {
    const onVerified = vi.fn();
    render(<StepUpDialog token="t" action="EXPORT_DATA" onVerified={onVerified} onCancel={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Use fingerprint or face' }));
    await waitFor(() => expect(onVerified).toHaveBeenCalledWith(77));
    expect(biometricApi.verifyBiometricStepUp).toHaveBeenCalledWith('t', 'EXPORT_DATA', { id: 'x' });
    expect(stepUpApi.requestStepUpCode).not.toHaveBeenCalled();
  });

  it('"Send a code instead" sends the code; a closed prompt says nothing, a refusal is shown', async () => {
    webauthn.getPasskey.mockRejectedValueOnce(new PasskeyCancelled());
    render(<StepUpDialog token="t" action="EXPORT_DATA" onVerified={vi.fn()} onCancel={vi.fn()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Use fingerprint or face' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Use fingerprint or face' })).toBeEnabled());
    expect(screen.queryByRole('alert')).toBeNull();
    vi.mocked(biometricApi.verifyBiometricStepUp).mockRejectedValueOnce(new Error('This device is not set up for VMS. Sign in another way, then add it in Settings, Security.'));
    await userEvent.click(screen.getByRole('button', { name: 'Use fingerprint or face' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This device is not set up for VMS');
    await userEvent.click(screen.getByRole('button', { name: 'Send a code instead' }));
    await waitFor(() => expect(stepUpApi.requestStepUpCode).toHaveBeenCalled());
    expect(await screen.findByLabelText('Code')).toBeInTheDocument();
  });

  it('is not offered for an address check, without a device, or when not allowed', async () => {
    const { unmount } = render(<StepUpDialog token="t" action="CONFIRM_REMINDER_EMAIL" target="a@b.c" onVerified={vi.fn()} onCancel={vi.fn()} />);
    await waitFor(() => expect(stepUpApi.requestStepUpCode).toHaveBeenCalledTimes(1));
    expect(biometricApi.getBiometricDevices).not.toHaveBeenCalled();
    unmount();

    vi.mocked(biometricApi.getBiometricDevices).mockResolvedValue({ allowed: false, maxDevices: 10, devices: [phone] });
    const second = render(<StepUpDialog token="t" action="EXPORT_DATA" onVerified={vi.fn()} onCancel={vi.fn()} />);
    await waitFor(() => expect(stepUpApi.requestStepUpCode).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('button', { name: 'Use fingerprint or face' })).toBeNull();
    second.unmount();

    vi.mocked(biometricApi.getBiometricDevices).mockRejectedValue(new Error('offline'));
    render(<StepUpDialog token="t" action="EXPORT_DATA" onVerified={vi.fn()} onCancel={vi.fn()} />);
    await waitFor(() => expect(stepUpApi.requestStepUpCode).toHaveBeenCalledTimes(3));
  });
});

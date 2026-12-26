import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as biometricApi from '../../api/biometricApi';
import { currentLocation, renderPage } from '../../test/render';
import { markBiometricOfferDue } from '../../utils/biometricOfferDue';
import { BiometricSignInOffer } from './BiometricSignInOffer';

vi.mock('../../api/biometricApi');
const reader = { available: true };
vi.mock('../../utils/webauthn', async (original) => ({
  ...(await original<typeof import('../../utils/webauthn')>()),
  builtInReaderAvailable: () => Promise.resolve(reader.available),
}));

const OFFER = /Sign in faster next time/;

/** V91 (FR-91-24): the one offer after a password sign-in. */
describe('BiometricSignInOffer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    reader.available = true;
    vi.mocked(biometricApi.getBiometricDevices).mockResolvedValue({ allowed: true, maxDevices: 10, devices: [] });
  });

  it('shows nothing unless a password sign-in just happened', async () => {
    renderPage(<BiometricSignInOffer />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText(OFFER)).toBeNull();
    expect(biometricApi.getBiometricDevices).not.toHaveBeenCalled();
  });

  it('offers once to an allowed person with no device, and Set up opens Security', async () => {
    markBiometricOfferDue();
    renderPage(<BiometricSignInOffer />);
    expect(await screen.findByText(OFFER)).toBeInTheDocument();
    expect(sessionStorage.getItem('vmap.biometricOfferDue')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Set up' }));
    expect(currentLocation()).toBe('/settings/security');
  });

  it('Not now hides it for 90 days on this device', async () => {
    markBiometricOfferDue();
    const { unmount } = renderPage(<BiometricSignInOffer />);
    await userEvent.click(await screen.findByRole('button', { name: 'Not now' }));
    const until = Number(localStorage.getItem('vmap.biometricOfferNotNowUntil'));
    expect(until - Date.now()).toBeGreaterThan(89 * 24 * 60 * 60 * 1000);
    unmount();
    markBiometricOfferDue();
    renderPage(<BiometricSignInOffer />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText(OFFER)).toBeNull();
  });

  it('is not offered without a reader, to a person not allowed, or to one who already has a device', async () => {
    reader.available = false;
    markBiometricOfferDue();
    const first = renderPage(<BiometricSignInOffer />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(biometricApi.getBiometricDevices).not.toHaveBeenCalled();
    first.unmount();

    reader.available = true;
    vi.mocked(biometricApi.getBiometricDevices).mockResolvedValue({ allowed: false, maxDevices: 10, devices: [] });
    markBiometricOfferDue();
    const second = renderPage(<BiometricSignInOffer />);
    await waitFor(() => expect(biometricApi.getBiometricDevices).toHaveBeenCalled());
    expect(screen.queryByText(OFFER)).toBeNull();
    second.unmount();

    vi.mocked(biometricApi.getBiometricDevices).mockResolvedValue({ allowed: true, maxDevices: 10,
      devices: [{ id: 1, name: 'Phone', createdAt: '2026-12-01T00:00:00Z', backedUp: false, current: false }] });
    markBiometricOfferDue();
    renderPage(<BiometricSignInOffer />);
    await waitFor(() => expect(biometricApi.getBiometricDevices).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(OFFER)).toBeNull();
  });
});

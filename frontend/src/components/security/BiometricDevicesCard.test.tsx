import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/apiClient';

const api = {
  getBiometricDevices: vi.fn(),
  startAddingBiometricDevice: vi.fn(),
  addBiometricDevice: vi.fn(),
  renameBiometricDevice: vi.fn(),
  removeBiometricDevice: vi.fn(),
};
vi.mock('../../api/biometricApi', () => api);

const webauthn = { passkeysSupported: vi.fn(() => true), createPasskey: vi.fn() };
vi.mock('../../utils/webauthn', async (original) => ({
  ...(await original<typeof import('../../utils/webauthn')>()),
  passkeysSupported: () => webauthn.passkeysSupported(),
  createPasskey: (...args: unknown[]) => webauthn.createPasskey(...args),
}));

const { BiometricDevicesCard, suggestedDeviceName } = await import('./BiometricDevicesCard');
const { PasskeyCancelled } = await import('../../utils/webauthn');

const phone = { id: 7, name: 'My phone', createdAt: '2026-12-01T10:00:00Z', lastUsedAt: null, backedUp: true, current: false };

describe('BiometricDevicesCard (V91, FR-91-17 to FR-91-23)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    webauthn.passkeysSupported.mockReturnValue(true);
  });

  it('shows nothing to a person who may not use it and has no devices', async () => {
    api.getBiometricDevices.mockResolvedValue({ allowed: false, maxDevices: 10, devices: [] });
    const { container } = render(<BiometricDevicesCard token="t" />);
    await waitFor(() => expect(api.getBiometricDevices).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('when turned off, still lists saved devices and lets the person remove them', async () => {
    api.getBiometricDevices.mockResolvedValue({ allowed: false, maxDevices: 10, devices: [phone] });
    api.removeBiometricDevice.mockResolvedValue({ allowed: false, maxDevices: 10, devices: [] });
    const user = userEvent.setup();
    render(<BiometricDevicesCard token="t" />);
    expect(await screen.findByText(/Turned off by your administrator/)).toBeInTheDocument();
    expect(screen.getByText('Saved in your cloud account')).toBeInTheDocument();
    expect(screen.getByText(/Not used yet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add this device' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.removeBiometricDevice).toHaveBeenCalledWith('t', 7, undefined));
    expect(await screen.findByText(/Device removed/)).toBeInTheDocument();
  });

  it('adds this device with a name, after the shared-device warning', async () => {
    api.getBiometricDevices.mockResolvedValue({ allowed: true, maxDevices: 10, devices: [] });
    api.startAddingBiometricDevice.mockResolvedValue({ challenge: 'AQ' });
    webauthn.createPasskey.mockResolvedValue({ id: 'x' });
    api.addBiometricDevice.mockResolvedValue({ allowed: true, maxDevices: 10, devices: [{ ...phone, name: 'Work phone', lastUsedAt: '2026-12-02T10:00:00Z', backedUp: false, current: true }] });
    const user = userEvent.setup();
    render(<BiometricDevicesCard token="t" />);
    await user.click(await screen.findByRole('button', { name: 'Add this device' }));
    expect(screen.getByText(/Only add a device that you alone use/)).toBeInTheDocument();
    const field = screen.getByLabelText('Device name');
    await user.clear(field);
    await user.type(field, 'Work phone');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(api.addBiometricDevice).toHaveBeenCalledWith('t', 'Work phone', { id: 'x' }));
    expect(await screen.findByText(/Device added/)).toBeInTheDocument();
    expect(screen.getByText('This session')).toBeInTheDocument();
    expect(screen.getByText(/Last used/)).toBeInTheDocument();
  });

  it('says nothing when the person closes the device prompt, and shows server refusals', async () => {
    api.getBiometricDevices.mockResolvedValue({ allowed: true, maxDevices: 10, devices: [] });
    api.startAddingBiometricDevice.mockResolvedValue({ challenge: 'AQ' });
    webauthn.createPasskey.mockRejectedValueOnce(new PasskeyCancelled());
    const user = userEvent.setup();
    render(<BiometricDevicesCard token="t" />);
    await user.click(await screen.findByRole('button', { name: 'Add this device' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(webauthn.createPasskey).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled());
    expect(api.addBiometricDevice).not.toHaveBeenCalled();
    expect(screen.queryByText(/Something went wrong/)).toBeNull();

    webauthn.createPasskey.mockResolvedValue({ id: 'x' });
    api.addBiometricDevice.mockRejectedValueOnce(new ApiError('This device is already saved.', 409));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('This device is already saved.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Add this device' })).toBeInTheDocument();
  });

  it('renames a device', async () => {
    api.getBiometricDevices.mockResolvedValue({ allowed: true, maxDevices: 10, devices: [phone] });
    api.renameBiometricDevice.mockResolvedValue({ allowed: true, maxDevices: 10, devices: [{ ...phone, name: 'Old phone' }] });
    const user = userEvent.setup();
    render(<BiometricDevicesCard token="t" />);
    await user.click(await screen.findByRole('button', { name: 'Rename' }));
    const field = screen.getByLabelText('Device name');
    await user.clear(field);
    await user.type(field, 'Old phone');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.renameBiometricDevice).toHaveBeenCalledWith('t', 7, 'Old phone'));
    expect(await screen.findByText('Old phone')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Rename' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Device name')).toBeNull();
  });

  it('explains a browser without support and the limit of ten', async () => {
    webauthn.passkeysSupported.mockReturnValue(false);
    api.getBiometricDevices.mockResolvedValue({ allowed: true, maxDevices: 10, devices: [] });
    const { unmount } = render(<BiometricDevicesCard token="t" />);
    expect(await screen.findByText('This device has no fingerprint or face sign-in.')).toBeInTheDocument();
    unmount();
    webauthn.passkeysSupported.mockReturnValue(true);
    api.getBiometricDevices.mockResolvedValue({ allowed: true, maxDevices: 1, devices: [phone] });
    render(<BiometricDevicesCard token="t" />);
    expect(await screen.findByText('You can save up to 10 devices. Remove one first.')).toBeInTheDocument();
  });

  it('suggests a name from the browser', () => {
    expect(suggestedDeviceName('Mozilla (iPhone; CPU iPhone OS 18)')).toBe('iPhone');
    expect(suggestedDeviceName('Mozilla (iPad; CPU OS 18)')).toBe('iPad');
    expect(suggestedDeviceName('Mozilla (Linux; Android 15)')).toBe('Android phone');
    expect(suggestedDeviceName('Mozilla (Macintosh; Intel Mac OS X 15)')).toBe('Mac');
    expect(suggestedDeviceName('Mozilla (Windows NT 10.0)')).toBe('Windows computer');
    expect(suggestedDeviceName('Mozilla (X11; Linux x86_64)')).toBe('Computer');
    expect(suggestedDeviceName('curl')).toBe('My device');
  });
});

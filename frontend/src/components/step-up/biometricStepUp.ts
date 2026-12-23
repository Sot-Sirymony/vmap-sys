import { getBiometricDevices, getBiometricStepUpOptions, verifyBiometricStepUp } from '../../api/biometricApi';
import type { StepUpAction } from '../../types/vision';
import { getPasskey, passkeysSupported } from '../../utils/webauthn';

/**
 * V91 (FR-91-33, FR-91-35): whether "Verify it's you" offers the person's
 * fingerprint or face device. Never for an address check (a finger cannot
 * prove who owns a mailbox), never on a browser without passkeys; otherwise
 * only when the person may use biometrics and has a device saved.
 */
export async function biometricStepUpOffered(token: string, action: StepUpAction): Promise<boolean> {
  if (action === 'CONFIRM_REMINDER_EMAIL' || !passkeysSupported()) return false;
  try {
    const devices = await getBiometricDevices(token);
    return devices.allowed && devices.devices.length > 0;
  } catch {
    return false;
  }
}

/** FR-91-34: the device's proof, as the id of a verified "Verify it's you" challenge. */
export async function verifyWithDevice(token: string, action: StepUpAction): Promise<number | undefined> {
  const options = await getBiometricStepUpOptions(token, action);
  const credential = await getPasskey(options);
  return (await verifyBiometricStepUp(token, action, credential)).challengeId;
}

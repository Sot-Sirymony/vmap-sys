import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V91 (BRD V91.0.0, NFR-91-08): every string of the biometric sign-in screens, and the server's messages, in Khmer. */
const CHANGED = [
  'components/admin/BiometricAccessCard.tsx',
  'pages/SecurityAccessPage.tsx',
  'components/security/BiometricDevicesCard.tsx',
  'pages/SecuritySettingsPage.tsx',
  'components/common/BiometricSignInSection.tsx',
  'components/security/BiometricSignInOffer.tsx',
  'pages/LoginPage.tsx',
  'components/step-up/StepUpDialog.tsx',
  'pages/TwoFactorAdminPage.tsx',
];

const SERVER: string[] = [
  'This device is already saved.',
  'That device is not saved in your account.',
  'Give the device a name of 1 to 60 characters.',
  'You can save up to 10 devices. Remove one first.',
  'This fingerprint or face check has ended. Try again.',
  'The fingerprint or face check could not be confirmed. Try again or use your password.',
  'This device is not set up for VMS. Sign in another way, then add it in Settings, Security.',
  'This device was refused because it may have been copied. Sign in another way and remove it in Settings, Security.',
  'Biometric sign-in is turned off. Use your password or Google.',
  'Sign-in cancelled. Try again or use your password.',
  'Too many fingerprint or face sign-in attempts from this network. Try again in a few minutes.',
  'You have added 10 devices in the last hour. Try again later.',
  'This person has no fingerprint or face devices.',
  'Remove your own devices in Settings, Security.',
  'Only admins can remove another person\'s fingerprint or face devices.',
  // The security log's labels for the V91 events.
  'Biometric device added', 'Biometric device removed', 'Biometric device removed by admin',
  'Biometric sign in succeeded', 'Biometric sign in failed', 'Biometric key suspect',
];

describe('V91 Khmer entries (NFR-91-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the server messages the pages show', () => {
    expect(SERVER.filter((text) => !(text in km))).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import type { SecurityAccess } from '../../types/securityAccess';
import { biometricDraftOf, biometricInput, describeBiometricChanges } from './BiometricAccessCard';

const saved = (extra: Partial<SecurityAccess> = {}): SecurityAccess => ({
  passwordSignIn: true, googleSignIn: true, twoFactorScope: 'PRIVILEGED', googleAvailable: true, canChange: true,
  updatedAt: '2026-12-23T08:00:00Z', updatedBy: null,
  password: { accounts: 1, onlyWay: 1, openSessions: 1 }, google: { accounts: 0, onlyWay: 0, openSessions: 0 },
  biometricSignIn: true, biometricForUsers: false, biometricAvailable: true,
  biometric: { people: 1, devices: 1, openSessions: 5, othersOpenSessions: 2 },
  ...extra,
});

/** V91 (FR-91-07, FR-91-08): what a save sends and what the confirm window says. */
describe('BiometricAccessCard helpers', () => {
  it('reads an older server as both switches off', () => {
    expect(biometricDraftOf({ ...saved(), biometricSignIn: undefined, biometricForUsers: undefined }))
      .toEqual({ biometricSignIn: false, biometricForUsers: false });
  });

  it('sends only the switches that changed', () => {
    expect(biometricInput(saved(), { biometricSignIn: true, biometricForUsers: false })).toEqual({});
    expect(biometricInput(saved(), { biometricSignIn: true, biometricForUsers: true })).toEqual({ biometricForUsers: true });
    expect(biometricInput(saved(), { biometricSignIn: false, biometricForUsers: false })).toEqual({ biometricSignIn: false });
  });

  it('describes each change, with numbers only where people are signed out', () => {
    expect(describeBiometricChanges(saved(), { biometricSignIn: true, biometricForUsers: true }))
      .toEqual(['Let other users use biometric sign-in.']);
    expect(describeBiometricChanges(saved({ biometricSignIn: false, biometricForUsers: true }), { biometricSignIn: false, biometricForUsers: false }))
      .toEqual(['Stop other users using biometric sign-in.']);
    expect(describeBiometricChanges(saved({ biometric: undefined }), { biometricSignIn: false, biometricForUsers: false })[0])
      .toContain(' 0 people signed in this way');
  });
});

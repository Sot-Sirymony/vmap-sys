import { apiClient } from './apiClient';
import { stepUpHeader } from './stepUpApi';
import type { AuthResponse } from '../types/auth';
import type { PasskeyCreationOptions, PasskeyCredential, PasskeyRequestOptions } from '../utils/webauthn';

/** V91 (FR-91-17, FR-91-21): one saved fingerprint or face device. */
export type BiometricDevice = {
  id: number;
  name: string;
  createdAt: string;
  lastUsedAt?: string | null;
  /** "Saved in your cloud account": the passkey is synced by Apple or Google. */
  backedUp: boolean;
  /** This session was opened with this device. */
  current: boolean;
};

export type BiometricDevices = { allowed: boolean; maxDevices: number; devices: BiometricDevice[] };

const DEVICES = '/account/biometric-devices';

export function getBiometricDevices(token: string) {
  return apiClient<BiometricDevices>(DEVICES, { token });
}

/** FR-91-18: needs a fresh "Verify it's you" code (BIOMETRIC_SETTINGS). */
export function startAddingBiometricDevice(token: string, stepUp?: number) {
  return apiClient<PasskeyCreationOptions>(`${DEVICES}/options`, { method: 'POST', headers: stepUpHeader(stepUp), token });
}

export function addBiometricDevice(token: string, name: string, credential: PasskeyCredential) {
  return apiClient<BiometricDevices>(DEVICES, { method: 'POST', body: JSON.stringify({ name, credential }), token });
}

export function renameBiometricDevice(token: string, id: number, name: string) {
  return apiClient<BiometricDevices>(`${DEVICES}/${id}`, { method: 'PATCH', body: JSON.stringify({ name }), token });
}

/** FR-91-21: needs a fresh "Verify it's you" code (BIOMETRIC_SETTINGS). */
export function removeBiometricDevice(token: string, id: number, stepUp?: number) {
  return apiClient<BiometricDevices>(`${DEVICES}/${id}`, { method: 'DELETE', headers: stepUpHeader(stepUp), token });
}

/** V91 (FR-91-25): step 1 of signing in. Public: no email address, the device offers its accounts. */
export function getBiometricSignInOptions() {
  return apiClient<PasskeyRequestOptions>('/auth/biometric/options', { method: 'POST' });
}

/** V91 (FR-91-27, FR-91-29): step 2. Opens a session; no two-step code (D-91-4). */
export function verifyBiometricSignIn(credential: PasskeyCredential, remember: boolean) {
  return apiClient<AuthResponse>('/auth/biometric/verify', { method: 'POST', body: JSON.stringify({ credential, remember }) });
}

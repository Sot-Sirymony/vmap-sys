/**
 * V91 (BRD 91.0.0): the browser side of passkeys (WebAuthn). The server sends
 * options with base64url text where the browser wants bytes, and the browser
 * answers with bytes where the server wants base64url text; these helpers turn
 * one into the other. Nothing here keeps or logs a secret: the private key
 * never leaves the person's device.
 */

/** The options the server sends to add a device (PublicKeyCredentialCreationOptionsJSON). */
export type PasskeyCreationOptions = {
  rp: { id: string; name: string };
  user: { id: string; name: string; displayName: string };
  challenge: string;
  pubKeyCredParams: { type: 'public-key'; alg: number }[];
  timeout: number;
  attestation: AttestationConveyancePreference;
  authenticatorSelection: { residentKey: ResidentKeyRequirement; requireResidentKey: boolean; userVerification: UserVerificationRequirement };
  excludeCredentials: PasskeyDescriptor[];
};

/** The options the server sends to sign in or verify (PublicKeyCredentialRequestOptionsJSON). */
export type PasskeyRequestOptions = {
  challenge: string;
  rpId: string;
  timeout: number;
  userVerification: UserVerificationRequirement;
  allowCredentials: PasskeyDescriptor[];
};

export type PasskeyDescriptor = { type: 'public-key'; id: string; transports?: string[] };

/** The device's answer, as the server reads it (PublicKeyCredential.toJSON()). */
export type PasskeyCredential = {
  id: string;
  rawId: string;
  type: 'public-key';
  response: {
    clientDataJSON: string;
    attestationObject?: string;
    authenticatorData?: string;
    signature?: string;
    userHandle?: string;
    transports?: string[];
  };
};

export function toBase64Url(buffer: ArrayBuffer | ArrayBufferView): string {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let text = '';
  bytes.forEach((byte) => { text += String.fromCharCode(byte); });
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** FR-91-17: whether this browser can use passkeys at all. */
export function passkeysSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.PublicKeyCredential === 'function'
    && typeof navigator !== 'undefined' && Boolean(navigator.credentials);
}

/** Whether the device has its own fingerprint or face reader (or PIN); false when unknown. */
export async function builtInReaderAvailable(): Promise<boolean> {
  if (!passkeysSupported()) return false;
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function descriptor(item: PasskeyDescriptor): PublicKeyCredentialDescriptor {
  return { type: 'public-key', id: fromBase64Url(item.id), transports: item.transports as AuthenticatorTransport[] | undefined };
}

export function creationOptions(options: PasskeyCreationOptions): PublicKeyCredentialCreationOptions {
  return {
    rp: options.rp,
    user: { id: fromBase64Url(options.user.id), name: options.user.name, displayName: options.user.displayName },
    challenge: fromBase64Url(options.challenge),
    pubKeyCredParams: options.pubKeyCredParams,
    timeout: options.timeout,
    attestation: options.attestation,
    authenticatorSelection: options.authenticatorSelection,
    excludeCredentials: options.excludeCredentials.map(descriptor),
  };
}

export function requestOptions(options: PasskeyRequestOptions): PublicKeyCredentialRequestOptions {
  return {
    challenge: fromBase64Url(options.challenge),
    rpId: options.rpId,
    timeout: options.timeout,
    userVerification: options.userVerification,
    allowCredentials: options.allowCredentials.map(descriptor),
  };
}

/** The browser's answer, ready to send. */
export function credentialJson(credential: PublicKeyCredential): PasskeyCredential {
  const response = credential.response as AuthenticatorAttestationResponse & AuthenticatorAssertionResponse;
  const json: PasskeyCredential = {
    id: credential.id,
    rawId: toBase64Url(credential.rawId),
    type: 'public-key',
    response: { clientDataJSON: toBase64Url(response.clientDataJSON) },
  };
  if (response.attestationObject) {
    json.response.attestationObject = toBase64Url(response.attestationObject);
    if (typeof response.getTransports === 'function') json.response.transports = response.getTransports();
  }
  if (response.authenticatorData) json.response.authenticatorData = toBase64Url(response.authenticatorData);
  if (response.signature) json.response.signature = toBase64Url(response.signature);
  if (response.userHandle) json.response.userHandle = toBase64Url(response.userHandle);
  return json;
}

/** Thrown when the person closed the device prompt or it timed out: the page says nothing alarming. */
export class PasskeyCancelled extends Error {
  constructor() {
    super('Cancelled.');
    this.name = 'PasskeyCancelled';
  }
}

function cancelled(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'AbortError');
}

/** Asks the device to make a new passkey (adding a device). */
export async function createPasskey(options: PasskeyCreationOptions): Promise<PasskeyCredential> {
  try {
    const credential = await navigator.credentials.create({ publicKey: creationOptions(options) });
    if (!credential) throw new PasskeyCancelled();
    return credentialJson(credential as PublicKeyCredential);
  } catch (error) {
    if (cancelled(error)) throw new PasskeyCancelled();
    if (error instanceof DOMException && error.name === 'InvalidStateError') throw new Error('This device is already saved.');
    throw error;
  }
}

/** Asks the device to sign in or verify with a saved passkey. */
export async function getPasskey(options: PasskeyRequestOptions): Promise<PasskeyCredential> {
  try {
    const credential = await navigator.credentials.get({ publicKey: requestOptions(options) });
    if (!credential) throw new PasskeyCancelled();
    return credentialJson(credential as PublicKeyCredential);
  } catch (error) {
    if (cancelled(error)) throw new PasskeyCancelled();
    throw error;
  }
}

export function isPasskeyCancelled(error: unknown): boolean {
  return error instanceof PasskeyCancelled;
}

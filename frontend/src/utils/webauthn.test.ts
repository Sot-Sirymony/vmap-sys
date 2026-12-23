import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  builtInReaderAvailable,
  createPasskey,
  creationOptions,
  credentialJson,
  fromBase64Url,
  getPasskey,
  isPasskeyCancelled,
  passkeysSupported,
  requestOptions,
  toBase64Url,
  type PasskeyCreationOptions,
  type PasskeyRequestOptions,
} from './webauthn';

const creation: PasskeyCreationOptions = {
  rp: { id: 'localhost', name: 'Vision Map' },
  user: { id: 'AQID', name: 'pat@example.com', displayName: 'Pat' },
  challenge: '-_8',
  pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
  timeout: 300000,
  attestation: 'none',
  authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
  excludeCredentials: [{ type: 'public-key', id: 'BAU', transports: ['internal'] }],
};

const request: PasskeyRequestOptions = { challenge: 'AQID', rpId: 'localhost', timeout: 300000, userVerification: 'required', allowCredentials: [] };

function bytes(...values: number[]) {
  return new Uint8Array(values).buffer;
}

function fakeCredential(response: Record<string, unknown>) {
  return { id: 'BAU', rawId: bytes(4, 5), type: 'public-key', response } as unknown as PublicKeyCredential;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('webauthn helpers (V91)', () => {
  it('turns base64url into bytes and back, without padding', () => {
    expect(toBase64Url(bytes(251, 255))).toBe('-_8');
    expect(Array.from(fromBase64Url('-_8'))).toEqual([251, 255]);
    expect(Array.from(fromBase64Url('AQID'))).toEqual([1, 2, 3]);
    expect(toBase64Url(new Uint8Array([1, 2, 3]))).toBe('AQID');
  });

  it('gives the browser bytes where the server sent text', () => {
    const options = creationOptions(creation);
    expect(Array.from(options.challenge as Uint8Array)).toEqual([251, 255]);
    expect(Array.from((options.user.id as Uint8Array))).toEqual([1, 2, 3]);
    expect(options.authenticatorSelection?.userVerification).toBe('required');
    expect(Array.from(options.excludeCredentials![0].id as Uint8Array)).toEqual([4, 5]);
    expect(requestOptions(request).allowCredentials).toEqual([]);
  });

  it('sends back only what the server reads, as text', () => {
    const added = credentialJson(fakeCredential({
      clientDataJSON: bytes(1), attestationObject: bytes(2), getTransports: () => ['internal'],
    }));
    expect(added).toEqual({ id: 'BAU', rawId: 'BAU', type: 'public-key', response: { clientDataJSON: 'AQ', attestationObject: 'Ag', transports: ['internal'] } });
    const signedIn = credentialJson(fakeCredential({
      clientDataJSON: bytes(1), authenticatorData: bytes(3), signature: bytes(4), userHandle: bytes(5),
    }));
    expect(signedIn.response).toEqual({ clientDataJSON: 'AQ', authenticatorData: 'Aw', signature: 'BA', userHandle: 'BQ' });
  });

  it('knows when a browser has no passkeys', async () => {
    vi.stubGlobal('PublicKeyCredential', undefined);
    expect(passkeysSupported()).toBe(false);
    expect(await builtInReaderAvailable()).toBe(false);
    const fake = Object.assign(function PublicKeyCredential() {}, { isUserVerifyingPlatformAuthenticatorAvailable: () => Promise.resolve(true) });
    vi.stubGlobal('PublicKeyCredential', fake);
    vi.stubGlobal('navigator', { ...navigator, credentials: {} });
    expect(passkeysSupported()).toBe(true);
    expect(await builtInReaderAvailable()).toBe(true);
    fake.isUserVerifyingPlatformAuthenticatorAvailable = () => Promise.reject(new Error('no'));
    expect(await builtInReaderAvailable()).toBe(false);
  });

  it('asks the device, and treats a closed prompt as cancelled', async () => {
    const create = vi.fn().mockResolvedValue(fakeCredential({ clientDataJSON: bytes(1), attestationObject: bytes(2) }));
    const get = vi.fn().mockResolvedValue(fakeCredential({ clientDataJSON: bytes(1), authenticatorData: bytes(3), signature: bytes(4) }));
    vi.stubGlobal('navigator', { ...navigator, credentials: { create, get } });
    expect((await createPasskey(creation)).response.attestationObject).toBe('Ag');
    expect((await getPasskey(request)).response.signature).toBe('BA');

    create.mockRejectedValueOnce(new DOMException('closed', 'NotAllowedError'));
    await expect(createPasskey(creation)).rejects.toSatisfy(isPasskeyCancelled);
    create.mockRejectedValueOnce(new DOMException('again', 'InvalidStateError'));
    await expect(createPasskey(creation)).rejects.toThrow('This device is already saved.');
    create.mockResolvedValueOnce(null);
    await expect(createPasskey(creation)).rejects.toSatisfy(isPasskeyCancelled);
    create.mockRejectedValueOnce(new Error('broken'));
    await expect(createPasskey(creation)).rejects.toThrow('broken');

    get.mockRejectedValueOnce(new DOMException('slow', 'AbortError'));
    await expect(getPasskey(request)).rejects.toSatisfy(isPasskeyCancelled);
    get.mockResolvedValueOnce(null);
    await expect(getPasskey(request)).rejects.toSatisfy(isPasskeyCancelled);
    get.mockRejectedValueOnce(new Error('broken'));
    await expect(getPasskey(request)).rejects.toThrow('broken');
  });
});

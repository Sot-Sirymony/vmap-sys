import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { googleReason } from './googleProblem';
import { keepSignInWay, readSignInWay, takeSignInWay } from './signInWay';

describe('what travels between the sign-in pages (V114 FR-114-24, NFR-114-04)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reads a location of a page that needs sign-in, and the path of another sign-in page', () => {
    expect(readSignInWay({ from: { pathname: '/today', search: '?open=5' } })).toEqual({ from: '/today?open=5', remember: true });
    expect(readSignInWay({ from: '/goals/5', remember: false, email: 'dara@example.com' }))
      .toEqual({ from: '/goals/5', remember: false, email: 'dara@example.com' });
    expect(readSignInWay(null)).toEqual({ from: '/', remember: true });
  });

  it.each(['//evil.example', '/\\evil.example', 'https://evil.example', 'javascript:alert(1)', '/\t/evil.example', '/\n/evil.example', '/a\\evil', 5, { pathname: '//evil.example' }])(
    'never leaves the app: %s', (from) => expect(readSignInWay({ from }).from).toBe('/'));

  it('keeps no address in the browser, and works without storage', () => {
    keepSignInWay({ from: '/today', remember: true, email: 'dara@example.com' });
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('dara');
    sessionStorage.setItem('vms.signInWay', 'broken');
    expect(takeSignInWay()).toEqual({ from: '/', remember: true });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('refused'); });
    expect(() => keepSignInWay({ from: '/today', remember: true })).not.toThrow();
  });
});

describe('googleReason (V114 FR-114-23)', () => {
  it.each([
    [new TypeError('Failed to fetch'), 'not-reached'],
    [new ApiError('Too many.', 429), 'too-many'],
    [new ApiError('Google sign-in is not set up.', 503), 'unavailable'],
    [new ApiError('Google sign-in is turned off. Sign in with your password.', 403), 'google-off'],
    [new ApiError('This account is blocked. Contact your program admin.', 403), 'blocked'],
    [new ApiError('This sign-in link has expired. Please try again.', 400), 'expired'],
    [new ApiError('Something went wrong on our side.', 500), undefined],
    [new Error('Something else'), undefined],
  ])('%s is %s', (error, reason) => expect(googleReason(error)).toBe(reason));
});

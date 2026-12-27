import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '../types/auth';
import { rememberConnectRequest } from './connectRequest';
import { continueSignIn } from './continueSignIn';

const KEY = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
const session = { token: 't', userId: 1 } as AuthResponse;

/** V114 (FR-114-28): password, Google, email, fingerprint, two-step and an invitation all end here. */
describe('continueSignIn', () => {
  const navigate = vi.fn();
  const setSession = vi.fn();
  const signIn = (from: string) => continueSignIn(session, { remember: true, from, navigate, setSession });

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('leads to the question from Claude while one waits in this tab, and else to the wanted page', () => {
    signIn('/goals/5');
    expect(navigate).toHaveBeenLastCalledWith('/goals/5', { replace: true });
    rememberConnectRequest('/connect', `?request=${KEY}`);
    signIn('/goals/5');
    expect(navigate).toHaveBeenLastCalledWith(`/connect?request=${KEY}`, { replace: true });
  });

  it.each(['//evil.example', 'https://evil.example/aaaaaaaaaaaaaaaaaaaa', '../../aaaaaaaaaaaaaaaaaaaa', 'short'])(
    'takes no address from the storage of the browser: %s (NFR-114-04)', (kept) => {
      sessionStorage.setItem('vms.connectRequest', kept);
      signIn('/');
      expect(navigate).toHaveBeenLastCalledWith('/', { replace: true });
    });
});

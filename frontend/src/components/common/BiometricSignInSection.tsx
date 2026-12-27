import { useState } from 'react';
import { FingerprintPattern as Fingerprint } from 'lucide-react';
import { useNavigate } from 'react-router';
import { getBiometricSignInOptions, verifyBiometricSignIn } from '../../api/biometricApi';
import { useAuth } from '../../context/AuthContext';
import { ICON_SIZE } from '../../design/sizes';
import { useOfferedSignInMethods } from '../../hooks/useOfferedSignInMethods';
import { tr } from '../../i18n/translate';
import { continueSignIn } from '../../utils/continueSignIn';
import type { Problem } from '../../utils/problem';
import { getPasskey, isPasskeyCancelled, passkeysSupported } from '../../utils/webauthn';
import { ProblemMessage } from './ProblemMessage';

/**
 * V91 (FR-91-25, FR-91-26, FR-91-30): "Sign in with fingerprint or face" on
 * Sign In. With both switches on it is a button above the other ways in; with
 * only switch 1 on (Admins only) it is a small link; otherwise nothing. No
 * email address is asked: the device offers the accounts it holds.
 */
export function BiometricSignInSection({ remember, from, divider }: { remember: boolean; from: string; divider?: string }) {
  const { biometric } = useOfferedSignInMethods();
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem | null>(null);

  if (!biometric || !passkeysSupported()) return null;

  async function signIn() {
    setError(null);
    setBusy(true);
    try {
      const options = await getBiometricSignInOptions();
      const credential = await getPasskey(options);
      const answer = await verifyBiometricSignIn(credential, remember);
      continueSignIn(answer, { remember, from, navigate, setSession });
    } catch (caught) {
      setError(isPasskeyCancelled(caught)
        ? 'Sign-in cancelled. Try again or use your password.'
        : { error: caught, fallback: 'Something went wrong. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  if (biometric === 'ADMINS') {
    return (
      <>
        <p className="auth-link" style={{ textAlign: 'center' }}>
          <button type="button" className="auth-link-button" disabled={busy} onClick={signIn}>
            {tr('Admin: sign in with fingerprint or face')}
          </button>
        </p>
        {error && <ProblemMessage problem={error} />}
      </>
    );
  }

  return (
    <>
      <button type="button" className="auth-submit" disabled={busy} onClick={signIn}
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Fingerprint size={ICON_SIZE.nav} aria-hidden="true" />
        {busy ? tr('Waiting for your device...') : tr('Sign in with fingerprint or face')}
      </button>
      {error && <ProblemMessage problem={error} />}
      {divider && (
        <div className="auth-divider" aria-hidden="true">
          <span>{divider}</span>
        </div>
      )}
    </>
  );
}

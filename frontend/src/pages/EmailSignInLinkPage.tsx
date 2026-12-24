import { useEffect, useRef, useState } from 'react';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import { LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { checkEmailSignInLink, signInWithEmailLink } from '../api/emailSignInApi';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { ICON_SIZE } from '../design/sizes';
import { tr } from '../i18n/translate';
import { AuthLayout } from '../layouts/AuthLayout';
import type { EmailSignInLinkCheck } from '../types/emailSignIn';
import { continueEmailSignIn } from '../utils/continueEmailSignIn';
import { readDeviceToken } from '../utils/deviceToken';
import { emailBrowserId } from '../utils/emailBrowserId';

const GONE = 'This link no longer works. Ask for a new one.';

/** Reads the secret after "#" once, and removes it from the address bar at once (FR-93-25). */
function takeSecret(): string {
  const secret = window.location.hash.replace(/^#/, '');
  if (secret) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  return secret;
}

/**
 * V93 (FR-93-25, FR-93-26, FR-93-28, FR-93-30): the page a sign-in link opens.
 * Opening it, by a person or a mail system, uses nothing; only Sign in does,
 * and it signs in this browser.
 */
export function EmailSignInLinkPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const secret = useRef<string | null>(null);
  secret.current ??= takeSecret();
  const [check, setCheck] = useState<EmailSignInLinkCheck | null>(null);
  const [gone, setGone] = useState(!secret.current);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!secret.current) return undefined;
    let active = true;
    checkEmailSignInLink(secret.current, emailBrowserId())
      .then((answer) => {
        if (!active) return;
        setCheck(answer);
        setRemember(answer.rememberMe);
      })
      .catch(() => {
        if (active) setGone(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function signIn() {
    if (!secret.current || !check) return;
    setError('');
    setLoading(true);
    try {
      const answer = await signInWithEmailLink({
        link: secret.current, browserId: emailBrowserId(), rememberMe: remember, deviceToken: readDeviceToken(),
      });
      continueEmailSignIn(answer, { remember, from: check.returnPath || '/', navigate, setSession });
    } catch (caught) {
      setError(caught instanceof Error ? tr(caught.message) : tr(GONE));
      setGone(true);
    } finally {
      setLoading(false);
    }
  }

  if (gone) {
    return (
      <AuthLayout brand={false}>
        <div className="auth-status">
          <h1 className="auth-status-title">{tr('Sign in by email')}</h1>
          <p className="auth-status-text">{tr(GONE)}</p>
        </div>
        <div className="auth-actions">
          <Link className="auth-submit" to="/sign-in/email">{tr('Ask for a new one')}</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout brand={false}>
      <div className="auth-status">
        <span className="auth-status-icon auth-status-icon--link">
          <LogIn size={ICON_SIZE.bar} />
        </span>
        <h1 className="auth-status-title">{tr('Sign in by email')}</h1>
        <p className="auth-status-text" aria-live="polite">
          {check ? tr('Sign in as {email}.', { email: check.email }) : tr('Checking the link...')}
        </p>
      </div>
      {check && (
        <div className="auth-actions">
          {!check.sameBrowser && (
            <FormControlLabel
              control={<Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)} />}
              label={tr('Remember me on this device')}
            />
          )}
          {error && <ErrorMessage message={error} />}
          <button className="auth-submit" type="button" disabled={loading} onClick={() => void signIn()}>
            {loading ? tr('Signing in...') : tr('Sign in')}
          </button>
        </div>
      )}
    </AuthLayout>
  );
}

import { FormEvent, useState } from 'react';
import { Link as LinkIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { linkGoogleAccount } from '../api/oauthApi';
import { AuthField } from '../components/common/AuthField';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import { continueSignIn } from '../utils/continueSignIn';
import { readDeviceToken } from '../utils/deviceToken';
import { ICON_SIZE } from '../design/sizes';
import { readSignInWay } from '../utils/signInWay';
import type { Problem } from '../utils/problem';

/**
 * The account-linking screen: reached from the Google callback when the
 * Google email already has a password account. The link token proves which
 * Google identity asked; the password proves the person linking owns the
 * existing account. Linking opens a session, since both proofs together are
 * exactly a sign-in.
 */
export function AccountLinkingPage() {
  const navigate = useNavigate();
  // V14 (GA-FR-21): set by the Google callback page.
  const state = useLocation().state as { linkToken?: string; remember?: boolean; from?: string } | null;
  const linkToken = state?.linkToken ?? '';
  const way = readSignInWay(state);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);
  const { setSession } = useAuth();

  // Reached directly — no Google callback put a link token in navigation
  // state. Saying so beats a password form that can only fail on submit.
  if (!linkToken) {
    return (
      <AuthLayout brand={false}>
        <div className="auth-status">
          <span className="auth-status-icon auth-status-icon--link">
            <LinkIcon size={ICON_SIZE.bar} />
          </span>
          <h1 className="auth-status-title">{tr('Link your accounts')}</h1>
          <p className="auth-status-text">
            {tr('This page is only reachable from a Google sign-in. Start again from the sign-in screen.')}
          </p>
        </div>
        <div className="auth-actions">
          <Link className="auth-submit" to="/login">
            {tr('Go to sign in')}
          </Link>
        </div>
      </AuthLayout>
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await linkGoogleAccount({ linkToken, password, deviceToken: readDeviceToken() });
      // V21 (TF-FR-18): the link is saved; with two-factor sign-in on, the second step comes next.
      continueSignIn(response, { ...way, navigate, setSession });
    } catch (error) {
      setError({ error: error, fallback: 'Could not link the accounts.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout brand={false}>
      <div className="auth-status">
        <span className="auth-status-icon auth-status-icon--link">
          <LinkIcon size={ICON_SIZE.bar} />
        </span>
        <h1 className="auth-status-title">{tr('Link your accounts')}</h1>
        <p className="auth-status-text">
          {tr('An account with this email already exists. To enable Google sign-in, please verify your password once to link them.')}
        </p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <AuthField
          id="link-password"
          label={tr('Password')}
          name="password"
          autoComplete="current-password"
          placeholder={tr('Enter your password')}
          revealable
          value={password}
          onChange={setPassword}
          required
        />
        {error && <ProblemMessage problem={error} />}
        <div className="auth-actions">
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? tr('Linking...') : tr('Link accounts')}
          </button>
          <Link className="auth-submit auth-submit--ghost" to="/login" state={way}>
            {tr('Cancel')}
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}

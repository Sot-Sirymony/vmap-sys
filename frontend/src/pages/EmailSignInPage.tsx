import { FormEvent, useEffect, useState } from 'react';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import { Mail, MailCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { requestEmailSignIn, signInWithEmailCode } from '../api/emailSignInApi';
import { AuthField } from '../components/common/AuthField';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { useAuth } from '../context/AuthContext';
import { ICON_SIZE } from '../design/sizes';
import { useOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { currentLanguage, tr } from '../i18n/translate';
import { AuthLayout } from '../layouts/AuthLayout';
import { continueEmailSignIn } from '../utils/continueEmailSignIn';
import { readDeviceToken } from '../utils/deviceToken';
import { waitingConnectPath } from '../utils/connectRequest';
import { emailBrowserId } from '../utils/emailBrowserId';
import { readSignInWay } from '../utils/signInWay';
import type { Problem } from '../utils/problem';

const RESEND_AFTER_SECONDS = 60;

/**
 * V93 (FR-93-21, FR-93-22, FR-93-27): ask for a sign-in email, then type its
 * code here, in the browser that asked. The answer is the same for every
 * address, so the page never says whether one has an account.
 */
export function EmailSignInPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const way = readSignInWay(useLocation().state);
  const { from } = way;
  const methods = useOfferedSignInMethods();
  const [email, setEmail] = useState(way.email ?? '');
  const [remember, setRemember] = useState(way.remember);
  const [sent, setSent] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = window.setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  async function ask() {
    setError(null);
    setLoading(true);
    try {
      const answer = await requestEmailSignIn({
        email: email.trim(), rememberMe: remember, 
        // V114 (FR-114-28): the link in the email opens another tab, which does not have the question from Claude.
        returnPath: waitingConnectPath() ?? from,
        browserId: emailBrowserId(), language: currentLanguage(),
      });
      setSent(answer.message);
      setResendIn(answer.resendAfterSeconds || RESEND_AFTER_SECONDS);
      setCode('');
    } catch (caught) {
      setError({ error: caught, fallback: 'Could not send the email. Try again.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleAsk(event: FormEvent) {
    event.preventDefault();
    await ask();
  }

  async function handleCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const answer = await signInWithEmailCode({
        email: email.trim(), code: code.replace(/\D/g, ''), browserId: emailBrowserId(), deviceToken: readDeviceToken(),
      });
      continueEmailSignIn(answer, { remember, from, navigate, setSession });
    } catch (caught) {
      setError({ error: caught, fallback: 'Could not check the code.' });
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  if (!sent) {
    return (
      <AuthLayout subtitle={tr('Sign in by email')}>
        <form className="auth-form" onSubmit={handleAsk}>
          <AuthField id="email-sign-in-address" label={tr('Email address')} type="email" name="email" autoComplete="username"
            placeholder="name@example.com" icon={<Mail size={ICON_SIZE.nav} />} value={email} onChange={setEmail} required />
          <FormControlLabel
            control={<Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)} />}
            label={tr('Remember me on this device')}
          />
          {error && <ProblemMessage problem={error} />}
          <button className="auth-submit" type="submit" disabled={loading || !email.trim()}>
            {loading ? tr('Sending...') : tr('Email me a sign-in link')}
          </button>
        </form>
        <p className="auth-link" style={{ textAlign: 'center' }}>
          <Link to="/login" state={{ from, remember, email }}>{methods.password ? tr('Use your password instead') : tr('Other ways to sign in')}</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout brand={false}>
      <div className="auth-status">
        <span className="auth-status-icon auth-status-icon--link">
          <MailCheck size={ICON_SIZE.bar} />
        </span>
        <h1 className="auth-status-title">{tr('Check your email')}</h1>
        <p className="auth-status-text" role="status">{tr(sent)}</p>
        <p className="auth-status-note">{tr('Press Sign in in the email, or type its 8-digit code here.')}</p>
      </div>
      <form className="auth-form" onSubmit={handleCode}>
        <AuthField id="email-sign-in-code" label={tr('8-digit code')} name="one-time-code" autoComplete="one-time-code"
          inputMode="numeric" maxLength={9} placeholder="1234 5678" value={code} onChange={setCode} required />
        {error && <ProblemMessage problem={error} />}
        <div className="auth-actions">
          <button className="auth-submit" type="submit" disabled={loading || code.replace(/\D/g, '').length !== 8}>
            {loading ? tr('Checking...') : tr('Continue')}
          </button>
          <button className="auth-submit auth-submit--text" type="button" disabled={loading || resendIn > 0} onClick={() => void ask()}>
            {resendIn > 0 ? tr('Send again in {seconds}s', { seconds: resendIn }) : tr('Send again')}
          </button>
        </div>
      </form>
      <p className="auth-link" style={{ textAlign: 'center' }}>
        <Link to="/login" state={{ from, remember, email }}>{methods.password ? tr('Use your password instead') : tr('Other ways to sign in')}</Link>
      </p>
    </AuthLayout>
  );
}

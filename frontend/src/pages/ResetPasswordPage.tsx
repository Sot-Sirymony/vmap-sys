import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { checkResetLink, resetPassword } from '../api/authApi';
import { NewPasswordFields } from '../components/auth/NewPasswordFields';
import { Loading } from '../components/common/Loading';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import type { Problem } from '../utils/problem';

const GONE = 'This reset link no longer works. It may be used, replaced or too old. Ask for a new one.';

type LinkState = 'checking' | 'works' | 'gone' | 'unknown';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  // The emailed link carries it. Never rendered back to the page — it is a
  // credential, and putting it on screen invites it into a screenshot.
  const token = searchParams.get('token') ?? '';
  // V114 (FR-114-20): the link is checked before a password is typed.
  const [link, setLink] = useState<LinkState>(token ? 'checking' : 'gone');
  const [attempt, setAttempt] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [different, setDifferent] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    checkResetLink(token)
      .then(({ works }) => {
        if (active) setLink(works ? 'works' : 'gone');
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError({ error: caught, fallback: 'Could not check the link.' });
        setLink('unknown');
      });
    return () => {
      active = false;
    };
  }, [token, attempt]);

  function checkAgain() {
    setError(null);
    setLink('checking');
    setAttempt((count) => count + 1);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setDifferent(true);
      document.getElementById('reset-confirm-password')?.focus();
      return;
    }

    setLoading(true);
    try {
      await resetPassword({ token, newPassword });
      // Straight to sign-in rather than opening a session off the back of the
      // link: redeeming it proves access to the inbox, and the new password is
      // the credential that should get them in.
      navigate('/login', { replace: true, state: { notice: 'Password updated. Sign in with your new password.' } });
    } catch (error) {
      setError({ error: error, fallback: 'Could not reset the password.' });
    } finally {
      setLoading(false);
    }
  }

  if (link === 'checking') {
    return (
      <AuthLayout subtitle={tr('Choose a new password')}>
        <Loading />
      </AuthLayout>
    );
  }

  if (link !== 'works') {
    return (
      <AuthLayout subtitle={tr('Reset your password')}>
        <ProblemMessage problem={link === 'gone' ? (token ? GONE : 'This reset link is incomplete. Request a new one.') : error ?? 'Could not check the link.'} />
        {link === 'gone'
          ? <Link className="auth-submit" to="/forgot-password">{tr('Send a new link')}</Link>
          : <button className="auth-submit" type="button" onClick={checkAgain}>{tr('Try again')}</button>}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout subtitle={tr('Choose a new password')}>
      <form className="auth-form" onSubmit={handleSubmit}>
        <NewPasswordFields tried={different}
          password={{ id: 'reset-new-password', label: tr('New password'), name: 'newPassword', value: newPassword, onChange: setNewPassword }}
          confirm={{ id: 'reset-confirm-password', label: tr('Confirm new password'), name: 'confirmPassword', value: confirmPassword, onChange: setConfirmPassword }}
        />
        {error && <ProblemMessage problem={error} />}
        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? tr('Saving...') : tr('Set new password')}
        </button>
      </form>
      <p className="auth-link" style={{ textAlign: 'center' }}>
        {tr('Link expired?')} <Link to="/forgot-password">{tr('Request a new one')}</Link>
      </p>
    </AuthLayout>
  );
}

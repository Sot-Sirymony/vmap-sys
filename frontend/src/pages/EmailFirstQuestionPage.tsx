import { FormEvent, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { answerFirstQuestion } from '../api/emailSignInApi';
import { AuthField } from '../components/common/AuthField';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { useAuth } from '../context/AuthContext';
import { ICON_SIZE } from '../design/sizes';
import { tr } from '../i18n/translate';
import { AuthLayout } from '../layouts/AuthLayout';
import type { EmailFirstQuestion } from '../types/emailSignIn';
import { continueSignIn } from '../utils/continueSignIn';
import { readDeviceToken } from '../utils/deviceToken';
import type { Problem } from '../utils/problem';

const MIN_PASSWORD_LENGTH = 8;

/**
 * V93 (FR-93-35 to FR-93-37): the first time someone opens VMS from their email
 * and the account has a password nobody proved was theirs. There is no "later":
 * the account opens only after an answer. "No, remove it" needs a new password,
 * so the account never has email as its only way in (BO-93-2).
 */
export function EmailFirstQuestionPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const question = (useLocation().state as { question?: EmailFirstQuestion } | null)?.question;
  const [removing, setRemoving] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);

  if (!question) {
    return (
      <AuthLayout brand={false}>
        <div className="auth-status">
          <h1 className="auth-status-title">{tr('Sign in by email')}</h1>
          <p className="auth-status-text">{tr('This page opens after you sign in by email. Start again from the sign-in screen.')}</p>
        </div>
        <div className="auth-actions">
          <Link className="auth-submit" to="/login">{tr('Go to sign in')}</Link>
        </div>
      </AuthLayout>
    );
  }

  async function send(keepPassword: boolean) {
    if (!question) return;
    setError(null);
    setLoading(true);
    try {
      const answer = await answerFirstQuestion({
        questionToken: question.questionToken,
        keepPassword,
        newPassword: keepPassword ? undefined : newPassword,
        deviceToken: readDeviceToken(),
      });
      continueSignIn(answer, { remember: question.rememberMe, from: question.returnPath || '/', navigate, setSession });
    } catch (caught) {
      setError({ error: caught, fallback: 'Could not save your answer.' });
    } finally {
      setLoading(false);
    }
  }

  function handleRemove(event: FormEvent) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    void send(false);
  }

  return (
    <AuthLayout brand={false}>
      <div className="auth-status">
        <span className="auth-status-icon auth-status-icon--link">
          <KeyRound size={ICON_SIZE.bar} />
        </span>
        <h1 className="auth-status-title">{tr('Did you create the password of this account?')}</h1>
        <p className="auth-status-text">
          {tr('This is the first time you open VMS from your email ({email}). If someone else created this account with your address, remove their password.', { email: question.email })}
        </p>
      </div>
      {!removing ? (
        <div className="auth-actions">
          <button className="auth-submit" type="button" disabled={loading} onClick={() => void send(true)}>
            {loading ? tr('Saving...') : tr('Yes, keep it')}
          </button>
          <button className="auth-submit auth-submit--text" type="button" disabled={loading}
            onClick={() => { setRemoving(true); setError(null); }}>
            {tr('No, remove it')}
          </button>
          {error && <ProblemMessage problem={error} />}
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleRemove}>
          <p className="auth-status-note" style={{ margin: 0, maxWidth: 'none' }}>
            {tr('Choose a new password. Every other session, remembered device and the old password stop working.')}
          </p>
          <AuthField id="email-first-new-password" label={tr('New password')} type="password" name="newPassword"
            autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} value={newPassword} onChange={setNewPassword} required />
          <AuthField id="email-first-confirm-password" label={tr('Confirm new password')} type="password" name="confirmPassword"
            autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} value={confirmPassword} onChange={setConfirmPassword} required />
          {error && <ProblemMessage problem={error} />}
          <div className="auth-actions">
            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? tr('Saving...') : tr('Remove it and set my new password')}
            </button>
            <button className="auth-submit auth-submit--text" type="button" disabled={loading}
              onClick={() => { setRemoving(false); setError(null); }}>
              {tr('Back')}
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}

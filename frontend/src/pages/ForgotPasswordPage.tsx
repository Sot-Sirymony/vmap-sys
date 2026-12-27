import { FormEvent, useState } from 'react';
import { Link, useLocation } from 'react-router';
import MuiAlert from '@mui/material/Alert';
import { Mail } from 'lucide-react';
import { forgotPassword } from '../api/authApi';
import { AuthField } from '../components/common/AuthField';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { Sentence } from '../components/common/Sentence';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import { ICON_SIZE } from '../design/sizes';
import { useOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { readSignInWay } from '../utils/signInWay';
import type { Problem } from '../utils/problem';

export function ForgotPasswordPage() {
  // V114 (FR-114-21): the address typed on Sign in comes along, and goes back.
  const way = readSignInWay(useLocation().state);
  const [email, setEmail] = useState(way.email ?? '');
  const { passwordResetMinutes } = useOfferedSignInMethods();
  const [error, setError] = useState<Problem | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await forgotPassword({ email });
      setSent(true);
    } catch (error) {
      // Only a transport or server failure reaches here: the endpoint answers
      // 204 for an unknown address exactly as it does for a known one.
      setError({ error: error, fallback: 'Could not send the reset link.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout subtitle={tr('Reset your password')}>
      {sent ? (
        <>
          {/*
            Phrased so it says the same thing whether or not the address has an
            account, because the backend deliberately does not tell us. "We sent
            you an email" would be a claim we cannot make, and one that would
            turn this form into a way to discover which addresses are registered.
          */}
          <MuiAlert severity="success">
            {passwordResetMinutes ? (
              <Sentence text="If {email} has an account, a reset link is on its way. The link works once and expires in {count} minute(s)."
                values={{ count: passwordResetMinutes }} parts={{ email: <strong>{email}</strong> }} />
            ) : (
              <Sentence text="If {email} has an account, a reset link is on its way. The link works once. The email says how long."
                parts={{ email: <strong>{email}</strong> }} />
            )}
          </MuiAlert>
          <p className="auth-link">
            <Sentence text="Didn't get it? Check the spam folder, or {link}." parts={{
              link: <Link to="/forgot-password" onClick={() => setSent(false)}>{tr('try another address')}</Link>,
            }} />
          </p>
        </>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <p className="auth-status-text">
            {tr('Enter the email address for your account and we\'ll send you a link to choose a new password.')}
          </p>
          <AuthField
            id="forgot-email"
            label={tr('Email address')}
            type="email"
            name="email"
            autoComplete="username"
            placeholder="name@example.com"
            icon={<Mail size={ICON_SIZE.nav} />}
            value={email}
            onChange={setEmail}
            required
          />
          {error && <ProblemMessage problem={error} />}
          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? tr('Sending...') : tr('Send reset link')}
          </button>
        </form>
      )}

      <p className="auth-link" style={{ textAlign: 'center' }}>
        {tr('Remembered it?')} <Link to="/login" state={{ ...way, email }}>{tr('Sign in')}</Link>
      </p>
    </AuthLayout>
  );
}

import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import MuiAlert from '@mui/material/Alert';
import { register } from '../api/authApi';
import { AuthField } from '../components/common/AuthField';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { GoogleSignInSection } from '../components/common/GoogleSignInButton';
import { NewPasswordFields } from '../components/auth/NewPasswordFields';
import { useOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import { waitingConnectPath } from '../utils/connectRequest';
import { readSignInWay } from '../utils/signInWay';
import type { Problem } from '../utils/problem';

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // V9 (D-7): a link like /register?code=ABCD2345 fills the cohort join code in.
  const [searchParams] = useSearchParams();
  const codeFromLink = searchParams.get('code')?.trim() ?? '';
  const [joinCode, setJoinCode] = useState(codeFromLink);
  const [different, setDifferent] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);
  // V24 (SA-FR-11): with password sign-in off, new accounts come through Google only.
  const methods = useOfferedSignInMethods();
  const navigate = useNavigate();
  // V114 (FR-114-24): the wanted page waits on Sign in while the person looks here.
  const cameFrom = useLocation().state as unknown;
  const { from } = readSignInWay(cameFrom);
  // V114 (FR-114-29): why the person is here, when Claude sent them.
  const [forClaude] = useState(() => waitingConnectPath() !== null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setDifferent(true);
      document.getElementById('register-confirm-password')?.focus();
      return;
    }

    setLoading(true);
    try {
      await register({ fullName, email, password, joinCode: joinCode.trim() || undefined });
      // Registering no longer signs the user straight in. It used to call
      // setSession() with the token the endpoint returns and jump to the
      // dashboard, which meant a successful sign-up produced no confirmation at
      // all — the form simply vanished and the app appeared. Handing over to the
      // sign-in page gives the success somewhere to be stated, and makes the
      // account's credentials something the user has actually used once.
      //
      // The token in the response is deliberately dropped. Registering proves
      // the account exists, not that whoever filled the form can sign in to it.
      navigate('/login', { replace: true, state: { registeredEmail: email, from } });
    } catch (error) {
      setError({ error: error, fallback: 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout subtitle={tr('Create your account')}>
      {forClaude && <MuiAlert severity="info">{tr('Sign in to connect Claude.')}</MuiAlert>}
      {/* V14 (GA-FR-22): a new account made with Google keeps its session, like signing up does. */}
      <GoogleSignInSection
        onClick={() => navigate('/oauth/google', { state: { from, remember: true } })}
        divider={methods.password ? tr('or') : undefined}
      />
      {!methods.password && (
        <p className="auth-status-note" style={{ maxWidth: 'none' }}>
          {methods.google ? tr('Sign-up with a password is turned off. Sign up with Google.')
            : tr('Sign-up is turned off. Ask your program admin for an invitation.')}
        </p>
      )}
      {methods.password && (
      <form className="auth-form" onSubmit={handleSubmit}>
        <AuthField
          id="register-name"
          label={tr('Full name')}
          name="fullName"
          autoComplete="name"
          value={fullName}
          onChange={setFullName}
          required
        />
        <AuthField
          id="register-email"
          label={tr('Email')}
          type="email"
          name="email"
          autoComplete="username"
          placeholder="name@example.com"
          value={email}
          onChange={setEmail}
          required
        />
        <NewPasswordFields tried={different}
          password={{ id: 'register-password', label: tr('Password'), name: 'password', value: password, onChange: setPassword }}
          confirm={{ id: 'register-confirm-password', label: tr('Confirm password'), name: 'confirmPassword', value: confirmPassword, onChange: setConfirmPassword }}
        />
        <AuthField
          id="register-join-code"
          label={codeFromLink ? tr('Join code from your link') : tr('Cohort join code (optional)')}
          hint={codeFromLink ? undefined : tr('From your coach or program admin. You can also add it later.')}
          name="joinCode"
          autoComplete="off"
          placeholder="ABCD2345"
          value={joinCode}
          onChange={setJoinCode}
        />
        {error && <ProblemMessage problem={error} />}
        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? tr('Creating...') : tr('Create account')}
        </button>
      </form>
      )}
      <p className="auth-link" style={{ textAlign: 'center' }}>
        {tr('Already have an account?')} <Link to="/login" state={cameFrom}>{tr('Sign in')}</Link>
      </p>
    </AuthLayout>
  );
}

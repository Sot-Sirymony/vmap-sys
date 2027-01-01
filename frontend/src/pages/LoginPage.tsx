import { afterTexts } from '../i18n/afterTexts';
import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import MuiAlert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import { Lock, Mail } from 'lucide-react';
import { login } from '../api/authApi';
import { AuthField } from '../components/common/AuthField';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { GoogleSignInSection } from '../components/common/GoogleSignInButton';
import { EmailSignInEntry } from '../components/auth/EmailSignInEntry';
import { BiometricSignInSection } from '../components/common/BiometricSignInSection';
import { useOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import { markBiometricOfferDue } from '../utils/biometricOfferDue';
import { waitingConnectPath } from '../utils/connectRequest';
import { continueSignIn } from '../utils/continueSignIn';
import { readDeviceToken } from '../utils/deviceToken';
import { ICON_SIZE } from '../design/sizes';
import { readSignInWay } from '../utils/signInWay';
import { passkeysSupported } from '../utils/webauthn';
import type { Problem } from '../utils/problem';

// Only the email is stored. The password is never written to disk by this app —
// the autoComplete attributes below hand that job to the browser's own password
// manager, which keeps it in the OS keychain instead of in plaintext where any
// script on the page could read it.
const REMEMBERED_EMAIL_KEY = 'visionMappingRememberedEmail';

export function LoginPage() {
  const rememberedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  const location = useLocation();
  const state = location.state as {
    registeredEmail?: string;
    notice?: string;
    sessionExpired?: boolean;
  } | null;
  // Both are set by the page that sent the user here — RegisterPage after a
  // sign-up, ResetPasswordPage after a recovery. They are the only confirmation
  // either flow gives, so they travel in navigation state rather than as a
  // toast, which would expire while the user is still reading the form it
  // belongs to.
  const registeredEmail = state?.registeredEmail;
  const notice = registeredEmail
    ? tr('Account created for {email}. Sign in to continue.', { email: registeredEmail })
    : state?.notice && tr(state.notice);
  // V114 (FR-114-24): the wanted page, "Remember me" and the typed address come back from the other ways in.
  const way = readSignInWay(state);
  const { from } = way;
  // V114 (FR-114-29): why the person is here, when Claude sent them.
  const [forClaude] = useState(() => waitingConnectPath() !== null);
  const [email, setEmail] = useState(registeredEmail ?? way.email ?? rememberedEmail);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(way.remember);
  const [error, setError] = useState<Problem | null>(null);
  // Dismissed on the first submit, so a later failure is never shown underneath
  // a stale success notice.
  const [showNotice, setShowNotice] = useState(Boolean(notice));
  const [loading, setLoading] = useState(false);
  // V24 (SA-FR-13): with password sign-in off for everyone else, Admins still reach the form through a link.
  const methods = useOfferedSignInMethods();
  const [adminPassword, setAdminPassword] = useState(false);
  const passwordShown = methods.password || adminPassword;
  const { setSession } = useAuth();
  const navigate = useNavigate();
  // V114 (FR-114-26): only the ways an Admin turned on for everyone.
  const ways = [
    methods.biometric === 'EVERYONE' && passkeysSupported() && tr('fingerprint or face'),
    methods.google && 'Google',
    methods.email === 'EVERYONE' && tr('an email link'),
  ].filter((name): name is string => Boolean(name));
  const waysText = ways.length > 1 ? tr('{first} or {last}', { first: ways.slice(0, -1).join(', '), last: ways.at(-1) ?? '' }) : ways[0];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setShowNotice(false);
    setLoading(true);
    // Start fetching the screen this sign-in is about to land on, in parallel
    // with the sign-in request rather than after it. The route is lazy, so
    // without this the browser only discovers it needs that code once the
    // navigation happens, and the wait is serial: authenticate, then download,
    // then render. Deliberately not awaited and deliberately silent — it is an
    // optimisation, and a failed prefetch must not fail a valid login. React
    // will request the same module again on navigation and get the cached one.
    void afterTexts(() => import('./DashboardPage'), true).catch(() => undefined);
    // V100: the menu is a file of its own too.
    void afterTexts(() => import('../components/layout/AppFrame'), true).catch(() => undefined);
    try {
      const response = await login({ email, password, rememberMe: remember, deviceToken: readDeviceToken() });

      if (remember) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      // V91 (FR-91-24): after a password sign-in, offer fingerprint or face once (if the person may use it).
      if (methods.biometric) markBiometricOfferDue();
      // V21 (TF-FR-10): the session, or the second step when two-factor sign-in is on.
      continueSignIn(response, { remember, from, navigate, setSession });
    } catch (error) {
      setError({ error: error, fallback: 'Login failed. Check your email and password.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout subtitle={forClaude ? tr('Sign in to connect Claude.') : tr('Sign in to continue')}>
      {showNotice && notice && <MuiAlert severity={state?.sessionExpired ? 'info' : 'success'}>{notice}</MuiAlert>}
      {/* V91 (FR-91-25): above the other ways in when everyone may use it. */}
      {methods.biometric === 'EVERYONE' && <BiometricSignInSection remember={remember} from={from} divider={tr('or')} />}
      {/* V14 (GA-FR-22): "remember me" and the page to return to travel with the Google sign-in. */}
      <GoogleSignInSection
        onClick={() => navigate('/oauth/google', { state: { from, remember } })}
        divider={passwordShown ? tr('or sign in with email') : undefined}
      />
      {!passwordShown && (
        <>
          <MuiAlert severity="info">{waysText
            ? tr('Password sign-in is turned off. Sign in with {ways}.', { ways: waysText })
            : tr('Password sign-in is turned off. Ask your program admin for help.')}</MuiAlert>
          <p className="auth-link" style={{ textAlign: 'center' }}>
            {tr('Admin?')}{' '}
            <button type="button" className="auth-link-button" onClick={() => setAdminPassword(true)}>
              {tr('Sign in with a password')}
            </button>
          </p>
        </>
      )}
      {passwordShown && (
      <form className="auth-form" onSubmit={handleSubmit}>
        <AuthField
          id="login-email"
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
        <AuthField
          id="login-password"
          label={tr('Password')}
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          icon={<Lock size={ICON_SIZE.nav} />}
          revealable
          value={password}
          onChange={setPassword}
          required
          labelEnd={
            <span className="auth-link auth-forgot">
              <Link to="/forgot-password" state={{ from, remember, email }}>{tr('Forgot password?')}</Link>
            </span>
          }
        />
        <FormControlLabel
          control={<Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)} />}
          label={tr('Remember me on this device')}
        />
        {error && <ProblemMessage problem={error} />}
        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? tr('Signing in...') : tr('Sign in')}
        </button>
      </form>
      )}
      {/* V93 (FR-93-15): email sign-in, only when an Admin turned it on. */}
      <EmailSignInEntry offer={methods.email} from={from} remember={remember} email={email} />
      {/* V91 (FR-91-26): Admins only: a small link. */}
      {methods.biometric === 'ADMINS' && <BiometricSignInSection remember={remember} from={from} />}
      <p className="auth-link" style={{ textAlign: 'center' }}>
        {tr('No account yet?')} <Link to="/register" state={{ from, remember }}>{tr('Create one')}</Link>
      </p>
    </AuthLayout>
  );
}

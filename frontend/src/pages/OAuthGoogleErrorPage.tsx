import { CircleAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import { ICON_SIZE } from '../design/sizes';
import { googleProblem, type GoogleErrorState } from '../utils/googleProblem';
import { readSignInWay } from '../utils/signInWay';

/**
 * What the person sees when Google sign-in did not finish. V114 (FR-114-23): one message for each cause, which the
 * step that failed puts in the navigation state, and only ways that can work. The wanted page and "Remember me" go
 * along with every way (FR-114-24).
 */
export function OAuthGoogleErrorPage() {
  const state = useLocation().state as GoogleErrorState | null;
  const way = readSignInWay(state);
  const { text, ways } = googleProblem(state?.reason);
  const labels = {
    google: { to: '/oauth/google', label: tr('Try again with Google') },
    others: { to: '/login', label: tr('Other ways to sign in') },
    'sign-in': { to: '/login', label: tr('Back to sign in') },
  };

  return (
    <AuthLayout brand={false}>
      <div className="auth-status">
        <span className="auth-status-icon auth-status-icon--error">
          <CircleAlert size={ICON_SIZE.empty} />
        </span>
        <h1 className="auth-status-title">{tr('We couldn\'t sign you in with Google')}</h1>
        <p className="auth-status-text" role="status">{tr(text)}</p>
      </div>
      <div className="auth-actions">
        {ways.map((name, index) => (
          <Link key={name} className={index === 0 ? 'auth-submit' : 'auth-submit auth-submit--text'} to={labels[name].to} state={way}>
            {labels[name].label}
          </Link>
        ))}
      </div>
    </AuthLayout>
  );
}

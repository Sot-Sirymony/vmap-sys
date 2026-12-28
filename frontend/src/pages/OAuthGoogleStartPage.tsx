import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getGoogleAuthorizeUrl } from '../api/oauthApi';
import { GoogleGlyph } from '../components/common/GoogleSignInButton';
import { AuthLayout } from '../layouts/AuthLayout';
import { tr } from '../i18n/translate';
import { googleReason } from '../utils/googleProblem';
import { keepSignInWay, readSignInWay } from '../utils/signInWay';

/**
 * The OAuth loading screen. On arrival it asks the backend for Google's
 * authorization URL and sends the browser there; while that is in flight the
 * user sees the Stitch spinner-with-G treatment. If the backend cannot start
 * the flow (Google sign-in is not set up, or the request fails), the flow
 * lands on the designed error screen rather than a dead page.
 */
export function OAuthGoogleStartPage() {
  const navigate = useNavigate();
  // V14 (GA-FR-22): set by the Sign In and Sign Up pages. Opened directly, the
  // session is remembered and the home page opens afterwards.
  const { from, remember } = readSignInWay(useLocation().state);

  useEffect(() => {
    let cancelled = false;

    getGoogleAuthorizeUrl(remember, from)
      .then(({ url }) => {
        if (!cancelled) {
          // V114 (FR-114-24): Google gives nothing back when the person cancels there.
          keepSignInWay({ from, remember });
          window.location.assign(url);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          navigate('/oauth/google/error', {
            replace: true,
            state: { reason: googleReason(error), from, remember },
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, remember, from]);

  return (
    <AuthLayout>
      <div className="auth-status" role="status">
        <div className="auth-spinner">
          <svg className="auth-spinner-ring" viewBox="25 25 50 50" aria-hidden="true">
            <circle cx="50" cy="50" r="20" />
          </svg>
          <span className="auth-spinner-badge">
            <GoogleGlyph />
          </span>
        </div>
        <p className="auth-status-text">{tr('Signing you in with Google…')}</p>
        <p className="auth-status-note">{tr('Please wait while we securely authenticate your account.')}</p>
      </div>
    </AuthLayout>
  );
}

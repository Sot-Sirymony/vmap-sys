import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { Loading } from '../common/Loading';
import { needsLoadForLanguage } from '../../i18n/languageChoice';
import { rememberConnectRequest } from '../../utils/connectRequest';
import { browser } from '../../utils/release';

/** V114 (FR-114-04): the page loads once more in the language of the account, before anything of it is shown. */
function LoadInLanguage() {
  useEffect(() => browser.reload(), []);
  return <Loading />;
}

/** `frameFirst`: the child shows its own frame while the session is renewed, and holds the page back itself. */
export function ProtectedRoute({ frameFirst = false }: Readonly<{ frameFirst?: boolean }>) {
  const { isAuthenticated, sessionExpired, restoring } = useAuth();
  const location = useLocation();

  // V10: the access token is renewed from the stored session as the app
  // opens; wait for it rather than sending a signed-in user to the login page.
  if (restoring) {
    return frameFirst ? <Outlet /> : <Loading />;
  }

  if (!isAuthenticated) {
    // V72 (FR-72-03): Claude sends the browser to /connect?request=...; keep
    // the request through sign-in, Google and two-step sign-in, which return
    // to the path without its query.
    rememberConnectRequest(location.pathname, location.search);
    // After an expired session the login page says why, and signing in again
    // returns to the page the user was on.
    const notice = sessionExpired ? 'Your session has expired. Please sign in again.' : undefined;
    return <Navigate to="/login" replace state={{ from: location, notice, sessionExpired }} />;
  }

  if (needsLoadForLanguage(frameFirst ? 'frame' : 'page')) {
    return <LoadInLanguage />;
  }

  return <Outlet />;
}

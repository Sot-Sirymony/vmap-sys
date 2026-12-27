import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as oauthApi from '../api/oauthApi';
import { setCurrentLanguage } from '../i18n/translate';
import { currentLocation, renderPage } from '../test/render';
import { Route, Routes } from 'react-router';
import { takeSignInWay } from '../utils/signInWay';
import { AccountLinkingPage } from './AccountLinkingPage';
import { OAuthGoogleErrorPage } from './OAuthGoogleErrorPage';
import { OAuthGoogleStartPage } from './OAuthGoogleStartPage';

vi.mock('../api/oauthApi');

/** BRD 12 COV-FR-24: Google sign-in and account linking (V10). */
describe('Google sign-in (V10)', () => {
  const assign = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { ...window.location, assign });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    setCurrentLanguage('en');
  });

  describe('OAuthGoogleStartPage', () => {
    it('shows that sign-in is under way, then sends the browser to Google', async () => {
      vi.mocked(oauthApi.getGoogleAuthorizeUrl).mockResolvedValue({ url: 'https://accounts.google.com/o/oauth2/auth?state=abc' } as never);
      renderPage(<OAuthGoogleStartPage />, { route: '/oauth/google' });
      expect(screen.getByText('Signing you in with Google…').closest('[role="status"]')).toBeInTheDocument();
      await waitFor(() => expect(assign).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/auth?state=abc'));
    });

    it('goes to the error screen with the reason when Google sign-in cannot start', async () => {
      vi.mocked(oauthApi.getGoogleAuthorizeUrl).mockRejectedValue(new Error('Google sign-in is not set up on this server.'));
      renderPage(<OAuthGoogleStartPage />, { route: '/oauth/google' });
      await waitFor(() => expect(currentLocation()).toBe('/oauth/google/error'));
      expect(assign).not.toHaveBeenCalled();
    });
  });

  describe('OAuthGoogleErrorPage (V114 FR-114-23, FR-114-24)', () => {
    const TRY = 'Try again with Google';
    const OTHERS = 'Other ways to sign in';

    it.each([
      ['cancelled', /You cancelled/, [TRY, OTHERS]],
      ['expired', /took too long/, [TRY, OTHERS]],
      ['google', /did not answer in time/, [TRY, OTHERS]],
      ['verification', /could not confirm/, [TRY, OTHERS]],
      ['not-reached', /cannot be reached/, [TRY, OTHERS]],
      ['google-off', /is turned off/, [OTHERS]],
      ['unavailable', /not available for this account/, [OTHERS]],
      ['too-many', /Wait 15 minutes/, [OTHERS]],
      ['blocked', /Contact your program admin/, ['Back to sign in']],
      ['something-new', /There was a problem/, [TRY, OTHERS]],
      [undefined, /There was a problem/, [TRY, OTHERS]],
    ])('%s: its own text and only ways that can work', (reason, text, ways) => {
      renderPage(<OAuthGoogleErrorPage />, { route: '/oauth/google/error', state: { reason } });
      expect(screen.getByRole('heading', { name: 'We couldn\'t sign you in with Google' })).toBeInTheDocument();
      expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(ways);
      // One solid button on a page (DESIGN.md).
      expect(document.querySelectorAll('.auth-submit:not(.auth-submit--text)')).toHaveLength(1);
    });

    it('takes the wanted page and "Remember me" along every way', async () => {
      const state = { reason: 'cancelled', from: '/goals/5?tab=steps', remember: false };
      vi.mocked(oauthApi.getGoogleAuthorizeUrl).mockResolvedValue({ url: 'https://accounts.google.com/' } as never);
      renderPage(<Routes>
        <Route path="/oauth/google/error" element={<OAuthGoogleErrorPage />} />
        <Route path="/oauth/google" element={<OAuthGoogleStartPage />} />
      </Routes>, { route: '/oauth/google/error', state });
      await userEvent.click(screen.getByRole('link', { name: TRY }));
      await waitFor(() => expect(assign).toHaveBeenCalled());
      expect(oauthApi.getGoogleAuthorizeUrl).toHaveBeenCalledWith(false, '/goals/5?tab=steps');
      // Google gives nothing back after a cancel, so this tab keeps it, once.
      expect(takeSignInWay()).toEqual({ from: '/goals/5?tab=steps', remember: false });
      expect(takeSignInWay()).toEqual({ from: '/', remember: true });
    });

    it('shows the error screen in Khmer (COV-NFR-08)', () => {
      setCurrentLanguage('km');
      renderPage(<OAuthGoogleErrorPage />, { route: '/oauth/google/error' });
      expect(screen.getByRole('link', { name: 'ព្យាយាមម្តងទៀតជាមួយ Google' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'វិធីផ្សេងទៀតដើម្បីចូល' })).toBeInTheDocument();
    });
  });

  describe('AccountLinkingPage', () => {
    it('says the page is only reached from a Google sign-in when there is no link token', () => {
      renderPage(<AccountLinkingPage />, { route: '/oauth/google/link' });
      expect(screen.getByText(/only reachable from a Google sign-in/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
      expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    });

    it('links the accounts with the password, opens a session and goes home', async () => {
      const session = { token: 'new-token', user: { id: 1 } };
      vi.mocked(oauthApi.linkGoogleAccount).mockResolvedValue(session as never);
      const { auth } = renderPage(<AccountLinkingPage />, { route: '/oauth/google/link', state: { linkToken: 'link-123' } });
      await userEvent.type(screen.getByLabelText('Password'), 'my-password');
      await userEvent.click(screen.getByRole('button', { name: 'Link accounts' }));

      expect(oauthApi.linkGoogleAccount).toHaveBeenCalledWith({ linkToken: 'link-123', password: 'my-password' });
      await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, true));
      // Navigation renders after the session is set; wait for it (flaky on slow CI otherwise).
      await waitFor(() => expect(currentLocation()).toBe('/'));
    });

    it('shows why linking failed and keeps the person on the page', async () => {
      vi.mocked(oauthApi.linkGoogleAccount).mockRejectedValue(new Error('Incorrect password.'));
      const { auth } = renderPage(<AccountLinkingPage />, { route: '/oauth/google/link', state: { linkToken: 'link-123' } });
      await userEvent.type(screen.getByLabelText('Password'), 'wrong');
      await userEvent.click(screen.getByRole('button', { name: 'Link accounts' }));
      expect(await screen.findByText('Incorrect password.')).toBeInTheDocument();
      expect(auth.setSession).not.toHaveBeenCalled();
      expect(currentLocation()).toBe('/oauth/google/link');
      expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/login');
    });
  });
});

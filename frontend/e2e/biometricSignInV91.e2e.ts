import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/**
 * V91 (BRD 91.0.0, AC-91-02 to AC-91-06): fingerprint or face sign-in with
 * Chrome's virtual authenticator, at 1,280 px and 360 px. Needs a backend with
 * WEBAUTHN_RP_ID=localhost and WEBAUTHN_ORIGINS set to this frontend, and an
 * admin account in E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD. Chromium only.
 */
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? '';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? '';

async function virtualAuthenticator(context: BrowserContext, page: Page) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
      isUserVerified: true, automaticPresenceSimulation: true },
  });
}

async function signInWithPassword(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

for (const width of [1280, 360]) {
  test.describe(`biometric sign-in at ${width} px`, () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'The virtual authenticator is Chromium only.');
    test.skip(!ADMIN_EMAIL, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD.');
    test.use({ viewport: { width, height: 900 } });

    test('an admin turns it on, adds this device and signs in with it', async ({ context, page }) => {
      await virtualAuthenticator(context, page);
      await signInWithPassword(page, ADMIN_EMAIL, ADMIN_PASSWORD);

      await page.goto('/settings/security-access');
      await page.getByRole('checkbox', { name: 'Biometric sign-in' }).check();
      await page.getByRole('button', { name: /Save/ }).click();
      // Reason and "Verify it's you" follow the V24 bar; the test server has no mail, so no code is asked.

      await page.goto('/settings/security');
      await page.getByRole('button', { name: 'Add this device' }).click();
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByText(/Device added/)).toBeVisible();

      // Signed out: the session lives in browser storage.
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await page.goto('/login');
      await page.getByRole('button', { name: 'Admin: sign in with fingerprint or face' }).click();
      await expect(page).not.toHaveURL(/\/login/);
    });
  });
}

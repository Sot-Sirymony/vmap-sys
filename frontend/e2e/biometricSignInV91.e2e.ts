import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/**
 * V91 (BRD 91.0.0, AC-91-02 to AC-91-06): fingerprint or face sign-in with
 * Chrome's virtual authenticator, at 1,280 px and 360 px. Needs a backend with
 * WEBAUTHN_RP_ID=localhost and WEBAUTHN_ORIGINS set to this frontend, and an
 * admin account in E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD. Chromium only.
 * The `test` profile asks for no "Verify it's you" codes. With the `local`
 * profile the backend writes each code to its log; set E2E_BACKEND_LOG to that
 * log file and the test types the code.
 */
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? '';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? '';
const BACKEND_LOG = process.env.E2E_BACKEND_LOG ?? '';

function logLength(): number {
  return BACKEND_LOG ? readFileSync(BACKEND_LOG, 'utf8').length : 0;
}

/** Types the newest code the backend logged for this action after `from` characters of its log. */
async function verifyItsYou(page: Page, action: string, from: number) {
  if (!BACKEND_LOG) {
    return;
  }
  const pattern = new RegExp(`Verification code for .* to ${action}: (\\d{6})`, 'g');
  const dialog = page.getByRole('dialog', { name: "Verify it's you" });
  await expect(dialog).toBeVisible();
  // FR-91-33: with a saved device the dialog offers the device first. A device saved by an earlier run lives in
  // another run's virtual authenticator, so ask for a code.
  const sendCode = dialog.getByRole('button', { name: 'Send a code instead' });
  await expect(dialog.getByLabel('Code').or(sendCode)).toBeVisible();
  if (await sendCode.isVisible()) {
    await sendCode.click();
  }
  let code = '';
  await expect.poll(() => {
    const found = [...readFileSync(BACKEND_LOG, 'utf8').slice(from).matchAll(pattern)];
    code = found.length > 0 ? found[found.length - 1][1] : '';
    return code;
  }, { timeout: 15_000 }).not.toBe('');
  // SV-FR-21: the dialog submits on its own once six digits are in.
  await dialog.getByLabel('Code').fill(code);
  await expect(dialog).toBeHidden();
}

async function virtualAuthenticator(context: BrowserContext, page: Page) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
      isUserVerified: true, automaticPresenceSimulation: true },
  });
}

async function signInWithPassword(page: Page, email: string, password: string) {
  // Admins are asked to set up two-step sign-in (with days left to skip); not what this test is about.
  const twoStepNudge = page.getByRole('dialog', { name: 'Set up two-step sign-in' });
  await page.addLocatorHandler(twoStepNudge, async () => {
    await twoStepNudge.getByRole('button', { name: /^Skip for now/ }).click();
  });
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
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
      // The first run turns switch 1 on; a later run finds it on already (the database is kept).
      const switchOne = page.getByRole('switch', { name: /^Biometric sign-in: / });
      await expect(switchOne).toBeVisible();
      if (!(await switchOne.isChecked())) {
        await switchOne.click();
        await page.getByRole('region', { name: 'Unsaved changes' }).getByRole('button', { name: 'Save changes' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByLabel('Reason').fill('Admins try fingerprint or face first');
        const from = logLength();
        await dialog.getByRole('button', { name: 'Confirm and save' }).click();
        await verifyItsYou(page, 'ADMIN_SECURITY_ACCESS', from);
        await expect(page.getByRole('switch', { name: 'Biometric sign-in: On' })).toBeChecked();
      }

      await page.goto('/settings/security');
      await page.getByRole('button', { name: 'Add this device' }).click();
      // FR-91-18: adding a device needs a fresh "Verify it's you" code.
      const from = logLength();
      await page.getByRole('button', { name: 'Continue' }).click();
      await verifyItsYou(page, 'BIOMETRIC_SETTINGS', from);
      await expect(page.getByText(/Device added/)).toBeVisible();

      // Signed out: the session lives in browser storage.
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await page.goto('/login');
      await page.getByRole('button', { name: 'Admin: sign in with fingerprint or face' }).click();
      await expect(page).not.toHaveURL(/\/login/);
    });
  });
}

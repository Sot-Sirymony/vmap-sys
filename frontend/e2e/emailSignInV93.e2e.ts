import { expect, test, type Page } from '@playwright/test';
import { expectNoAccessibilityViolations, expectNoSidewaysScroll, settle } from './support';

/**
 * V93 (NFR-93-07, AC-93-17): the email sign-in pages on a small phone and a computer, in English and Khmer.
 * The link and code are only ever in an email, so the server's answers here are stand-ins; the real flow, with its
 * failure paths, is tested in the backend (EmailSignInFlowTests). Not run in the build: needs the e2e servers.
 */
const SIZES = [{ width: 360, height: 740 }, { width: 1280, height: 800 }];
const ON_ITS_WAY = 'If this address can use email sign-in, an email is on its way. It works for 10 minutes.';

async function emailSignInOn(page: Page) {
  await page.route('**/auth/sign-in-methods', (route) => route.fulfill({ json: { password: true, google: false, email: 'EVERYONE' } }));
  await page.route('**/auth/email/request', (route) => route.fulfill({
    status: 202, json: { message: ON_ITS_WAY, expiresInSeconds: 600, resendAfterSeconds: 60 },
  }));
}

for (const size of SIZES) {
  test(`asking for a sign-in email at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    await emailSignInOn(page);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
    await expect(page).toHaveURL(/\/sign-in\/email$/);
    // The address changes before the page does, and Sign In has an "Email address" box too.
    await expect(page.getByRole('heading', { name: 'Sign in by email' })).toBeVisible();
    await page.getByLabel('Email address').fill('someone@example.com');
    await page.keyboard.press('Enter');
    await expect(page.getByText(ON_ITS_WAY)).toBeVisible();
    await expect(page.getByLabel('8-digit code')).toHaveAttribute('autocomplete', 'one-time-code');
    await settle(page);
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
  });

  test(`the link page removes the secret and waits for Sign in at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    let used = false;
    await page.route('**/auth/email/link/check', (route) => route.fulfill({
      json: { email: 's•••@example.com', sameBrowser: false, rememberMe: false, returnPath: '/' },
    }));
    await page.route('**/auth/email/link', (route) => {
      used = true;
      return route.fulfill({ status: 410, json: { message: 'This link no longer works. Ask for a new one.' } });
    });
    await page.goto('/sign-in/email/link#e2e-secret-0123456789');
    await expect(page.getByText('Sign in as s•••@example.com.')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('');
    expect(used).toBe(false);
    await expect(page.getByRole('checkbox', { name: 'Remember me on this device' })).not.toBeChecked();
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('This link no longer works. Ask for a new one.')).toBeVisible();
  });
}

test('the pages read in Khmer', async ({ page }) => {
  await emailSignInOn(page);
  await page.addInitScript(() => { localStorage.setItem('vms.language', 'km'); localStorage.setItem('vms.languagePending', '1'); });
  await page.goto('/sign-in/email');
  await expect(page.getByRole('button', { name: 'ផ្ញើតំណចូលមកអ៊ីមែលខ្ញុំ' })).toBeVisible();
});

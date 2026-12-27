import { expect, test } from '@playwright/test';
import { api, signIn, settle } from './support';

/** BRD 127 (AC-127-01, 03): a new account is Light on a dark device, and System stays a choice. */
test('a new account opens in Light on a dark device', async ({ page }) => {
  const email = `e2e-light-${Date.now()}@example.invalid`;
  const { token } = await api<{ token: string }>(null, '/auth/register', 'POST', { fullName: 'E2E Newcomer', email, password: 'Steady-Harbor-Lamp-42' });
  await page.emulateMedia({ colorScheme: 'dark' });

  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await signIn(page, email);
  await settle(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await api(token, '/preferences/appearance', 'PUT', { themeMode: 'SYSTEM', themePreset: 'FLUENT_SYSTEM' });
  await signIn(page, email);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

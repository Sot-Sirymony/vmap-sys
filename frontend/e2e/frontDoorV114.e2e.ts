import { expect, test, type Page } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, fillSignIn, signIn, smallControls, type Seed } from './support';

/** BRD 114: signing in, the language of a person and connecting Claude, against the real API. */

const PASSWORD = 'Steady-Harbor-Lamp-42';
const PHONE = { width: 360, height: 780 };

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, '/account/language', 'PUT', { language: 'km', onlyIfNone: false });
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};

/** The texts on the page without one Khmer letter, apart from names, codes and examples. */
async function notKhmer(page: Page) {
  return page.locator('main').evaluate((main) => {
    const own = /^(English|Google|Vision Map|Claude|VMS|[\d\s:/.,-]+|[\w.+-]+@[\w.-]+)$/;
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const found: string[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent?.trim() ?? '';
      const read = /[A-Za-z]{2}/.test(text) && !/[\u1780-\u17FF]/.test(text) && !own.test(text);
      if (read && !node.parentElement?.closest('[lang="en"], svg')) found.push(text);
    }
    return found;
  });
}

const BEFORE_SIGN_IN = [
  '/login', '/register?code=ABCD2345', '/forgot-password', '/reset-password', '/invitation', '/sign-in/two-factor', '/sign-in/email',
  '/sign-in/email/link', '/sign-in/email/first', '/oauth/google/error', '/oauth/google/link',
];

test('every page before sign-in is in Khmer on a phone', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'km-KH', viewport: PHONE });
  const page = await context.newPage();
  for (const [index, path] of BEFORE_SIGN_IN.entries()) {
    await page.goto(path);
    await expect(page.getByRole('button', { name: 'ខ្មែរ' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'km');
    expect(await notKhmer(page), path).toEqual([]);
    await expectNoSidewaysScroll(page);
    await expectNoAccessibilityViolations(page);
    await shot(page, `km-${index}-${path.replace(/\W+/g, '-')}`);
  }
  // A guess is not a choice.
  expect(await page.evaluate(() => localStorage.getItem('vms.language'))).toBeNull();
  await context.close();
});

test('a press changes the page at once and keeps what is typed, but no password', async ({ page }) => {
  await page.goto('/register');
  await page.locator('#register-name').fill('Sok Dara');
  await page.locator('#register-email').fill('dara@example.invalid');
  await page.locator('#register-password').fill(PASSWORD);
  await page.getByRole('button', { name: 'ខ្មែរ' }).click();
  await expect(page.getByText('មានគណនីរួចហើយ?')).toBeVisible();
  await expect(page.locator('#register-name')).toHaveValue('Sok Dara');
  await expect(page.locator('#register-email')).toHaveValue('dara@example.invalid');
  await expect(page.locator('#register-password')).toHaveValue('');
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
});

test('another device takes the language of the account, and a refused password is said in Khmer', async ({ browser }) => {
  const english = await browser.newContext({ locale: 'en-US', viewport: PHONE });
  const page = await english.newPage();
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('#login-email').fill(seed.email);
  await page.locator('#login-password').fill(PASSWORD);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/[\u1780-\u17FF]/);
  await english.close();

  const khmer = await browser.newContext({ locale: 'km-KH', viewport: PHONE });
  const other = await khmer.newPage();
  await other.goto('/login');
  await other.locator('#login-email').fill(seed.email);
  await other.locator('#login-password').fill('wrong-password');
  await other.locator('button[type=submit]').click();
  await expect(other.getByRole('alert')).toContainText('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ');
  await khmer.close();
});

test('with the server gone, a kept session is not asked for a password, and the page opens when it is back', async ({ page }) => {
  await signIn(page, seed.email);
  await page.route('**/api/auth/refresh', (route) => route.abort());
  await page.goto(`/goals/${seed.goalId}`);
  await expect(page.getByRole('status')).toContainText('Vision Map');
  await expect(page.locator('#login-email')).toHaveCount(0);
  await expectNoAccessibilityViolations(page);
  await shot(page, 'km-unreachable');
  await page.unroute('**/api/auth/refresh');
  // Nobody presses anything: it tries again by itself.
  await expect(page.getByText('Save a deposit').first()).toBeVisible({ timeout: 20_000 });
});

test('an old reset link says so without a form, and the typed address goes along', async ({ page }) => {
  await page.goto('/reset-password?token=a-link-that-never-was');
  await expect(page.getByRole('alert')).toContainText('This reset link no longer works.');
  await expect(page.locator('input')).toHaveCount(0);
  await expectNoAccessibilityViolations(page);
  await page.goto('/login');
  await page.locator('#login-email').fill('dara@example.invalid');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page.locator('#forgot-email')).toHaveValue('dara@example.invalid');
  await page.locator('button[type=submit]').click();
  await expect(page.getByText('The link works once and expires in 30 minutes.')).toBeVisible();
});

test('a new password shows its rules first and a difference at the second field, on a phone', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'km-KH', viewport: PHONE });
  const page = await context.newPage();
  await page.goto('/register');
  await page.locator('#register-password').fill(PASSWORD);
  await page.locator('#register-confirm-password').fill('Steady-Harbor');
  await page.locator('#register-join-code').focus();
  await expect(page.locator('#register-confirm-password-problem')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await shot(page, 'km-register-different');
  await context.close();
});

test('a question from Claude waits through a new account, and is asked for the person who signs in', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'km-KH', viewport: PHONE });
  const page = await context.newPage();
  const key = 'e2eQuestionFromClaude0123456789abcdefghijkl';
  await page.route(`**/api/connector/requests/${key}`, (route) => route.fulfill({ json: {
    appName: 'Claude', scopes: ['plan.read', 'plan.write', 'reflections', 'offline_access'], redirectHost: 'claude.ai',
    expiresAt: new Date(Date.now() + 600_000).toISOString(), allowed: true, notAllowedReason: null,
  } }));
  await page.goto(`/connect?request=${key}`);
  await expect(page.getByText('ចូលដើម្បីភ្ជាប់ Claude។')).toBeVisible();
  await page.locator('a[href="/register"]').click();
  await expect(page.getByText('ចូលដើម្បីភ្ជាប់ Claude។')).toBeVisible();
  await expectNoAccessibilityViolations(page);

  const email = `from-claude-${Date.now()}@example.invalid`;
  await page.locator('#register-name').fill('From Claude');
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(PASSWORD);
  await page.locator('#register-confirm-password').fill(PASSWORD);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('#login-email')).toHaveValue(email);
  await page.locator('#login-password').fill(PASSWORD);
  await page.locator('button[type=submit]').click();

  await expect(page.getByRole('button', { name: 'មិនអនុញ្ញាត' })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await shot(page, 'km-connect');

  await page.getByRole('button', { name: 'ប្រើគណនីផ្សេង' }).click();
  await expect(page.locator('#login-email')).toBeVisible();
  await expect(page.getByText('ចូលដើម្បីភ្ជាប់ Claude។')).toBeVisible();
  await fillSignIn(page, seed.email);
  await expect(page).toHaveURL(/\/connect/);
  await expect(page.getByText(seed.email)).toBeVisible();
  await context.close();
});

test('Use VMS in Claude: steps first on a phone, the rest folded, and nothing wider than the page', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-US', viewport: PHONE });
  const page = await context.newPage();
  await page.route('**/api/connector/status', (route) => route.fulfill({ json: {
    available: true, mcpUrl: 'https://vms.example/mcp', recentChanges: [],
    apps: [{ id: 1, appName: 'Claude', scopes: ['plan.read'], connectedAt: '2026-12-01T08:00:00Z', lastUsedAt: null }],
  } }));
  await signIn(page, seed.email);
  await page.goto('/connect/claude');
  const lastStep = page.getByText(/choose Allow\./);
  await expect(lastStep).toBeVisible();
  const bottom = await lastStep.evaluate((element) => element.getBoundingClientRect().bottom + window.scrollY);
  expect(bottom).toBeLessThanOrEqual(PHONE.height * 2);
  await shot(page, 'en-claude-help');
  expect(await smallControls(page)).toEqual([]);
  for (const topic of ['More examples', 'What Claude can and cannot do', 'Everything Claude can reach', 'Privacy and disconnecting']) {
    await page.getByRole('button', { name: topic }).click();
  }
  await expect(page.getByRole('heading', { name: 'Never reachable, and why' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectNoAccessibilityViolations(page);
  await context.close();
});

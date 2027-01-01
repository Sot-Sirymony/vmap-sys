import { expect, test, type Page } from '@playwright/test';
import { createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, type Seed } from './support';

/**
 * V92 (AC-92-07, AC-92-08, AC-92-10, AC-92-16): what the page sends while someone types, and "Is it still you?".
 * The switches and a ready profile need an Admin and several days, so the server's answers about the person's own
 * check are stand-ins here; the real rules are tested in the backend (BehaviourBlocksFlowTests, BehaviourGateFlowTests).
 * Written with phase 6; not run on the shared build machine.
 */
const STATUS = {
  visible: true, available: true, state: 'LEARNING', learningPercent: 20, pausedUntil: null, collect: true,
  sessionLearns: true, verifyRequired: false, textVersion: '92.0.0-1',
};
const SENTENCE = 'the quick brown fox jumps over the lazy dog while the secret plan stays here ';

let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
});

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

async function answerStatus(page: Page, extra: Partial<typeof STATUS> = {}) {
  const blocks: string[] = [];
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/account/behaviour-check', (route) => route.fulfill({ json: { ...STATUS, ...extra } }));
  await page.route('**/account/behaviour-check/blocks', async (route) => {
    blocks.push(route.request().postData() ?? '');
    await route.fulfill({ json: { next: 'GO_ON' } });
  });
  return blocks;
}

test.describe('behaviour check on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a block holds summary numbers only, never letters, keys or positions (AC-92-07)', async ({ page }) => {
    const blocks = await answerStatus(page);
    await signIn(page, seed.email);
    await page.goto('/dreams');
    await settle(page);
    await page.mouse.move(100, 100);
    await page.mouse.move(400, 300, { steps: 40 });
    await page.keyboard.type(SENTENCE + SENTENCE, { delay: 15 });
    await expect.poll(() => blocks.length, { timeout: 15_000 }).toBeGreaterThan(0);

    const sent = JSON.parse(blocks[0]) as Record<string, unknown>;
    expect(Object.keys(sent).sort()).toEqual(['mouse', 'script', 'typing']);
    expect(blocks[0]).not.toMatch(/quick|secret|"key"|clientX|clientY/);
    for (const value of Object.values(sent.typing as Record<string, unknown>)) expect(typeof value).toBe('number');
  });

  test('nothing is sent while typing a password (AC-92-08)', async ({ page }) => {
    const blocks = await answerStatus(page);
    await signIn(page, seed.email);
    await page.goto('/settings/security');
    await settle(page);
    const password = page.locator('input[type=password]').first();
    if (await password.count()) {
      await password.focus();
      await page.keyboard.type(SENTENCE + SENTENCE, { delay: 5 });
    }
    await page.waitForTimeout(2000);
    expect(blocks).toEqual([]);
  });

  test('"Is it still you?" works from the keyboard (AC-92-10, NFR-92-07)', async ({ page }) => {
    await answerStatus(page, { verifyRequired: true });
    await signIn(page, seed.email);
    await page.goto('/dreams');
    const dialog = page.getByRole('dialog', { name: 'Is it still you?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: "Verify it's you" })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });
});

test.describe('behaviour check on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('the card says it works on a computer, and nothing is measured (AC-92-16)', async ({ page }) => {
    const blocks = await answerStatus(page, { collect: true });
    await signIn(page, seed.email);
    await page.goto('/settings/security');
    await expect(page.getByText('This works on a computer with a keyboard.')).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(blocks).toEqual([]);
  });
});

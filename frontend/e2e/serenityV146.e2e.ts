import { expect, test, type Page } from '@playwright/test';
import { animationsDone, api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, today, type Seed } from './support';

/** BRD V146: the Serenity theme, by the numbers of its acceptance criteria (section 10). */
let seed: Seed;

test.beforeAll(async () => {
  seed = await createSeedAccount();
  await api(seed.token, `/habits?date=${today}`, 'POST', { name: 'Walk 30 minutes' });
});

// A saved zone: without one, whichever test signs in first also saves the browser's.
test.beforeEach(({ timezoneId }) => api(seed.token, '/account/time-zone', 'PUT', {
  timeZone: timezoneId ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
}));

test.afterAll(async () => {
  await deleteSeedAccount(seed);
});

type Saved = { themePreset: string; interfaceStyle: string; serenity?: Record<string, unknown> };
const saved = () => api<Saved>(seed.token, '/preferences/appearance');
const SETTINGS = {
  scene: 'ALPINE_MEADOW', lighting: 'DAY', accent: 'OCEAN_BLUE', glassTransparency: 45, sidebarTransparency: 40, blur: 24, brightness: 100, saturation: 100,
  animationsEnabled: true, animationIntensity: 'LOW', reducedTransparency: false,
};
const wear = (serenity: object = {}, extra: object = {}) => api(seed.token, '/preferences/appearance', 'PUT', {
  themePreset: 'SERENITY', interfaceStyle: 'SERENITY', themeMode: 'LIGHT', highContrast: false, solidSurfaces: false, serenity: { ...SETTINGS, ...serenity }, ...extra,
});
const undress = () => api(seed.token, '/preferences/appearance', 'PUT', { themePreset: 'FLUENT_LIGHT', interfaceStyle: 'MODERN', themeMode: 'LIGHT', highContrast: false });
const styleOf = (page: Page) => page.evaluate(() => document.documentElement.dataset.style);
const backdrop = (page: Page) => page.locator('.serenity-backdrop');
const picture = (page: Page) => page.locator('.serenity-backdrop__picture');

test('is tried first, then cancelled or saved, and another theme with Undo leaves it whole (AC-01, 02, 03, 08)', async ({ page }) => {
  await undress();
  await signIn(page, seed.email);
  await page.goto('/settings/appearance#theme');
  await settle(page);
  const card = page.getByRole('button', { name: /^Serenity/ }).first();
  await card.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => styleOf(page)).toBe('serenity');
  await expect(picture(page)).toHaveCount(1);
  await page.getByRole('radio', { name: /Ocean Breeze/ }).click();
  await expect(backdrop(page)).toHaveAttribute('data-scene', 'OCEAN_BREEZE');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await styleOf(page)).toBe('modern');
  await page.waitForTimeout(900);
  expect((await saved()).interfaceStyle).toBe('MODERN');

  await card.click();
  await page.getByRole('radio', { name: /Ocean Breeze/ }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect.poll(async () => (await saved()).serenity?.scene).toBe('OCEAN_BREEZE');

  await page.evaluate(() => localStorage.clear());
  await signIn(page, seed.email);
  await expect(backdrop(page)).toHaveAttribute('data-scene', 'OCEAN_BREEZE');

  await page.goto('/settings/appearance#theme');
  await settle(page);
  await page.getByRole('button', { name: /^Ocean Light/ }).click();
  expect(await styleOf(page)).toBe('modern');
  await expect(backdrop(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(backdrop(page)).toHaveAttribute('data-scene', 'OCEAN_BREEZE');
});

test.describe('at five in the afternoon', () => {
  // A zone where it became 17:00 within this hour. The clock then goes back by less than an hour:
  // a jump ahead to 17:00 passes the 30 minutes a sign-in lasts, and the page signs out.
  const FIVE_PM = new Date(new Date().setUTCMinutes(0, 0, 0));
  const ahead = 17 - FIVE_PM.getUTCHours();
  const offset = ahead > 14 ? ahead - 24 : ahead;
  // These names count the other way round: Etc/GMT-7 is seven hours ahead.
  test.use({ timezoneId: offset === 0 ? 'Etc/GMT' : `Etc/GMT${offset > 0 ? '-' : '+'}${Math.abs(offset)}` });

  test('follows the clock without a reload, and the quick button saves at once (AC-06, FR-146-35)', async ({ page }) => {
    await wear({ lighting: 'AUTO' });
    await page.clock.install({ time: new Date(FIVE_PM.getTime() - 30_000) });
    await signIn(page, seed.email);
    await page.goto('/today');
    await expect(backdrop(page)).toHaveAttribute('data-light', 'AFTERNOON');
    await expect(page.getByRole('heading', { level: 1, name: 'Good afternoon, E2E' })).toBeVisible();
    await page.clock.fastForward('01:00');
    await expect(backdrop(page)).toHaveAttribute('data-light', 'SUNSET');
    await expect(page.getByText(/· 17:00/)).toBeVisible();

    await page.getByRole('button', { name: 'Scene and light' }).click();
    await page.getByRole('menuitemradio', { name: 'Misty Forest' }).click();
    await page.clock.fastForward('00:02');
    await expect.poll(async () => (await saved()).serenity?.scene).toBe('MISTY_FOREST');
  });
});

test('asks the server the same things and shows the same figures as Modern (NI-3, NI-4)', async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, seed.email);
  const visit = async () => {
    const seen: Record<string, unknown> = {};
    for (const path of ['/today', '/dashboard', '/tasks', '/goals', '/vision-map', '/vision-map/report']) {
      const calls = new Set<string>();
      const note = (request: { method: () => string; url: () => string }) => {
        if (request.url().includes('/api/')) calls.add(`${request.method()} ${new URL(request.url()).pathname}`);
      };
      page.on('request', note);
      await page.goto(path);
      await settle(page);
      page.off('request', note);
      const numbers = await page.locator('main').innerText().then((text) => text.replace(/E2E|\d+:\d\d|(\d+ )?(second|minute)s? ago/g, '').match(/\d+(\.\d+)?%?/g)?.sort());
      seen[path] = { calls: [...calls].sort(), numbers };
    }
    return seen;
  };
  await undress();
  const modern = await visit();
  await wear();
  const serenity = await visit();
  expect(await styleOf(page)).toBe('serenity');
  expect(serenity).toEqual(modern);
});

for (const mode of ['LIGHT', 'DARK']) {
  test(`is readable on a computer in ${mode} (AC-04, 10)`, async ({ page }) => {
    await wear({ scene: 'CHERRY_BLOSSOM' }, { themeMode: mode });
    await page.setViewportSize({ width: 1280, height: 900 });
    await signIn(page, seed.email);
    for (const path of ['/today', '/tasks', '/dashboard', '/vision-map', '/settings/appearance#theme']) {
      await page.goto(path);
      await settle(page);
      await expectNoSidewaysScroll(page);
      await expectNoAccessibilityViolations(page);
    }
  });
}

for (const [width, language] of [[390, 'en'], [390, 'km'], [320, 'en']] as const) {
  test(`fits a phone of ${width} px in ${language} (AC-11, 14)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
    await wear({ lighting: 'NIGHT' });
    await signIn(page, seed.email);
    for (const path of ['/today', '/tasks', '/settings/appearance#theme']) {
      await page.goto(path);
      await settle(page);
      await expectNoSidewaysScroll(page);
      if (path !== '/settings/appearance#theme') expect(await smallControls(page)).toEqual([]);
      await expectNoAccessibilityViolations(page);
    }
  });
}

test('stands still, turns solid and leaves the paper white when asked (AC-12, 15)', async ({ page }) => {
  await wear({ scene: 'CHERRY_BLOSSOM' });
  await signIn(page, seed.email);
  await page.goto('/vision-map/report');
  await settle(page);
  await expect(page.locator('.scene-motion')).toHaveCount(1);

  await page.emulateMedia({ media: 'print' });
  await expect(backdrop(page)).toBeHidden();
  expect(await page.evaluate(() => [document.documentElement, document.body].map((element) => getComputedStyle(element).backgroundImage))).toEqual(['none', 'none']);
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
  await expect(page.locator('.scene-motion')).toHaveCount(0);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  await page.goto('/settings/appearance#theme');
  await settle(page);
  expect(await page.evaluate(() => document.documentElement.dataset.glass)).toBeUndefined();
  await expect(page.getByText(/panels stay solid/).first()).toBeVisible();
});

test('has a frosted Assistant with solid messages, and none of it in High contrast (FR-146-30, 22)', async ({ page }) => {
  await wear();
  // The shared answer would come before this one.
  await page.route('**/page-start', (route) => route.fulfill({ json: {} }));
  await page.route('**/ai/status', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), available: true, reason: 'OK', consentGiven: true, messagesLeftToday: 20, dailyLimit: 20, assistantTools: true } });
  });
  await signIn(page, seed.email);
  await page.goto('/today');
  await settle(page);
  await page.getByRole('button', { name: 'Open the assistant' }).click();
  await expect(page.locator('.ai-composer textarea').first()).toBeVisible();
  await animationsDone(page);
  await expectNoAccessibilityViolations(page);
  await page.screenshot({ path: 'test-results/serenity-assistant.png' });

  await wear({}, { highContrast: true });
  await page.goto('/today');
  await settle(page);
  await expect(backdrop(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Scene and light' })).toHaveCount(0);
});

test('blurs the scene once: no panel but the top bar is blurred again for every frame (NFR-146-06)', async ({ page }) => {
  await wear();
  await signIn(page, seed.email);
  for (const address of ['/today', '/tasks']) {
    await page.goto(address);
    await settle(page);
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.frost)).toBe('');
    const blurred = await page.evaluate(() => [...document.querySelectorAll('body *')].flatMap((element) => [undefined, '::before'].filter((part) => {
      const style = getComputedStyle(element, part);
      return style.content !== 'none' && !['none', ''].includes(style.backdropFilter);
    }).map((part) => `${element.className}${part ?? ''}`)));
    expect(blurred.filter((name) => !name.includes('app-header')), address).toEqual([]);
  }
  // Held, and moved on by hand a few times a second.
  const cloud = page.locator('.scene-motion__cloud').first();
  const look = () => cloud.evaluate((element) => element.getAnimations().map(({ playState, currentTime }) => ({ playState, currentTime: Number(currentTime) }))[0]);
  const first = await look();
  expect(first.playState).toBe('paused');
  await expect.poll(async () => (await look()).currentTime).toBeGreaterThan(first.currentTime);
});

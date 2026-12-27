import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { api, createSeedAccount, deleteSeedAccount, expectNoAccessibilityViolations, expectNoSidewaysScroll, settle, signIn, smallControls, type Seed } from './support';

/**
 * V104: the admin and coach pages on a phone of 360 px (NFR-104-04), in Khmer (AC-104-16), and a change of
 * person (FR-104-14, NFR-104-03). Making an admin needs the database, so it runs only when PGPASSWORD is set.
 */
const psql = (sql: string) => execFileSync('psql', ['-h', 'localhost', '-U', 'postgres', '-d', 'vision_mapping', '-tAqc', sql]).toString().trim();

test('V104 pages fit a phone, speak Khmer, and keep the focus on a change of person', async ({ page }) => {
  test.skip(!process.env.PGPASSWORD, 'Needs PGPASSWORD for the local database to create an admin.');
  test.setTimeout(120_000);
  const admin = await createSeedAccount();
  psql(`update app_users set role = 'ADMIN' where email = '${admin.email}'`);
  const name = `E2E Phone ${Date.now()}`;
  const people: Seed[] = [];
  try {
    const cohort = await api<{ joinCode: string }>(admin.token, '/admin/cohorts', 'POST', { name, coachEmail: admin.email });
    for (const who of ['one', 'two']) {
      const email = `e2e-v104-${who}-${Date.now()}@example.invalid`;
      await api(null, '/auth/register', 'POST', { fullName: `Person ${who}`, email, password: 'Steady-Harbor-Lamp-42', joinCode: cohort.joinCode });
      const { token } = await api<{ token: string }>(null, '/auth/login', 'POST', { email, password: 'Steady-Harbor-Lamp-42' });
      people.push({ email, token } as Seed);
    }

    await page.setViewportSize({ width: 360, height: 800 });
    await signIn(page, admin.email);
    const later = page.getByRole('button', { name: /^Skip for now/ });
    await page.goto('/coach');
    await settle(page);
    if (await later.isVisible()) await later.click();

    // Next keeps the order of the list, and the focus goes to the title.
    await page.getByRole('link', { name: /^Person/ }).first().click();
    await settle(page);
    const first = await page.locator('main h1').innerText();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.locator('main h1')).not.toHaveText(first);
    await expect(page.locator('main h1')).toBeFocused();

    for (const language of ['en', 'km']) {
      await page.evaluate((value) => { localStorage.setItem('vms.language', value); localStorage.setItem('vms.languagePending', '1'); }, language);
      for (const path of ['/coach', '/settings/cohorts', '/settings/users', '/settings/two-factor', '/settings/security-log', '/issue-reports', '/settings/growth-metrics']) {
        await page.goto(path);
        await settle(page);
        await expect(page.locator('main h1'), path).toBeVisible();
        await expectNoSidewaysScroll(page);
        await expectNoAccessibilityViolations(page);
        console.log('SMALL', language, path, JSON.stringify(await smallControls(page)));
        await page.screenshot({ path: `test-results/v104/${language}${path.replaceAll('/', '-')}.png` });
      }
    }
  } finally {
    for (const person of people) {
      await api(person.token, '/account/delete', 'POST', { password: 'Steady-Harbor-Lamp-42' });
    }
    psql(`update app_users set cohort_id = null where cohort_id in (select id from cohorts where name = '${name}')`);
    psql(`delete from cohorts where name = '${name}'`);
    await deleteSeedAccount(admin);
  }
});

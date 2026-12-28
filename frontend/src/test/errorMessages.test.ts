import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import places from './errorMessagePlaces.json';

/**
 * V118 (FR-118-13): the message of an error reaches a page through `failureText` or `toFailure` (utils/formErrors.ts).
 * The places that showed `error.message` themselves before V118 stand in errorMessagePlaces.json. That list only gets
 * shorter: use the shared function in new code, and lower or remove the number of a file when one of its places goes.
 */
const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!../api/**', '!../test/**', '!../utils/formErrors.ts'], {
  query: '?raw', import: 'default', eager: true,
});

const DIRECT = /instanceof Error\b[^;]{0,120}?\.message/g;

export function directPlaces(source: string) {
  return source.match(DIRECT)?.length ?? 0;
}

describe('The message of an error on a page (V118 FR-118-13)', () => {
  it('finds a line that shows it directly', () => {
    expect(directPlaces("setError(problem instanceof Error ? problem.message : t('No.'));")).toBe(1);
    expect(directPlaces("setError(failureText(problem, t('No.')));")).toBe(0);
  });

  it('is shown directly in no other place than the ones in the list, which only gets shorter', () => {
    const now = Object.fromEntries(Object.entries(sources)
      .map(([file, source]) => [file.replace('../', ''), directPlaces(source)] as const).filter(([, count]) => count > 0));
    expect(now).toEqual(places);
  });
});

describe('The addresses in reminders (V118 FR-118-26)', () => {
  it('are all pages of the app', async () => {
    const { matchPath } = await import('react-router');
    const app = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
    const routes = [...app.matchAll(/path="(\/[^"]*)"/g)].map((match) => match[1]);
    const site = readFileSync(resolve(__dirname, '../../../backend/src/main/java/com/visionmapping/service/reminder/ReminderSite.java'), 'utf8');
    const addresses = [...site.matchAll(/"(\/[a-z][^"]*)"/g)].map((match) => match[1]).filter((address) => !address.startsWith('/public/') && address !== '/unsubscribe')
      .map((address) => address.replace(/[?#].*$/, '').replace(/\/$/, '/7'));
    expect(addresses.length).toBeGreaterThan(8);
    expect(addresses.filter((address) => !routes.some((route) => matchPath(route, address)))).toEqual([]);
    // Sent before V118.
    expect(routes).toContain('/reports');
  });
});

// @vitest-environment node
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cutKhmer, EARLY } from '../../khmerParts';
import { km } from './km';

const SRC = path.resolve(__dirname, '..');

/** The build cuts km.ts in parts (khmerParts.ts): none may be lost, and a page that does not wait has all its texts. */
describe('khmerParts', () => {
  it('every text is in the first part or in the rest, unchanged', async () => {
    const parts = await cutKhmer(SRC, km);
    expect({ ...parts['km-pages'], ...parts['km-rest'] }).toEqual(km);
    expect(km).toMatchObject(parts['km-start']);
    expect(parts['km-start']).toHaveProperty(['Sign in']);
    expect(parts['km-pages']).toHaveProperty(['Create task']);
    // A message of the server is in no file of the app.
    expect(parts['km-pages']).toHaveProperty(['{count} goal(s) still without steps.']);
    expect(Object.keys(parts['km-start']).length).toBeLessThan(1000);
    expect(Object.keys(parts['km-rest']).length).toBeGreaterThan(3000);
  }, 30_000);

  it('the pages that do not wait for the rest are the ones whose texts are in the first part', () => {
    const app = readFileSync(path.join(SRC, 'App.tsx'), 'utf8');
    const early = [...app.matchAll(/default: m\.(\w+) \}\)\), \{ early: true \}/g)].map(([, name]) => name).sort();
    const named = EARLY.map((file) => path.basename(file, '.tsx')).filter((name) => name !== 'SerenityBackdrop').sort();
    expect(early).toEqual(named);
  });
});

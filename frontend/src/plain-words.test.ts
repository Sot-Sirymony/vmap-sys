import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { km } from './i18n/km';

/**
 * V48 (FR-48-16, AC-48-15): user text carries no requirement codes. A code
 * such as FR-50, BR-43 or D-38-2 belongs in comments and docs, never in a
 * label, hint or dialog, in English or in Khmer.
 */
const CODE = /\b(FR|BR|NFR|AC|D)-\d/;
// tr('...'), tr("...") and tr(`...`) with their first argument.
const TR_CALL = /\btr\(\s*(['"`])((?:\\.|(?!\1).)*)\1/gs;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe('plain words (V48, FR-48-16)', () => {
  it('finds a code in user text, so the check below can fail', () => {
    expect([...`tr('See FR-50 first')`.matchAll(TR_CALL)].map((match) => match[2]).some((text) => CODE.test(text))).toBe(true);
    expect(CODE.test('Follow up on Fri 13 Dec')).toBe(false);
  });

  it('shows no requirement code in any translated text', () => {
    const found = sourceFiles(join(__dirname))
      .flatMap((path) => [...readFileSync(path, 'utf8').matchAll(TR_CALL)].map((match) => ({ path, text: match[2] })))
      .filter(({ text }) => CODE.test(text))
      .map(({ path, text }) => `${path}: ${text}`);
    expect(found).toEqual([]);
  });

  it('shows no requirement code in the Khmer text', () => {
    const found = Object.entries(km).filter(([english, khmer]) => CODE.test(english) || CODE.test(khmer)).map(([english]) => english);
    expect(found).toEqual([]);
  });
});

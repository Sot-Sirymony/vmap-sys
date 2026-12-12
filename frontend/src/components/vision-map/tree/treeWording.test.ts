import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { km } from '../../../i18n/km';

/**
 * BRD 47 (FR-47-17, KPI-06): no English the Khmer user would see is left in
 * the Tree. Every label goes through tr(), and every tr() text has a Khmer
 * draft. Codes and the person's own text are data, not labels.
 */
const TREE_DIR = resolve(__dirname);
const FILES = [
  resolve(__dirname, '../VisionMapTree.tsx'),
  resolve(__dirname, '../DreamEditDialog.tsx'),
  resolve(__dirname, '../../record-detail/planFields.tsx'),
  ...readdirSync(TREE_DIR).filter((name) => /\.tsx?$/.test(name) && !name.includes('.test.')).map((name) => resolve(TREE_DIR, name)),
];

const source = (file: string) => readFileSync(file, 'utf-8');

describe('Tree wording (FR-47-17)', () => {
  it('has no literal English text between JSX tags', () => {
    for (const file of FILES.filter((name) => name.endsWith('.tsx'))) {
      const literals = [...source(file).matchAll(/(?<!=)>\s*([A-Za-z][A-Za-z ,.'’!?-]*[A-Za-z.!?])\s*</g)].map((match) => match[1]);
      expect(literals, file).toEqual([]);
    }
  });

  it('has no literal English in labels, placeholders or titles', () => {
    for (const file of FILES.filter((name) => name.endsWith('.tsx'))) {
      const literals = [...source(file).matchAll(/(?:aria-label|placeholder|title|label)="([^"]*[A-Za-z][^"]*)"/g)].map((match) => match[1])
        // An example address is not a word to translate.
        .filter((value) => !value.startsWith('http'));
      expect(literals, file).toEqual([]);
    }
  });

  it('has a Khmer draft for every text it passes to tr()', () => {
    const missing: string[] = [];
    for (const file of FILES) {
      for (const match of source(file).matchAll(/tr\(\s*'((?:[^'\\]|\\.)*)'/g)) {
        const text = match[1].replace(/\\'/g, "'");
        if (!(text in km)) missing.push(text);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has a Khmer draft for the labels kept in tables and passed to tr() later', () => {
    const tables = [
      ...source(resolve(TREE_DIR, 'TreeToolbar.tsx')).matchAll(/(?:: |\[')'([^']+)'(?:,|\])/g),
      ...source(resolve(TREE_DIR, 'TreeAddRows.tsx')).matchAll(/(?:link|title|owner|date|submit|many|failed): '([^']+)'/g),
      ...source(resolve(TREE_DIR, 'TreeAddRows.tsx')).matchAll(/(?:step|goal|dream): '(No date chosen[^']+)'/g),
    ].map((match) => match[1]).filter((text) => /[a-z]{2}/.test(text));
    expect(tables.length).toBeGreaterThan(20);
    expect(tables.filter((text) => !(text in km))).toEqual([]);
  });
});

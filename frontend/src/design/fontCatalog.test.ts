import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONT_CATALOG, FONT_CATEGORIES } from './fontCatalog';
import { fontLoaders } from '../fontLoaders';

/**
 * BRD 43 (D-43-1) — the catalogue is the one list; everything else must agree
 * with it: the backend enum, package.json and the generated loaders.
 */
describe('font catalogue (BRD 43)', () => {
  it('holds exactly 100 fonts in five categories (D-43-3)', () => {
    expect(FONT_CATALOG).toHaveLength(100);
    const count = (category: string) => FONT_CATALOG.filter((font) => font.category === category).length;
    expect(FONT_CATEGORIES.map(count)).toEqual([45, 20, 15, 10, 10]);
  });

  it('has unique ids, stored names, labels and packages', () => {
    for (const key of ['id', 'stored', 'label', 'pkg'] as const) {
      expect(new Set(FONT_CATALOG.map((font) => font[key])).size, key).toBe(100);
    }
  });

  it('fits every stored name in the existing VARCHAR(20) column (D-43-6)', () => {
    for (const font of FONT_CATALOG) {
      expect(font.stored.length, font.stored).toBeLessThanOrEqual(20);
      expect(font.stored).toMatch(/^[A-Z0-9_]+$/);
    }
  });

  it('keeps the seven original fonts and their stored names', () => {
    const stored = FONT_CATALOG.map((font) => font.stored);
    for (const name of ['PUBLIC_SANS', 'INTER', 'DM_SANS', 'NUNITO_SANS', 'MONTSERRAT', 'LEXEND', 'PLUS_JAKARTA_SANS']) {
      expect(stored).toContain(name);
    }
  });

  it('matches the backend FontFamily enum exactly (FC-FR-06)', () => {
    const java = readFileSync(resolve(process.cwd(), '../backend/src/main/java/com/visionmapping/entity/enums/FontFamily.java'), 'utf8');
    const body = java.slice(java.indexOf('public enum FontFamily {') + 'public enum FontFamily {'.length, java.lastIndexOf('}'));
    const names = body.split(/[,\s]+/).filter((word) => /^[A-Z0-9_]+$/.test(word));
    expect(names).toEqual(['SYSTEM', ...FONT_CATALOG.map((font) => font.stored)]);
  });

  it('lists every font package in package.json, self-hosted (FC-NFR-01)', () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
    for (const font of FONT_CATALOG) {
      expect(pkg.dependencies[font.pkg], font.pkg).toBeDefined();
      expect(font.pkg.startsWith(font.variable ? '@fontsource-variable/' : '@fontsource/')).toBe(true);
    }
  });

  it('has one lazy loader per font and no other', () => {
    expect(Object.keys(fontLoaders).sort()).toEqual(FONT_CATALOG.map((font) => font.id).sort());
  });

  it('resolves every loader, so each package path exists (CSS is stubbed in tests)', async () => {
    const results = await Promise.allSettled(Object.values(fontLoaders).map((load) => load()));
    const failed = results.flatMap((result, index) => (result.status === 'rejected' ? [Object.keys(fontLoaders)[index]] : []));
    expect(failed).toEqual([]);
  }, 60000);

  it('loads only the Latin files of fixed-weight fonts (D-43-2)', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/fontLoaders.ts'), 'utf8');
    for (const match of source.matchAll(/import\('(@fontsource\/[^']+)'\)/g)) {
      expect(match[1]).toMatch(/\/latin-\d00\.css$/);
    }
  });
});

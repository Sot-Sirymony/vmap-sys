import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fontFamilies, fontStack, headingFontStack, isHeadingOnlyFont, SYSTEM_STACK } from './theme';

const imported: string[] = [];
let failing: string | null = null;

// Stand in for the generated loaders: importing the real @fontsource packages
// in jsdom would try to parse CSS and fetch woff2 files. What matters here is
// *which* loaders fire and how many times, not what the CSS contains.
vi.mock('./fontLoaders', async () => {
  const { FONT_CATALOG } = await import('./design/fontCatalog');
  return {
    fontLoaders: Object.fromEntries(FONT_CATALOG.map((font) => [font.id, () => {
      if (failing === font.id) {
        return Promise.reject(new Error('network down'));
      }
      imported.push(font.id);
      return Promise.resolve();
    }])),
  };
});

const { loadFont } = await import('./fonts');

describe('font loading (FR-42.2, BRD 43 D-43-2)', () => {
  beforeEach(() => {
    imported.length = 0;
    failing = null;
  });

  /**
   * The point of the whole self-hosted, lazy arrangement: a user on the default
   * downloads no font at all. If this ever regresses, everyone starts paying for
   * typefaces most of them never pick.
   */
  it('fetches nothing for the system default', async () => {
    await loadFont('system');
    expect(imported).toHaveLength(0);
  });

  it('fetches a font only once, however many times it is selected', async () => {
    await loadFont('inter');
    await loadFont('inter');
    await loadFont('inter');
    expect(imported.filter((id) => id === 'inter')).toHaveLength(1);
  });

  it('fetches only the font that was chosen', async () => {
    await loadFont('lora');
    expect(imported).toEqual(['lora']);
  });

  /** A font that fails to arrive must not surface as an error; the stack falls back to the system face. */
  it('resolves rather than rejecting when a font fails to load', async () => {
    failing = 'pacifico';
    await expect(loadFont('pacifico')).resolves.toBeUndefined();
  });
});

describe('font stacks (FR-42, BRD 43)', () => {
  it('offers the system default first, then the seven original faces', () => {
    expect(fontFamilies.slice(0, 8).map((font) => font.id)).toEqual([
      'system', 'inter', 'publicSans', 'dmSans', 'nunitoSans', 'montserrat', 'lexend', 'plusJakartaSans',
    ]);
    expect(fontFamilies).toHaveLength(101);
  });

  /** Every stack ends in the system chain, so a failed web font degrades to the app's normal face. */
  it.each(fontFamilies.map((font) => font.id))('%s falls back to the system stack', (id) => {
    expect(fontStack(id)).toContain('-apple-system');
    expect(headingFontStack(id)).toContain('"Noto Sans Khmer Variable"');
  });

  it('names the variable face first for the original web fonts', () => {
    expect(fontStack('inter')).toMatch(/^"Inter Variable"/);
    expect(fontStack('plusJakartaSans')).toMatch(/^"Plus Jakarta Sans Variable"/);
    expect(fontStack('lora')).toMatch(/^"Lora Variable"/);
  });

  it('keeps body text in the system stack for Display and Handwriting fonts (D-43-4)', () => {
    expect(isHeadingOnlyFont('pacifico')).toBe(true);
    expect(isHeadingOnlyFont('bebasNeue')).toBe(true);
    expect(isHeadingOnlyFont('lora')).toBe(false);
    expect(fontStack('pacifico')).toBe(SYSTEM_STACK);
    expect(headingFontStack('pacifico')).toMatch(/^"Pacifico"/);
    expect(headingFontStack('lora')).toBe(fontStack('lora'));
  });

  it('falls back to the system stack for an unknown id', () => {
    expect(fontStack('comicSans' as never)).toBe(fontStack('system'));
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INTERFACE_STYLES, neutrals, orbitNeutrals, premiumNeutrals, serenityNeutrals, tagTokens, trackerNeutrals, type Mode, type TagTone } from './tokens';

/** V143 (NFR-143-02): the colours of the filter buttons above a list are the same in both places, and easy to read. */
const css = readFileSync(resolve(process.cwd(), 'src/components/common/SummaryStrip.css'), 'utf8');
const SELECTORS = {
  light: ':root', dark: ':root[data-theme="dark"]',
  lightHighContrast: ':root[data-contrast="high"]', darkHighContrast: ':root[data-theme="dark"][data-contrast="high"]',
} as const;
const TONES: TagTone[] = ['blue', 'amber', 'green', 'red', 'rose'];

function values(selector: string) {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--tag-([a-z-]+):\s*(#[0-9A-F]{6});/g)].map((match) => [match[1], match[2]]));
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((part) => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe('the colours of the filter buttons above a list (V143)', () => {
  it.each(Object.keys(SELECTORS) as (keyof typeof SELECTORS)[])('%s: are the same in the tokens and the stylesheet', (mode) => {
    const { ink, ...tones } = tagTokens[mode];
    const expected = Object.fromEntries(Object.entries(tones).flatMap(([tone, { fg, tint, edge }]) => [[`${tone}-fg`, fg], [`${tone}-tint`, tint], [`${tone}-edge`, edge]]));
    expect(values(SELECTORS[mode])).toEqual({ ink, ...expected });
  });

  it.each((Object.keys(SELECTORS) as (keyof typeof SELECTORS)[]).flatMap((mode) => TONES.map((tone) => [mode, tone] as const)))('%s %s: words, icons and numbers are easy to read', (mode, tone) => {
    const { fg, tint } = tagTokens[mode][tone];
    expect(contrast(fg, tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tagTokens[mode].ink, fg)).toBeGreaterThanOrEqual(4.5);
    const plain: Mode = mode.startsWith('light') ? 'light' : 'dark';
    expect(INTERFACE_STYLES).toHaveLength(7);
    for (const neutral of [neutrals, trackerNeutrals, orbitNeutrals, premiumNeutrals, serenityNeutrals]) {
      // The icon on the button, and the ring on the page.
      expect(contrast(fg, neutral[plain].surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(fg, neutral[plain].canvas)).toBeGreaterThanOrEqual(3);
    }
  });
});

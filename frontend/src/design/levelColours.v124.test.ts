import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** V124 (NFR-124-02): the colours of the Timeline's bars, in light, dark and High contrast. */
const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
const NAMES = ['dream', 'goal', 'step', 'task', 'done', 'waiting', 'blocked'];

/** Every --level-* and --card value that these selectors set, later ones last. */
function read(...selectors: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const selector of selectors) {
    for (const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const heads = block[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map((head) => head.trim());
      if (!heads.includes(selector)) continue;
      for (const [, name, value] of block[2].matchAll(/--(level-[a-z-]+|card):\s*(#[0-9a-fA-F]{6})/g)) values[name] = value;
    }
  }
  return values;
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

const DARK = [':root', '[data-theme="dark"]', ':root[data-theme="dark"]'];
const MODES = {
  light: read(':root'),
  dark: read(...DARK),
  'High contrast light': read(':root', ':root[data-contrast="high"]'),
  'High contrast dark': read(...DARK, ':root[data-contrast="high"]', ':root[data-theme="dark"][data-contrast="high"]'),
};

describe('the colours of the levels (BRD 124, NFR-124-02)', () => {
  it.each(Object.entries(MODES))('%s: text reads on both parts of a bar, and its edge stands out from the row', (_, colours) => {
    const weak: string[] = [];
    for (const name of NAMES) {
      const [bg, part, edge, text] = ['bg', 'part', 'edge', 'text'].map((role) => colours[`level-${name}-${role}`]);
      if (contrast(text, bg) < 4.5) weak.push(`${name} text on its ground ${contrast(text, bg).toFixed(2)}`);
      if (contrast(text, part) < 4.5) weak.push(`${name} text on its progress ${contrast(text, part).toFixed(2)}`);
      // The rows of dreams and goals have a light tint, so there is something to spare.
      if (contrast(edge, colours.card) < 3.5) weak.push(`${name} edge on the row ${contrast(edge, colours.card).toFixed(2)}`);
    }
    expect(weak).toEqual([]);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { recordLook, recordWindowTokens } from './tokens';

const css = readFileSync(resolve(process.cwd(), 'src/components/record-detail/record-window.css'), 'utf8');
const root = Object.fromEntries([...(/:root \{([^}]*)\}/.exec(css)?.[1] ?? '').matchAll(/--record-([a-z-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]]));

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((part) => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("the record window's design values (BRD 135)", () => {
  it('are the same in the tokens and the stylesheet', () => {
    const { width, side, inset, radius, cardRadius } = recordWindowTokens;
    expect(root).toEqual({ width, side, inset, radius, 'card-radius': cardRadius });
  });

  it.each(Object.entries(recordLook))('%s: text and buttons are easy to read', (_mode, look) => {
    expect(contrast(look.text, look.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(look.text, look.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(look.primaryContrast, look.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(look.primary, look.surface)).toBeGreaterThanOrEqual(4.5);
  });
});

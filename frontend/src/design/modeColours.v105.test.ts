import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { semanticTintValues } from '../theme';

/**
 * BRD 105 WP1. FR-105-01: each tile tint has a value for each mode, and both
 * meet the contrast rule. FR-105-06: no colour made for one mode is used as
 * text in both.
 */
const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const SOURCES = ['src/components', 'src/pages', 'src/layouts']
  .flatMap((dir) => files(resolve(process.cwd(), dir)))
  .map((path) => ({ path: relative(process.cwd(), path), text: readFileSync(path, 'utf8') }));

/** A text colour that does not change with the mode: a hex value, the palette, the grey ramp or a mode's own value. */
const FIXED_TEXT = /(?<![-\w])color:\s*(?:'#[0-9a-fA-F]{3,8}'|palette\.\w+|grey\[\d+\]|semanticTintValues\b)/g;

/** Text that sits on a background which is just as fixed, so the mode does not matter. */
const ON_A_FIXED_BACKGROUND = [
  // Google's own button colours, on Google's white button.
  'src/components/common/GoogleSignInButton.tsx',
];

function fixedTextOffenders(sources: { path: string; text: string }[]): string[] {
  return sources
    .filter((file) => !ON_A_FIXED_BACKGROUND.includes(file.path))
    .flatMap((file) => [...file.text.matchAll(FIXED_TEXT)].map((match) => `${file.path}: ${match[0]}`));
}

/** `color: #…` in a rule of global.css that is not about one mode. */
function fixedCssText(source: string): string[] {
  const found: string[] = [];
  const bare = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].trim();
    const body = match[2];
    if (/data-theme|data-contrast/.test(selector)) continue;
    // A rule that paints its own background with a fixed colour keeps its contrast in both modes.
    if (/background(?:-color)?:\s*#/.test(body)) continue;
    for (const colour of body.matchAll(/(?<![-\w])color:\s*#[0-9a-fA-F]{3,8}/g)) found.push(`${selector}: ${colour[0]}`);
  }
  return found;
}

describe('colours of each mode (V105)', () => {
  for (const mode of ['light', 'dark'] as const) {
    it.each(Object.entries(semanticTintValues[mode]))(`%s tint meets 4.5:1 in ${mode} mode`, (tone, tint) => {
      expect(getContrastRatio(tint.fg, tint.bg)).toBeGreaterThanOrEqual(4.5);
      const block = mode === 'light' ? /\n:root \{\n {2}--tint-neutral-bg[\s\S]*?\}/ : /:root\[data-theme="dark"\] \{\n {2}--tint-neutral-bg[\s\S]*?\}/;
      const declared = css.match(block)?.[0] ?? '';
      expect(declared).toContain(`--tint-${tone}-bg: ${tint.bg};`);
      expect(declared).toContain(`--tint-${tone}-fg: ${tint.fg};`);
    });
  }

  it('uses no one-mode colour as text in components', () => {
    const found = fixedTextOffenders(SOURCES);
    expect(found, found.join('\n')).toEqual([]);
  });

  it('uses no one-mode colour as text in global.css', () => {
    const found = fixedCssText(css);
    expect(found, found.join('\n')).toEqual([]);
  });

  it('fails when one is added (FR-105-06)', () => {
    expect(fixedTextOffenders([{ path: 'planted.tsx', text: "sx={{ color: '#8a8886' }}" }])).toHaveLength(1);
    expect(fixedCssText('.row-archived td { color: #8a8886; }')).toHaveLength(1);
  });
});

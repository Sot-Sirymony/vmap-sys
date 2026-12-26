import { styleCssVariables, trackerNeutralCssVariables, trackerNeutralSelector } from './style-css';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INTERFACE_STYLES, LOZENGE_COLORS, lozengeForFamily, STATUS_FAMILIES, styleTokens, TRACKER_MONO_STACK, TRACKER_SANS_STACK, trackerLozenges, trackerNeutrals, type Mode } from './tokens';
import { createAppTheme, effectiveFontStack, effectiveFontToLoad, fontStack } from '../theme';

/**
 * BRD 41 — the Tracker interface style. Enforces, rather than documents:
 *   - Tracker's shape (§3.1) and the BRD 41 state tokens on every style (D-41-8)
 *   - the Tracker neutral block in global.css equals tokens.ts (§3.2, D-41-3)
 *   - every neutral text pair and every lozenge pair reaches 4.5:1 (TR-NFR-01)
 *   - the font rules TF-02 to TF-04
 */

const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
const MODES: Mode[] = ['light', 'dark'];

function blockVars(selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} block missing from global.css`).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  const found = new Map<string, string>();
  for (const match of css.slice(open + 1, close).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    found.set(match[1], match[2].trim());
  }
  return found;
}

function luminance(hex: string): number {
  const int = Number.parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(int >> 16) & 255, (int >> 8) & 255, int & 255].map((value) => {
    const scaled = value / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('Tracker style tokens (BRD 41 §3)', () => {
  it('gives Tracker the shape in §3.1', () => {
    expect(styleTokens.tracker.light).toMatchObject({
      radiusControl: 4,
      radiusCard: 8,
      radiusChip: 3,
      radiusDialog: 12,
      radiusMenu: 6,
      navShape: 'rect',
      navBarWidth: 2,
      header: 'breadcrumbs',
      heatRadius: 2,
      statusShape: 'lozenge',
      blur: 'none',
      floatingAlpha: 1,
    });
  });

  it('keeps Classic’s 3px navigation bar and gives pill styles none', () => {
    expect(styleTokens.classic.light.navBarWidth).toBe(3);
    expect(styleTokens.modern.light.navBarWidth).toBe(0);
    expect(styleTokens.glass.light.navBarWidth).toBe(0);
  });

  it('gives every style the selection and focus tokens (D-41-8)', () => {
    for (const style of INTERFACE_STYLES) {
      for (const mode of MODES) {
        const vars = styleCssVariables(style, mode);
        expect(vars['--style-selected-bg'], `${style} ${mode}`).toBe('var(--accent)');
        expect(vars['--style-focus-ring-offset']).toMatch(/^[12]px$/);
        expect(vars['--style-hover-bg']).toBeTruthy();
      }
    }
  });

  it('draws status as a lozenge only in Tracker, and declares lozenge colours only there', () => {
    for (const style of INTERFACE_STYLES) {
      const vars = styleCssVariables(style, 'light');
      const hasLozenges = Object.keys(vars).some((name) => name.startsWith('--lz-'));
      expect(hasLozenges, style).toBe(style === 'tracker');
      expect(styleTokens[style].light.statusShape).toBe(style === 'tracker' ? 'lozenge' : 'chip');
    }
  });

  it('keeps sunken board columns free of shadow in Tracker only (§3.3)', () => {
    expect(styleCssVariables('tracker', 'light')['--style-column-shadow']).toBe('0 0 0 0 transparent');
    expect(styleCssVariables('modern', 'light')['--style-column-shadow']).toBe('var(--style-shadow-hover)');
  });
});

describe('Tracker neutral block (§3.2)', () => {
  it('carries the neutral block in global.css exactly as tokens.ts defines it', () => {
    for (const mode of MODES) {
      expect(Object.fromEntries(blockVars(trackerNeutralSelector(mode))), mode).toEqual(trackerNeutralCssVariables(mode));
    }
  });

  it('only applies with the Neutral tone and without High contrast', () => {
    for (const mode of MODES) {
      expect(trackerNeutralSelector(mode)).toContain(':not([data-tone])');
      expect(trackerNeutralSelector(mode)).toContain(':not([data-contrast])');
    }
  });

  for (const mode of MODES) {
    const n = trackerNeutrals[mode];
    const surfaces = [n.canvas, n.surface, n.surfaceSunken, n.overlay];

    it(`keeps primary, secondary and tertiary text at 4.5:1 on every ${mode} surface`, () => {
      for (const surface of surfaces) {
        expect(contrast(n.textPrimary, surface), `primary on ${surface}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(n.textSecondary, surface), `secondary on ${surface}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(n.textTertiary, surface), `tertiary on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`keeps input outlines at 3:1 on every ${mode} surface (WCAG 1.4.11)`, () => {
      for (const surface of surfaces) {
        expect(contrast(n.borderStrong, surface), `border-strong on ${surface}`).toBeGreaterThanOrEqual(3);
      }
    });

    it(`keeps body text readable on the ${mode} hover fill`, () => {
      expect(contrast(n.textPrimary, n.hovered)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(n.textSecondary, n.hovered)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('Tracker lozenges (§3.9, §4.1)', () => {
  it('maps every status family to a lozenge colour', () => {
    for (const family of STATUS_FAMILIES) {
      expect(LOZENGE_COLORS).toContain(lozengeForFamily[family]);
    }
    expect(lozengeForFamily.blocked).toBe('yellow'); // V78 D-78-3: blocked is a warning
    expect(lozengeForFamily.held).toBe('grey');
    expect(lozengeForFamily.declined).toBe('red');
    expect(lozengeForFamily.done).toBe('green');
    expect(lozengeForFamily.moving).toBe('blue');
  });

  for (const mode of MODES) {
    it(`keeps subtle and bold ${mode} lozenge text at 4.5:1`, () => {
      for (const color of LOZENGE_COLORS) {
        const tone = trackerLozenges[mode][color];
        expect(contrast(tone.fg, tone.bg), `${color} subtle`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tone.boldFg, tone.boldBg), `${color} bold`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('declares the lozenge colours in the Tracker style blocks', () => {
    for (const mode of MODES) {
      const vars = styleCssVariables('tracker', mode);
      expect(vars['--lz-red-fg']).toBe(trackerLozenges[mode].red.fg);
      expect(vars['--lz-green-bold-bg']).toBe(trackerLozenges[mode].green.boldBg);
    }
  });
});

describe('Tracker fonts (§3.10)', () => {
  it('starts the UI stack with the self-hosted Inter and keeps Khmer covered (TF-03, TF-05)', () => {
    expect(TRACKER_SANS_STACK.startsWith('"Inter Variable"')).toBe(true);
    expect(TRACKER_SANS_STACK).toContain('"Noto Sans Khmer Variable"');
    expect(TRACKER_MONO_STACK.endsWith('monospace')).toBe(true);
  });

  it('lets a picked font win, and uses Tracker’s stack only with System default (TF-04)', () => {
    expect(effectiveFontStack('system', 'tracker')).toBe(TRACKER_SANS_STACK);
    expect(effectiveFontStack('lexend', 'tracker')).toBe(fontStack('lexend'));
    expect(effectiveFontStack('system', 'modern')).toBe(fontStack('system'));
    expect(effectiveFontToLoad('system', 'tracker')).toBe('inter');
    expect(effectiveFontToLoad('system', 'classic')).toBe('system');
    expect(effectiveFontToLoad('dmSans', 'tracker')).toBe('dmSans');
  });

  it('sets the MUI body to 14px / 20px in Tracker', () => {
    const theme = createAppTheme({ mode: 'light', style: 'tracker' });
    expect(theme.typography.body1).toMatchObject({ fontSize: '0.875rem', lineHeight: 1.4286 });
    expect(theme.typography.fontFamily).toBe(TRACKER_SANS_STACK);
  });

  it('names no third-party brand face anywhere in src (TF-02, TR-NFR-07)', () => {
    const banned = /Atlassian (Sans|Mono)/;
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) {
          walk(path);
        } else if (/\.(tsx?|css|html)$/.test(entry) && !entry.endsWith('tracker-tokens.test.ts') && banned.test(readFileSync(path, 'utf8'))) {
          offenders.push(path);
        }
      }
    };
    walk(resolve(process.cwd(), 'src'));
    expect(offenders).toEqual([]);
  });
});

describe('Tracker MUI palette (§3.2)', () => {
  it('paints the palette from Tracker neutrals with the Neutral tone', () => {
    const theme = createAppTheme({ mode: 'light', style: 'tracker' });
    expect(theme.palette.background.default).toBe(trackerNeutrals.light.canvas);
    expect(theme.palette.text.primary).toBe(trackerNeutrals.light.textPrimary);
    expect(theme.palette.divider).toBe(trackerNeutrals.light.border);
  });

  it('leaves a chosen tone and High contrast in charge', () => {
    const toned = createAppTheme({ mode: 'light', style: 'tracker', tone: 'warm' });
    const modernToned = createAppTheme({ mode: 'light', style: 'modern', tone: 'warm' });
    expect(toned.palette.background).toEqual(modernToned.palette.background);
    const high = createAppTheme({ mode: 'light', style: 'tracker', highContrast: true });
    expect(high.palette.text.primary).toBe(createAppTheme({ mode: 'light', style: 'modern', highContrast: true }).palette.text.primary);
  });

  it('gives every style the same button corners, and Tracker its subtle neutral fill (V123)', () => {
    const root = (style: 'tracker' | 'modern') => {
      const entry = (createAppTheme({ mode: 'light', style }).components as Record<string, { styleOverrides?: Record<string, unknown> }>).MuiButton;
      return (entry.styleOverrides!.root as (props: { ownerState: object }) => Record<string, unknown>)({ ownerState: { variant: 'outlined', color: 'secondary' } });
    };
    expect(root('tracker')).toMatchObject({ borderRadius: 'var(--radius-button)', backgroundColor: 'var(--style-hover-bg)' });
    expect(root('modern')).toMatchObject({ borderRadius: 'var(--radius-button)' });
  });
});

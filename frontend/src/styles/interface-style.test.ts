import { orbitNeutralCssVariables, orbitNeutralSelector, styleCssVariables, premiumBackdropStops, premiumButtonStops, premiumNeutralCssVariables, premiumNeutralSelector, serenityChipCssVariables, serenityChipSelector, serenityDialDefaults, serenityNeutralCssVariables, serenityNeutralSelector } from '../design/style-css';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createAppTheme, interfaceStyleFromStored, interfaceStyles } from '../theme';
import { getContrastRatio } from '@mui/material/styles';
import { INTERFACE_STYLES, orbitBrand, orbitCurrentPage, orbitNeutrals, styleTokens, premiumBrand, premiumCurrentPage, premiumNeutrals, serenityNeutrals, serenityPalettes, serenityPriorityTones, serenityStatusTones } from '../design/tokens';

/**
 * FR-48 as reworked by BRD 26 — the interface style in the MUI theme.
 *
 * The token values themselves (and their sync with global.css) are checked in
 * design/style-tokens.test.ts. This file checks the theme side: MUI surfaces
 * read the --style-* variables rather than copies of the numbers, and a style
 * changes shape, never colour.
 */

type StyleOverrides = Record<string, Record<string, unknown>>;

function overrides(theme: ReturnType<typeof createAppTheme>, component: string): StyleOverrides {
  const entry = (theme.components as Record<string, { styleOverrides?: StyleOverrides }>)[component];
  expect(entry?.styleOverrides, `${component} overrides missing`).toBeDefined();
  return entry!.styleOverrides!;
}

describe('interface style (FR-48, BRD 26)', () => {
  it('exposes exactly the seven styles the backend enum stores, Modern first', () => {
    expect(interfaceStyles.map((style) => style.stored)).toEqual(['MODERN', 'CLASSIC', 'LIQUID_GLASS', 'TRACKER', 'ORBIT', 'LIQUID_GLASS_PREMIUM', 'SERENITY']);
    expect(interfaceStyles.map((style) => style.id)).toEqual([...INTERFACE_STYLES]);
  });

  it('maps the stored values to the renamed ids (Q-26-4) and unknown values to Modern', () => {
    expect(interfaceStyleFromStored('LIQUID_GLASS')).toBe('glass');
    expect(interfaceStyleFromStored('CLASSIC')).toBe('classic');
    expect(interfaceStyleFromStored('MODERN')).toBe('modern');
    expect(interfaceStyleFromStored('TRACKER')).toBe('tracker');
    expect(interfaceStyleFromStored('SOMETHING_ELSE')).toBe('modern');
  });

  it('sets theme.shape.borderRadius to the style’s control radius', () => {
    for (const style of INTERFACE_STYLES) {
      expect(createAppTheme({ mode: 'light', style }).shape.borderRadius).toBe(styleTokens[style].light.radiusControl);
    }
  });

  it('defaults to Modern when no style is given', () => {
    expect(createAppTheme({ mode: 'light' }).shape.borderRadius).toBe(styleTokens.modern.light.radiusControl);
  });

  it('paints cards from the solid card tokens in every style (D-26-3)', () => {
    for (const style of INTERFACE_STYLES) {
      const root = overrides(createAppTheme({ mode: 'light', style }), 'MuiCard').root;
      expect(root).toMatchObject({
        backgroundColor: 'var(--style-card-bg)',
        border: 'var(--style-card-border)',
        borderRadius: 'var(--style-radius-card)',
        boxShadow: 'var(--style-shadow-rest)',
        backgroundImage: 'none',
      });
      expect(root).not.toHaveProperty('backdropFilter');
    }
  });

  it('paints dialogs and popovers from the floating tokens, so glass and its fallbacks reach them', () => {
    const theme = createAppTheme({ mode: 'dark', style: 'glass' });
    for (const [component, radius] of [['MuiDialog', 'var(--style-radius-dialog)'], ['MuiPopover', 'var(--style-radius-menu)']] as const) {
      const paper = overrides(theme, component).paper;
      expect(paper).toMatchObject({
        borderRadius: radius,
        backgroundColor: 'var(--style-floating-bg)',
        backdropFilter: 'var(--style-blur)',
        border: 'var(--style-floating-border)',
        boxShadow: 'var(--style-highlight), var(--style-shadow-overlay)',
      });
    }
  });

  it('uses a 30% scrim under glass dialogs and 40% otherwise (§4)', () => {
    const scrim = (style: 'modern' | 'glass') =>
      (overrides(createAppTheme({ mode: 'light', style }), 'MuiDialog').root as Record<string, { backgroundColor: string }>)['& .MuiBackdrop-root:not(.MuiBackdrop-invisible)'].backgroundColor;
    expect(scrim('glass')).toContain('0.30');
    expect(scrim('modern')).toContain('0.40');
  });

  it('paints tooltips as a floating layer with readable foreground text (§4)', () => {
    const tooltip = overrides(createAppTheme({ mode: 'light', style: 'glass' }), 'MuiTooltip').tooltip;
    expect(tooltip).toMatchObject({
      color: 'var(--text-primary)',
      backgroundColor: 'var(--style-floating-bg)',
      backdropFilter: 'var(--style-blur)',
      borderRadius: 'var(--style-radius-menu)',
    });
  });

  it('pads MUI card content with the style’s card padding (§3.4)', () => {
    const root = overrides(createAppTheme({ mode: 'light', style: 'classic' }), 'MuiCardContent').root;
    expect(root).toMatchObject({ padding: 'var(--style-card-pad)' });
  });

  it('takes input and chip radii from the tokens, and keeps buttons as pills', () => {
    const theme = createAppTheme({ mode: 'light', style: 'classic' });
    const buttonRoot = overrides(theme, 'MuiButton').root as unknown as (props: { ownerState: object }) => object;
    expect(buttonRoot({ ownerState: { variant: 'contained', color: 'primary' } })).toMatchObject({ borderRadius: 'var(--radius-button)' });
    expect(overrides(theme, 'MuiOutlinedInput').root).toMatchObject({ borderRadius: 'var(--style-radius-control)' });
    expect(overrides(theme, 'MuiChip').root).toMatchObject({ borderRadius: 'var(--style-radius-chip)' });
  });

  it('follows each style’s motion tokens (§3.5)', () => {
    for (const style of INTERFACE_STYLES) {
      const { duration, easing } = createAppTheme({ mode: 'light', style }).transitions;
      expect(duration.shortest).toBe(styleTokens[style].light.motionFast);
      expect(duration.standard).toBe(styleTokens[style].light.motionBase);
      expect(duration.complex).toBe(styleTokens[style].light.motionSlow);
      expect(easing.easeInOut).toBe(styleTokens[style].light.ease);
    }
  });

  /**
   * BR-14, extended: a style may not introduce a hue. Shadows (black or white
   * alpha, no hue) and the dark Modern hover border (a neutral grey) are the
   * only literal colours a style block may carry.
   */
  it('introduces no hue of its own', () => {
    const hueless = /rgba\((\d+), \1, \1, [\d.]+\)/g;
    for (const style of INTERFACE_STYLES) {
      for (const mode of ['light', 'dark'] as const) {
        for (const [name, value] of Object.entries(styleCssVariables(style, mode))) {
          const stripped = value.replace(hueless, '').replace(/transparent/g, '');
          // BRD 41 (D-41-6, D-41-13): Tracker's status lozenges carry their own
          // status colours by design; tokens.test.ts checks every pair at 4.5:1.
          if (name.startsWith('--lz-')) {
            continue;
          }
          if (name.startsWith('--style-shadow-') || name === '--style-hover-border' || name === '--style-floating-text-tertiary') {
            // Shadows are near-black alphas, and the other two are neutral
            // greys from the neutral ramp: none of them reads as a status.
            continue;
          }
          expect(stripped, `${style}/${mode} ${name}`).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
        }
      }
    }
  });

  /** The composition claim: the style reaches shape and leaves the palette alone. */
  it('changes no palette value when the style changes', () => {
    const base = { mode: 'light', accent: 'teal', density: 'comfortable', highContrast: false, tone: 'warm', font: 'system' } as const;
    const classic = createAppTheme({ ...base, style: 'classic' });
    const glass = createAppTheme({ ...base, style: 'glass' });

    expect(glass.palette.primary.main).toBe(classic.palette.primary.main);
    expect(glass.palette.background.default).toBe(classic.palette.background.default);
    expect(glass.palette.background.paper).toBe(classic.palette.background.paper);
    expect(glass.palette.text.primary).toBe(classic.palette.text.primary);
    expect(glass.palette.divider).toBe(classic.palette.divider);
    expect(glass.shape.borderRadius).not.toBe(classic.shape.borderRadius);
  });

  it('keeps the chosen shape under high contrast (only translucency falls back, in CSS)', () => {
    const theme = createAppTheme({ mode: 'light', highContrast: true, style: 'glass' });
    expect(theme.shape.borderRadius).toBe(styleTokens.glass.light.radiusControl);
  });
});

describe('Orbit neutrals (BRD 102.2, FR-102.2-07 to -09, NFR-102.2-01)', () => {
  it('carries the neutral blocks in global.css exactly as tokens.ts defines them', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    for (const mode of ['light', 'dark'] as const) {
      const start = css.indexOf(`${orbitNeutralSelector(mode)} {`);
      expect(start).toBeGreaterThanOrEqual(0);
      const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
      const found = [...body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((match) => [match[1], match[2].trim()]);
      expect(Object.fromEntries(found), mode).toEqual(orbitNeutralCssVariables(mode));
    }
  });

  it('keeps text at 4.5:1 and input outlines at 3:1 on every surface, light and dark', () => {
    for (const mode of ['light', 'dark'] as const) {
      const n = orbitNeutrals[mode];
      for (const surface of [n.canvas, n.surface, n.surfaceSunken]) {
        for (const text of [n.textPrimary, n.textSecondary, n.textTertiary]) {
          expect(getContrastRatio(text, surface), `${mode} ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(getContrastRatio(n.borderStrong, surface), `${mode} outline on ${surface}`).toBeGreaterThanOrEqual(3);
      }
      const current = orbitCurrentPage[mode];
      expect(getContrastRatio(current.fg, current.bg)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(current.icon, current.bg)).toBeGreaterThanOrEqual(3);
      expect(getContrastRatio(orbitBrand[mode].contrastText, orbitBrand[mode].main)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('Liquid Glass — Premium (BRD 102.3, FR-102.3-08, -09, NFR-102.3-01)', () => {
  const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const over = (top: string, alpha: number, below: string) =>
    `rgb(${rgb(top).map((v, i) => Math.round(v * alpha + rgb(below)[i] * (1 - alpha))).join(', ')})`;

  it('carries the neutral blocks in global.css exactly as tokens.ts defines them', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/premium.css'), 'utf8');
    for (const mode of ['light', 'dark'] as const) {
      const start = css.indexOf(`${premiumNeutralSelector(mode)} {`);
      expect(start).toBeGreaterThanOrEqual(0);
      const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
      const found = [...body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((match) => [match[1], match[2].trim()]);
      expect(Object.fromEntries(found), mode).toEqual(premiumNeutralCssVariables(mode));
    }
  });

  it('keeps text readable on the backdrop, on glass over any backdrop colour, and on solid', () => {
    for (const mode of ['light', 'dark'] as const) {
      const n = premiumNeutrals[mode];
      const glass = styleTokens.premium[mode];
      for (const stop of premiumBackdropStops[mode]) {
        const behind = [stop, over(n.surface, 0.72, stop), over(n.surface, glass.floatingAlpha, stop), n.surface, n.surfaceSunken];
        for (const surface of behind) {
          for (const text of [n.textPrimary, n.textSecondary, n.textTertiary, premiumBrand[mode].main]) {
            expect(getContrastRatio(text, surface), `${mode} ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
          }
          expect(getContrastRatio(n.borderStrong, surface), `${mode} outline on ${surface}`).toBeGreaterThanOrEqual(3);
        }
      }
      for (const stop of premiumButtonStops[mode]) {
        expect(getContrastRatio(premiumBrand[mode].contrastText, stop), `${mode} button ${stop}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(getContrastRatio(premiumCurrentPage[mode].fg, premiumCurrentPage[mode].bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('Serenity colours (BRD V146, FR-146-19, D-146-7, D-146-8)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/serenity.css'), 'utf8');
  const block = (selector: string) => {
    const start = css.indexOf(`${selector} {`);
    expect(start, selector).toBeGreaterThanOrEqual(0);
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
    return Object.fromEntries([...body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)].map((match) => [match[1], match[2].trim()]));
  };

  it('carries the surfaces, chips and slider defaults in serenity.css exactly as the tokens define them', () => {
    for (const mode of ['light', 'dark'] as const) {
      expect(block(serenityNeutralSelector(mode)), mode).toEqual(serenityNeutralCssVariables(mode));
    }
    expect(block(serenityChipSelector)).toEqual(serenityChipCssVariables());
    expect(block(':root')).toEqual(serenityDialDefaults);
  });

  it('keeps text and every accent at 4.5:1 and outlines at 3:1 on every solid surface', () => {
    for (const mode of ['light', 'dark'] as const) {
      const n = serenityNeutrals[mode];
      for (const surface of [n.canvas, n.surface, n.surfaceRaised, n.surfaceSunken]) {
        for (const text of [n.textPrimary, n.textSecondary, n.textTertiary]) {
          expect(getContrastRatio(text, surface), `${mode} ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(getContrastRatio(n.borderStrong, surface), `${mode} outline on ${surface}`).toBeGreaterThanOrEqual(3);
      }
      for (const [accent, palette] of Object.entries(serenityPalettes)) {
        const brand = palette.brand[mode];
        for (const surface of [n.canvas, n.surface, n.surfaceSunken, brand.tint]) {
          expect(getContrastRatio(brand.main, surface), `${accent} ${mode} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
        for (const fill of [brand.main, brand.hover, brand.pressed]) {
          expect(getContrastRatio(brand.contrastText, fill), `${accent} ${mode} label on ${fill}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(getContrastRatio(brand.tintForeground, brand.tint), `${accent} ${mode} tint`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps every status and priority chip at 4.5:1', () => {
    for (const [name, tone] of [...Object.entries(serenityStatusTones), ...Object.entries(serenityPriorityTones)]) {
      expect(getContrastRatio(tone.fg, tone.bg), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('uses the chosen accent in the MUI theme, with Lora for large titles only', () => {
    const pine = createAppTheme({ mode: 'light', style: 'serenity', serenityAccent: 'PINE', accent: 'purple', font: 'nunitoSans' });
    expect(pine.palette.primary.main).toBe('#206350');
    expect(createAppTheme({ mode: 'dark', style: 'serenity' }).palette.primary.main).toBe('#A8BEFF');
    expect(pine.typography.h1.fontFamily).toContain('Lora Variable');
    expect(pine.typography.h3.fontFamily).toMatch(/^"Inter Variable"/);
    // A font the person picked stays.
    expect(createAppTheme({ mode: 'light', style: 'serenity', font: 'merriweather' }).typography.h1.fontFamily).toContain('Merriweather');
  });
});

/* The styles' CSS variables as values, for the Appearance preview and the tests that hold global.css equal
 * to the tokens. Apart from tokens.ts, so the sign-in page does not download them. */

import { LOZENGE_COLORS, glassFallback, motion, ms, orbitCurrentPage, orbitNeutrals, ownNeutralCssVariables, premiumNeutrals, px, serenityNeutrals, serenityPriorityTones, serenityStatusTones, radius, styleTokens, trackerLozenges, trackerNeutrals, type InterfaceStyle, type Mode } from './tokens';

/** The primary button's glossy gradient (FR-102.3-09): the text passes 4.5:1 on both ends. */
export const premiumButtonStops: Record<Mode, readonly [string, string]> = {
  light: ['#2A66D9', '#174AC4'],
  dark: ['#A6C6FF', '#7DA9FA'],
};

/** Every colour of the page background (FR-102.3-08). The contrast test reads them. */
export const premiumBackdropStops: Record<Mode, readonly string[]> = {
  light: ['#D6EBFF', '#EAF4FF', '#E2DAFB', '#BFEAF6', '#D2CBFA', '#C3DCFF'],
  dark: ['#0B1226', '#14285A', '#221A4A', '#0E3445', '#2A1F57', '#12305C'],
};

function premiumBackdrop(mode: Mode): string {
  const [from, via, to, low, high, side] = premiumBackdropStops[mode];
  return [
    `radial-gradient(60% 55% at 8% 92%, ${low} 0%, transparent 70%)`,
    `radial-gradient(50% 50% at 96% 8%, ${high} 0%, transparent 70%)`,
    `radial-gradient(45% 40% at 40% 35%, ${side} 0%, transparent 70%)`,
    `linear-gradient(135deg, ${from} 0%, ${via} 45%, ${to} 100%)`,
  ].join(', ');
}

export function premiumNeutralSelector(mode: Mode): string {
  return mode === 'light'
    ? ':root[data-style="premium"]:not([data-contrast])'
    : ':root[data-theme="dark"][data-style="premium"]:not([data-contrast])';
}

export function premiumNeutralCssVariables(mode: Mode): Record<string, string> {
  const [from, to] = premiumButtonStops[mode];
  return {
    ...ownNeutralCssVariables(premiumNeutrals[mode]),
    '--premium-backdrop': premiumBackdrop(mode),
    '--premium-button': `linear-gradient(155deg, ${from}, ${to})`,
  };
}

/** BRD 102.3, BRD V146: the Solid look of Premium and Serenity also makes cards and the resting header opaque. */
export const premiumSolid: Record<string, string> = {
  ...glassFallback,
  '--style-card-bg': 'var(--surface)',
  '--style-card-border': '1px solid var(--border)',
  '--style-header-rest-bg': 'var(--surface-raised)',
};

/** BRD V146: Serenity's surfaces and, in Light, its chips. High contrast outranks them. */
export function serenityNeutralSelector(mode: Mode): string {
  return mode === 'light'
    ? ':root[data-style="serenity"]:not([data-contrast])'
    : ':root[data-theme="dark"][data-style="serenity"]:not([data-contrast])';
}

export function serenityNeutralCssVariables(mode: Mode): Record<string, string> {
  return ownNeutralCssVariables(serenityNeutrals[mode]);
}

/**
 * BRD V146 (FR-146-15): the opacity of each surface at the default sliders, and the
 * share of its own blur each one has. `utils/serenitySurfaces.ts` sets them anew
 * from the person's sliders; these stand until then, and in the small previews.
 */
export const serenityDialDefaults: Record<string, string> = {
  '--sr-sidebar': '60%',
  '--sr-nav': '55%',
  '--sr-card': '65%',
  '--sr-task': '78%',
  '--sr-panel': '65%',
  '--sr-input': '75%',
  '--sr-floating': '85%',
  '--sr-blur': '1',
};

export const serenityChipSelector = ':root[data-style="serenity"]:not([data-theme="dark"]):not([data-contrast])';

export function serenityChipCssVariables(): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const [prefix, tones] of [['st', serenityStatusTones], ['pr', serenityPriorityTones]] as const) {
    for (const [name, tone] of Object.entries(tones)) {
      variables[`--${prefix}-${name}-bg`] = tone.bg;
      variables[`--${prefix}-${name}-fg`] = tone.fg;
    }
  }
  return variables;
}

/** The selector of the Orbit neutral block: any tone, no High contrast. */
export function orbitNeutralSelector(mode: Mode): string {
  return mode === 'light'
    ? ':root[data-style="orbit"]:not([data-contrast])'
    : ':root[data-theme="dark"][data-style="orbit"]:not([data-contrast])';
}

/** The CSS variables the Orbit neutral block overrides, as name → value. */
export function orbitNeutralCssVariables(mode: Mode): Record<string, string> {
  return { ...ownNeutralCssVariables(orbitNeutrals[mode]), '--orbit-current-icon': orbitCurrentPage[mode].icon };
}

/** The selector of the Tracker neutral block: Neutral tone, no High contrast. */
export function trackerNeutralSelector(mode: Mode): string {
  return mode === 'light'
    ? ':root[data-style="tracker"]:not([data-tone]):not([data-contrast])'
    : ':root[data-theme="dark"][data-style="tracker"]:not([data-tone]):not([data-contrast])';
}

/** The CSS variables the Tracker neutral block overrides (§3.2), as name → value. */
export function trackerNeutralCssVariables(mode: Mode): Record<string, string> {
  const n = trackerNeutrals[mode];
  return {
    '--background': n.canvas,
    '--page': n.canvas,
    '--card': n.surface,
    '--popover': n.overlay,
    '--foreground': n.textPrimary,
    '--card-foreground': n.textPrimary,
    '--popover-foreground': n.textPrimary,
    '--secondary': n.hovered,
    '--secondary-foreground': n.textPrimary,
    '--muted': n.hovered,
    '--muted-foreground': n.textSecondary,
    '--border': n.border,
    '--input': n.border,
    '--sidebar': n.surfaceSunken,
    '--sidebar-foreground': n.textPrimary,
    '--sidebar-border': n.border,
    '--background-subtle': n.surfaceSunken,
    '--border-soft': n.divider,
    '--text-label': n.textSecondary,
    '--text-soft': n.textSecondary,
    '--text-faint': n.textSecondary,
    '--surface-raised': n.overlay,
    '--surface-sunken': n.surfaceSunken,
    '--divider': n.divider,
    '--border-strong': n.borderStrong,
    '--text-tertiary': n.textTertiary,
  };
}

/**
 * The `--style-*` variables one style × mode block in global.css must carry,
 * as name → value.
 */
export function styleCssVariables(style: InterfaceStyle, mode: Mode): Record<string, string> {
  const t = styleTokens[style][mode];
  const vars: Record<string, string> = {
    '--style-radius-control': px(t.radiusControl),
    // V97: a button whose text may take several lines. Half the height of one line looks the same as
    // a full pill on one line, and does not cut into the corners on more.
    '--style-radius-button-lines': t.buttonRadius === '9999px' ? '17px' : t.buttonRadius,
    '--style-radius-card': px(t.radiusCard),
    '--style-radius-chip': px(t.radiusChip),
    '--style-radius-dialog': px(t.radiusDialog),
    '--style-radius-menu': px(t.radiusMenu),
    '--style-radius-nav': t.navShape === 'pill' ? '999px' : `${t.navShape === 'soft' ? t.radiusControl : Math.min(t.radiusControl, 4)}px`,
    '--style-nav-bar': px(t.navBarWidth),
    '--style-shadow-rest': t.shadowRest,
    '--style-shadow-hover': t.shadowHover,
    '--style-shadow-overlay': t.shadowOverlay,
    '--style-hover-border': t.hoverBorder,
    '--style-card-bg': t.cardBg,
    '--style-card-border': t.cardBorder,
    '--style-floating-bg': t.floatingBg,
    '--style-floating-bg-canvas': t.floatingBgCanvas,
    '--style-blur': t.blur,
    '--style-floating-border': t.floatingBorder,
    '--style-highlight': t.highlight,
    '--style-inset-bg': t.insetBg,
    '--style-sidebar-bg': t.sidebarBg,
    '--style-header-rest-bg': t.headerRestBg,
    '--style-heat-radius': px(t.heatRadius),
    '--style-floating-text-tertiary': t.floatingTextTertiary,
    '--style-card-pad': t.cardPad,
    '--style-card-pad-phone': t.cardPadPhone,
    '--style-gap-lg': t.gap[0],
    '--style-gap-md': t.gap[1],
    '--style-gap-sm': t.gap[2],
    '--style-zone-gap': t.zoneGap,
    '--style-motion-fast': ms(t.motionFast),
    '--style-motion-base': ms(t.motionBase),
    '--style-motion-slow': ms(t.motionSlow),
    '--style-ease': t.ease,
    '--style-press-scale': String(t.pressScale),
    '--style-chart-grid-dash': t.chartGridDash,
    '--style-chart-bar-radius': px(t.chartBarRadius),
    '--style-chart-tooltip-bg': t.chartTooltipBg,
    '--style-chart-tooltip-blur': t.chartTooltipBlur,
    '--style-chart-tooltip-radius': px(t.chartTooltipRadius),
    '--style-selected-bg': t.selectedBg,
    '--style-selected-fg': t.selectedFg,
    '--style-hover-bg': t.hoverBg,
    '--style-pressed-bg': t.pressedBg,
    '--style-focus-ring-offset': px(t.focusRingOffset),
    '--style-column-shadow': t.columnShadow,
    '--style-code-font': t.codeFont,
    '--style-code-numeric': t.codeNumeric,
    '--style-font-smoothing': t.fontSmoothing,
    '--style-font-smoothing-moz': t.fontSmoothing === 'antialiased' ? 'grayscale' : 'auto',
    '--style-metric-size': t.metricSize,
    '--style-table-head-bg': t.tableHeadBg,
    '--style-heading-tracking': t.headingLetterSpacing,
    '--style-scrim': `rgba(0, 0, 0, ${t.scrimAlpha.toFixed(2)})`,
  };
  if (t.statusShape === 'lozenge') {
    for (const color of LOZENGE_COLORS) {
      const tone = trackerLozenges[mode][color];
      vars[`--lz-${color}-fg`] = tone.fg;
      vars[`--lz-${color}-bg`] = tone.bg;
      vars[`--lz-${color}-bold-bg`] = tone.boldBg;
      vars[`--lz-${color}-bold-fg`] = tone.boldFg;
    }
  }
  return vars;
}

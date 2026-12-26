/**
 * BRD 25 — design tokens (D-25-6). The one source for the V25 visual system.
 *
 * Where these values go:
 *   - `theme.ts` reads the status families, neutrals and brand for the MUI theme
 *     and for `statusColor()`.
 *   - `global.css` carries the same values as CSS variables (the `--st-*`,
 *     `--chart-*`, `--heat-*`, surface and text tokens). `tokens.test.ts` parses
 *     the stylesheet and fails if any value drifts from this file, so the two
 *     cannot disagree (the same guard FR-47 uses for the `--palette-*` block).
 *   - Charts (BRD 25 phase 3, `chartTheme.ts`) read the CSS variables at run
 *     time, so they follow mode, tone and accent with no hex values in components.
 *
 * Every colour below was measured before it was written down, with the same
 * method `theme.test.ts` uses: WCAG 2.2 contrast, and colour-vision distance in
 * OKLab (×100) under the Machado–Oliveira–Fernandes 2009 protan and deutan
 * simulations. `tokens.test.ts` enforces the floors.
 *
 * Status meaning (BRD 25 §5.2, D-25-4):
 *   moving   work is moving        In progress, Active, Contacted, Sent, Replied, Agreed, Planned
 *   waiting  waiting on someone    Waiting, Followed up, In review          (indigo)
 *   blocked  work cannot move      Blocked                                   (orange, work only)
 *   open     an issue is open      Open (obstacles, issue reports)           (berry)
 *   declined negative outcome      Declined
 *   done     finished              Completed, Resolved, Closed
 *   idle     not started           Not started, Idea, To contact, Draft
 *   held     on hold               Paused, Archived, Accepted, Won't fix
 *
 * V78 (FR-78-10, D-78-3, decided 21 Dec 2026): chips (bg, fg) use the three
 * DESIGN.md states plus neutral and the primary blue: done → good; waiting and
 * blocked → warning; declined → error; open, idle and held → neutral; moving
 * keeps the primary blue. The status word on every chip tells the merged ones
 * apart. Chart fills (fill) stay one per family, so every slice of a status
 * chart can still be told apart, by everyone (the floors below).
 *
 * Separation is by lightness as well as hue, because hue alone collapses for
 * red-green colour blindness: in light mode Blocked is a bright orange beside a
 * deep green Completed, and Waiting is a deep indigo beside a mid blue In
 * progress; dark mode reverses the lightness where needed. Every pair of work
 * statuses (the six that share one chart) clears ΔE 10 under both simulations.
 */

export type Mode = 'light' | 'dark';

export type StatusFamily = 'moving' | 'waiting' | 'blocked' | 'open' | 'declined' | 'done' | 'idle' | 'held';

export type StatusTone = {
  /** Icons, chart fills, the coloured dot. Meets 3:1 on the surface (WCAG 1.4.11). */
  fill: string;
  /** Chip background. */
  bg: string;
  /** Chip text. Meets 4.5:1 on `bg` and on the surface. */
  fg: string;
};

export const STATUS_FAMILIES: readonly StatusFamily[] = ['moving', 'waiting', 'blocked', 'open', 'declined', 'done', 'idle', 'held'];

/** The six work statuses that share one chart, in display order (Completed last). */
export const WORK_STATUS_FAMILIES: readonly StatusFamily[] = ['idle', 'moving', 'waiting', 'blocked', 'held', 'done'];

export const statusTones: Record<Mode, Record<StatusFamily, StatusTone>> = {
  light: {
    moving: { fill: '#0F6CBD', bg: '#EBF3FC', fg: '#0B5A9E' },
    waiting: { fill: '#3B2596', bg: '#FFF5CC', fg: '#7A4100' },
    blocked: { fill: '#E46C1E', bg: '#FFF5CC', fg: '#7A4100' },
    open: { fill: '#B4009E', bg: '#EEF0F3', fg: '#57606A' },
    declined: { fill: '#C50F1F', bg: '#FDECEC', fg: '#B4262A' },
    done: { fill: '#0E6B0E', bg: '#E6F3E6', fg: '#0E6B0E' },
    idle: { fill: '#6B7380', bg: '#EEF0F3', fg: '#57606A' },
    held: { fill: '#3F4650', bg: '#EEF0F3', fg: '#57606A' },
  },
  // Dark chip backgrounds are the fill mixed at 16% over the dark surface
  // (#171A1F), written out as hex so the contrast test measures what renders.
  dark: {
    moving: { fill: '#4FA3F0', bg: '#203040', fg: '#4FA3F0' },
    waiting: { fill: '#7B6BE6', bg: '#383226', fg: '#E8B04A' },
    blocked: { fill: '#E0612A', bg: '#383226', fg: '#E8B04A' },
    open: { fill: '#EE6FD3', bg: '#2C3036', fg: '#98A1AD' },
    declined: { fill: '#F47A84', bg: '#3A292F', fg: '#F47A84' },
    done: { fill: '#72D872', bg: '#26382C', fg: '#72D872' },
    idle: { fill: '#98A1AD', bg: '#2C3036', fg: '#98A1AD' },
    held: { fill: '#D3D8DE', bg: '#2C3036', fg: '#98A1AD' },
  },
};

/**
 * V78 (FR-78-10, D-78-3): the hue a status badge is tinted from. Three states
 * (good, warning, error) plus neutral and the primary blue, from DESIGN.md.
 * Charts keep the per-family `fill` above.
 */
const STATE_HUES: Record<Mode, { primary: string; good: string; warning: string; error: string; neutral: string }> = {
  light: { primary: '#0F6CBD', good: '#0E6B0E', warning: '#7A4100', error: '#B4262A', neutral: '#57606A' },
  dark: { primary: '#5AA2E6', good: '#6CC46C', warning: '#E8B04A', error: '#F08080', neutral: '#9AA4AF' },
};

const STATE_OF_FAMILY: Record<StatusFamily, keyof (typeof STATE_HUES)['light']> = {
  moving: 'primary',
  waiting: 'warning',
  blocked: 'warning',
  declined: 'error',
  done: 'good',
  open: 'neutral',
  idle: 'neutral',
  held: 'neutral',
};

export function badgeHue(family: StatusFamily, mode: Mode): string {
  return STATE_HUES[mode][STATE_OF_FAMILY[family]];
}

/** Neutral surfaces and text (BRD 25 §5.1), for the default Neutral tone. */
export type NeutralTokens = {
  canvas: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  border: string;
  divider: string;
  /** Input and select outlines: 3:1 on the surface (WCAG 1.4.11). */
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
};

export const neutrals: Record<Mode, NeutralTokens> = {
  light: {
    canvas: '#F6F7F9',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#F1F3F5',
    border: '#E5E7EB',
    divider: '#EEF0F3',
    borderStrong: '#8A939F',
    textPrimary: '#1B1F24',
    textSecondary: '#57606A',
    textTertiary: '#646C78',
  },
  dark: {
    canvas: '#0E1014',
    surface: '#171A1F',
    surfaceRaised: '#1E2228',
    surfaceSunken: '#12151A',
    border: '#2A2F37',
    divider: '#23272E',
    borderStrong: '#6B7480',
    textPrimary: '#E8EAED',
    textSecondary: '#A8B0BA',
    textTertiary: '#8E97A3',
  },
};

/**
 * The default brand (Fluent 2 brand-80), in the accent shape theme.ts uses.
 * The user's accent setting replaces this slot only (D-25-7).
 */
export const brand: Record<Mode, { main: string; hover: string; pressed: string; contrastText: string; tint: string; tintForeground: string }> = {
  light: { main: '#0F6CBD', hover: '#115EA3', pressed: '#0C3B5E', contrastText: '#FFFFFF', tint: '#EBF3FC', tintForeground: '#0B5A9E' },
  dark: { main: '#4FA3F0', hover: '#6BB3F3', pressed: '#8AC3F5', contrastText: '#0E1014', tint: '#1A2A3B', tintForeground: '#8AC3F5' },
};

/**
 * Categorical chart palette (BRD 25 §5.3): at most five colours. A sixth or
 * later series folds into "Other". Teal and orchid are split by lightness
 * (darker teal, lighter orchid) because they share a lightness otherwise and
 * collapse for deuteranopes.
 */
export const chartCategorical: Record<Mode, readonly [string, string, string, string, string]> = {
  light: ['#2F6FDE', '#E07A1F', '#0F8A7C', '#D25AA8', '#2A2370'],
  dark: ['#4A86F0', '#F09A4A', '#1E8F81', '#F290D2', '#D9D4FF'],
};

export const chartOther: Record<Mode, string> = { light: '#8A939F', dark: '#6B7480' };

/** Sequential scale for the review heatmap; step 0 is "none" and stays neutral. */
export const heatScale: Record<Mode, readonly [string, string, string, string, string]> = {
  light: ['#EEF0F3', '#C7DDF5', '#8BB8EA', '#3F85D4', '#0F5AA6'],
  dark: ['#1E2228', '#1D3550', '#245487', '#3477C2', '#6BB3F3'],
};

/** 4px base spacing scale (BRD 25 §11). Only these values in dashboard components. */
export const spacing = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

/** Radius scale (Modern). Classic flattens every tier to 4 (FR-48). */
export const radius = { sm: 6, md: 8, lg: 12, xl: 16, pill: 999 } as const;

/** Motion (BRD 25 §8). All zeroed under prefers-reduced-motion. */
export const motion = {
  fast: 150,
  base: 200,
  slow: 250,
  ease: 'cubic-bezier(0.2, 0, 0, 1)',
  easeExit: 'cubic-bezier(0.4, 0, 1, 1)',
} as const;

/** Type scale (BRD 25 §4): size / English line height / Khmer line height, in px. */
export const typeScale = {
  display: { size: 32, line: 40, lineKm: 48, weight: 600 },
  numericXl: { size: 40, line: 44, lineKm: 48, weight: 600 },
  title: { size: 20, line: 28, lineKm: 34, weight: 600 },
  subtitle: { size: 16, line: 24, lineKm: 30, weight: 600 },
  body: { size: 14, line: 20, lineKm: 26, weight: 400 },
  caption: { size: 12, line: 16, lineKm: 22, weight: 400 },
  overline: { size: 11, line: 16, lineKm: 22, weight: 600 },
} as const;

/**
 * The existing stylesheet variables that carry a V25 neutral. Tones and high
 * contrast override these variables, so the V25 names (`--canvas`, `--surface`,
 * `--text-primary`, `--text-secondary`) are declared in global.css as aliases of
 * them (`--canvas: var(--page)`) rather than as second copies of the hex value.
 * `tokens.test.ts` checks the defaults below.
 */
export function aliasedNeutralDefaults(mode: Mode): Record<string, string> {
  const n = neutrals[mode];
  return {
    '--page': n.canvas,
    '--card': n.surface,
    '--foreground': n.textPrimary,
    '--muted-foreground': n.textSecondary,
    '--border': n.border,
  };
}

/** The V25 aliases global.css declares once, in `:root`. */
export const neutralAliases: Record<string, string> = {
  '--canvas': 'var(--page)',
  '--surface': 'var(--card)',
  '--text-primary': 'var(--foreground)',
  '--text-secondary': 'var(--muted-foreground)',
};

/**
 * The literal CSS variables global.css must carry for a mode, as name → value.
 * `tokens.test.ts` compares these against the stylesheet.
 */
export function cssVariables(mode: Mode): Record<string, string> {
  const n = neutrals[mode];
  const vars: Record<string, string> = {
    '--surface-raised': n.surfaceRaised,
    '--surface-sunken': n.surfaceSunken,
    '--divider': n.divider,
    '--border-strong': n.borderStrong,
    '--text-tertiary': n.textTertiary,
    '--chart-other': chartOther[mode],
  };
  for (const family of STATUS_FAMILIES) {
    const tone = statusTones[mode][family];
    vars[`--st-${family}`] = tone.fill;
    vars[`--st-${family}-bg`] = tone.bg;
    vars[`--st-${family}-fg`] = tone.fg;
  }
  chartCategorical[mode].forEach((color, index) => {
    vars[`--chart-${index + 1}`] = color;
  });
  heatScale[mode].forEach((color, index) => {
    vars[`--heat-${index}`] = color;
  });
  return vars;
}

/* ------------------------------------------------------------------------- */
/* BRD 26 — interface style tokens (D-26-1)                                   */
/* ------------------------------------------------------------------------- */

/**
 * The four interface styles, by their CSS id (`data-style` on `<html>`). The
 * stored wire values are `MODERN`, `CLASSIC`, `LIQUID_GLASS` (Q-26-4) and
 * `TRACKER` (BRD 41).
 *
 *   modern   the calm flagship and the only default (D-26-7)
 *   classic  dense Fluent 2 for power users: 4px corners, tight shadows
 *   glass    expressive; glass only on floating layers (D-26-3)
 *   tracker  dense and status-first (BRD 41): surface-contrast elevation,
 *            status lozenges, monospace record codes, one reserved accent
 *   orbit    BRD 102.2: its own neutrals and blue, a dark current page and a
 *            banner on Today. Opt-in only
 *   premium  BRD 102.3 "Liquid Glass — Premium": translucent cards over a soft
 *            gradient, a floating sidebar and Sapphire Blue. Opt-in only
 */
export type InterfaceStyle = 'modern' | 'classic' | 'glass' | 'tracker' | 'orbit' | 'premium';

export const INTERFACE_STYLES: readonly InterfaceStyle[] = ['modern', 'classic', 'glass', 'tracker', 'orbit', 'premium'];

/**
 * BRD 41 §3.10 — Tracker's font stacks. Inter is self-hosted already
 * (`@fontsource-variable/inter`), so the UI stack downloads nothing new.
 * Noto Sans Khmer sits before the generic family so Khmer always has a proper
 * face (D-25-9). Third-party brand faces are deliberately absent (TF-02).
 */
export const TRACKER_SANS_STACK =
  '"Inter Variable", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Fira Sans", "Droid Sans", "Helvetica Neue", "Noto Sans Khmer Variable", sans-serif';

/** BRD 41 §3.10 — record codes, tabular numbers and keyboard keys. */
export const TRACKER_MONO_STACK = '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace';

export type StyleTokens = {
  /** Buttons, inputs, selects (px). */
  radiusControl: number;
  radiusCard: number;
  radiusChip: number;
  radiusDialog: number;
  /** Menus, popovers, tooltips. */
  radiusMenu: number;
  /** Navigation selection shape. `rect` adds a 3px accent bar (Classic); `soft` takes the control radius (Orbit). */
  navShape: 'pill' | 'rect' | 'soft';
  /** BRD 102.2: Today's head. `banner` adds the wave banner and shows the reminders open, side by side. */
  todayHead: 'plain' | 'banner';
  /** Header anatomy (D-26-9). */
  header: 'greeting' | 'breadcrumbs';
  shadowRest: string;
  shadowHover: string;
  shadowOverlay: string;
  /** Border colour a clickable card takes on hover. */
  hoverBorder: string;
  cardBg: string;
  cardBorder: string;
  /** Sidebar, header, menus, dialogs, the hero card. Translucent only in Glass. */
  floatingBg: string;
  /** Glass over the plain app canvas only, where the backdrop is known (D-26-5). */
  floatingBgCanvas: string;
  blur: string;
  floatingBorder: string;
  /** Top-edge highlight, as an inset shadow. A no-op shadow outside Glass, so it can be combined. */
  highlight: string;
  /** Children of floating layers (D-26-4). */
  insetBg: string;
  /** Sidebar panel: sunken in Modern, raised in Classic, glass in Liquid Glass (§4). */
  sidebarBg: string;
  /**
   * Header background while the page is at the top. Modern and Liquid Glass sit
   * on the canvas until content scrolls under them, then take the floating
   * material; Classic is always solid (§4).
   */
  headerRestBg: string;
  /** Review heatmap cell corners (§4). */
  heatRadius: number;
  /** Tertiary text on a floating layer. Glass promotes it to secondary (D-26-5). */
  floatingTextTertiary: string;
  cardPad: string;
  cardPadPhone: string;
  /** Grid gaps: wide (≥ 1200px), medium, narrow (< 600px). */
  gap: readonly [string, string, string];
  zoneGap: string;
  motionFast: number;
  motionBase: number;
  motionSlow: number;
  ease: string;
  /** `1` means no press scale (Classic changes colour only). */
  pressScale: number;
  /** Chart gridline dash pattern; `none` is a solid line. */
  chartGridDash: string;
  chartBarRadius: number;
  chartTooltipBg: string;
  chartTooltipBlur: string;
  chartTooltipRadius: number;
  /**
   * The surface opacity behind `floatingBg` / `floatingBgCanvas`, for the
   * contrast test. `1` means solid.
   */
  floatingAlpha: number;
  floatingCanvasAlpha: number;
  /* --- BRD 41 additions, filled for every style --- */
  /** Width of the accent bar on the selected navigation item (0 for pill navigation). */
  navBarWidth: number;
  /** Selected rows, cards and menu items: the accent tint (D-41-8). */
  selectedBg: string;
  selectedFg: string;
  /** Hover and pressed fills for rows, menu items and click-to-edit fields. */
  hoverBg: string;
  pressedBg: string;
  /** Keyboard focus ring offset; the ring itself is 2px of the accent (D-41-8). */
  focusRingOffset: number;
  /** Tasks board column shadow: sunken columns have none in Tracker (§3.3). */
  columnShadow: string;
  /** Record codes (D-41-7): `inherit` keeps the body font. */
  codeFont: string;
  codeNumeric: 'normal' | 'tabular-nums';
  /** The UI stack when the font setting is System default; null keeps the system stack (TF-04). */
  fontSans: string | null;
  fontSmoothing: 'auto' | 'antialiased';
  /** How StatusBadge draws a status (D-41-6). */
  statusShape: 'chip' | 'lozenge';
  /** Dashboard KPI numbers, in rem so the Text size setting scales them (§3.5 metric scale, TF-08). */
  metricSize: string;
  /** Data table header row: a labelled rule (transparent), or the sunken surface in Tracker (§4.4). */
  tableHeadBg: string;
  /** Heading letter spacing: tight in Modern and Glass, normal in the dense styles. */
  headingLetterSpacing: string;
  /** Dialog backdrop scrim opacity. */
  scrimAlpha: number;
  /** MUI button corners: pills in Modern, Classic and Glass; the control radius in Tracker (§4.5). */
  buttonRadius: string;
  /** Secondary (neutral) buttons: outlined, or a subtle grey fill with no border (Tracker §4.5). */
  neutralButton: 'outline' | 'subtle';
  /** Which neutral set the MUI palette uses: the base neutrals, Tracker's (§3.2) or Orbit's (BRD 102.2). */
  neutralSet: 'base' | 'tracker' | 'orbit' | 'premium';
  /** Body text (MUI body1): size in rem and unitless line height (§3.10: Tracker 14px / 20px). */
  bodySize: string;
  bodyLineHeight: number;
};

/** A shadow that draws nothing but can still sit in a comma-separated list. */
export const NO_SHADOW = '0 0 0 0 transparent';

const modernLight: StyleTokens = {
  radiusControl: 8,
  radiusCard: 12,
  radiusChip: 999,
  radiusDialog: 16,
  radiusMenu: 8,
  navShape: 'pill',
  todayHead: 'plain',
  header: 'greeting',
  shadowRest: '0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)',
  shadowHover: '0 4px 12px rgba(16, 24, 40, 0.08)',
  shadowOverlay: '0 12px 32px rgba(16, 24, 40, 0.14)',
  hoverBorder: 'var(--border-strong)',
  cardBg: 'var(--surface)',
  cardBorder: '1px solid var(--border)',
  floatingBg: 'var(--surface-raised)',
  floatingBgCanvas: 'var(--surface-raised)',
  blur: 'none',
  floatingBorder: '1px solid var(--border)',
  highlight: NO_SHADOW,
  insetBg: 'var(--surface-sunken)',
  sidebarBg: 'var(--sidebar)',
  headerRestBg: 'transparent',
  heatRadius: 3,
  floatingTextTertiary: neutrals.light.textTertiary,
  cardPad: '20px',
  cardPadPhone: '16px',
  gap: ['24px', '16px', '12px'],
  zoneGap: '32px',
  motionFast: 150,
  motionBase: 200,
  motionSlow: 250,
  ease: 'cubic-bezier(0.2, 0, 0, 1)',
  pressScale: 0.98,
  chartGridDash: '2 4',
  chartBarRadius: 4,
  chartTooltipBg: 'var(--surface-raised)',
  chartTooltipBlur: 'none',
  chartTooltipRadius: 8,
  floatingAlpha: 1,
  floatingCanvasAlpha: 1,
  navBarWidth: 0,
  selectedBg: 'var(--accent)',
  selectedFg: 'var(--accent-foreground)',
  hoverBg: 'color-mix(in srgb, var(--foreground) 6%, transparent)',
  pressedBg: 'color-mix(in srgb, var(--foreground) 10%, transparent)',
  focusRingOffset: 2,
  columnShadow: 'var(--style-shadow-hover)',
  codeFont: 'inherit',
  codeNumeric: 'normal',
  fontSans: null,
  fontSmoothing: 'auto',
  statusShape: 'chip',
  metricSize: '2.5rem',
  tableHeadBg: 'transparent',
  headingLetterSpacing: '-0.018em',
  scrimAlpha: 0.4,
  buttonRadius: '9999px',
  neutralButton: 'outline',
  neutralSet: 'base',
  // V77.1 (D-77.1-6): DESIGN.md body, 16px.
  bodySize: '1rem',
  bodyLineHeight: 1.5,
};

const classicLight: StyleTokens = {
  ...modernLight,
  radiusControl: 4,
  radiusCard: 4,
  radiusChip: 4,
  radiusDialog: 4,
  radiusMenu: 4,
  navShape: 'rect',
  header: 'breadcrumbs',
  sidebarBg: 'var(--surface-raised)',
  headerRestBg: 'var(--surface-raised)',
  heatRadius: 1,
  shadowRest: '0 0.6px 1.8px rgba(0, 0, 0, 0.10), 0 0.3px 0.9px rgba(0, 0, 0, 0.06)',
  shadowHover: '0 1.6px 3.6px rgba(0, 0, 0, 0.13), 0 0.3px 0.9px rgba(0, 0, 0, 0.10)',
  shadowOverlay: '0 6.4px 14.4px rgba(0, 0, 0, 0.13), 0 1.2px 3.6px rgba(0, 0, 0, 0.08)',
  cardPad: '12px',
  cardPadPhone: '12px',
  gap: ['12px', '12px', '8px'],
  zoneGap: '20px',
  motionFast: 100,
  motionBase: 150,
  motionSlow: 200,
  ease: 'cubic-bezier(0.33, 0, 0.67, 1)',
  pressScale: 1,
  chartGridDash: 'none',
  chartBarRadius: 0,
  chartTooltipRadius: 4,
  navBarWidth: 3,
  focusRingOffset: 1,
  headingLetterSpacing: 'normal',
};

const glassLight: StyleTokens = {
  ...modernLight,
  radiusControl: 12,
  radiusCard: 18,
  radiusChip: 999,
  radiusDialog: 24,
  radiusMenu: 14,
  shadowRest: '0 6px 18px -6px rgba(16, 24, 40, 0.12)',
  shadowHover: '0 10px 30px -6px rgba(16, 24, 40, 0.16)',
  shadowOverlay: '0 28px 64px -12px rgba(16, 24, 40, 0.26)',
  floatingBg: 'color-mix(in srgb, var(--surface) 88%, transparent)',
  floatingBgCanvas: 'color-mix(in srgb, var(--surface) 74%, transparent)',
  blur: 'blur(20px) saturate(1.4)',
  floatingBorder: '1px solid rgba(255, 255, 255, 0.55)',
  highlight: 'inset 0 1px 0 rgba(255, 255, 255, 0.35)',
  sidebarBg: 'color-mix(in srgb, var(--surface) 88%, transparent)',
  heatRadius: 4,
  floatingTextTertiary: 'var(--muted-foreground)',
  motionFast: 200,
  motionBase: 250,
  motionSlow: 350,
  ease: 'cubic-bezier(0.2, 0.9, 0.1, 1)',
  pressScale: 0.97,
  chartBarRadius: 6,
  chartTooltipBg: 'color-mix(in srgb, var(--surface) 88%, transparent)',
  chartTooltipBlur: 'blur(20px) saturate(1.4)',
  chartTooltipRadius: 14,
  floatingAlpha: 0.88,
  floatingCanvasAlpha: 0.74,
  scrimAlpha: 0.3,
};

/**
 * BRD 41 §3 — Tracker. Values from the product owner's reference token sheet
 * (D-41-13), stored under VMS names. Shape and elevation live here; the
 * neutral surfaces are `trackerNeutrals` below and the status colours are
 * `trackerLozenges`.
 */
const trackerLight: StyleTokens = {
  ...modernLight,
  radiusControl: 4,
  radiusCard: 8,
  radiusChip: 3,
  radiusDialog: 12,
  radiusMenu: 6,
  navShape: 'rect',
  header: 'breadcrumbs',
  shadowRest: '0 1px 1px rgba(9, 30, 66, 0.25), 0 0 1px rgba(9, 30, 66, 0.31)',
  shadowHover: '0 4px 8px -2px rgba(9, 30, 66, 0.25), 0 0 1px rgba(9, 30, 66, 0.31)',
  shadowOverlay: '0 8px 12px rgba(9, 30, 66, 0.15), 0 0 1px rgba(9, 30, 66, 0.31)',
  hoverBorder: 'var(--border-strong)',
  sidebarBg: 'var(--surface-sunken)',
  headerRestBg: 'var(--card)',
  heatRadius: 2,
  cardPad: '12px',
  cardPadPhone: '12px',
  gap: ['16px', '12px', '8px'],
  zoneGap: '24px',
  motionFast: 100,
  motionBase: 150,
  motionSlow: 200,
  ease: 'cubic-bezier(0.15, 1, 0.3, 1)',
  pressScale: 1,
  chartGridDash: 'none',
  chartBarRadius: 2,
  chartTooltipRadius: 6,
  navBarWidth: 2,
  // The sheet's hovered / pressed surfaces, through the neutral variables the
  // Tracker neutral block sets (#F1F2F4 / #DCDFE4 light, #2C333A / #333B43
  // dark), so a tone or High contrast still reaches them.
  hoverBg: 'var(--secondary)',
  pressedBg: 'var(--border)',
  focusRingOffset: 2,
  columnShadow: NO_SHADOW,
  codeFont: TRACKER_MONO_STACK,
  codeNumeric: 'tabular-nums',
  fontSans: TRACKER_SANS_STACK,
  fontSmoothing: 'antialiased',
  statusShape: 'lozenge',
  metricSize: '2.25rem',
  tableHeadBg: 'var(--surface-sunken)',
  headingLetterSpacing: 'normal',
  scrimAlpha: 0.5,
  buttonRadius: 'var(--style-radius-control)',
  neutralButton: 'subtle',
  neutralSet: 'tracker',
  bodySize: '0.875rem',
  bodyLineHeight: 1.4286,
};

/**
 * BRD 102.2 — Orbit. Shape only; its colours are `orbitNeutrals` and
 * `orbitBrand` below.
 */
const orbitLight: StyleTokens = {
  ...modernLight,
  radiusControl: 10,
  radiusCard: 18,
  radiusDialog: 18,
  radiusMenu: 10,
  navShape: 'soft',
  todayHead: 'banner',
  header: 'breadcrumbs',
  shadowRest: '0 3px 8px rgba(24, 35, 84, 0.04)',
  shadowHover: '0 6px 16px rgba(24, 35, 84, 0.10)',
  shadowOverlay: '0 16px 40px rgba(16, 21, 44, 0.18)',
  headerRestBg: 'transparent',
  chartBarRadius: 6,
  chartTooltipRadius: 10,
  tableHeadBg: 'var(--surface-sunken)',
  headingLetterSpacing: '-0.03em',
  neutralSet: 'orbit',
};

/**
 * BRD 102.3 — Liquid Glass — Premium. The one style whose content cards are
 * translucent (D-102.3-2). Its colours are `premiumNeutrals` and `premiumBrand`.
 */
const premiumLight: StyleTokens = {
  ...modernLight,
  radiusControl: 14,
  radiusCard: 24,
  radiusDialog: 24,
  radiusMenu: 16,
  header: 'breadcrumbs',
  shadowRest: '0 8px 28px rgba(37, 68, 128, 0.08)',
  shadowHover: '0 12px 32px rgba(37, 68, 128, 0.14)',
  shadowOverlay: '0 28px 64px -12px rgba(20, 38, 71, 0.28)',
  cardBg: 'color-mix(in srgb, var(--surface) 72%, transparent)',
  cardBorder: '1px solid rgba(255, 255, 255, 0.66)',
  floatingBg: 'color-mix(in srgb, var(--surface) 82%, transparent)',
  floatingBgCanvas: 'color-mix(in srgb, var(--surface) 72%, transparent)',
  blur: 'blur(24px) saturate(1.4)',
  floatingBorder: '1px solid rgba(255, 255, 255, 0.66)',
  highlight: 'inset 0 1px 1px rgba(255, 255, 255, 0.60)',
  sidebarBg: 'color-mix(in srgb, var(--surface) 72%, transparent)',
  headerRestBg: 'color-mix(in srgb, var(--surface) 72%, transparent)',
  heatRadius: 5,
  floatingTextTertiary: 'var(--muted-foreground)',
  chartBarRadius: 6,
  chartTooltipBg: 'color-mix(in srgb, var(--surface) 82%, transparent)',
  chartTooltipBlur: 'blur(24px) saturate(1.4)',
  chartTooltipRadius: 16,
  tableHeadBg: 'var(--surface-sunken)',
  floatingAlpha: 0.82,
  floatingCanvasAlpha: 0.72,
  scrimAlpha: 0.3,
  neutralSet: 'premium',
};

/**
 * `styleTokens[style][mode]` (BRD 26 §3). global.css carries the same values as
 * `--style-*` variables; `style-tokens.test.ts` keeps the two equal.
 */
export const styleTokens: Record<InterfaceStyle, Record<Mode, StyleTokens>> = {
  modern: {
    light: modernLight,
    dark: {
      ...modernLight,
      // The border carries the edge in dark mode.
      shadowRest: NO_SHADOW,
      shadowHover: NO_SHADOW,
      shadowOverlay: '0 12px 32px rgba(0, 0, 0, 0.50)',
      hoverBorder: '#363C46',
      floatingTextTertiary: neutrals.dark.textTertiary,
    },
  },
  classic: {
    light: classicLight,
    dark: {
      ...classicLight,
      shadowRest: '0 0.6px 1.8px rgba(0, 0, 0, 0.40)',
      shadowHover: '0 1.6px 3.6px rgba(0, 0, 0, 0.45)',
      shadowOverlay: '0 6.4px 14.4px rgba(0, 0, 0, 0.50)',
      floatingTextTertiary: neutrals.dark.textTertiary,
    },
  },
  glass: {
    light: glassLight,
    dark: {
      ...glassLight,
      shadowRest: '0 6px 18px -6px rgba(0, 0, 0, 0.45)',
      shadowHover: '0 10px 30px -6px rgba(0, 0, 0, 0.55)',
      shadowOverlay: '0 32px 72px -12px rgba(0, 0, 0, 0.70)',
      floatingBg: 'color-mix(in srgb, var(--surface-raised) 85%, transparent)',
      floatingBgCanvas: 'color-mix(in srgb, var(--surface-raised) 74%, transparent)',
      blur: 'blur(20px) saturate(1.2)',
      floatingBorder: '1px solid rgba(255, 255, 255, 0.10)',
      highlight: 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      sidebarBg: 'color-mix(in srgb, var(--surface-raised) 85%, transparent)',
      chartTooltipBg: 'color-mix(in srgb, var(--surface-raised) 85%, transparent)',
      chartTooltipBlur: 'blur(20px) saturate(1.2)',
      floatingAlpha: 0.85,
    },
  },
  tracker: {
    light: trackerLight,
    dark: {
      ...trackerLight,
      shadowRest: '0 1px 1px rgba(3, 4, 4, 0.50), 0 0 1px rgba(3, 4, 4, 0.50)',
      shadowHover: '0 4px 8px -2px rgba(3, 4, 4, 0.60), 0 0 1px rgba(3, 4, 4, 0.50)',
      shadowOverlay: '0 8px 12px rgba(3, 4, 4, 0.36), 0 0 1px rgba(3, 4, 4, 0.50)',
      floatingTextTertiary: '#8C9BAB',
    },
  },
  orbit: {
    light: orbitLight,
    dark: {
      ...orbitLight,
      shadowRest: NO_SHADOW,
      shadowHover: NO_SHADOW,
      shadowOverlay: '0 16px 40px rgba(0, 0, 0, 0.55)',
      hoverBorder: 'var(--border-strong)',
      floatingTextTertiary: 'var(--muted-foreground)',
    },
  },
  premium: {
    light: premiumLight,
    dark: {
      ...premiumLight,
      shadowRest: '0 8px 28px rgba(0, 0, 0, 0.35)',
      shadowHover: '0 12px 32px rgba(0, 0, 0, 0.45)',
      shadowOverlay: '0 28px 64px -12px rgba(0, 0, 0, 0.70)',
      cardBorder: '1px solid rgba(255, 255, 255, 0.12)',
      floatingBorder: '1px solid rgba(255, 255, 255, 0.12)',
      highlight: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      hoverBorder: 'var(--border-strong)',
    },
  },
};

/* ------------------------------------------------------------------------- */
/* BRD 41 — Tracker neutrals and status lozenges (§3.2, §3.9)                 */
/* ------------------------------------------------------------------------- */

/**
 * Tracker's neutral surfaces (§3.2). They apply only with the Neutral
 * background tone and without High contrast: a chosen tone and High contrast
 * both outrank the style (FR-40.5, BR-35). The sheet's alpha hairline
 * (`#091E4224` / `#A6C5E229`) is stored as its solid equivalent over the
 * surface it sits on, so `color-mix()` and MUI's `alpha()` keep working.
 */
export const trackerNeutrals: Record<Mode, NeutralTokens & { overlay: string; hovered: string }> = {
  light: {
    canvas: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#F8F8F8',
    overlay: '#FFFFFF',
    hovered: '#F1F2F4',
    border: '#DCDFE4',
    divider: '#F1F2F4',
    borderStrong: '#8590A2',
    textPrimary: '#292A2E',
    textSecondary: '#505258',
    textTertiary: '#626F86',
  },
  dark: {
    canvas: '#1D2125',
    surface: '#22272B',
    surfaceRaised: '#22272B',
    surfaceSunken: '#161A1D',
    overlay: '#282E33',
    hovered: '#2C333A',
    border: '#333B43',
    divider: '#2C333A',
    borderStrong: '#738496',
    textPrimary: '#B6C2CF',
    textSecondary: '#9FADBC',
    textTertiary: '#8C9BAB',
  },
};

/* ------------------------------------------------------------------------- */
/* BRD 102.2 — Orbit neutrals and blue                                        */
/* ------------------------------------------------------------------------- */

/** Orbit's surfaces. They outrank the background tone (FR-102.2-06); High contrast outranks them. */
export const orbitNeutrals: Record<Mode, NeutralTokens & { hovered: string }> = {
  light: {
    canvas: '#F5F6FA',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#F8F9FD',
    hovered: '#F1F4FA',
    border: '#E6E9EF',
    divider: '#E6E9EF',
    borderStrong: '#7A8397',
    textPrimary: '#151828',
    textSecondary: '#585F71',
    textTertiary: '#60697C',
  },
  dark: {
    canvas: '#0C1022',
    surface: '#141A30',
    surfaceRaised: '#1A2140',
    surfaceSunken: '#0F1428',
    hovered: '#1E2645',
    border: '#27304D',
    divider: '#222A45',
    borderStrong: '#6D7799',
    textPrimary: '#E8ECF8',
    textSecondary: '#AEB8D4',
    textTertiary: '#98A3C2',
  },
};

/** Orbit's electric blue, in the accent shape theme.ts uses, and the current page of the sidebar (D-102.2-4). */
export const orbitBrand = {
  light: { main: '#2754F7', hover: '#173DD4', pressed: '#1233B5', contrastText: '#ffffff', tint: '#EAF0FF', tintForeground: '#1E3579' },
  dark: { main: '#8FA8FF', hover: '#B0C2FF', pressed: '#6E8AF0', contrastText: '#0C1022', tint: '#1C2858', tintForeground: '#C3D0FF' },
} as const;

export const orbitCurrentPage: Record<Mode, { bg: string; fg: string; icon: string }> = {
  light: { bg: '#182039', fg: '#FFFFFF', icon: '#9DBBFF' },
  dark: { bg: '#2E3F7F', fg: '#FFFFFF', icon: '#C3D4FF' },
};

/** The selector of the Orbit neutral block: any tone, no High contrast. */
export function orbitNeutralSelector(mode: Mode): string {
  return mode === 'light'
    ? ':root[data-style="orbit"]:not([data-contrast])'
    : ':root[data-theme="dark"][data-style="orbit"]:not([data-contrast])';
}

/** The CSS variables the Orbit neutral block overrides, as name → value. */
export function orbitNeutralCssVariables(mode: Mode): Record<string, string> {
  const n = orbitNeutrals[mode];
  return {
    '--background': n.canvas,
    '--page': n.canvas,
    '--card': n.surface,
    '--popover': n.surfaceRaised,
    '--foreground': n.textPrimary,
    '--card-foreground': n.textPrimary,
    '--popover-foreground': n.textPrimary,
    '--secondary': n.hovered,
    '--secondary-foreground': n.textPrimary,
    '--muted': n.hovered,
    '--muted-foreground': n.textSecondary,
    '--border': n.border,
    '--input': n.border,
    '--sidebar': n.surface,
    '--sidebar-foreground': n.textPrimary,
    '--sidebar-border': n.border,
    '--sidebar-muted': n.textSecondary,
    '--sidebar-hover': n.hovered,
    '--background-subtle': n.surfaceSunken,
    '--border-soft': n.divider,
    '--text-label': n.textSecondary,
    '--text-soft': n.textSecondary,
    '--text-faint': n.textSecondary,
    '--surface-raised': n.surfaceRaised,
    '--surface-sunken': n.surfaceSunken,
    '--divider': n.divider,
    '--border-strong': n.borderStrong,
    '--text-tertiary': n.textTertiary,
    '--orbit-current-icon': orbitCurrentPage[mode].icon,
  };
}

/* ------------------------------------------------------------------------- */
/* BRD 102.3 — Liquid Glass — Premium: neutrals, Sapphire Blue and backdrop   */
/* ------------------------------------------------------------------------- */

export const premiumNeutrals: Record<Mode, NeutralTokens & { hovered: string }> = {
  light: {
    canvas: '#E6EEFF',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#EEF4FF',
    hovered: '#E4EEFF',
    border: '#D3DDF0',
    divider: '#DDE5F4',
    borderStrong: '#5F7194',
    textPrimary: '#142647',
    textSecondary: '#3D5074',
    textTertiary: '#405477',
  },
  dark: {
    canvas: '#0B1226',
    surface: '#151E38',
    surfaceRaised: '#1B2644',
    surfaceSunken: '#101831',
    hovered: '#22305A',
    border: '#2C3A63',
    divider: '#26335A',
    borderStrong: '#7684AD',
    textPrimary: '#EAF0FF',
    textSecondary: '#B9C6E6',
    textTertiary: '#A8B6DB',
  },
};

export const premiumBrand = {
  light: { main: '#174EC0', hover: '#1645AE', pressed: '#123A94', contrastText: '#ffffff', tint: '#E4EEFF', tintForeground: '#143A85' },
  dark: { main: '#8AB4FF', hover: '#AECBFF', pressed: '#6D9BF0', contrastText: '#08142B', tint: '#1E2F5C', tintForeground: '#C9DBFF' },
} as const;

export const premiumCurrentPage: Record<Mode, { bg: string; fg: string; icon: string }> = {
  light: { bg: '#174EC0', fg: '#FFFFFF', icon: '#FFFFFF' },
  dark: { bg: '#2A4C9B', fg: '#FFFFFF', icon: '#FFFFFF' },
};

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

/** Surface, text and line variables of a theme that brings its own neutrals. */
function ownNeutralCssVariables(n: NeutralTokens & { hovered: string }): Record<string, string> {
  return {
    '--background': n.canvas,
    '--page': n.canvas,
    '--card': n.surface,
    '--popover': n.surfaceRaised,
    '--foreground': n.textPrimary,
    '--card-foreground': n.textPrimary,
    '--popover-foreground': n.textPrimary,
    '--secondary': n.hovered,
    '--secondary-foreground': n.textPrimary,
    '--muted': n.hovered,
    '--muted-foreground': n.textSecondary,
    '--border': n.border,
    '--input': n.border,
    '--sidebar': n.surface,
    '--sidebar-foreground': n.textPrimary,
    '--sidebar-border': n.border,
    '--sidebar-muted': n.textSecondary,
    '--sidebar-hover': n.hovered,
    '--background-subtle': n.surfaceSunken,
    '--border-soft': n.divider,
    '--text-label': n.textSecondary,
    '--text-soft': n.textSecondary,
    '--text-faint': n.textSecondary,
    '--surface-raised': n.surfaceRaised,
    '--surface-sunken': n.surfaceSunken,
    '--divider': n.divider,
    '--border-strong': n.borderStrong,
    '--text-tertiary': n.textTertiary,
  };
}

export function premiumNeutralCssVariables(mode: Mode): Record<string, string> {
  const [from, to] = premiumButtonStops[mode];
  return {
    ...ownNeutralCssVariables(premiumNeutrals[mode]),
    '--premium-backdrop': premiumBackdrop(mode),
    '--premium-button': `linear-gradient(155deg, ${from}, ${to})`,
  };
}

/** The styles that bring their own colours, by neutral set; the others use the accent and tone. */
export const ownPalettes: Partial<Record<StyleTokens['neutralSet'], {
  neutrals: Record<Mode, NeutralTokens & { hovered: string }>;
  brand: typeof orbitBrand | typeof premiumBrand;
  currentPage: Record<Mode, { bg: string; fg: string; icon: string }>;
}>> = {
  orbit: { neutrals: orbitNeutrals, brand: orbitBrand, currentPage: orbitCurrentPage },
  premium: { neutrals: premiumNeutrals, brand: premiumBrand, currentPage: premiumCurrentPage },
};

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

/** The six lozenge colours (§4.1, §3.9). */
export type LozengeColor = 'grey' | 'blue' | 'green' | 'yellow' | 'red' | 'purple';

export const LOZENGE_COLORS: readonly LozengeColor[] = ['grey', 'blue', 'green', 'yellow', 'red', 'purple'];

/** Status family → lozenge colour (§4.1). Colour meaning stays the same across styles. */
export const lozengeForFamily: Record<StatusFamily, LozengeColor> = {
  idle: 'grey',
  open: 'grey',
  moving: 'blue',
  waiting: 'yellow',
  // V78 (D-78-3): blocked joins waiting (warning), held joins the neutrals.
  blocked: 'yellow',
  declined: 'red',
  done: 'green',
  held: 'grey',
};

export type LozengeTone = { fg: string; bg: string; boldBg: string; boldFg: string };

/**
 * §3.9 — lozenge colours from the reference sheet. Subtle fills that the sheet
 * gives with alpha (grey) are stored as their solid equivalents. Dark bold
 * lozenges use the dark subtle text colour as the fill, with the dark canvas
 * as text. `tokens.test.ts` checks every pair at 4.5:1.
 */
export const trackerLozenges: Record<Mode, Record<LozengeColor, LozengeTone>> = {
  light: {
    grey: { fg: '#44546F', bg: '#F1F2F4', boldBg: '#44546F', boldFg: '#FFFFFF' },
    blue: { fg: '#0055CC', bg: '#E9F2FF', boldBg: '#0C66E4', boldFg: '#FFFFFF' },
    green: { fg: '#216E4E', bg: '#DCFFF1', boldBg: '#1F845A', boldFg: '#FFFFFF' },
    yellow: { fg: '#7F5F01', bg: '#FFF7D6', boldBg: '#F5CD47', boldFg: '#292A2E' },
    red: { fg: '#AE2E24', bg: '#FFECEB', boldBg: '#C9372C', boldFg: '#FFFFFF' },
    purple: { fg: '#5E4DB2', bg: '#F3F0FF', boldBg: '#6E5DC6', boldFg: '#FFFFFF' },
  },
  dark: {
    grey: { fg: '#9FADBC', bg: '#272D33', boldBg: '#9FADBC', boldFg: '#1D2125' },
    blue: { fg: '#579DFF', bg: '#1C2B41', boldBg: '#579DFF', boldFg: '#1D2125' },
    green: { fg: '#4BCE97', bg: '#1C3329', boldBg: '#4BCE97', boldFg: '#1D2125' },
    yellow: { fg: '#F5CD47', bg: '#332E1B', boldBg: '#F5CD47', boldFg: '#1D2125' },
    red: { fg: '#F87168', bg: '#42221F', boldBg: '#F87168', boldFg: '#1D2125' },
    purple: { fg: '#9F8FEF', bg: '#2B243F', boldBg: '#9F8FEF', boldFg: '#1D2125' },
  },
};

/** The solid values glass falls back to (D-26-6), for the floating tokens only. */
export const glassFallback: Record<string, string> = {
  '--style-floating-bg': 'var(--surface-raised)',
  '--style-floating-bg-canvas': 'var(--surface-raised)',
  '--style-blur': 'none',
  '--style-floating-border': '1px solid var(--border)',
  '--style-highlight': NO_SHADOW,
  '--style-sidebar-bg': 'var(--surface-raised)',
  '--style-chart-tooltip-bg': 'var(--surface-raised)',
  '--style-chart-tooltip-blur': 'none',
};

/** BRD 102.3: Premium's Solid look also makes its cards and resting header opaque. */
export const premiumSolid: Record<string, string> = {
  ...glassFallback,
  '--style-card-bg': 'var(--surface)',
  '--style-card-border': '1px solid var(--border)',
  '--style-header-rest-bg': 'var(--surface-raised)',
};

const px = (value: number) => `${value}px`;
const ms = (value: number) => `${value}ms`;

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

/** The CSS selector of each style × mode block, in cascade order. */
export function styleBlockSelector(style: InterfaceStyle, mode: Mode): string {
  if (style === 'modern') {
    // Modern is also what renders before the attribute is set.
    return mode === 'light'
      ? ':root:not([data-style]),\n:root[data-style="modern"]'
      : ':root[data-theme="dark"]:not([data-style]),\n:root[data-theme="dark"][data-style="modern"]';
  }
  return mode === 'light' ? `:root[data-style="${style}"]` : `:root[data-theme="dark"][data-style="${style}"]`;
}

/**
 * Legacy radius and shadow names, kept as aliases so existing CSS follows the
 * style (BRD 26 §3.1). `--radius-sm` stays a small tier (kbd, thead corners,
 * menu rows) capped at 6px.
 */
export const legacyStyleAliases: Record<string, string> = {
  '--radius': 'var(--style-radius-card)',
  '--radius-sm': 'min(var(--style-radius-control), 6px)',
  '--radius-md': 'var(--style-radius-control)',
  '--radius-lg': 'var(--style-radius-card)',
  '--radius-xl': 'var(--style-radius-dialog)',
  '--radius-pill': 'var(--style-radius-chip)',
  '--shadow-2': 'var(--style-shadow-rest)',
  '--shadow-4': 'var(--style-shadow-hover)',
  '--shadow-8': 'var(--style-shadow-overlay)',
  '--shadow-16': 'var(--style-shadow-overlay)',
  '--motion-fast': 'var(--style-motion-fast)',
  '--motion-base': 'var(--style-motion-base)',
  '--motion-slow': 'var(--style-motion-slow)',
  '--motion-ease': 'var(--style-ease)',
};

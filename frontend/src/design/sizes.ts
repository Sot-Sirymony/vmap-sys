/**
 * V77.1 (BRD V77.1.0): the only icon and logo sizes in the app, and the type
 * tokens by name. Components use these, never a literal number; the style
 * test (no-hardcoded-style.test.ts) fails on a literal.
 *
 * Icons (D-77.1-4): inline 14px beside 12–13px text (badges, chips, metadata);
 * control 16px in buttons, menus and inputs; tag 17px in the filter buttons
 * above a list (V143); nav 18px in navigation and list
 * rows; bar 20px in the phone tab bar, toolbars and page headers; empty 40px
 * only for empty states.
 */
export const ICON_SIZE = { inline: 14, control: 16, tag: 17, nav: 18, bar: 20, empty: 40 } as const;

/** D-77.1-2: the logo's height in each place it appears. */
export const LOGO_SIZE = { rail: 24, sidebar: 32, connect: 22, shared: 36, signIn: 144 } as const;

/** D-77.1-6: the seven type sizes, as CSS variables (global.css holds the values). */
export const FONT_SIZE = {
  caption: 'var(--font-caption)', // 12px (13px in Khmer)
  label: 'var(--font-meta)', // 13px
  bodySm: 'var(--font-body-sm)', // 14px
  body: 'var(--font-body)', // 16px (14px in Tracker)
  titleCard: 'var(--font-title-card)', // 16px
  titlePanel: 'var(--font-title-panel)', // 20px
  titlePage: 'var(--font-title-page)', // 28px
} as const;

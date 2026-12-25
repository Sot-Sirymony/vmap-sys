import { lozengeForFamily, type LozengeColor, type StatusFamily } from '../../design/tokens';

/**
 * BRD 41 §4.1 — a status lozenge: a compact, square-ended status label in a
 * fixed colour per status family. Subtle (tinted fill) by default; bold
 * (solid fill) only where one status is the subject of the view.
 *
 * The colours are the `--lz-*` variables the Tracker style block declares
 * (generated from `trackerLozenges` in design/tokens.ts). The label is in
 * sentence case (V105, D-105-4). It never wraps: long
 * labels truncate and keep the full text in a tooltip (title). Under High
 * contrast the text moves in lightness only, so the hue stays (BR-34).
 */
export function Lozenge({
  label,
  family,
  color,
  bold = false,
  highContrast = false,
  mode = 'light',
}: {
  label: string;
  family?: StatusFamily;
  color?: LozengeColor;
  bold?: boolean;
  highContrast?: boolean;
  mode?: 'light' | 'dark';
}) {
  const hue: LozengeColor = color ?? (family ? lozengeForFamily[family] : 'grey');
  const fg = bold ? `var(--lz-${hue}-bold-fg)` : `var(--lz-${hue}-fg)`;
  const strongFg = highContrast && !bold ? `color-mix(in srgb, ${fg} 70%, ${mode === 'dark' ? '#ffffff' : '#000000'})` : fg;
  return (
    <span
      className={`lozenge lozenge-${hue}${bold ? ' lozenge-bold' : ''}`}
      style={{
        color: strongFg,
        backgroundColor: bold ? `var(--lz-${hue}-bold-bg)` : `var(--lz-${hue}-bg)`,
        borderColor: highContrast ? strongFg : 'transparent',
      }}
      title={label}
    >
      {label}
    </span>
  );
}

import { statusColor, statusFamily, type StatusToken } from '../../theme';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { badgeHue, styleTokens } from '../../design/tokens';
import { TintedChip } from './TintedChip';
import { Lozenge } from './Lozenge';
import { statusLabel } from './StatusChip';

export function StatusBadge({ status, bold = false }: { status: string; bold?: boolean }) {
  // BR-34: under high contrast the hue moves in lightness only — a Completed
  // badge is still green. TintedChip's label already blends with --foreground,
  // so this is mostly about keeping the tint and border visible.
  const { settings, resolvedMode } = useThemeSettings();
  // BRD 41 D-41-6: the style decides the shape (a token, never the style's
  // name). Tracker draws a lozenge in the colour of the status family.
  if (styleTokens[settings.interfaceStyle][resolvedMode].statusShape === 'lozenge') {
    return (
      <Lozenge
        label={statusLabel(status)}
        family={statusFamily(status.toUpperCase())}
        bold={bold}
        highContrast={settings.highContrast}
        mode={resolvedMode}
      />
    );
  }
  // V78 (FR-78-10): a known status is tinted from its state (three colours plus
  // neutral and blue); high contrast and values that are not statuses keep theirs.
  const family = statusFamily(status.toUpperCase());
  const hue = family && !settings.highContrast
    ? badgeHue(family, resolvedMode)
    : statusColor(status.toUpperCase() as StatusToken, resolvedMode, settings.highContrast);

  return <TintedChip label={statusLabel(status)} hue={hue} />;
}

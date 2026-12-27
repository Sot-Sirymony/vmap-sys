import './StateChip.css';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { PRIORITY_LEVELS, type PriorityLevel } from '../../design/tokens';
import { priorityColor, type PriorityToken } from '../../theme';
import { PriorityIcon } from './PriorityIcon';
import { statusLabel } from './StatusChip';
import { tintColors } from './TintedChip';

/** The level of a priority or severity; undefined for a value with no level. */
export function priorityLevel(priority: string): PriorityLevel | undefined {
  return PRIORITY_LEVELS.find((level) => level === priority.toLowerCase());
}

/** The colours of a priority chip, in the current mode and contrast. */
export function usePriorityChipStyle() {
  const { settings, resolvedMode } = useThemeSettings();
  return (priority: string) => {
    const level = priorityLevel(priority);
    // BR-34: high contrast keeps the escalation hues, darker or lighter.
    if (settings.highContrast || !level) {
      const tint = tintColors(priorityColor(priority.toUpperCase() as PriorityToken, resolvedMode, settings.highContrast));
      return { backgroundColor: tint.background, color: tint.text, borderColor: tint.border };
    }
    return { backgroundColor: `var(--pr-${level}-bg)`, color: `var(--pr-${level}-fg)` };
  };
}

export function PriorityBadge({ priority }: Readonly<{ priority: string }>) {
  const style = usePriorityChipStyle()(priority);
  const level = priorityLevel(priority);
  return (
    <span className="state-chip" data-priority={level} style={style}>
      {level && <PriorityIcon level={level} />}
      {statusLabel(priority)}
    </span>
  );
}

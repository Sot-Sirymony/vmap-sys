import './StateChip.css';
import { Ban, Circle, CircleAlert, CircleCheck, CircleDashed, CirclePause, CircleX, Clock, type LucideIcon } from 'lucide-react';
import { useThemeSettings } from '../../context/ThemeModeContext';
import type { StatusFamily } from '../../design/tokens';
import { currentLanguage, tr } from '../../i18n/translate';
import { statusColor, statusFamily, type StatusToken } from '../../theme';
import { tintColors } from './TintedChip';
import { ICON_SIZE } from '../../design/sizes';

/** BRD 25 §5.2 — one icon per meaning family, so status never rests on colour alone (D-25-5). */
export const STATUS_ICONS: Record<StatusFamily, LucideIcon> = {
  moving: CircleDashed,
  waiting: Clock,
  blocked: Ban,
  open: CircleAlert,
  declined: CircleX,
  done: CircleCheck,
  idle: Circle,
  held: CirclePause,
};

/** The family of any status string; unknown values read as "no state" (idle). */
export function familyOf(status: string): StatusFamily {
  return statusFamily(status.toUpperCase()) ?? 'idle';
}

/**
 * The fill for a status as a CSS value: the `--st-*` variable normally (so it
 * follows the mode with no re-render), or the high-contrast hue from theme.ts
 * when that mode is on, since the variables do not carry it (BR-34).
 */
export function useStatusFill() {
  const { settings, resolvedMode } = useThemeSettings();
  return (status: string) =>
    settings.highContrast
      ? statusColor(status.toUpperCase() as StatusToken, resolvedMode, true)
      : `var(--st-${familyOf(status)})`;
}

/** "IN_PROGRESS" → "In progress", translated. */
export function statusLabel(status: string): string {
  const words = status.replaceAll('_', ' ').toLowerCase();
  const sentence = words.charAt(0).toUpperCase() + words.slice(1);
  if (currentLanguage() === 'en') {
    return sentence;
  }
  // km.ts keys most statuses in Title Case ("In Progress"); try both.
  const title = words.replace(/\b\w/g, (letter) => letter.toUpperCase());
  const translated = tr(title);
  return translated === title ? tr(sentence) : translated;
}

type StatusChipProps = {
  status: string;
  /** `subtle` (tinted background, the default) or `outline` for dense tables. */
  variant?: 'subtle' | 'outline';
  /** Overrides the derived label, e.g. a domain-specific name for the status. */
  label?: string;
};

/** The colours of a status chip, in the current mode and contrast. */
export function useStatusChipStyle() {
  const { settings, resolvedMode } = useThemeSettings();
  return (status: string, variant: 'subtle' | 'outline' = 'subtle') => {
    const family = familyOf(status);
    const dashed = family === 'held' ? 'dashed' : 'solid';
    if (settings.highContrast) {
      const tint = tintColors(statusColor(status.toUpperCase() as StatusToken, resolvedMode, true));
      return {
        family,
        style: { backgroundColor: variant === 'outline' ? 'transparent' : tint.background, color: tint.text, borderColor: tint.border, borderStyle: dashed },
      };
    }
    const bordered = variant === 'outline' || family === 'held';
    return {
      family,
      style: {
        backgroundColor: variant === 'outline' ? 'transparent' : `var(--st-${family}-bg)`,
        color: `var(--st-${family}-fg)`,
        ...(bordered ? { borderColor: `var(--st-${family}-fg)`, borderStyle: dashed } : {}),
      },
    };
  };
}

/** BRD 25 §11, restyled by V122 — the status chip: soft colour + icon + label. */
export function StatusChip({ status, variant = 'subtle', label }: StatusChipProps) {
  const chip = useStatusChipStyle()(status, variant);
  const Icon = STATUS_ICONS[chip.family];
  return (
    <span className="state-chip" data-status-family={chip.family} style={chip.style}>
      <Icon size={ICON_SIZE.control} strokeWidth={2} aria-hidden="true" />
      {label ?? statusLabel(status)}
    </span>
  );
}

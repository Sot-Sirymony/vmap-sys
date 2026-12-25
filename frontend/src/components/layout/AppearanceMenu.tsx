import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Check, Contrast, Monitor, Moon, Settings2, Sun } from 'lucide-react';
import { useThemeSettings, type FontSize, type ThemeMode } from '../../context/ThemeModeContext';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

const MODE_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: tr('Light') },
  { value: 'dark', label: tr('Dark') },
  { value: 'system', label: tr('System') },
];

const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'small', label: tr('Small') },
  { value: 'medium', label: tr('Medium') },
  { value: 'large', label: tr('Large') },
];

const SUBHEADER_SX = { lineHeight: '30px', bgcolor: 'transparent' } as const;

const MODE_ICONS: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/**
 * A checkable row in the menu. The MenuItem itself is the control — role
 * `menuitemcheckbox` with `aria-checked` — and the Switch is presentational,
 * with pointer events off so a click can only ever be counted once.
 *
 * Doing it the other way round (an interactive Switch inside a clickable row)
 * needs the child's click stopped from bubbling, and leaves two focusable things
 * in one row for a keyboard user to tab through. This way the row is one stop,
 * Enter and Space toggle it, and screen readers announce the checked state.
 */
function ToggleRow({
  label,
  icon,
  checked,
  onToggle,
}: {
  label: string;
  icon: ReactNode;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <MenuItem role="menuitemcheckbox" aria-checked={checked} onClick={onToggle}>
      <ListItemIcon sx={{ minWidth: 28 }}>{icon}</ListItemIcon>
      <Typography variant="body2" sx={{ flexGrow: 1 }}>{label}</Typography>
      <Switch size="small" checked={checked} tabIndex={-1} disableRipple sx={{ pointerEvents: 'none' }} />
    </MenuItem>
  );
}

/**
 * Quick-access Appearance controls (FR-18.6, FR-39; V105 FR-105-29): mode,
 * text size and high contrast. Choices apply instantly and save to the user's
 * account (FR-39.6).
 *
 * This menu is deliberately the *shortcut*, not the whole surface — the full
 * page at /settings/appearance adds a live preview, which is what you want when
 * you're choosing rather than adjusting.
 */
export function AppearanceMenu() {
  const { settings, update } = useThemeSettings();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();

  const ModeIcon = MODE_ICONS[settings.mode];

  function check(active: boolean) {
    return <ListItemIcon sx={{ minWidth: 28 }}>{active && <Check size={ICON_SIZE.control} />}</ListItemIcon>;
  }

  return (
    <>
      <Tooltip title={tr('Appearance')}>
        <IconButton onClick={(event) => setAnchor(event.currentTarget)} aria-label={tr('Appearance settings')} size="small">
          <ModeIcon size={ICON_SIZE.nav} />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        slotProps={{ list: { dense: true }, paper: { sx: { maxHeight: '80vh', width: 268 } } }}
      >
        {/* V105 (FR-105-29, D-105-7): what people change during the day; the rest is on the Appearance page. */}
        <ListSubheader sx={SUBHEADER_SX}>{tr('Mode')}</ListSubheader>
        {MODE_OPTIONS.map((option) => (
          <MenuItem key={option.value} onClick={() => update({ mode: option.value })}>
            {check(settings.mode === option.value)}
            {option.label}
          </MenuItem>
        ))}

        <Divider />
        <ListSubheader sx={SUBHEADER_SX}>{tr('Text size')}</ListSubheader>
        {FONT_SIZE_OPTIONS.map((option) => (
          <MenuItem key={option.value} onClick={() => update({ fontSize: option.value })}>
            {check(settings.fontSize === option.value)}
            {option.label}
          </MenuItem>
        ))}

        <Divider />
        <ToggleRow
          label={tr('High contrast')}
          icon={<Contrast size={ICON_SIZE.control} />}
          checked={settings.highContrast}
          onToggle={() => update({ highContrast: !settings.highContrast })}
        />

        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            navigate('/settings/appearance');
          }}
        >
          <ListItemIcon sx={{ minWidth: 28 }}><Settings2 size={ICON_SIZE.control} /></ListItemIcon>
          <Typography variant="body2">{tr('All appearance settings…')}</Typography>
        </MenuItem>
      </Menu>
    </>
  );
}

import { useState } from 'react';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import { Check, Image as ImageIcon } from 'lucide-react';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { DEFAULT_SERENITY, SERENITY_LIGHTINGS, SERENITY_SCENES, type SerenitySettings } from '../../types/serenity';
import { serenityLightingLabels, serenitySceneLabels } from '../../utils/serenityLabels';

/**
 * BRD V146 (FR-146-35): the scene and its light in one press, from Today. It
 * saves at once. Without a scene to change (High contrast, an own Background
 * image) there is no button.
 */
export function SceneQuickButton() {
  const { settings, update, backgroundImage } = useThemeSettings();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (settings.interfaceStyle !== 'serenity' || settings.highContrast || backgroundImage !== null) return null;
  const serenity = { ...DEFAULT_SERENITY, ...settings.serenity };
  const choose = (change: Partial<SerenitySettings>) => {
    update({ serenity: { ...serenity, ...change } });
    setAnchor(null);
  };
  const row = (key: string, label: string, chosen: boolean, change: Partial<SerenitySettings>) => (
    <MenuItem key={key} role="menuitemradio" aria-checked={chosen} selected={chosen} onClick={() => choose(change)}>
      <ListItemIcon sx={{ minWidth: 28 }}>{chosen && <Check size={ICON_SIZE.control} aria-hidden />}</ListItemIcon>
      {label}
    </MenuItem>
  );
  return (
    <>
      <Tooltip title={tr('Scene and light')}>
        <IconButton aria-label={tr('Scene and light')} aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(event) => setAnchor(event.currentTarget)}>
          <ImageIcon size={ICON_SIZE.nav} />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { maxHeight: '80vh', minWidth: 220 } } }}>
        <ListSubheader role="presentation" sx={{ lineHeight: '32px', bgcolor: 'transparent' }}>{tr('Scene')}</ListSubheader>
        {SERENITY_SCENES.map((scene) => row(scene, serenitySceneLabels[scene], serenity.scene === scene, { scene }))}
        <ListSubheader role="presentation" sx={{ lineHeight: '32px', bgcolor: 'transparent' }}>{tr('Scene lighting')}</ListSubheader>
        {SERENITY_LIGHTINGS.map((lighting) => row(lighting, serenityLightingLabels[lighting], serenity.lighting === lighting, { lighting }))}
      </Menu>
    </>
  );
}

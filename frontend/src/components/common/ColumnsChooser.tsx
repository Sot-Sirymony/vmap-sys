import { useState } from 'react';
import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { Columns3 } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { Button } from './Button';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V48 (FR-48-15): the extra columns a table can show beyond its default six,
 * chosen here and remembered in this browser by the page.
 */
export function ColumnsChooser({ options, shown, onChange }: Readonly<{
  options: { key: string; label: string }[];
  shown: string[];
  onChange: (shown: string[]) => void;
}>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const toggle = (key: string) => onChange(shown.includes(key) ? shown.filter((item) => item !== key) : [...shown, key]);
  return (
    <>
      <Button className="columns-chooser" variant="secondary" startIcon={<Columns3 size={ICON_SIZE.control} aria-hidden />} aria-haspopup="menu"
        aria-expanded={anchor ? true : undefined} onClick={(event) => setAnchor(event.currentTarget)}>
        {shown.length > 0 ? tr('Columns ({count})', { count: shown.length }) : tr('Columns')}
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {options.map((option) => (
          <MenuItem key={option.key} role="menuitemcheckbox" aria-checked={shown.includes(option.key)} onClick={() => toggle(option.key)} dense>
            <Checkbox size="small" checked={shown.includes(option.key)} tabIndex={-1} disableRipple slotProps={{ input: { 'aria-hidden': true } }} />
            <ListItemText>{option.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

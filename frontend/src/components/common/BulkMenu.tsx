import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { ICON_SIZE } from '../../design/sizes';
import { Button } from './Button';

/** V103 (FR-103-09): one menu of the bulk bar; a choice applies at once. */
export function BulkMenu({ label, options, onChoose, disabled = false }: Readonly<{
  label: string;
  options: { value: string; label: string }[];
  onChoose: (value: string, label: string) => void;
  disabled?: boolean;
}>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button type="button" variant="secondary" aria-haspopup="menu" aria-expanded={anchor !== null} disabled={disabled}
        onClick={(event) => setAnchor(event.currentTarget)}>
        {label} <ChevronDown size={ICON_SIZE.inline} aria-hidden="true" />
      </Button>
      {anchor && (
        <Menu anchorEl={anchor} open onClose={() => setAnchor(null)}>
          {options.map((option) => (
            <MenuItem key={option.value} onClick={() => {
              setAnchor(null);
              onChoose(option.value, option.label);
            }}>
              {option.label}
            </MenuItem>
          ))}
        </Menu>
      )}
    </>
  );
}

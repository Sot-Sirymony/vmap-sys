import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { Maximize2 } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useStoredState } from '../../hooks/useStoredState';
import { tr } from '../../i18n/translate';
import type { ViewChoice } from './ColumnsChooser';
import { ProgressBar } from './ProgressBar';

/** V144 (FR-144-16): opens the same window as the title. Not an eye: beside it the eye hides the record (V102.1). */
export function ViewRecordButton({ label, onClick, className }: Readonly<{ label: string; onClick: () => void; className?: string }>) {
  return (
    <Tooltip title={label}>
      <IconButton size="small" className={className} aria-label={label} onClick={onClick}>
        <Maximize2 size={ICON_SIZE.control} aria-hidden="true" />
      </IconButton>
    </Tooltip>
  );
}

export function ProgressCell({ value }: Readonly<{ value: number }>) {
  return (
    <span className="list-progress">
      <ProgressBar value={value} />
      <span>{value}%</span>
    </span>
  );
}

export type ListDensity = 'standard' | 'compact';

/**
 * V144 (FR-144-27), V145 (FR-145-24): Standard or Compact rows of one list, kept on this device. Until chosen,
 * Appearance decides. It stands in the Columns menu, so the toolbar stays on one line (FR-98-03).
 */
export function useListDensity(list: string, appearanceCompact: boolean): { density: ListDensity | null; choice: ViewChoice } {
  const [density, setDensity] = useStoredState<ListDensity | null>(`vms-density-${list}`, null);
  return {
    density,
    choice: {
      label: tr('Table density'),
      value: density ?? (appearanceCompact ? 'compact' : 'standard'),
      options: [{ value: 'standard', label: tr('Standard') }, { value: 'compact', label: tr('Compact') }],
      onChange: (value) => setDensity(value as ListDensity),
    },
  };
}

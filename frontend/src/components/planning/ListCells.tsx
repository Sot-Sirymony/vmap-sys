import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { Maximize2 } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useStoredState } from '../../hooks/useStoredState';
import { tr } from '../../i18n/translate';
import type { ViewChoice } from '../common/ColumnsChooser';
import { initialsOf } from '../common/OwnerInitials';
import { ProgressBar } from '../common/ProgressBar';

/** V144 (FR-144-16, FR-144-23): opens the same window as the title. Not an eye: beside it the eye hides the record (V102.1). */
export function ViewButton({ label, onClick, className }: Readonly<{ label: string; onClick: () => void; className?: string }>) {
  return (
    <Tooltip title={label}>
      <IconButton size="small" className={className} aria-label={label} onClick={onClick}>
        <Maximize2 size={ICON_SIZE.control} aria-hidden="true" />
      </IconButton>
    </Tooltip>
  );
}

/** V144 (FR-144-21): the initials are decoration; the name says who. */
export function OwnerCell({ owner }: Readonly<{ owner: string }>) {
  return (
    <span className="task-owner">
      <span className="owner-initials" aria-hidden="true">{initialsOf(owner)}</span>
      <span>{owner}</span>
    </span>
  );
}

export function ProgressCell({ value }: Readonly<{ value: number }>) {
  return (
    <span className="task-progress">
      <ProgressBar value={value} />
      <span>{value}%</span>
    </span>
  );
}

export type ListDensity = 'standard' | 'compact';

/**
 * V144 (FR-144-27): Standard or Compact rows, kept on this device. Until chosen, Appearance decides. It stands in the
 * Columns menu, so the toolbar stays on one line (FR-98-03).
 */
export function useListDensity(page: string, appearanceCompact: boolean): { className: string; choice: ViewChoice } {
  const [density, setDensity] = useStoredState<ListDensity | null>(`vms-density-${page}`, null);
  return {
    className: `planning-list-card${density ? ` planning-list-card--${density}` : ''}`,
    choice: {
      label: tr('Table density'),
      value: density ?? (appearanceCompact ? 'compact' : 'standard'),
      options: [{ value: 'standard', label: tr('Standard') }, { value: 'compact', label: tr('Compact') }],
      onChange: (value) => setDensity(value as ListDensity),
    },
  };
}

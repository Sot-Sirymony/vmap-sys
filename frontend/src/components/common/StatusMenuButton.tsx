import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { statusColor } from '../../theme';
import type { WorkStatus } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { BlockerReasonDialog } from '../record-detail/BlockerReasonDialog';
import { StatusBadge } from './StatusBadge';

/** The order of the phone's status sheet (V86). */
const STATUSES: WorkStatus[] = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'BLOCKED', 'COMPLETED', 'PAUSED'];

/**
 * V100 (FR-100-18, FR-100-19): the status in a list on a computer. A press
 * opens the choices of the phone's status sheet, in the same order. With
 * `onBlock` (a task), Blocked asks for the reason before anything is saved;
 * the dialog stays open and says why when that is refused.
 */
export function StatusMenuButton({ status, title, blockerReason, onStatus, onBlock }: Readonly<{
  status: WorkStatus;
  title: string;
  blockerReason?: string | null;
  onStatus: (next: WorkStatus) => void;
  onBlock?: (reason: string) => Promise<void>;
}>) {
  const { settings, resolvedMode } = useThemeSettings();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [asking, setAsking] = useState(false);

  function choose(next: WorkStatus) {
    setAnchor(null);
    if (next === status) return;
    if (next === 'BLOCKED' && onBlock) setAsking(true);
    else onStatus(next);
  }

  return (
    <>
      <button type="button" className="record-status-button status-menu-button" data-row-action="s" aria-haspopup="menu" aria-expanded={anchor !== null}
        aria-label={tr('Status of {title}: {status}. Change it', { title, status: workStatusLabels[status] })}
        onClick={(event) => setAnchor(event.currentTarget)}>
        <StatusBadge status={status} />
        <ChevronDown size={ICON_SIZE.inline} aria-hidden="true" />
      </button>
      {anchor && (
        <Menu anchorEl={anchor} open onClose={() => setAnchor(null)}>
          {STATUSES.map((option) => (
            <MenuItem key={option} selected={option === status} onClick={() => choose(option)}>
              <span className="status-dot" style={{ backgroundColor: statusColor(option, resolvedMode, settings.highContrast) }} aria-hidden="true" />
              {workStatusLabels[option]}
              {option === status && <span className="status-menu-now">{tr('(now)')}</span>}
            </MenuItem>
          ))}
        </Menu>
      )}
      {asking && onBlock && (
        <BlockerReasonDialog initial={blockerReason ?? ''} onCancel={() => setAsking(false)}
          onSave={async (reason) => {
            await onBlock(reason);
            setAsking(false);
          }} />
      )}
    </>
  );
}

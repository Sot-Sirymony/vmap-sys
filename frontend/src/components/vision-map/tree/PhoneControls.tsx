import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import TextField from '@mui/material/TextField';
import { useThemeSettings } from '../../../context/ThemeModeContext';
import { tr } from '../../../i18n/translate';
import { statusColor, type StatusToken } from '../../../theme';
import { Button } from '../../common/Button';
import { BottomSheet } from '../../common/BottomSheet';
import { tintColors } from '../../common/TintedChip';
import { DREAM_STATUSES, WORK_STATUSES } from './TreeRowParts';
import { ICON_SIZE } from '../../../design/sizes';

const PROGRESS_STEPS = [0, 25, 50, 75, 100];

function statusLabel(value: string, dreamRow: boolean): string {
  return (dreamRow ? DREAM_STATUSES : WORK_STATUSES).find((option) => option.value === value)?.label ?? value;
}

/**
 * V85 (FR-85-12): on a phone the row's status is a chip, in words with its
 * colour dot, at least 44px tall. A tap opens the status sheet.
 */
export function PhoneStatusChip({ value, dreamRow, title, onOpen }: {
  value: string;
  dreamRow: boolean;
  title: string;
  onOpen: () => void;
}) {
  const { settings, resolvedMode } = useThemeSettings();
  const hue = statusColor(value as StatusToken, resolvedMode, settings.highContrast);
  const tint = tintColors(hue);
  const label = statusLabel(value, dreamRow);
  return (
    <button type="button" className="map-status map-status-chip" onClick={onOpen}
      aria-haspopup="dialog" aria-label={tr('Status of {title}: {status}. Change it', { title, status: label })}
      style={{ backgroundColor: tint.background, color: tint.text, borderColor: tint.border }}>
      <span className="status-dot" style={{ backgroundColor: hue }} aria-hidden="true" />
      {label}
      <ChevronDown size={ICON_SIZE.inline} aria-hidden="true" />
    </button>
  );
}

export type StatusSheetTarget = {
  title: string;
  value: string;
  dreamRow: boolean;
  /** Set for a task: it takes its progress here, and Blocked asks for the reason. */
  task?: { progress: number; blockerReason?: string | null };
};

/**
 * V85 (FR-85-12 to FR-85-14): the status as large buttons; for a task, the
 * progress as 0 / 25 / 50 / 75 / 100% buttons and a box for any number.
 * Blocked on a task asks what is blocking it before anything is saved.
 */
export function PhoneStatusSheet({ target, onClose, onStatus, onBlock, onProgress }: {
  target: StatusSheetTarget | null;
  onClose: () => void;
  onStatus: (status: string) => void;
  onBlock: (reason: string) => void;
  onProgress: (percent: number) => void;
}) {
  const { settings, resolvedMode } = useThemeSettings();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const [percent, setPercent] = useState('');

  useEffect(() => {
    setAsking(false);
    setTried(false);
    setReason(target?.task?.blockerReason ?? '');
    setPercent(target?.task ? String(Math.round(target.task.progress)) : '');
  }, [target]);

  if (!target) return null;
  const options = target.dreamRow ? DREAM_STATUSES : WORK_STATUSES;
  const hue = (status: string) => statusColor(status as StatusToken, resolvedMode, settings.highContrast);

  function choose(status: string) {
    if (status === 'BLOCKED' && target?.task) {
      setAsking(true);
      return;
    }
    onStatus(status);
  }

  function saveBlocked() {
    setTried(true);
    if (reason.trim()) onBlock(reason.trim());
  }

  function setOwnPercent() {
    const next = Number(percent);
    if (percent.trim() !== '' && Number.isFinite(next) && next >= 0 && next <= 100) onProgress(Math.round(next));
  }

  const missingReason = tried && !reason.trim();
  return (
    <BottomSheet open title={asking ? tr('What is blocking it?') : tr('Change status')} onClose={onClose}>
      <p className="phone-sheet-subject">{target.title}</p>
      {asking ? (
        <div className="phone-sheet-block">
          <TextField
            label={tr('Blocker reason')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            multiline
            minRows={2}
            fullWidth
            autoFocus
            error={missingReason}
            helperText={missingReason ? tr('Say what is blocking it, so you know what to fix.') : tr('For example: waiting for the library card.')}
          />
          <div className="phone-sheet-actions">
            <Button variant="secondary" onClick={() => setAsking(false)}>{tr('Back')}</Button>
            <Button onClick={saveBlocked}>{tr('Mark as blocked')}</Button>
          </div>
        </div>
      ) : (
        <>
          <div className="phone-sheet-choices" role="group" aria-label={tr('Status')}>
            {options.map((option) => (
              <button key={option.value} type="button" className="phone-sheet-choice" aria-pressed={option.value === target.value}
                onClick={() => choose(option.value)}>
                <span className="status-dot" style={{ backgroundColor: hue(option.value) }} aria-hidden="true" />
                {option.label}
                {option.value === target.value && <span className="phone-sheet-now">{tr('(now)')}</span>}
              </button>
            ))}
          </div>
          {target.task && (
            <>
              <h3 className="phone-sheet-heading">{tr('Progress')}</h3>
              <div className="phone-sheet-progress" role="group" aria-label={tr('Progress')}>
                {PROGRESS_STEPS.map((step) => (
                  <button key={step} type="button" className="phone-sheet-choice phone-sheet-choice--small"
                    aria-pressed={Math.round(target.task?.progress ?? -1) === step} onClick={() => onProgress(step)}>
                    {step}%
                  </button>
                ))}
              </div>
              <div className="phone-sheet-own">
                <TextField
                  label={tr('Or type a number (0 to 100)')}
                  type="number"
                  value={percent}
                  onChange={(event) => setPercent(event.target.value)}
                  slotProps={{ htmlInput: { min: 0, max: 100, inputMode: 'numeric' } }}
                  size="small"
                />
                <Button variant="secondary" onClick={setOwnPercent}>{tr('Set')}</Button>
              </div>
            </>
          )}
        </>
      )}
    </BottomSheet>
  );
}

export type MoveTarget = { id: number; label: string };

/** V85 (FR-85-15): Move to… lists the other goals (for a step) or steps (for a task) of this dream. */
export function MoveToSheet({ open, title, targets, onPick, onClose }: {
  open: boolean;
  title: string;
  targets: MoveTarget[];
  onPick: (target: MoveTarget) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet open={open} title={tr('Move to…')} onClose={onClose}>
      <p className="phone-sheet-subject">{title}</p>
      {targets.length === 0 ? (
        <p className="map-meta">{tr('There is nowhere else to move it in this dream.')}</p>
      ) : (
        <div className="phone-sheet-choices phone-sheet-choices--list">
          {targets.map((target) => (
            <button key={target.id} type="button" className="phone-sheet-choice" onClick={() => onPick(target)}>{target.label}</button>
          ))}
        </div>
      )}
    </BottomSheet>
  );
}

type StatusSheetHandlers = {
  onStatus: (status: string) => void;
  onBlock?: (reason: string) => void;
  onProgress?: (percent: number) => void;
};

/**
 * V86 (FR-86-03): the V85 status sheet for any page. `open` shows it for one record;
 * a choice closes it and calls the page's own handler, which keeps the page's rules.
 * Blocked asks for a reason only when the page gives `onBlock`.
 */
export function usePhoneStatusSheet() {
  const [state, setState] = useState<{ target: StatusSheetTarget; handlers: StatusSheetHandlers } | null>(null);
  function close(then?: (handlers: StatusSheetHandlers, target: StatusSheetTarget) => void) {
    const current = state;
    setState(null);
    if (current && then) then(current.handlers, current.target);
  }
  const sheet = (
    <PhoneStatusSheet
      target={state?.target ?? null}
      onClose={() => close()}
      onStatus={(status) => close((handlers, target) => { if (status !== target.value) handlers.onStatus(status); })}
      onBlock={(reason) => close((handlers) => handlers.onBlock?.(reason))}
      onProgress={(percent) => close((handlers) => handlers.onProgress?.(percent))}
    />
  );
  return {
    open: (target: StatusSheetTarget, handlers: StatusSheetHandlers) => setState({ target, handlers }),
    sheet,
  };
}

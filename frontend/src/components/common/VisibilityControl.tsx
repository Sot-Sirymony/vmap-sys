import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { setVisibility } from '../../api/visibilityApi';
import { useAuth } from '../../context/AuthContext';
import { useOptionalToast } from '../../context/ToastContext';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { PlanRecordKind } from '../../types/vision';
import { kindWord, visibilityMessage, type Hideable } from '../../utils/visibility';

export type VisibilityTarget = {
  kind: PlanRecordKind;
  record: Hideable & { id: number; title?: string; name?: string; archived?: boolean };
  /** Loads the page again after a change. */
  onChanged: () => unknown;
};

/** V102.1: hides or shows one record, with what went with it and Undo. V122: also used by the menu of a Vision Map row. */
export function useVisibilityChange(onChanged: () => unknown) {
  const { token } = useAuth();
  const { showToast } = useOptionalToast();
  const [busy, setBusy] = useState(false);

  async function change(targetKind: PlanRecordKind, id: number, hidden: boolean) {
    if (!token) return;
    setBusy(true);
    try {
      const result = await setVisibility(token, targetKind, id, hidden);
      await onChanged();
      showToast(visibilityMessage(targetKind, result), {
        action: {
          label: tr('Undo'),
          onClick: () => void setVisibility(token, targetKind, id, !hidden).then(() => onChanged())
            .catch(() => showToast(tr('Unable to change what is shown.'), { kind: 'error' })),
        },
        untilPageChange: true,
      });
    } catch {
      showToast(tr('Unable to change what is shown.'), { kind: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return { change, busy };
}

/**
 * V102.1: the eye of one record. An open eye hides it, a crossed eye shows it. A record hidden only because of a parent
 * says which one and offers to show that one; an archived record has no eye (FR-102.1-05, FR-102.1-10).
 */
export function VisibilityControl({ kind, record, onChanged }: Readonly<VisibilityTarget>) {
  const { change, busy } = useVisibilityChange(onChanged);
  if (record.archived) return null;
  const by = record.hiddenBy;
  const fromParent = Boolean(by && (by.kind !== kind || by.id !== record.id));
  const title = record.title ?? record.name ?? '';

  let control;
  if (by && fromParent) {
    control = (
      <>
        <span className="hidden-mark">{tr('Hidden with {kind} {code}', { kind: kindWord(by.kind), code: by.code })}</span>
        <button type="button" className="hidden-show" disabled={busy} onClick={() => void change(by.kind, by.id, false)}>
          {tr('Show {kind} {code}', { kind: kindWord(by.kind), code: by.code })}
        </button>
      </>
    );
  } else {
    const hidden = Boolean(record.hidden);
    const label = tr(hidden ? 'Show {title}' : 'Hide {title}', { title });
    const Icon = hidden ? EyeOff : Eye;
    control = (
      <>
        {hidden && <span className="hidden-mark">{tr('Hidden')}</span>}
        <Tooltip title={label} arrow>
          <IconButton size="small" className="visibility-eye" aria-label={label} disabled={busy}
            onClick={() => void change(kind, record.id, !hidden)}>
            <Icon size={ICON_SIZE.control} aria-hidden />
          </IconButton>
        </Tooltip>
      </>
    );
  }

  return (
    // The control sits in rows and cards that open on a press of their own.
    <span className="visibility" data-out-of-view={by || record.hidden ? 'true' : undefined}
      onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} role="presentation">
      {control}
    </span>
  );
}

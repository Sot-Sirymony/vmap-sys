import { useState, type MouseEvent } from 'react';
import { MoreVertical } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import { ConfirmDialog } from './ConfirmDialog';
import { VisibilityControl, type VisibilityTarget } from './VisibilityControl';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

const DEFAULT_CONFIRM_MESSAGE = 'Archive this record? You can bring it back later with "Show archived".';
const DEFAULT_DELETE_MESSAGE = 'Permanently delete this record and everything under it? This cannot be undone.';

type RowActionsMenuProps = {
  onEdit: () => void;
  /** V94: resolves when it is archived, or rejects with the reason, which the question then shows. */
  onArchive: () => Promise<unknown>;
  /** When set and `archived` is true, the menu offers Restore instead of Edit/Archive. */
  /** V120 (FR-120-11): return the promise, and the row shows that it is working. */
  onRestore?: () => unknown;
  /**
   * When set and `archived` is true, the menu also offers "Delete permanently",
   * gated behind a strong confirmation. Only archived records can be deleted.
   */
  onDeletePermanently?: () => Promise<unknown>;
  archived?: boolean;
  /**
   * Confirmation text shown before archiving. A function may fetch it lazily
   * (e.g. cascade counts from the archive-impact endpoint). Falls back to a
   * generic message. V102 (FR-102-09): `false` archives with this one press,
   * for a record with nothing under it, because Undo follows.
   */
  confirmArchive?: false | string | (() => Promise<string>);
  /** Confirmation text shown before permanently deleting, or a function that fetches it (FR-102-10). Falls back to a generic warning. */
  confirmDelete?: string | (() => Promise<string>);
  /**
   * Extra menu items shown (for a live record) above Edit — e.g. "Add goal" on a
   * dream, which jumps to creating its child. Hidden once archived, where the
   * only sensible actions are restore/delete.
   */
  extraActions?: { label: string; onClick: () => void }[];
  label?: string;
  /** V102.1: the record's eye, before the menu. */
  visibility?: VisibilityTarget;
};

export function RowActionsMenu({ onEdit, onArchive, onRestore, onDeletePermanently, archived = false, confirmArchive, confirmDelete, extraActions = [], label = tr('Row actions'), visibility }: RowActionsMenuProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);

  const { showToast } = useOptionalToast();
  // V120 (FR-120-11): an action with no question of its own shows on the row's menu button.
  const [working, setWorking] = useState(false);

  async function run(action: () => unknown) {
    setWorking(true);
    try {
      await action();
    } finally {
      setWorking(false);
    }
  }

  function handleOpen(event: MouseEvent<HTMLElement>) {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
  }

  function handleClose() {
    setAnchorEl(null);
  }

  async function handleDeleteClick() {
    handleClose();
    setDeleteMessage(typeof confirmDelete === 'string' ? confirmDelete : DEFAULT_DELETE_MESSAGE);
    if (typeof confirmDelete === 'function') {
      const message = await confirmDelete();
      // Not when the question was closed before the numbers came.
      setDeleteMessage((current) => (current === null ? null : message));
    }
  }

  async function handleArchiveClick() {
    handleClose();
    if (confirmArchive === false) {
      try {
        await run(onArchive);
      } catch (error) {
        showToast(error instanceof Error ? error.message : tr('Unable to archive.'), { kind: 'error' });
      }
      return;
    }
    if (typeof confirmArchive === 'function') {
      // Show the dialog immediately with the fallback text, then swap in the
      // fetched message so a slow impact call never blocks the dialog.
      setConfirmMessage(DEFAULT_CONFIRM_MESSAGE);
      try {
        setConfirmMessage(await confirmArchive());
      } catch {
        // Keep the fallback message if the impact fetch fails.
      }
    } else {
      setConfirmMessage(confirmArchive ?? DEFAULT_CONFIRM_MESSAGE);
    }
  }

  return (
    <>
      {visibility && <VisibilityControl {...visibility} />}
      <IconButton size="small" onClick={handleOpen} aria-label={label} disabled={working} aria-busy={working || undefined}>
        {working ? <CircularProgress size={ICON_SIZE.control} aria-label={tr('Working...')} /> : <MoreVertical size={ICON_SIZE.control} />}
      </IconButton>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
        {archived ? ([
          onRestore && <MenuItem key="restore" onClick={() => { handleClose(); void run(onRestore); }}>{tr('Restore')}</MenuItem>,
          // FR-102-10: apart from Restore, so one is not pressed for the other.
          onRestore && onDeletePermanently && <Divider key="apart" />,
          onDeletePermanently && (
            <MenuItem
              key="delete"
              onClick={() => void handleDeleteClick()}
              sx={{ color: 'error.main' }}
            >
              {tr('Delete permanently')}
            </MenuItem>
          ),
        ]) : ([
          ...extraActions.map((action) => (
            <MenuItem key={action.label} onClick={() => { handleClose(); action.onClick(); }}>{action.label}</MenuItem>
          )),
          <MenuItem key="edit" onClick={() => { handleClose(); onEdit(); }}>{tr('Edit')}</MenuItem>,
          <MenuItem key="archive" onClick={() => void handleArchiveClick()}>{tr('Archive')}</MenuItem>,
        ])}
      </Menu>
      {confirmMessage !== null && (
        <ConfirmDialog
          title={tr('Confirm archive')}
          message={tr(confirmMessage)}
          confirmLabel={tr('Archive')}
          busyLabel={tr('Archiving...')}
          onConfirm={onArchive}
          onClose={() => setConfirmMessage(null)}
        />
      )}
      {deleteMessage !== null && onDeletePermanently && (
        <ConfirmDialog
          title={tr('Delete permanently')}
          message={tr(deleteMessage)}
          confirmLabel={tr('Delete permanently')}
          danger
          busyLabel={tr('Deleting...')}
          onConfirm={onDeletePermanently}
          onClose={() => setDeleteMessage(null)}
        />
      )}
    </>
  );
}

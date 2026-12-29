import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { X } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';

/** V138: what somebody wrote, under their name. */
export function CommentText({ from, body }: Readonly<{ from: string; body: string }>) {
  return (
    <>
      <strong>{from}</strong>
      <span className="record-activity-note">{body}</span>
    </>
  );
}

/** V138 (FR-138-03). */
export function RemoveComment({ onRemove }: Readonly<{ onRemove: () => void }>) {
  return (
    <Tooltip title={tr('Remove comment')}>
      <IconButton size="small" className="record-comment-remove" aria-label={tr('Remove comment')} onClick={onRemove}>
        <X size={ICON_SIZE.inline} aria-hidden />
      </IconButton>
    </Tooltip>
  );
}

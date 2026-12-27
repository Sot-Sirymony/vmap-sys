import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { CheckCircle2, Circle, CircleDot } from 'lucide-react';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ClarityState, DreamPart, Priority } from '../../types/vision';
import { Button } from '../common/Button';
import { PART_EXAMPLES, PART_FIELD_IDS, PART_HINTS, PART_LABELS, STATE_LABELS } from './dreamClarity';
import { PrioritySelect } from './parts';
import { ICON_SIZE } from '../../design/sizes';

type Props = {
  part: DreamPart;
  value: string;
  state: ClarityState;
  /** The text being typed, while the part is a field (FR-56-02). */
  editing: string | null;
  saving: boolean;
  /** "Saved" with Undo, for 10 seconds after a save (FR-56-02). */
  saved: boolean;
  failed?: string | null;
  /** FR-56-15: how far away the date is, already in words. */
  dateLine?: ReactNode;
  onStartEdit: () => void;
  onEditChange: (text: string) => void;
  onCommit: () => void;
  onCancelEdit: () => void;
  onUndo: () => void;
  onRetry: () => void;
  onPriority: (priority: Priority) => void;
  /** The question for this part, or Answer a question without AI (FR-56-07, FR-56-10). */
  children?: ReactNode;
};

const STATE_ICONS: Record<ClarityState, ReactNode> = {
  CLEAR: <CheckCircle2 size={ICON_SIZE.inline} aria-hidden />,
  COULD_BE_CLEARER: <CircleDot size={ICON_SIZE.inline} aria-hidden />,
  MISSING: <Circle size={ICON_SIZE.inline} aria-hidden />,
};
const STATE_COLORS: Record<ClarityState, string> = { CLEAR: 'var(--tint-positive-fg)', COULD_BE_CLEARER: 'var(--tint-warning-fg)', MISSING: 'text.secondary' };

/**
 * V56 (FR-56-01, FR-56-02, FR-56-05): one part of the dream card: its label,
 * its value or "Not written yet", its state in words (never colour alone,
 * NFR-56-02) and, when not clear, one hint with an example linked to the
 * field. Tap or Enter turns the value into a field; it saves when focus
 * leaves it, or on Enter for a one-line part.
 */
export function DreamPartRow({ part, value, state, editing, saving, saved, failed, dateLine, onStartEdit, onEditChange, onCommit,
  onCancelEdit, onUndo, onRetry, onPriority, children }: Readonly<Props>) {
  const id = PART_FIELD_IDS[part];
  const hintId = `${id}-hint`;
  const labelId = `${id}-label`;
  const clear = state === 'CLEAR';
  const singleLine = part === 'TITLE' || part === 'TARGET_DATE';
  const shown = part === 'TARGET_DATE' && value ? formatDate(new Date(`${value}T00:00:00`)) : value;

  function field() {
    if (part === 'PRIORITY') {
      return <PrioritySelect id={id} value={(value || 'MEDIUM') as Priority} onChange={onPriority} />;
    }
    if (editing === null) {
      return (
        <Box component="button" type="button" id={id} onClick={onStartEdit} aria-labelledby={`${labelId} ${id}`}
          aria-describedby={clear ? undefined : hintId}
          sx={{ display: 'block', width: '100%', textAlign: 'left', font: 'inherit', color: value ? 'text.primary' : 'text.secondary',
            bgcolor: 'transparent', border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', px: 1.25, py: 1, cursor: 'text',
            overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', '&:hover': { borderColor: 'text.secondary' } }}>
          {shown || tr('Not written yet')}
        </Box>
      );
    }
    return (
      <TextField id={`${id}-input`} size="small" fullWidth autoFocus value={editing} type={part === 'TARGET_DATE' ? 'date' : 'text'}
        multiline={!singleLine} minRows={singleLine ? undefined : 2}
        slotProps={{
          htmlInput: { maxLength: part === 'TITLE' ? 220 : 3000, 'aria-labelledby': labelId, 'aria-describedby': clear ? undefined : hintId },
          inputLabel: { shrink: true },
        }}
        onChange={(event) => onEditChange(event.target.value)}
        onBlur={onCommit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && singleLine) {
            event.preventDefault();
            onCommit();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            onCancelEdit();
          }
        }} />
    );
  }

  return (
    <Box component="section" aria-labelledby={labelId} sx={{ display: 'grid', gap: 0.75, py: 1.25, borderTop: 1, borderColor: 'divider' }}
      data-testid={`dream-part-${part}`}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography id={labelId} variant="subtitle2" component="h3">{tr(PART_LABELS[part])}</Typography>
        <Typography variant="caption" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: STATE_COLORS[state], fontWeight: 600 }}
          data-testid={`dream-part-${part}-state`}>
          {STATE_ICONS[state]}{tr(STATE_LABELS[state])}
        </Typography>
      </Box>
      {field()}
      {dateLine}
      {!clear && (
        <Typography id={hintId} variant="caption" color="text.secondary" component="p" sx={{ m: 0 }}>
          {tr(PART_HINTS[part])}{' '}
          <Box component="em" sx={{ fontStyle: 'italic' }}>{tr('Example: {example}', { example: tr(PART_EXAMPLES[part]) })}</Box>
        </Typography>
      )}
      {saving && <Typography variant="caption" color="text.secondary" role="status">{tr('Saving…')}</Typography>}
      {saved && !saving && (
        <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" color="success.main">{tr('Saved')}</Typography>
          <Button variant="text" onClick={onUndo}>{tr('Undo')}</Button>
        </Box>
      )}
      {failed && (
        <Alert severity="error" action={<Button variant="text" onClick={onRetry}>{tr('Try again')}</Button>}>{failed}</Alert>
      )}
      {children}
    </Box>
  );
}

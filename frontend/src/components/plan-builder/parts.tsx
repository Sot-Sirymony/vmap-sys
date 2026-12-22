import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Collapse from '@mui/material/Collapse';
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, Lock, LockOpen, MoreVertical, RefreshCw, Trash2 } from 'lucide-react';
import Menu from '@mui/material/Menu';
import { tr } from '../../i18n/translate';
import type { Priority, RefineAction } from '../../types/vision';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { type FixField, fieldId } from './problems';
import { useOpenOnFocus } from './focus';
import { ICON_SIZE } from '../../design/sizes';

/** Questions to think through at each stage: the program's own prompts, so the guide works without AI (PB-FR-05). */
export function Prompts({ questions }: { questions: string[] }) {
  return (
    <Box component="ul" sx={{ m: 0, pl: 2.5, color: 'text.secondary' }}>
      {questions.map((question) => (
        <Typography component="li" variant="body2" key={question}>{tr(question)}</Typography>
      ))}
    </Box>
  );
}

/** PB-FR-22: what the participant can do to arrange a new item before adding it; a missing action is not offered. */
export type ArrangeActions = { onUp?: () => void; onDown?: () => void; onMerge?: () => void; onSplit?: () => void };

function ArrangeMenu({ name, actions }: { name: string; actions: ArrangeActions }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const items: [string, (() => void) | undefined][] = [
    ['Move up', actions.onUp], ['Move down', actions.onDown], ['Merge with the next one', actions.onMerge], ['Split into two', actions.onSplit],
  ];
  if (items.every(([, action]) => !action)) {
    return null;
  }
  return (
    <>
      <IconButton size="small" aria-label={tr('Arrange {title}', { title: name })} aria-haspopup="menu"
        onClick={(event) => setAnchor(event.currentTarget)}>
        <MoreVertical size={ICON_SIZE.control} />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        {items.filter(([, action]) => action).map(([label, action]) => (
          <MenuItem key={label} onClick={() => { setAnchor(null); action?.(); }}>{tr(label)}</MenuItem>
        ))}
      </Menu>
    </>
  );
}

/**
 * One new or existing item. Existing items are shown, never changed. An AI
 * suggestion can be locked so refining leaves it alone (PB-FR-20), or swapped
 * for another option (PB-FR-21).
 */
export function ItemCard({ title, fromAi, existing, edited, locked, onToggleLock, onAnother, busy, onRemove, arrange, children,
  number, badges, keepToggle }: {
  title: string;
  /** V58 (FR-58-11): the item's place, shown as "Goal {n}", with Move up and Move down beside it. */
  number?: string;
  /** V58 (FR-58-07): chips such as Stretch. */
  badges?: ReactNode;
  /** V58 (FR-58-08): Keep as a labelled toggle instead of the lock icon. */
  keepToggle?: boolean;
  fromAi?: boolean;
  existing?: boolean;
  edited?: boolean;
  locked?: boolean;
  onToggleLock?: () => void;
  onAnother?: () => void;
  busy?: boolean;
  onRemove?: () => void;
  arrange?: ArrangeActions;
  children?: ReactNode;
}) {
  const name = title || tr('this item');
  return (
    <Box sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)',
      bgcolor: existing ? 'action.hover' : 'background.paper' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        {number && <Typography variant="caption" sx={{ fontWeight: 700 }}>{number}</Typography>}
        {existing && <Chip size="small" variant="outlined" label={tr('Already in your plan')} />}
        {badges}
        {fromAi && <Chip size="small" label={tr('AI suggestion')} />}
        {fromAi && edited && <Chip size="small" variant="outlined" label={tr('Edited')} />}
        {existing && <Typography variant="body2" sx={{ fontWeight: 600 }}>{title}</Typography>}
        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {onAnother && (
            <MuiButton size="small" disabled={busy} startIcon={<RefreshCw size={ICON_SIZE.inline} />} onClick={onAnother}>
              {tr('Another option')}
            </MuiButton>
          )}
          {arrange && number && (
            <Box sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
              <IconButton size="small" disabled={!arrange.onUp} aria-label={tr('Move {title} up', { title: name })} onClick={arrange.onUp}>
                <ArrowUp size={ICON_SIZE.control} />
              </IconButton>
              <IconButton size="small" disabled={!arrange.onDown} aria-label={tr('Move {title} down', { title: name })} onClick={arrange.onDown}>
                <ArrowDown size={ICON_SIZE.control} />
              </IconButton>
            </Box>
          )}
          {onToggleLock && keepToggle && (
            <MuiButton size="small" variant={locked ? 'contained' : 'outlined'} aria-pressed={!!locked} startIcon={locked ? <Lock size={ICON_SIZE.inline} /> : undefined}
              onClick={onToggleLock}>
              {locked ? tr('Kept') : tr('Keep')}
            </MuiButton>
          )}
          {onToggleLock && !keepToggle && (
            <IconButton size="small" aria-pressed={!!locked} color={locked ? 'primary' : 'default'}
              aria-label={locked ? tr('Unlock {title}', { title: name }) : tr('Keep {title} when refining', { title: name })}
              onClick={onToggleLock}>
              {locked ? <Lock size={ICON_SIZE.control} /> : <LockOpen size={ICON_SIZE.control} />}
            </IconButton>
          )}
          {arrange && <ArrangeMenu name={name} actions={arrange} />}
          {onRemove && (
            <IconButton size="small" aria-label={tr('Remove {title}', { title: name })} onClick={onRemove}>
              <Trash2 size={ICON_SIZE.control} />
            </IconButton>
          )}
        </Box>
      </Box>
      {children}
    </Box>
  );
}

export function PrioritySelect({ value, onChange, id }: { value: Priority; onChange: (value: Priority) => void; id?: string }) {
  return (
    <TextField select size="small" label={tr('Priority')} value={value} id={id} onChange={(event) => onChange(event.target.value as Priority)}>
      {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((priority) => (
        <MenuItem key={priority} value={priority}>{tr(priority.charAt(0) + priority.slice(1).toLowerCase())}</MenuItem>
      ))}
    </TextField>
  );
}

export function DateField({ label, value, onChange, id, helperText, name }: {
  label: string;
  value?: string | null;
  onChange: (value: string | null) => void;
  id?: string;
  helperText?: string;
  /** What the date is of, said to screen readers when many dates share one list. */
  name?: string;
}) {
  return (
    <TextField size="small" type="date" label={tr(label)} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}
      id={id} helperText={helperText}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: name ? { 'aria-label': `${tr(label)}: ${name}` } : undefined }} />
  );
}

/**
 * V53 (NFR-53-02): a folded section opened by a disclosure button. Pass open
 * and onToggle to open it from outside (Show me); otherwise it keeps its own state.
 */
export function Disclosure({ label, children, open: openProp, onToggle, defaultOpen = false, id }: {
  label: ReactNode;
  children: ReactNode;
  open?: boolean;
  onToggle?: (open: boolean) => void;
  defaultOpen?: boolean;
  id?: string;
}) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const regionId = useId();
  const toggle = () => {
    setOwn(!open);
    onToggle?.(!open);
  };
  return (
    <Box>
      <MuiButton size="small" id={id} aria-expanded={open} aria-controls={regionId} onClick={toggle}
        startIcon={open ? <ChevronDown size={ICON_SIZE.control} /> : <ChevronRight size={ICON_SIZE.control} />} sx={{ textTransform: 'none', px: 0.5 }}>
        {label}
      </MuiButton>
      <Collapse in={open} unmountOnExit>
        <Box id={regionId} sx={{ pt: 1, display: 'grid', gap: 1 }}>{children}</Box>
      </Collapse>
    </Box>
  );
}

/**
 * V53 (FR-53-08): an AI suggestion the participant checks. Waiting: its title
 * and one line, with Approve, Edit and Remove. Approved (or edited): one line
 * with Edit. Edit opens the form; Done keeps the changes and counts as
 * approval (R-07). Items the participant made always show their form.
 */
export function ReviewableItem({ itemKey, title, summary, fromAi, approved, edited, locked, onApprove, onToggleLock, onAnother,
  busy, onRemove, arrange, needs, children, number, badges, keepToggle, note, onEdit }: {
  itemKey: string;
  number?: string;
  badges?: ReactNode;
  keepToggle?: boolean;
  /** V58 (FR-58-06): read-only lines under the title while the suggestion waits, such as Why this goal. */
  note?: ReactNode;
  /** V58 (FR-58-16): the participant opened the suggestion to edit it. */
  onEdit?: () => void;
  title: string;
  summary?: string | null;
  fromAi: boolean;
  approved?: boolean;
  edited?: boolean;
  locked?: boolean;
  onApprove: () => void;
  onToggleLock?: () => void;
  onAnother?: () => void;
  busy?: boolean;
  onRemove: () => void;
  arrange?: ArrangeActions;
  /** A field the suggestion still needs (such as an owner); Approve opens the form at it. */
  needs?: FixField | null;
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [focusOn, setFocusOn] = useState<FixField | null>(null);
  useOpenOnFocus(itemKey, (field) => {
    if (field !== 'approve') {
      setEditing(true);
    }
  });
  useEffect(() => {
    if (editing && focusOn) {
      document.getElementById(fieldId(itemKey, focusOn))?.focus();
      setFocusOn(null);
    }
  }, [editing, focusOn, itemKey]);
  const card = { title, fromAi, edited, locked, onToggleLock, onAnother, busy, onRemove, arrange, number, badges, keepToggle };
  const startEdit = () => {
    setEditing(true);
    onEdit?.();
  };
  if (!fromAi) {
    return <ItemCard {...card}>{children}</ItemCard>;
  }
  if (editing) {
    return (
      <ItemCard {...card}>
        {children}
        <Box>
          <Button variant="secondary" disabled={!!needs} onClick={() => { setEditing(false); onApprove(); }}>{tr('Done')}</Button>
        </Box>
      </ItemCard>
    );
  }
  const name = title || tr('this item');
  if (!approved && !edited) {
    return (
      <ItemCard {...card}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{title || tr('Untitled')}</Typography>
        {note}
        {summary && <Typography variant="body2" color="text.secondary">{summary}</Typography>}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button id={fieldId(itemKey, 'approve')} aria-label={tr('Approve {title}', { title: name })}
            onClick={() => {
              if (needs) {
                setEditing(true);
                setFocusOn(needs);
              } else {
                onApprove();
              }
            }}>
            {tr('Approve')}
          </Button>
          <Button variant="secondary" aria-label={tr('Edit {title}', { title: name })} onClick={startEdit}>{tr('Edit')}</Button>
          <Button variant="text" aria-label={tr('Remove {title}', { title: name })} onClick={onRemove}>{tr('Remove')}</Button>
        </Box>
      </ItemCard>
    );
  }
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 0.5, border: 1, borderColor: 'divider',
      borderRadius: 'var(--style-radius-control)', flexWrap: 'wrap' }}>
      <Box component="span" sx={{ color: 'success.main', display: 'inline-flex' }} aria-hidden="true"><Check size={ICON_SIZE.control} /></Box>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{title || tr('Untitled')}</Typography>
      {summary && <Typography variant="body2" color="text.secondary">{summary}</Typography>}
      <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>{tr('Approved')}</Typography>
      <MuiButton size="small" sx={{ ml: 'auto' }} aria-label={tr('Edit {title}', { title: name })} onClick={startEdit}>
        {tr('Edit')}
      </MuiButton>
    </Box>
  );
}

/**
 * V53 (FR-53-08, R-01 mitigation): Approve all appears only once the
 * participant has scrolled past the last suggestion, and asks first.
 */
export function ApproveAll({ count, onApprove }: { count: number; onApprove: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  const [asking, setAsking] = useState(false);
  const [done, setDone] = useState('');
  useEffect(() => {
    if (seen || !end.current) {
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setSeen(true);
      }
    });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [seen, count]);
  return (
    <Box ref={end}>
      {seen && count > 1 && (
        <Button variant="secondary" onClick={() => setAsking(true)}>{tr('Approve all ({count})', { count })}</Button>
      )}
      <Typography variant="caption" color="text.secondary" aria-live="polite" sx={{ display: 'block' }}>{done}</Typography>
      {asking && (
        <ConfirmDialog
          title={tr('Approve {count} suggestions as they are?', { count })}
          message={tr('Approve only what you have read. You can still edit or remove each one later.')}
          confirmLabel={tr('Approve all')}
          onConfirm={() => {
            setAsking(false);
            onApprove();
            setDone(tr('{count} suggestions approved.', { count }));
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </Box>
  );
}

/**
 * PB-FR-08, PB-FR-11: Claude's clarifying question, answered in place. The
 * answer is kept in the draft and used by the next suggestion; Suggest anyway
 * skips further questions.
 */
export function AnswerQuestion({ question, busy, onAnswer, onSuggestAnyway, effect }: {
  question?: string | null;
  /** V58 (FR-58-17): what the answer is used for. */
  effect?: string;
  busy: boolean;
  onAnswer: (answer: string) => void;
  onSuggestAnyway: () => void;
}) {
  const [answer, setAnswer] = useState('');
  if (!question) {
    return null;
  }
  return (
    <Alert severity="info" icon={false}>
      <Stack spacing={1}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{question}</Typography>
        {effect && <Typography variant="caption" color="text.secondary">{effect}</Typography>}
        <TextField size="small" label={tr('Your answer')} value={answer} multiline minRows={2}
          slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={(event) => setAnswer(event.target.value)} />
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button disabled={busy || !answer.trim()} onClick={() => onAnswer(answer.trim())}>{tr('Answer and suggest')}</Button>
          <Button variant="secondary" disabled={busy} onClick={onSuggestAnyway}>{tr('Suggest anyway')}</Button>
        </Box>
      </Stack>
    </Alert>
  );
}

const REFINE_CHOICES: { action: RefineAction; label: string }[] = [
  { action: 'FEWER', label: 'Fewer' },
  { action: 'MORE', label: 'More' },
  { action: 'SMALLER', label: 'Smaller' },
  { action: 'BOLDER', label: 'Bolder' },
  { action: 'EARLIER', label: 'Earlier' },
  { action: 'LATER', label: 'Later' },
];

/**
 * PB-FR-19, PB-FR-20: change the AI suggestions the participant has not
 * edited or locked. Edited and locked ones stay as they are.
 */
export function RefineBar({ replaceable, busy, onRefine }: {
  replaceable: number;
  busy: boolean;
  onRefine: (action: RefineAction, note: string) => void;
}) {
  const [action, setAction] = useState<RefineAction | null>(null);
  const [note, setNote] = useState('');
  if (replaceable === 0) {
    return null;
  }
  return (
    <Box sx={{ display: 'grid', gap: 1, p: 1.5, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover' }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {tr('Change the {count} suggestion(s) you have not edited or locked', { count: replaceable })}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }} role="group" aria-label={tr('How to change them')}>
        {REFINE_CHOICES.map((choice) => (
          <Chip key={choice.action} label={tr(choice.label)} clickable aria-pressed={action === choice.action}
            color={action === choice.action ? 'primary' : 'default'} onClick={() => setAction(choice.action)} />
        ))}
      </Box>
      <TextField size="small" label={tr('Anything else? (optional)')} value={note}
        slotProps={{ htmlInput: { maxLength: 300 } }} onChange={(event) => setNote(event.target.value)} />
      <Box>
        <Button disabled={busy || !action} onClick={() => action && onRefine(action, note.trim())}>{tr('Refine')}</Button>
      </Box>
    </Box>
  );
}

export const twoColumns = { display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } } as const;

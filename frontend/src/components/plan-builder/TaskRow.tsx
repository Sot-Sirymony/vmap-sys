import { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { DraftGap, DraftGapHelper, DraftTask } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { Loading } from '../common/Loading';
import { awaitsApproval, emptyGap, isAfterStep, mayBeTwo } from './draftModel';
import { GapSheet } from './GapSheet';
import type { HelpChoices } from './helpChoices';
import type { ArrangeActions } from './parts';
import { gapLine } from './StepNeeds';
import { DateChip, HoursChip, OwnerChip, PriorityChip, day } from './TaskChips';
import { useOpenOnFocus } from './focus';
import { fieldId } from './problems';

/**
 * V76 (FR-76-20): one task in the draft: its title, then owner, date, hours
 * and priority as chips, and a menu for the rest. A new task is always Not
 * started; one that can't start yet says what is missing (FR-76-25). A
 * suggested task waits for Approve, or counts once it is changed (R-07).
 */
export function TaskRow({ task, number, stepDate, owners, choices, token, busy, loading, arrange, onChange, onApprove, onSplit, onAnother, onRemove,
  onSuggestHelpers }: Readonly<{
  task: DraftTask;
  number: number;
  stepDate?: string | null;
  owners: string[];
  choices: HelpChoices;
  token: string;
  busy: boolean;
  loading: boolean;
  arrange: ArrangeActions;
  onChange: (patch: Partial<DraftTask>) => void;
  onApprove: () => void;
  onSplit: () => void;
  onAnother?: () => void;
  onRemove: () => void;
  onSuggestHelpers?: (gap: DraftGap) => Promise<{ ideas: DraftGapHelper[]; requestId?: number | null }>;
}>) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [gap, setGap] = useState<DraftGap | null>(null);
  const openGap = () => setGap(task.gap ?? emptyGap());
  useOpenOnFocus(task.key, openGap, ['gap']);
  const name = task.title.trim() || tr('this item');
  const fromAi = task.requestId != null;
  const waiting = awaitsApproval(task);
  const late = isAfterStep(task, stepDate);
  const oldStatus = task.status && task.status !== 'NOT_STARTED' ? task.status : null;
  // An older draft's status stays until the task is edited (FR-76-20).
  const edit = (patch: Partial<DraftTask>) => onChange(oldStatus ? { ...patch, status: 'NOT_STARTED' } : patch);
  const items: [string, (() => void) | undefined][] = [
    [tr('Move up'), arrange.onUp], [tr('Move down'), arrange.onDown], [tr('Split into two'), onSplit],
    [tr('Merge with the next one'), arrange.onMerge],
    [task.gap ? tr('Change what is missing') : tr("Can't start yet"), openGap],
    [tr('It can start now'), task.gap ? () => onChange({ gap: null }) : undefined],
    [tr('Another option'), busy ? undefined : onAnother],
    [task.locked ? tr('Let refining change it') : tr('Keep when refining'), fromAi ? () => onChange({ locked: !task.locked }) : undefined],
    [tr('Remove'), onRemove],
  ];
  const approve = () => {
    if (task.owner.trim()) {
      onApprove();
    } else {
      document.getElementById(fieldId(task.key, 'owner'))?.click();
    }
  };
  return (
    <Box component="li" data-testid="task-row" sx={{ display: 'grid', gap: 0.75, py: 1, borderBottom: 1, borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2" color="text.secondary" aria-hidden="true">{number}.</Typography>
        <TextField size="small" fullWidth label={tr('Task {number}', { number })} value={task.title} id={fieldId(task.key, 'title')} required
          slotProps={{ htmlInput: { maxLength: 220 } }} onChange={(event) => edit({ title: event.target.value })} />
        <IconButton size="small" aria-label={tr('More for {title}', { title: name })} aria-haspopup="menu" onClick={(event) => setMenu(event.currentTarget)}>
          <MoreVertical size={ICON_SIZE.control} />
        </IconButton>
        <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
          {items.filter(([, action]) => action).map(([label, action]) => (
            <MenuItem key={label} onClick={() => { setMenu(null); action?.(); }}>{label}</MenuItem>
          ))}
        </Menu>
      </Box>
      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
        <OwnerChip task={task} onChange={edit} owners={owners} partners={choices.partners} />
        <DateChip task={task} onChange={edit} stepDate={stepDate} late={late} />
        <HoursChip task={task} onChange={edit} />
        <PriorityChip task={task} onChange={edit} />
        {fromAi && <Chip size="small" label={tr('AI suggestion')} />}
        {fromAi && !waiting && <Typography variant="caption" color="text.secondary">{task.edited ? tr('Edited') : tr('Approved')}</Typography>}
        {task.locked && <Typography variant="caption" color="text.secondary">{tr('Kept')}</Typography>}
        {oldStatus && <Typography variant="caption" color="text.secondary">{tr('Status')}: {workStatusLabels[oldStatus]}</Typography>}
        {waiting && (
          <MuiButton size="small" variant="outlined" id={fieldId(task.key, 'approve')} disabled={!task.title.trim()}
            aria-label={tr('Approve {title}', { title: name })} onClick={approve}>
            {tr('Approve')}
          </MuiButton>
        )}
      </Box>
      {fromAi && task.reason?.trim() && (
        <Typography variant="body2" color="text.secondary">{tr('Why this task')}: {task.reason}</Typography>
      )}
      {late && stepDate && (
        <Hint wrong text={tr("After this step's date ({date}).", { date: day(stepDate) })}>
          <MuiButton size="small" onClick={() => edit({ dueDate: stepDate })}>{tr('Use {date}', { date: day(stepDate) })}</MuiButton>
        </Hint>
      )}
      {mayBeTwo(task) && (
        <Hint text={tr('This might be two tasks.')}>
          <MuiButton size="small" aria-label={tr('Split {title}', { title: name })} onClick={onSplit}>{tr('Split')}</MuiButton>
          <MuiButton size="small" onClick={() => onChange({ oneTask: true })}>{tr("It's one task")}</MuiButton>
        </Hint>
      )}
      {task.gap && (
        <Hint text={`${tr("Can't start yet")} · ${gapLine(task.gap)}${task.gap.note ? ` · ${task.gap.note}` : ''}`}>
          <MuiButton size="small" id={fieldId(task.key, 'gap')} aria-label={tr('Edit {title}', { title: task.gap.note || tr('this gap') })}
            onClick={openGap}>
            {tr('Edit')}
          </MuiButton>
        </Hint>
      )}
      {loading && <Loading />}
      {gap && (
        <GapSheet key={gap.key} stepTitle={task.title} heading={tr('What keeps "{task}" from starting?', { task: name })} gap={gap} choices={choices}
          token={token} onSuggest={onSuggestHelpers} onClose={() => setGap(null)}
          onSave={(next) => onChange({ gap: { ...next, note: next.note.trim() }, ...(oldStatus ? { status: 'NOT_STARTED' as const } : {}) })} />
      )}
    </Box>
  );
}

function Hint({ text, wrong = false, children }: Readonly<{ text: string; wrong?: boolean; children: React.ReactNode }>) {
  return (
    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
      <Typography variant="body2" color={wrong ? 'error' : 'text.secondary'} sx={{ overflowWrap: 'anywhere' }}>{text}</Typography>
      {children}
    </Box>
  );
}

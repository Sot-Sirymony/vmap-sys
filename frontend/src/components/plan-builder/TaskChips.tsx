import { type ReactNode, useState } from 'react';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Popover from '@mui/material/Popover';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { DraftTask, Partner, Priority } from '../../types/vision';
import { nameKey } from './draftModel';
import { fieldId } from './problems';

export const day = (value: string) => formatDate(new Date(`${value}T00:00:00`), { year: true });

const HOURS: [number, string][] = [[0.25, '15 min'], [0.5, '30 min'], [1, '1 h'], [2, '2 h'], [4, 'Half day (4 h)']];
const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const priorityLabel = (priority: Priority) => tr(priority.charAt(0) + priority.slice(1).toLowerCase());

export function hoursLabel(hours: number) {
  const known = HOURS.find(([value]) => value === hours && value < 1);
  return known ? tr(known[1]) : tr('{hours} h', { hours });
}

/** A chip that opens a small picker; the chip shows the value and its name says what it is. */
function PickChip({ id, name, value, wrong = false, width = 280, children }: Readonly<{
  id: string;
  name: string;
  value: string;
  wrong?: boolean;
  width?: number;
  children: (close: () => void) => ReactNode;
}>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);
  return (
    <>
      <Chip id={id} size="small" variant="outlined" color={wrong ? 'error' : 'default'} label={value} aria-label={`${name}: ${value}`}
        aria-haspopup="dialog" onClick={(event) => setAnchor(event.currentTarget)} sx={{ minHeight: { xs: 32, sm: 24 } }} />
      <Popover open={anchor !== null} anchorEl={anchor} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': name, sx: { p: 1.5, width, maxWidth: '90vw' } } }}>
        <Box sx={{ display: 'grid', gap: 1 }}>{children(close)}</Box>
      </Popover>
    </>
  );
}

export type ChipProps = Readonly<{ task: DraftTask; onChange: (patch: Partial<DraftTask>) => void }>;

/** FR-76-21: Me, the owners already in this draft, the user's partners, or a typed name. */
export function OwnerChip({ task, onChange, owners, partners }: ChipProps & Readonly<{ owners: string[]; partners: Partner[] }>) {
  const [name, setName] = useState('');
  const owner = task.owner.trim();
  const value = owner ? (owner === 'Me' ? tr('Me') : owner) : task.confirmOwner ? tr('Confirm owner') : tr('No owner yet');
  const used = owners.filter((item) => !partners.some((partner) => nameKey(partner.name) === nameKey(item)));
  return (
    <PickChip id={fieldId(task.key, 'owner')} name={tr('Owner')} value={value} wrong={!owner}>
      {(close) => {
        const choose = (next: string) => {
          onChange({ owner: next, confirmOwner: false });
          setName('');
          close();
        };
        return (
          <>
            {task.confirmOwner && !owner && (
              <Typography variant="body2" color="text.secondary">{tr('The AI does not name people. Choose who does this task.')}</Typography>
            )}
            <MenuList dense autoFocusItem aria-label={tr('Owner')} sx={{ maxHeight: 240, overflow: 'auto', p: 0 }}>
              <MenuItem selected={owner === 'Me'} onClick={() => choose('Me')}>{tr('Me')}</MenuItem>
              {used.map((item) => <MenuItem key={item} selected={owner === item} onClick={() => choose(item)}>{item}</MenuItem>)}
              {partners.map((partner) => (
                <MenuItem key={partner.id} selected={owner === partner.name} onClick={() => choose(partner.name)}>
                  <ListItemText primary={partner.name} secondary={partner.role || undefined} />
                </MenuItem>
              ))}
            </MenuList>
            <Box component="form" sx={{ display: 'flex', gap: 1 }}
              onSubmit={(event) => {
                event.preventDefault();
                if (name.trim()) {
                  choose(name.trim());
                }
              }}>
              <TextField size="small" fullWidth label={tr('Or type a name')} value={name} slotProps={{ htmlInput: { maxLength: 160 } }}
                onChange={(event) => setName(event.target.value)} />
              <MuiButton type="submit" size="small" disabled={!name.trim()}>{tr('Use')}</MuiButton>
            </Box>
          </>
        );
      }}
    </PickChip>
  );
}

/** FR-76-22: the step's date is the latest the picker offers. */
export function DateChip({ task, onChange, stepDate, late }: ChipProps & Readonly<{ stepDate?: string | null; late: boolean }>) {
  return (
    <PickChip id={fieldId(task.key, 'date')} name={tr('Due date')} value={task.dueDate ? day(task.dueDate) : tr('No date')} wrong={late}>
      {(close) => (
        <>
          <TextField size="small" type="date" label={tr('Due date')} value={task.dueDate ?? ''} autoFocus
            helperText={stepDate ? tr('This step is due {date}.', { date: day(stepDate) }) : tr('This step has no date yet.')}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: stepDate ?? undefined } }}
            onChange={(event) => onChange({ dueDate: event.target.value || null })} />
          <Box sx={{ display: 'flex', gap: 1 }}>
            <MuiButton size="small" onClick={close}>{tr('Done')}</MuiButton>
            {task.dueDate && <MuiButton size="small" onClick={() => { onChange({ dueDate: null }); close(); }}>{tr('No date')}</MuiButton>}
          </Box>
        </>
      )}
    </PickChip>
  );
}

/** FR-76-23: the usual lengths in one tap, or any number of hours. */
export function HoursChip({ task, onChange }: Readonly<{
  task: Pick<DraftTask, 'key' | 'estimatedHours'>;
  onChange: (patch: Pick<DraftTask, 'estimatedHours'>) => void;
}>) {
  const [other, setOther] = useState(false);
  const hours = task.estimatedHours ?? null;
  return (
    <PickChip id={fieldId(task.key, 'hours')} name={tr('Estimated hours')} value={hours ? hoursLabel(hours) : tr('No estimate')}>
      {(close) => (
        <>
          <Box role="group" aria-label={tr('Estimated hours')} sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {HOURS.map(([value, label]) => (
              <Chip key={value} label={tr(label)} aria-pressed={hours === value} color={hours === value ? 'primary' : 'default'}
                onClick={() => { onChange({ estimatedHours: value }); setOther(false); close(); }} />
            ))}
            <Chip label={tr('Other')} aria-pressed={other} onClick={() => setOther(true)} />
          </Box>
          {other && (
            <TextField size="small" type="number" label={tr('Hours')} value={hours ?? ''} autoFocus
              slotProps={{ htmlInput: { min: 0, max: 999, step: 0.25 } }}
              onChange={(event) => {
                const value = Number(event.target.value);
                onChange({ estimatedHours: event.target.value === '' || !(value > 0) ? null : Math.min(999, value) });
              }} />
          )}
          {hours !== null && (
            <Box><MuiButton size="small" onClick={() => { onChange({ estimatedHours: null }); close(); }}>{tr('No estimate')}</MuiButton></Box>
          )}
        </>
      )}
    </PickChip>
  );
}

export function PriorityChip({ task, onChange }: ChipProps) {
  return (
    <PickChip id={fieldId(task.key, 'priority')} name={tr('Priority')} value={priorityLabel(task.priority)} width={180}>
      {(close) => (
        <MenuList dense autoFocusItem aria-label={tr('Priority')} sx={{ p: 0 }}>
          {PRIORITIES.map((priority) => (
            <MenuItem key={priority} selected={task.priority === priority} onClick={() => { onChange({ priority }); close(); }}>
              {priorityLabel(priority)}
            </MenuItem>
          ))}
        </MenuList>
      )}
    </PickChip>
  );
}

import { useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { createHelperAction } from '../../api/obstacleApi';
import { tr } from '../../i18n/translate';
import type { HelperAction, HelperKind, Obstacle, Priority, Severity } from '../../types/vision';
import { priorityLabels, workStatusLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

type ActionKind = HelperAction['kind'];

/** V38.9: a first title for the action, from what the helper is. */
export function suggestedActionTitle(kind: HelperKind, name: string): string {
  const titles: Record<HelperKind, string> = {
    PERSON: tr('Ask {name} for help', { name }),
    ORGANIZATION: tr('Contact {name}', { name }),
    BOOK: tr('Read {name}', { name }),
    COURSE: tr('Complete {name}', { name }),
    TOOL: tr('Set up {name}', { name }),
    PROCESS: tr('Follow {name}', { name }),
    RULE: tr('Apply {name}', { name }),
    ACCESS: tr('Get access to {name}', { name }),
    FUNDING: tr('Apply for {name}', { name }),
    OTHER: tr('Use {name}', { name }),
  };
  return titles[kind];
}

/** V38.9: the action's priority starts from how severe the obstacle is. */
function priorityFor(severity?: Severity | null): Priority {
  if (severity === 'CRITICAL') return 'CRITICAL';
  if (severity === 'HIGH') return 'HIGH';
  return 'MEDIUM';
}

function inDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** V38.9: where an action opens: its row on the Vision Map, in its edit form. */
export function actionLink(action: HelperAction): string {
  return `/dreams/${action.dreamId}?edit=${action.kind === 'TASK' ? 'task' : 'step'}-${action.id}`;
}

/** V38.9: the action on a helper, with its status, progress and a link to open it. */
export function HelperActionSummary({ action }: Readonly<{ action: HelperAction }>) {
  const label = action.kind === 'TASK' ? tr('Task') : tr('Step');
  return (
    <span className="field-hint">
      {label}: <Link component={RouterLink} to={actionLink(action)}>{action.title}</Link>
      {' · '}{workStatusLabels[action.status]}
      {' · '}{Math.round(Number(action.progressPercent))}%
      {action.archived ? ` · ${tr('Archived')}` : ''}
    </span>
  );
}

type DialogProps = {
  token: string;
  obstacleId: number;
  obstacleSeverity?: Severity | null;
  helper: { helperId: number; name: string; kind: HelperKind };
  kind: ActionKind;
  defaultOwner: string;
  onClose: () => void;
  /** The obstacle as saved, with the new action on its helper. */
  onCreated: (obstacle: Obstacle) => void;
};

/**
 * V38.9: makes the task or step that acts on one helper of an obstacle. A
 * task goes on the obstacle's step; a step goes just before it in the same
 * goal. The help status then follows the action: added → Asked, In progress →
 * Helping, Completed → Done.
 */
export function HelperActionDialog({
  token, obstacleId, obstacleSeverity, helper, kind: startKind, defaultOwner, onClose, onCreated,
}: Readonly<DialogProps>) {
  const [kind, setKind] = useState<ActionKind>(startKind);
  const [title, setTitle] = useState(suggestedActionTitle(helper.kind, helper.name));
  const [owner, setOwner] = useState(defaultOwner);
  const [priority, setPriority] = useState<Priority>(priorityFor(obstacleSeverity));
  const [date, setDate] = useState(inDays(7));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    setSaving(true);
    setError('');
    try {
      onCreated(await createHelperAction(token, obstacleId, helper.helperId, {
        kind, title: title.trim(), owner: owner.trim(), priority, date,
      }));
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to add the action.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('Take action with {name}', { name: helper.name })} onClose={onClose}>
      <form className="form-grid" onSubmit={(event) => void submit(event)} aria-label={tr('Take action with {name}', { name: helper.name })}>
        <div className="field-full">
          <ToggleButtonGroup exclusive size="small" value={kind} aria-label={tr('Add as')}
            onChange={(_event, next: ActionKind | null) => { if (next) setKind(next); }}>
            <ToggleButton value="TASK">{tr('Task')}</ToggleButton>
            <ToggleButton value="STEP">{tr('Step')}</ToggleButton>
          </ToggleButtonGroup>
          <span className="field-hint">
            {kind === 'TASK'
              ? tr('A task on the step this obstacle blocks.')
              : tr('A step of its own, just before the step this obstacle blocks.')}
          </span>
        </div>
        <label className="field-full">
          {tr('Title')}
          <Input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={220} autoFocus />
        </label>
        <label>
          {tr('Owner')}
          <Input value={owner} onChange={(event) => setOwner(event.target.value)} required maxLength={160} />
        </label>
        <label>
          {kind === 'TASK' ? tr('Due Date') : tr('Target Date')}
          <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
        </label>
        <label>
          {tr('Priority')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((value) => <MenuItem key={value} value={value}>{priorityLabels[value]}</MenuItem>)}
            </Select>
          </FormControl>
        </label>
        <p className="field-full field-hint">
          {tr('The help status follows it: Asked now, Helping once it is in progress, Done when it is completed.')}
        </p>
        {error && <Alert severity="error" className="field-full">{error}</Alert>}
        <div className="field-full row-actions">
          <Button type="submit" disabled={saving || !title.trim() || !owner.trim() || !date}>
            {kind === 'TASK' ? tr('Add task') : tr('Add step')}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        </div>
      </form>
    </Modal>
  );
}

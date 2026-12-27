import { useState, type FormEvent } from 'react';
import FormControl from '@mui/material/FormControl';
import ListSubheader from '@mui/material/ListSubheader';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { createHelperAction } from '../../api/obstacleApi';
import { tr } from '../../i18n/translate';
import type { Goal, HelperAction, HelperActionRequest, HelperKind, Obstacle, Priority, Severity, VisionStep } from '../../types/vision';
import { priorityLabels, workStatusLabels } from '../../utils/enumLabels';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { PlaceLink } from '../in-place/PlaceLink';
import { personNow } from '../../utils/localDate';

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
  const date = personNow();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * V42 (D-42-3): whether an action is still open: live and not Completed. A new
 * follow-up can be added when there is no action, or the current one is done
 * or archived.
 */
export function actionIsOpen(action?: HelperAction | null): boolean {
  return Boolean(action && !action.archived && action.status !== 'COMPLETED');
}

/** V42 (D-42-6): a follow-up date still ahead becomes the action's due date; otherwise none. */
export function followUpDateAhead(date?: string | null): string | undefined {
  if (!date) return undefined;
  return date > inDays(0) ? date : undefined;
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
      {label}: <Link component={PlaceLink} to={actionLink(action)}>{action.title}</Link>
      {' · '}{workStatusLabels[action.status]}
      {' · '}{Math.round(Number(action.progressPercent))}%
      {action.archived ? ` · ${tr('Archived')}` : ''}
    </span>
  );
}

/** V38.10: where a partner's or message's action can go, and where it starts. */
export type ActionPlaces = {
  goals: Goal[];
  steps: VisionStep[];
  defaultStepId?: number | null;
  defaultGoalId?: number | null;
};

type ActionDialogProps = {
  heading: string;
  kind: ActionKind;
  initialTitle: string;
  /** V40: a due date suggested by the Get help assistant; seven days out otherwise. */
  initialDate?: string;
  defaultOwner: string;
  defaultPriority?: Priority;
  /** What happens to the status once the action moves, in one sentence. */
  followText: string;
  /** With places, the person chooses the step (task) or goal (step); without, the server places it. */
  places?: ActionPlaces;
  taskHint?: string;
  stepHint?: string;
  onClose: () => void;
  submit: (request: HelperActionRequest & { stepId?: number | null; goalId?: number | null; checklist?: string[] }) => Promise<void>;
  /** V44 (FR-03): offer "Task with steps" (a 2 to 10 item checklist inside the task). */
  allowChecklist?: boolean;
};

/**
 * V38.9, V38.10: the form for a task or step that acts on something (a helper,
 * a partner, a message). Its status then follows the action.
 */
export function ActionDialog({
  heading, kind: startKind, initialTitle, initialDate, defaultOwner, defaultPriority = 'MEDIUM', followText, places, taskHint, stepHint,
  onClose, submit, allowChecklist = false,
}: Readonly<ActionDialogProps>) {
  const [kind, setKind] = useState<ActionKind>(startKind);
  // V44 (FR-03): "Single task" or "Task with steps".
  const [withSteps, setWithSteps] = useState(false);
  const [steps, setSteps] = useState<string[]>(['', '']);
  const filledSteps = steps.map((step) => step.trim()).filter(Boolean);
  const checklistMissing = allowChecklist && withSteps && kind === 'TASK' && filledSteps.length < 2;
  const [title, setTitle] = useState(initialTitle);
  const [owner, setOwner] = useState(defaultOwner);
  const [priority, setPriority] = useState<Priority>(defaultPriority);
  const [date, setDate] = useState(initialDate ?? inDays(7));
  const liveGoals = (places?.goals ?? []).filter((goal) => !goal.archived);
  const liveSteps = (places?.steps ?? []).filter((step) => !step.archived && liveGoals.some((goal) => goal.id === step.goalId));
  const startStep = places?.defaultStepId && liveSteps.some((step) => step.id === places.defaultStepId) ? places.defaultStepId : null;
  const startGoal = places?.defaultGoalId ?? liveSteps.find((step) => step.id === startStep)?.goalId ?? null;
  const [stepId, setStepId] = useState(startStep ? String(startStep) : '');
  const [goalId, setGoalId] = useState(startGoal && liveGoals.some((goal) => goal.id === startGoal) ? String(startGoal) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const placeMissing = places ? (kind === 'TASK' ? !stepId : !goalId) : false;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    setSaving(true);
    setError('');
    try {
      await submit({
        kind, title: title.trim(), owner: owner.trim(), priority, date,
        ...(allowChecklist && withSteps && kind === 'TASK' ? { checklist: filledSteps } : {}),
        ...(places ? { stepId: kind === 'TASK' ? Number(stepId) : null, goalId: kind === 'STEP' ? Number(goalId) : null } : {}),
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to add the action.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={heading} onClose={onClose}>
      <form className="form-grid" onSubmit={(event) => void onSubmit(event)} aria-label={heading}>
        <div className="field-full">
          <ToggleButtonGroup exclusive size="small" value={kind} aria-label={tr('Add as')}
            onChange={(_event, next: ActionKind | null) => { if (next) setKind(next); }}>
            <ToggleButton value="TASK">{tr('Task')}</ToggleButton>
            <ToggleButton value="STEP">{tr('Step')}</ToggleButton>
          </ToggleButtonGroup>
          {(kind === 'TASK' ? taskHint : stepHint) && <span className="field-hint">{kind === 'TASK' ? taskHint : stepHint}</span>}
        </div>
        <label className="field-full">
          {tr('Title')}
          <Input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={220} autoFocus />
        </label>
        {allowChecklist && kind === 'TASK' && (
          <div className="field-full">
            <ToggleButtonGroup exclusive size="small" value={withSteps ? 'STEPS' : 'SINGLE'} aria-label={tr('Task shape')}
              onChange={(_event, next: 'SINGLE' | 'STEPS' | null) => { if (next) setWithSteps(next === 'STEPS'); }}>
              <ToggleButton value="SINGLE">{tr('Single task')}</ToggleButton>
              <ToggleButton value="STEPS">{tr('Task with steps')}</ToggleButton>
            </ToggleButtonGroup>
            {withSteps && (
              <div className="checklist-editor" role="group" aria-label={tr('Steps of the task')}>
                {steps.map((step, index) => (
                  <div className="checklist-editor-row" key={index}>
                    <span className="checklist-editor-number" aria-hidden>{index + 1}.</span>
                    <Input aria-label={tr('Step {number}', { number: index + 1 })} value={step} maxLength={220}
                      onChange={(event) => setSteps((current) => current.map((item, at) => (at === index ? event.target.value : item)))} />
                    {steps.length > 2 && (
                      <Button type="button" variant="text" aria-label={tr('Remove step {number}', { number: index + 1 })}
                        onClick={() => setSteps((current) => current.filter((_item, at) => at !== index))}>×</Button>
                    )}
                  </div>
                ))}
                {steps.length < 10 && (
                  <Button type="button" variant="secondary" onClick={() => setSteps((current) => [...current, ''])}>{tr('Add a step')}</Button>
                )}
                <span className="field-hint">{tr('2 to 10 steps, in order. You tick them off inside the task.')}</span>
              </div>
            )}
          </div>
        )}
        {places && kind === 'TASK' && (
          <label className="field-full">
            {tr('On step')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('On step') }} displayEmpty value={stepId} onChange={(event) => setStepId(event.target.value)}>
                <MenuItem value="" disabled>{liveSteps.length === 0 ? tr('No steps yet. Add a step instead.') : tr('Choose a step')}</MenuItem>
                {liveGoals.flatMap((goal) => {
                  const goalSteps = liveSteps.filter((step) => step.goalId === goal.id);
                  return goalSteps.length === 0 ? [] : [
                    <ListSubheader key={`goal-${goal.id}`}>{goal.title}</ListSubheader>,
                    ...goalSteps.map((step) => <MenuItem key={step.id} value={String(step.id)}>{step.title}</MenuItem>),
                  ];
                })}
              </Select>
            </FormControl>
          </label>
        )}
        {places && kind === 'STEP' && (
          <label className="field-full">
            {tr('In goal')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('In goal') }} displayEmpty value={goalId} onChange={(event) => setGoalId(event.target.value)}>
                <MenuItem value="" disabled>{liveGoals.length === 0 ? tr('No goals yet') : tr('Choose a goal')}</MenuItem>
                {liveGoals.map((goal) => <MenuItem key={goal.id} value={String(goal.id)}>{goal.title}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
        )}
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
        <p className="field-full field-hint">{followText}</p>
        <FormError failure={error} />
        <div className="field-full row-actions dialog-actions">
          <Button type="submit" disabled={saving || !title.trim() || !owner.trim() || !date || placeMissing || checklistMissing}>
            {kind === 'TASK' ? tr('Add task') : tr('Add step')}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        </div>
      </form>
    </Modal>
  );
}

type DialogProps = {
  token: string;
  obstacleId: number;
  obstacleSeverity?: Severity | null;
  helper: { helperId: number; name: string; kind: HelperKind };
  kind: ActionKind;
  defaultOwner: string;
  /** V40: the Get help assistant's suggested task title and due date, when the participant used them. */
  initialTitle?: string;
  initialDate?: string;
  /** V38.12: the helper stands for a partner, whose status follows the action too. */
  partnerLinked?: boolean;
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
  token, obstacleId, obstacleSeverity, helper, kind, defaultOwner, partnerLinked = false, onClose, onCreated, initialTitle, initialDate,
}: Readonly<DialogProps>) {
  const helpText = tr('The help status follows it: Asked now, Helping once it is in progress, Done when it is completed.');
  return (
    <ActionDialog
      heading={tr('Take action with {name}', { name: helper.name })}
      kind={kind}
      initialTitle={initialTitle || suggestedActionTitle(helper.kind, helper.name)}
      initialDate={initialDate}
      defaultOwner={defaultOwner}
      defaultPriority={priorityFor(obstacleSeverity)}
      taskHint={tr('A task on the step this obstacle blocks.')}
      stepHint={tr('A step of its own, just before the step this obstacle blocks.')}
      followText={partnerLinked
        ? `${helpText} ${tr('Its partner follows it too: Contacted once it is in progress, Active when it is completed.')}`
        : helpText}
      onClose={onClose}
      submit={async (request) => onCreated(await createHelperAction(token, obstacleId, helper.helperId, request))}
    />
  );
}

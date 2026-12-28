import type { ReactNode } from 'react';
import { holdsMoreThan } from '../../hooks/useFormValues';
import { tr } from '../../i18n/translate';
import type { EnergyDemand, ObstacleType, Priority, TaskItem, VisionStep, WorkStatus } from '../../types/vision';
import { energyDemandLabels, obstacleTypeLabels, priorityLabels, workStatusLabels } from '../../utils/enumLabels';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import { Field } from '../common/Field';
import { optionsOffered, optionsFromLabels } from '../common/FilterSelect';
import { Input } from '../common/Input';
import { MoreDetails } from '../common/MoreDetails';
import { RankField } from '../common/RankField';
import { SelectField } from '../common/SelectField';
import { Textarea } from '../common/Textarea';
import { PlannedWeekField } from '../tasks/PlannedWeekField';
import { ClearableDate } from '../common/ClearableDate';

export type TaskFormValues = {
  stepId: string;
  title: string;
  dueDate: string;
  owner: string;
  priority: Priority;
  description: string;
  nextAction: string;
  startDate: string;
  /** V68 GM-FR-02: the planned week (a Monday), or '' for none. */
  plannedWeek: string;
  letterRank: string;
  status: WorkStatus;
  /** What is missing, while the task is blocked. Not saved: it only suggests who could help. */
  blockerCategory: ObstacleType | '';
  blockerReason: string;
  /** V17 BL-FR-27: "What changed?" for a task leaving Blocked. */
  changeNote: string;
  progressPercent: number;
  // Kept as strings so the inputs can be empty (hours are optional).
  estimatedHours: string;
  actualHours: string;
  energyDemand: EnergyDemand;
};

export const NEW_TASK: TaskFormValues = {
  stepId: '', title: '', dueDate: '', owner: '', priority: 'HIGH', description: '', nextAction: '', startDate: '', plannedWeek: '',
  letterRank: '', status: 'NOT_STARTED', blockerCategory: '', blockerReason: '', changeNote: '', progressPercent: 0,
  estimatedHours: '', actualHours: '', energyDemand: 'NEUTRAL',
};

const DETAILS = [
  'description', 'nextAction', 'startDate', 'plannedWeek', 'letterRank', 'status', 'blockerReason', 'changeNote', 'progressPercent',
  'estimatedHours', 'actualHours', 'energyDemand',
] as const;
const BLOCKER_CATEGORIES: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'DECISION', 'PARTNER', 'MOTIVATION'];

export function taskFormValues(task: TaskItem): TaskFormValues {
  const hours = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value));
  return {
    ...NEW_TASK,
    stepId: String(task.stepId),
    title: task.title,
    dueDate: task.dueDate,
    owner: task.owner,
    priority: task.priority,
    description: task.description ?? '',
    nextAction: task.nextAction ?? '',
    startDate: task.startDate ?? '',
    plannedWeek: task.plannedWeek ?? '',
    letterRank: task.letterRank ?? '',
    status: task.status,
    blockerReason: task.blockerReason ?? '',
    progressPercent: task.progressPercent,
    estimatedHours: hours(task.estimatedHours),
    actualHours: hours(task.actualHours),
    energyDemand: task.energyDemand ?? 'NEUTRAL',
  };
}

/**
 * V99 (FR-99-03, FR-99-04, FR-99-06): the task form. Five fields first, the
 * rest behind More details. Progress and actual hours belong to a task that
 * exists, so they show only when it is edited.
 */
export function TaskFormFields({ values, change, steps, editing, leavesBlocked, hasPartnerProfile, children }: Readonly<{
  values: TaskFormValues;
  change: (patch: Partial<TaskFormValues>) => void;
  steps: VisionStep[];
  editing: boolean;
  /** The task was Blocked and its new status is another one. */
  leavesBlocked: boolean;
  hasPartnerProfile: boolean;
  /** What the page adds below the first fields, such as "Break into smaller tasks". */
  children?: ReactNode;
}>) {
  return (
    <>
      <Field name="title" className="field-full">
        {tr('Title')}
        <Input value={values.title} onChange={(event) => change({ title: event.target.value })} required autoFocus />
      </Field>
      <SelectField name="stepId" className="field-full" label={tr('Step')} required value={values.stepId}
        onChange={(stepId) => change({ stepId })} options={optionsOffered(steps, (step) => step.title, values.stepId)} />
      <Field name="dueDate">
        {tr('Due Date')}
        <Input type="date" value={values.dueDate} onChange={(event) => change({ dueDate: event.target.value })} required />
      </Field>
      <Field name="owner">
        {tr('Owner')}
        <Input value={values.owner} onChange={(event) => change({ owner: event.target.value })} required />
      </Field>
      <SelectField name="priority" label={tr('Priority')} value={values.priority} onChange={(priority) => change({ priority })}
        options={optionsFromLabels(priorityLabels)} />
      {children}
      <MoreDetails filled={holdsMoreThan(values, NEW_TASK, DETAILS)} fieldNames={DETAILS}
        summary={editing
          ? tr('Description, next action, start date, planned week, rank, status, progress, hours, energy')
          : tr('Description, next action, start date, planned week, rank, status, estimated hours, energy')}>
        <Field name="description" className="field-full">
          {tr('Description')}
          <Textarea rows={2} value={values.description} onChange={(event) => change({ description: event.target.value })} />
        </Field>
        <Field name="nextAction" className="field-full">
          {tr('Next Action')}
          <Textarea rows={2} value={values.nextAction} onChange={(event) => change({ nextAction: event.target.value })} />
        </Field>
        <SelectField name="status" label={tr('Status')} value={values.status} onChange={(status) => change({ status })}
          options={optionsFromLabels(workStatusLabels)} />
        {values.status === 'BLOCKED' && <BlockedFields values={values} change={change} hasPartnerProfile={hasPartnerProfile} />}
        {leavesBlocked && (
          <Field name="changeNote" className="field-full">
            {tr('What changed, or what will you do differently?')}
            <Input value={values.changeNote} maxLength={1000} placeholder={tr('Optional')} onChange={(event) => change({ changeNote: event.target.value })} />
          </Field>
        )}
        <Field name="startDate">
          {tr('Start Date')}
          <ClearableDate label={tr('Start Date')} value={values.startDate} onClear={() => change({ startDate: '' })}>
            <Input type="date" aria-label={tr('Start Date')} value={values.startDate} onChange={(event) => change({ startDate: event.target.value })} />
          </ClearableDate>
        </Field>
        <div className="field-full" role="group" aria-label={tr('Planned week (optional)')}>
          {tr('Planned week (optional)')}
          <PlannedWeekField value={values.plannedWeek} dueDate={values.dueDate} onChange={(plannedWeek) => change({ plannedWeek })} />
        </div>
        <RankField label={tr('Rank')} value={values.letterRank} onChange={(letterRank) => change({ letterRank })}
          explanation={tr('Optional. A, B, C… — assigned after listing everything, to mark which tasks under this step come first. Ties are fine; nothing enforces a unique order.')} />
        <SelectField name="energyDemand" label={tr('Energy')} value={values.energyDemand} onChange={(energyDemand) => change({ energyDemand })}
          options={optionsFromLabels(energyDemandLabels)} />
        <HoursField name="estimatedHours" label={tr('Estimated Hours')} value={values.estimatedHours}
          onChange={(estimatedHours) => change({ estimatedHours })} />
        {editing && (
          <>
            <HoursField name="actualHours" label={tr('Actual Hours')} value={values.actualHours} onChange={(actualHours) => change({ actualHours })} />
            <Field name="progressPercent">
              {tr('Progress')}
              <Input type="number" min="0" max="100" value={values.progressPercent} required
                onChange={(event) => change({ progressPercent: Number(event.target.value) })} />
            </Field>
          </>
        )}
      </MoreDetails>
    </>
  );
}

function HoursField({ name, label, value, onChange }: Readonly<{ name: string; label: string; value: string; onChange: (value: string) => void }>) {
  return (
    <Field name={name}>
      {label}
      <Input type="number" min="0" step="0.5" value={value} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

function BlockedFields({ values, change, hasPartnerProfile }: Readonly<{
  values: TaskFormValues;
  change: (patch: Partial<TaskFormValues>) => void;
  hasPartnerProfile: boolean;
}>) {
  return (
    <>
      <SelectField name="blockerCategory" label={tr('What\'s missing?')} value={values.blockerCategory}
        onChange={(blockerCategory) => change({ blockerCategory })} placeholder={tr('Select a category...')}
        options={BLOCKER_CATEGORIES.map((category) => ({ value: category, label: obstacleTypeLabels[category] }))}>
        {values.blockerCategory && (
          <span className="field-hint">
            {suggestPartnerFor(values.blockerCategory)?.label ?? tr('Look for a partner or connector who can help directly.')}
          </span>
        )}
        {hasPartnerProfile && (
          <span className="field-hint">{tr('This step already has an ideal partner profile — see the Partners page for who to recruit.')}</span>
        )}
      </SelectField>
      <Field name="blockerReason" className="field-full">
        {tr('Blocker Reason')}
        <Textarea value={values.blockerReason} onChange={(event) => change({ blockerReason: event.target.value })} required />
      </Field>
    </>
  );
}

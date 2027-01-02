import Checkbox from '@mui/material/Checkbox';
import { holdsMoreThan } from '../../hooks/useFormValues';
import { tr } from '../../i18n/translate';
import type { Goal, ObstacleType, Priority, VisionStep, WorkStatus } from '../../types/vision';
import { obstacleTypeLabels, priorityLabels, workStatusLabels } from '../../utils/enumLabels';
import { GAP_KINDS } from '../../utils/gapStep';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import { Field } from '../common/Field';
import { optionsOffered, optionsFromLabels } from '../common/FilterSelect';
import { Input } from '../common/Input';
import { MoreDetails } from '../common/MoreDetails';
import { SelectField } from '../common/SelectField';
import { Textarea } from '../common/Textarea';
import { ClearableDate } from '../common/ClearableDate';

export type StepFormValues = {
  goalId: string;
  title: string;
  targetDate: string;
  owner: string;
  priority: Priority;
  complex: boolean;
  resources: string;
  /** V17 BL-FR-18: the kind of gap the resources text describes. */
  gapKind: ObstacleType | '';
  description: string;
  sequenceNumber: number;
  startDate: string;
  status: WorkStatus;
};

export const NEW_STEP: StepFormValues = {
  goalId: '', title: '', targetDate: '', owner: '', priority: 'HIGH', complex: false, resources: '', gapKind: '', description: '',
  sequenceNumber: 1, startDate: '', status: 'NOT_STARTED',
};

const DETAILS = ['complex', 'resources', 'gapKind', 'description', 'sequenceNumber', 'startDate', 'status'] as const;
/** The app gives every step a sequence number itself, so that alone never opens More details. */
const OPENS_DETAILS = DETAILS.filter((name) => name !== 'sequenceNumber');

export function stepFormValues(step: VisionStep): StepFormValues {
  return {
    goalId: String(step.goalId),
    title: step.title,
    targetDate: step.targetDate ?? '',
    owner: step.owner,
    priority: step.priority,
    complex: step.complex,
    resources: step.resources ?? '',
    gapKind: step.gapKind ?? '',
    description: step.description ?? '',
    sequenceNumber: step.sequenceNumber,
    startDate: step.startDate ?? '',
    status: step.status,
  };
}

/**
 * V99 (FR-99-03, FR-99-04, FR-99-11): the step form. Five fields first, the
 * rest behind More details. What is missing is asked right below Complex step.
 */
export function StepFormFields({ values, change, goals }: Readonly<{
  values: StepFormValues;
  change: (patch: Partial<StepFormValues>) => void;
  goals: Goal[];
}>) {
  const helper = values.gapKind ? suggestPartnerFor(values.gapKind) : null;
  return (
    <>
      <Field name="title" className="field-full">
        {tr('Title')}
        <Input value={values.title} onChange={(event) => change({ title: event.target.value })} required autoFocus />
      </Field>
      <SelectField name="goalId" className="field-full" label={tr('Goal')} required value={values.goalId}
        onChange={(goalId) => change({ goalId })} options={optionsOffered(goals, (goal) => goal.title, values.goalId)} />
      <Field name="targetDate">
        {tr('Target Date')}
        <ClearableDate label={tr('Target Date')} value={values.targetDate} onClear={() => change({ targetDate: '' })}>
          <Input type="date" aria-label={tr('Target Date')} value={values.targetDate} onChange={(event) => change({ targetDate: event.target.value })} />
        </ClearableDate>
      </Field>
      <Field name="owner">
        {tr('Owner')}
        <Input value={values.owner} onChange={(event) => change({ owner: event.target.value })} required />
      </Field>
      <SelectField name="priority" label={tr('Priority')} value={values.priority} onChange={(priority) => change({ priority })}
        options={optionsFromLabels(priorityLabels)} />
      <MoreDetails filled={holdsMoreThan(values, NEW_STEP, OPENS_DETAILS)} fieldNames={DETAILS}
        summary={tr('Complex step, what is missing, description, sequence, start date, status')}>
        <label className="field-full">
          <span className="inline-meta">
            <Checkbox checked={values.complex} onChange={(event) => change({ complex: event.target.checked })} />
            {tr('Complex step')}
          </span>
        </label>
        <Field name="resources" className="field-full">
          {tr('What is missing, and who or what could supply it?')}
          <Textarea rows={2} value={values.resources} placeholder={tr('Money, tools, skills, information, and who could help')}
            onChange={(event) => change({ resources: event.target.value })} />
          <span className="field-hint">{tr("Skill, money, time or knowledge you don't have yet.")}</span>
        </Field>
        <SelectField name="gapKind" label={tr('Kind of gap')} value={values.gapKind} onChange={(gapKind) => change({ gapKind })}
          options={[{ value: '', label: tr('None') }, ...GAP_KINDS.map((kind) => ({ value: kind, label: obstacleTypeLabels[kind] }))]}>
          {helper && <span className="field-hint">{tr('Suggested helper: {helper}', { helper: helper.label })}</span>}
        </SelectField>
        <Field name="sequenceNumber">
          {tr('Sequence')}
          <Input type="number" min="0" value={values.sequenceNumber} onChange={(event) => change({ sequenceNumber: Number(event.target.value) })} required />
        </Field>
        <Field name="description" className="field-full">
          {tr('Description')}
          <Textarea rows={2} value={values.description} onChange={(event) => change({ description: event.target.value })} />
        </Field>
        <Field name="startDate">
          {tr('Start Date')}
          <ClearableDate label={tr('Start Date')} value={values.startDate} onClear={() => change({ startDate: '' })}>
            <Input type="date" aria-label={tr('Start Date')} value={values.startDate} max={values.targetDate || undefined}
              onChange={(event) => change({ startDate: event.target.value })} />
          </ClearableDate>
        </Field>
        <SelectField name="status" label={tr('Status')} value={values.status} onChange={(status) => change({ status })}
          options={optionsFromLabels(workStatusLabels)} />
      </MoreDetails>
    </>
  );
}

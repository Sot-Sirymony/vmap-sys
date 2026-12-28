import Checkbox from '@mui/material/Checkbox';
import { holdsMoreThan } from '../../hooks/useFormValues';
import { tr } from '../../i18n/translate';
import type { Dream, Goal, Priority, ScheduleMode, VisionArea, WorkStatus } from '../../types/vision';
import { priorityLabels, scheduleModeLabels, workStatusLabels } from '../../utils/enumLabels';
import { OutcomeOnlyHint } from '../coaching/OutcomeOnlyHint';
import { Field } from '../common/Field';
import { optionsOffered, optionsFromLabels } from '../common/FilterSelect';
import { Input } from '../common/Input';
import { MoreDetails } from '../common/MoreDetails';
import { RankField } from '../common/RankField';
import { SelectField } from '../common/SelectField';
import { Textarea } from '../common/Textarea';
import { ClearableDate } from '../common/ClearableDate';

export type GoalFormValues = {
  dreamId: string;
  title: string;
  successCriteria: string;
  targetDate: string;
  priority: Priority;
  description: string;
  /** V66 (GS-FR-05): the goal's life area; blank uses the dream's. */
  visionAreaId: string;
  startDate: string;
  letterRank: string;
  status: WorkStatus;
  moonshot: boolean;
  moonshotVision: string;
  scheduleMode: ScheduleMode;
};

export const NEW_GOAL: GoalFormValues = {
  dreamId: '', title: '', successCriteria: '', targetDate: '', priority: 'HIGH', description: '', visionAreaId: '', startDate: '',
  letterRank: '', status: 'NOT_STARTED', moonshot: false, moonshotVision: '', scheduleMode: 'BOTTOM_UP',
};

const DETAILS = ['description', 'visionAreaId', 'startDate', 'letterRank', 'status', 'moonshot', 'moonshotVision', 'scheduleMode'] as const;

export function goalFormValues(goal: Goal): GoalFormValues {
  return {
    dreamId: String(goal.dreamId),
    title: goal.title,
    successCriteria: goal.successCriteria ?? '',
    targetDate: goal.targetDate ?? '',
    priority: goal.priority,
    description: goal.description ?? '',
    visionAreaId: goal.visionAreaId ? String(goal.visionAreaId) : '',
    startDate: goal.startDate ?? '',
    letterRank: goal.letterRank ?? '',
    status: goal.status,
    moonshot: goal.moonshot,
    moonshotVision: goal.moonshotVision ?? '',
    scheduleMode: goal.scheduleMode,
  };
}

/** V99 (FR-99-03, FR-99-04): the goal form. Five fields first, the rest behind More details. */
export function GoalFormFields({ values, change, dreams, visionAreas, editingId }: Readonly<{
  values: GoalFormValues;
  change: (patch: Partial<GoalFormValues>) => void;
  dreams: Dream[];
  visionAreas: VisionArea[];
  editingId: number | null;
}>) {
  const dreamAreaId = dreams.find((dream) => String(dream.id) === values.dreamId)?.visionAreaId;
  // The server saves the dream's own area on a goal that names none, so that is the starting value too.
  const compared = values.visionAreaId === String(dreamAreaId) ? { ...values, visionAreaId: '' } : values;
  return (
    <>
      <Field name="title" className="field-full">
        {tr('Title')}
        <Input value={values.title} onChange={(event) => change({ title: event.target.value })} required autoFocus />
      </Field>
      <SelectField name="dreamId" className="field-full" label={tr('Dream')} required value={values.dreamId}
        onChange={(dreamId) => change({ dreamId })} options={optionsOffered(dreams, (dream) => dream.title, values.dreamId)} />
      <Field name="successCriteria" className="field-full">
        {tr("How you'll know it's done")}
        <Textarea rows={2} value={values.successCriteria} onChange={(event) => change({ successCriteria: event.target.value })} />
      </Field>
      {/* V17 BL-FR-12, BL-FR-13: the goal is the result only. */}
      <OutcomeOnlyHint level="goal" texts={[values.title, values.description, values.successCriteria]}
        recordKey={editingId === null ? undefined : `goal-${editingId}`} />
      <Field name="targetDate">
        {tr('Target Date')}
        <ClearableDate label={tr('Target Date')} value={values.targetDate} onClear={() => change({ targetDate: '' })}>
          <Input type="date" aria-label={tr('Target Date')} value={values.targetDate} onChange={(event) => change({ targetDate: event.target.value })} />
        </ClearableDate>
      </Field>
      <SelectField name="priority" label={tr('Priority')} value={values.priority} onChange={(priority) => change({ priority })}
        options={optionsFromLabels(priorityLabels)} />
      <MoreDetails filled={holdsMoreThan(compared, NEW_GOAL, DETAILS)} fieldNames={DETAILS}
        summary={tr('Description, life area, start date, rank, status, moonshot, scheduling')}>
        <Field name="description" className="field-full">
          {tr('Description')}
          <Textarea rows={2} value={values.description} onChange={(event) => change({ description: event.target.value })} />
        </Field>
        <SelectField name="visionAreaId" label={tr('Life area')} value={values.visionAreaId} onChange={(visionAreaId) => change({ visionAreaId })}
          options={[{ value: '', label: tr('Same as the dream') }, ...optionsOffered(visionAreas, (area) => area.name, values.visionAreaId)]} />
        <Field name="startDate">
          {tr('Start Date')}
          <ClearableDate label={tr('Start Date')} value={values.startDate} onClear={() => change({ startDate: '' })}>
            <Input type="date" aria-label={tr('Start Date')} value={values.startDate} max={values.targetDate || undefined}
              onChange={(event) => change({ startDate: event.target.value })} />
          </ClearableDate>
        </Field>
        <RankField label={tr('Rank')} value={values.letterRank} onChange={(letterRank) => change({ letterRank })}
          explanation={tr('Optional. A, B, C… — assigned after listing everything, to mark which goals under this dream come first. Ties are fine; nothing enforces a unique order.')} />
        <SelectField name="status" label={tr('Status')} value={values.status} onChange={(status) => change({ status })}
          options={optionsFromLabels(workStatusLabels)} />
        <label className="field-full">
          <span className="inline-meta">
            <Checkbox checked={values.moonshot} onChange={(event) => change({ moonshot: event.target.checked })} />
            {tr('Moonshot goal')}
          </span>
        </label>
        {values.moonshot && (
          <Field name="moonshotVision" className="field-full">
            {tr('Moonshot vision')}
            <Textarea rows={2} value={values.moonshotVision} onChange={(event) => change({ moonshotVision: event.target.value })} />
            <span className="field-hint">
              {tr('If resources were no limit, what would the ideal result look like? Aim beyond what feels achievable — this is aspirational only and never changes the goal\'s progress or completion.')}
            </span>
          </Field>
        )}
        <SelectField name="scheduleMode" className="field-full" label={tr('Target date scheduling')} value={values.scheduleMode}
          onChange={(scheduleMode) => change({ scheduleMode })} options={optionsFromLabels(scheduleModeLabels)}>
          <span className="field-hint">
            {values.scheduleMode === 'BOTTOM_UP'
              ? tr("This goal's target date must be on or after its steps' target dates — set from the bottom up.")
              : tr('A real external deadline that cannot move. Steps running past it are flagged, not blocked.')}
          </span>
        </SelectField>
      </MoreDetails>
    </>
  );
}

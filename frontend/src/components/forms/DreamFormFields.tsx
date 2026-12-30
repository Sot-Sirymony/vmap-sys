import Checkbox from '@mui/material/Checkbox';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { holdsMoreThan } from '../../hooks/useFormValues';
import { tr } from '../../i18n/translate';
import type { Dream, DreamStatus, DreamType, Priority, ScheduleMode, VisionArea } from '../../types/vision';
import {
  DECISION_CHECKLIST_QUESTIONS, dreamStatusLabels, dreamTypeLabels, EMPTY_DECISION_ANSWERS, isDecisionChecklistComplete,
  priorityLabels, scheduleModeLabels, type DecisionChecklistKey,
} from '../../utils/enumLabels';
import { ClarityQuestion } from '../coaching/ClarityQuestion';
import { OutcomeOnlyHint } from '../coaching/OutcomeOnlyHint';
import { Field } from '../common/Field';
import { optionsOffered, optionsFromLabels } from '../common/FilterSelect';
import { Input } from '../common/Input';
import { MoreDetails } from '../common/MoreDetails';
import { RankField } from '../common/RankField';
import { SelectField } from '../common/SelectField';
import { Textarea } from '../common/Textarea';
import { ClearableDate } from '../common/ClearableDate';
import { DreamColumns } from '../vision-map/DreamWindow';

export type DreamFormValues = {
  visionAreaId: string;
  title: string;
  whyImportant: string;
  successDefinition: string;
  targetDate: string;
  priority: Priority;
  description: string;
  dreamType: DreamType;
  startDate: string;
  letterRank: string;
  status: DreamStatus;
  moonshot: boolean;
  moonshotVision: string;
  imageUrl: string;
  scheduleMode: ScheduleMode;
};

export const NEW_DREAM: DreamFormValues = {
  visionAreaId: '', title: '', whyImportant: '', successDefinition: '', targetDate: '', priority: 'HIGH', description: '',
  dreamType: 'LONG_TERM', startDate: '', letterRank: '', status: 'ACTIVE', moonshot: false, moonshotVision: '', imageUrl: '',
  scheduleMode: 'BOTTOM_UP',
};

/** The fields behind More details; one that is not at its starting value opens it (FR-99-05). */
const DETAILS = [
  'description', 'dreamType', 'startDate', 'letterRank', 'status', 'moonshot', 'moonshotVision', 'imageUrl', 'scheduleMode',
] as const;

export function dreamFormValues(dream: Dream): DreamFormValues {
  return {
    visionAreaId: String(dream.visionAreaId),
    title: dream.title,
    whyImportant: dream.whyImportant ?? '',
    successDefinition: dream.successDefinition ?? '',
    targetDate: dream.targetDate ?? '',
    priority: dream.priority,
    description: dream.description ?? '',
    dreamType: dream.dreamType,
    startDate: dream.startDate ?? '',
    letterRank: dream.letterRank ?? '',
    status: dream.status,
    moonshot: dream.moonshot,
    moonshotVision: dream.moonshotVision ?? '',
    imageUrl: dream.imageUrl ?? '',
    scheduleMode: dream.scheduleMode,
  };
}

const typeOptions = optionsFromLabels(dreamTypeLabels);
// Only the Archive action archives.
const statusOptions = optionsFromLabels(dreamStatusLabels).filter((option) => option.value !== 'ARCHIVED');

/**
 * V99 (FR-99-03 to FR-99-08): the dream form. Six fields first, each with the
 * question it answers below it; every other field stands behind More details.
 * V135: a dream that is changed shows all of them in the two columns of a record's window.
 */
export function DreamFormFields({ values, change, visionAreas, editingId, code, asksDecision, decisions, onDecisions }: Readonly<{
  values: DreamFormValues;
  change: (patch: Partial<DreamFormValues>) => void;
  visionAreas: VisionArea[];
  editingId: number | null;
  /** The D- code of the dream that is changed. */
  code?: string;
  /** FR-55.1: a high-priority moonshot dream becomes Active for the first time. */
  asksDecision: boolean;
  decisions: Record<DecisionChecklistKey, boolean | null>;
  onDecisions: (decisions: Record<DecisionChecklistKey, boolean | null>) => void;
}>) {
  const { title, whyImportant, successDefinition, description } = values;
  const what = (
    <>
      <ClarityQuestion className="field-full" question={tr('What exactly do you want to achieve?')} answered={title.trim().length >= 8}>
        <Field name="title">
          {tr('Title')}
          <Input value={title} onChange={(event) => change({ title: event.target.value })} required autoFocus />
        </Field>
      </ClarityQuestion>
      <ClarityQuestion className="field-full" question={tr('Which area of life or work does this belong to?')} answered={Boolean(values.visionAreaId)}>
        <SelectField name="visionAreaId" label={tr('Vision Area')} required value={values.visionAreaId}
          onChange={(visionAreaId) => change({ visionAreaId })} placeholder={tr('Select a vision area')}
          options={optionsOffered(visionAreas, (area) => area.name, values.visionAreaId)} />
      </ClarityQuestion>
      <ClarityQuestion className="field-full" question={tr('Why does this matter to you?')} answered={whyImportant.trim().length >= 15}>
        <Field name="whyImportant">
          {tr('Why Important')}
          <Textarea rows={2} value={whyImportant} onChange={(event) => change({ whyImportant: event.target.value })} />
          {/* V66 (GS-FR-03): needed to leave Idea, and kept once written. */}
          <span className="field-hint">{tr('Needed before this dream leaves Idea. It keeps you going when it gets hard.')}</span>
        </Field>
      </ClarityQuestion>
      <ClarityQuestion className="field-full" question={tr('What will success look like?')} answered={successDefinition.trim().length >= 15}>
        <Field name="successDefinition">
          {tr('Success Definition')}
          <Textarea rows={2} value={successDefinition} onChange={(event) => change({ successDefinition: event.target.value })} />
        </Field>
      </ClarityQuestion>
      {/* V17 BL-FR-11, BL-FR-13: the dream is the outcome only. */}
      <OutcomeOnlyHint level="dream" texts={[title, description, successDefinition]}
        recordKey={editingId === null ? undefined : `dream-${editingId}`} />
    </>
  );
  const targetDate = (
    <ClarityQuestion question={tr('When do you want to achieve it?')} answered={Boolean(values.targetDate)}>
      <Field name="targetDate">
        {tr('Target Date')}
        <ClearableDate label={tr('Target Date')} value={values.targetDate} onClear={() => change({ targetDate: '' })}>
          <Input type="date" aria-label={tr('Target Date')} value={values.targetDate} onChange={(event) => change({ targetDate: event.target.value })} />
        </ClearableDate>
      </Field>
    </ClarityQuestion>
  );
  const priority = (
    <SelectField name="priority" label={tr('Priority')} value={values.priority} onChange={(priority) => change({ priority })}
      options={optionsFromLabels(priorityLabels)} />
  );
  const about = (
    <Field name="description" className="field-full">
      {tr('Description')}
      <Textarea rows={2} value={description} onChange={(event) => change({ description: event.target.value })} />
    </Field>
  );
  const type = (
    <SelectField name="dreamType" label={tr('Type')} value={values.dreamType} onChange={(dreamType) => change({ dreamType })} options={typeOptions} />
  );
  const startDate = (
    <Field name="startDate">
      {tr('Start Date')}
      <ClearableDate label={tr('Start Date')} value={values.startDate} onClear={() => change({ startDate: '' })}>
        <Input type="date" aria-label={tr('Start Date')} value={values.startDate} max={values.targetDate || undefined}
          onChange={(event) => change({ startDate: event.target.value })} />
      </ClearableDate>
    </Field>
  );
  const rank = (
    <RankField label={tr('Rank within this area')} value={values.letterRank} onChange={(letterRank) => change({ letterRank })}
      explanation={tr('Optional. A, B, C… — assigned after listing everything, to mark which dreams in this area come first. Ties are fine; nothing enforces a unique order.')} />
  );
  const status = (
    <SelectField name="status" label={tr('Status')} value={values.status} onChange={(status) => change({ status })} options={statusOptions} />
  );
  const moonshot = (
    <>
      <label className="field-full">
        <span className="inline-meta">
          <Checkbox checked={values.moonshot} onChange={(event) => change({ moonshot: event.target.checked })} />
          {tr('Moonshot dream')}
        </span>
      </label>
      {values.moonshot && (
        <Field name="moonshotVision" className="field-full">
          {tr('Moonshot vision')}
          <Textarea rows={2} value={values.moonshotVision} onChange={(event) => change({ moonshotVision: event.target.value })} />
          <span className="field-hint">
            {tr('If resources were no limit, what would the ideal result look like? Aim beyond what feels achievable — this is aspirational only and never changes the dream\'s progress or completion.')}
          </span>
        </Field>
      )}
    </>
  );
  const questions = asksDecision && <DecisionQuestions decisions={decisions} onDecisions={onDecisions} />;
  const picture = (
    <Field name="imageUrl" className="field-full">
      {tr('Visual anchor (image link)')}
      <Input type="url" value={values.imageUrl} onChange={(event) => change({ imageUrl: event.target.value })} placeholder="https://..." />
      <span className="field-hint">
        {tr('Optional. A link to a picture of what achieving this dream looks like — no upload, just paste a link to an image hosted elsewhere.')}
      </span>
    </Field>
  );
  const scheduling = (
    <SelectField name="scheduleMode" className="field-full" label={tr('Target date scheduling')} value={values.scheduleMode}
      onChange={(scheduleMode) => change({ scheduleMode })} options={optionsFromLabels(scheduleModeLabels)}>
      <span className="field-hint">
        {values.scheduleMode === 'BOTTOM_UP'
          ? tr("This dream's target date must be on or after its goals' target dates — set from the bottom up.")
          : tr('A real external deadline that cannot move. Goals running past it are flagged, not blocked.')}
      </span>
    </SelectField>
  );

  // V135 (FR-135-15): a dream that is changed has the window of a record, with nothing folded away.
  if (editingId !== null) {
    return (
      <DreamColumns code={code} status={values.status} priority={values.priority}
        main={<>{what}{about}{questions}</>}
        details={<>{status}{priority}{type}{rank}{startDate}{targetDate}{scheduling}</>}
        picture={<>{moonshot}{picture}</>} />
    );
  }
  return (
    <>
      {what}
      {targetDate}
      {priority}
      <MoreDetails filled={holdsMoreThan(values, NEW_DREAM, DETAILS)} fieldNames={DETAILS}
        summary={tr('Description, type, start date, rank, status, moonshot, picture, scheduling')}>
        {about}
        {type}
        {startDate}
        {rank}
        {status}
        {moonshot}
        {questions}
        {picture}
        {scheduling}
      </MoreDetails>
    </>
  );
}

/** FR-55.1: V142 also shows it in the dream's own window. */
export function DecisionQuestions({ decisions, onDecisions }: Readonly<{
  decisions: Record<DecisionChecklistKey, boolean | null>;
  onDecisions: (decisions: Record<DecisionChecklistKey, boolean | null>) => void;
}>) {
  const answer = (value: boolean | null) => {
    if (value === null) {
      return '';
    }
    return value ? 'yes' : 'no';
  };
  return (
    <div className="field-full diligence-checklist">
      <strong>{tr('Before you move this moonshot dream to Active…')}</strong>
      <p>
        {tr('This is a high-priority moonshot dream. Answer all eight questions honestly, or instead link at least two Advisor or Mentor partners to it (directly or through one of its goals) on the Partners page. Either one clears this check — there\'s no right answer here, only an honest one.')}
      </p>
      {DECISION_CHECKLIST_QUESTIONS.map((question) => (
        <div className="diligence-row" key={question.key}>
          <span>{question.label}</span>
          <ToggleButtonGroup size="small" exclusive value={answer(decisions[question.key])} aria-label={question.label}
            onChange={(_event, value) => {
              if (value !== null) {
                onDecisions({ ...EMPTY_DECISION_ANSWERS, ...decisions, [question.key]: value === 'yes' });
              }
            }}>
            <ToggleButton value="no">{tr('No')}</ToggleButton>
            <ToggleButton value="yes">{tr('Yes')}</ToggleButton>
          </ToggleButtonGroup>
        </div>
      ))}
      <span className="field-hint">
        {isDecisionChecklistComplete(decisions)
          ? tr('All eight answered — this checklist clears the gate on save.')
          : tr('{done} of {total} answered.', {
            done: DECISION_CHECKLIST_QUESTIONS.filter((question) => decisions[question.key] !== null).length, total: DECISION_CHECKLIST_QUESTIONS.length })}
      </span>
    </div>
  );
}

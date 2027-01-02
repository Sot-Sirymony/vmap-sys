import { announceResume } from '../move/resumeOffer';
import { FormEvent, useMemo, useState } from 'react';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { updateDream } from '../../api/dreamApi';
import type { Dream, DreamRequest, DreamStatus, DreamType, Priority, ScheduleMode } from '../../types/vision';
import {
  DECISION_CHECKLIST_QUESTIONS, isDecisionChecklistComplete, scheduleModeLabels, type DecisionChecklistKey,
} from '../../utils/enumLabels';
import { OutcomeOnlyHint } from '../coaching/OutcomeOnlyHint';
import { CrudModalForm } from '../common/CrudModalForm';
import { Field } from '../common/Field';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useFormValues } from '../../hooks/useFormValues';
import { dreamFormValues } from '../forms/DreamFormFields';
import { tr } from '../../i18n/translate';
import { ClearableDate } from '../common/ClearableDate';
import { RecordTheme, useRecordLook } from '../record-detail/RecordLook';
import { DreamComments } from './DreamComments';
import { DreamColumns, dreamFrame } from './DreamWindow';

const DREAM_STATUSES: { value: DreamStatus; label: string }[] = [
  { value: 'IDEA', label: tr('Idea') },
  { value: 'ACTIVE', label: tr('Active') },
  { value: 'PAUSED', label: tr('Paused') },
  { value: 'COMPLETED', label: tr('Completed') },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'LOW', label: tr('Low') },
  { value: 'MEDIUM', label: tr('Medium') },
  { value: 'HIGH', label: tr('High') },
  { value: 'CRITICAL', label: tr('Critical') },
];

type Props = {
  token: string;
  dream: Dream;
  /** Opens with this status chosen, e.g. Active when a status change needs the decision checklist (FR-55.1). */
  initialStatus?: DreamStatus;
  onClose: () => void;
  /** Called after a save, before the dialog closes; reload the page's data here. */
  onSaved: () => Promise<void> | void;
};

/**
 * The Edit Dream form, used by the Vision Map tree and by the dream cards on
 * the Vision Map overview (V38.14), so editing a dream from a card no longer
 * opens its map. Mount it to open it; it starts from the dream's values.
 */
export function DreamEditDialog({ token, dream, initialStatus, onClose, onSaved }: Readonly<Props>) {
  const form = useDialogAction();
  const look = useRecordLook();
  const { values, change, replace } = useFormValues({ ...dreamFormValues(dream), status: initialStatus ?? dream.status });
  const [dreamDecisionAnswers, setDreamDecisionAnswers] = useState<Record<DecisionChecklistKey, boolean | null>>(() => ({
    decisionSkippedResearch: dream.decisionSkippedResearch ?? null,
    decisionAssumedNoChange: dream.decisionAssumedNoChange ?? null,
    decisionTrustedUnverifiedClaim: dream.decisionTrustedUnverifiedClaim ?? null,
    decisionJudgedByAppearance: dream.decisionJudgedByAppearance ?? null,
    decisionUnderTimePressure: dream.decisionUnderTimePressure ?? null,
    decisionNoOutsideInput: dream.decisionNoOutsideInput ?? null,
    decisionChasedEasyReward: dream.decisionChasedEasyReward ?? null,
    decisionDismissedDisagreeingAdvice: dream.decisionDismissedDisagreeingAdvice ?? null,
  }));
  // FR-55.4: null until the BR-44 gate has cleared for this dream — that's
  // when the checklist below is shown; once cleared, it never re-fires.
  const dreamDecisionGateClearedAt = dream.decisionGateClearedAt ?? null;

  // FR-55.1: same gate as DreamsPage's flat form — Gate B (two linked
  // counselors) isn't checked here; the backend enforces the real either/or rule.
  const showDreamDecisionChecklist = !dreamDecisionGateClearedAt
    && values.moonshot
    && (values.priority === 'HIGH' || values.priority === 'CRITICAL')
    && values.status === 'ACTIVE';

  // The same draft as on the Dreams page: it is the same form for the same dream.
  const draft = useFormDraft({
    name: 'dream', id: dream.id, open: true,
    values: useMemo(() => ({ ...values, decisionAnswers: dreamDecisionAnswers }), [values, dreamDecisionAnswers]),
    onRestore: ({ decisionAnswers, ...fields }) => {
      replace(fields);
      setDreamDecisionAnswers(decisionAnswers);
    },
  });

  async function submitDreamEdit(event: FormEvent) {
    event.preventDefault();
    return form.run(async () => {
      const request: DreamRequest = {
        visionAreaId: dream.visionAreaId,
        title: values.title,
        description: values.description,
        whyImportant: values.whyImportant,
        successDefinition: values.successDefinition,
        dreamType: values.dreamType,
        priority: values.priority,
        letterRank: values.letterRank || undefined,
        startDate: values.startDate || null,
        targetDate: values.targetDate || undefined,
        status: values.status,
        moonshot: values.moonshot,
        moonshotVision: values.moonshot ? values.moonshotVision : undefined,
        imageUrl: values.imageUrl.trim() || undefined,
        scheduleMode: values.scheduleMode,
        decisionSkippedResearch: dreamDecisionAnswers.decisionSkippedResearch ?? undefined,
        decisionAssumedNoChange: dreamDecisionAnswers.decisionAssumedNoChange ?? undefined,
        decisionTrustedUnverifiedClaim: dreamDecisionAnswers.decisionTrustedUnverifiedClaim ?? undefined,
        decisionJudgedByAppearance: dreamDecisionAnswers.decisionJudgedByAppearance ?? undefined,
        decisionUnderTimePressure: dreamDecisionAnswers.decisionUnderTimePressure ?? undefined,
        decisionNoOutsideInput: dreamDecisionAnswers.decisionNoOutsideInput ?? undefined,
        decisionChasedEasyReward: dreamDecisionAnswers.decisionChasedEasyReward ?? undefined,
        decisionDismissedDisagreeingAdvice: dreamDecisionAnswers.decisionDismissedDisagreeingAdvice ?? undefined,
      };
      announceResume(dream, await updateDream(token, dream.id, request));
      await onSaved();
      onClose();
    }, tr('Unable to save dream.'));
  }

  return (
    <RecordTheme look={look}>
    <CrudModalForm
      editing
      createLabel={tr('Save')}
      editTitle={tr('Edit Dream')}
      form={form}
      onSubmit={submitDreamEdit}
      onCancelEdit={() => { form.close(); onClose(); }}
      draft={draft}
      record={dreamFrame(look)}
      below={<DreamComments key={dream.id} token={token} dream={dream} />}
    >
      <DreamColumns code={dream.code} status={values.status} priority={values.priority}
        main={<>
          <Field name="title" className="field-full">
            {tr('Title')}
            <Input value={values.title} onChange={(event) => change({ title: event.target.value })} required autoFocus />
          </Field>
          {/* V17 BL-FR-11, BL-FR-13: the dream is the outcome only. */}
          <OutcomeOnlyHint level="dream" texts={[values.title, values.description, values.successDefinition]} recordKey={`dream-${dream.id}`} />
          <Field name="whyImportant" className="field-full">
            {tr('Why Important')}
            <Textarea value={values.whyImportant} onChange={(event) => change({ whyImportant: event.target.value })} />
          </Field>
          <Field name="successDefinition" className="field-full">
            {tr('Success Definition')}
            <Textarea value={values.successDefinition} onChange={(event) => change({ successDefinition: event.target.value })} />
          </Field>
          <Field name="description" className="field-full">
            {tr('Description')}
            <Textarea value={values.description} onChange={(event) => change({ description: event.target.value })} />
          </Field>
          {showDreamDecisionChecklist && (
            <div className="field-full diligence-checklist">
              <strong>{tr('Before you move this moonshot dream to Active…')}</strong>
              <p>
                {tr('This is a high-priority moonshot dream. Answer all eight questions honestly, or instead link at least two Advisor or Mentor partners to it (directly or through one of its goals) on the Partners page. Either one clears this check.')}
              </p>
              {DECISION_CHECKLIST_QUESTIONS.map((question) => (
                <div className="diligence-row" key={question.key}>
                  <span>{question.label}</span>
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={dreamDecisionAnswers[question.key] === null ? '' : dreamDecisionAnswers[question.key] ? 'yes' : 'no'}
                    onChange={(_event, value) => {
                      if (value === null) {
                        return;
                      }
                      setDreamDecisionAnswers((current) => ({ ...current, [question.key]: value === 'yes' }));
                    }}
                    aria-label={question.label}
                  >
                    <ToggleButton value="no">{tr('No')}</ToggleButton>
                    <ToggleButton value="yes">{tr('Yes')}</ToggleButton>
                  </ToggleButtonGroup>
                </div>
              ))}
              <span className="field-hint">
                {isDecisionChecklistComplete(dreamDecisionAnswers)
                  ? tr('All eight answered — this checklist clears the gate on save.')
                  : tr('{done} of {total} answered.', { done: DECISION_CHECKLIST_QUESTIONS.filter((question) => dreamDecisionAnswers[question.key] !== null).length, total: DECISION_CHECKLIST_QUESTIONS.length })}
              </span>
            </div>
          )}
        </>}
        details={<>
          <Field name="status">
            {tr('Status')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={values.status} onChange={(event) => change({ status: event.target.value as DreamStatus })}>
                {DREAM_STATUSES.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </Field>
          <Field name="priority">
            {tr('Priority')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={values.priority} onChange={(event) => change({ priority: event.target.value as Priority })}>
                {PRIORITY_OPTIONS.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </Field>
          <Field name="dreamType">
            {tr('Type')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Type') }} value={values.dreamType} onChange={(event) => change({ dreamType: event.target.value as DreamType })}>
                <MenuItem value="SHORT_TERM">{tr('Short Term')}</MenuItem>
                <MenuItem value="LONG_TERM">{tr('Long Term')}</MenuItem>
                <MenuItem value="LIFETIME">{tr('Lifetime')}</MenuItem>
              </Select>
            </FormControl>
          </Field>
          <Field name="letterRank">
            {tr('Rank within this area')}
            <Input
              value={values.letterRank}
              onChange={(event) => change({ letterRank: event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, '') })}
              placeholder={tr('e.g. A')}
              maxLength={1}
            />
          </Field>
          <Field name="startDate">
            {tr('Start Date (optional)')}
            <ClearableDate label={tr('Start Date')} value={values.startDate} onClear={() => change({ startDate: '' })}>
              <Input type="date" aria-label={tr('Start Date (optional)')} value={values.startDate} max={values.targetDate || undefined}
                onChange={(event) => change({ startDate: event.target.value })} />
            </ClearableDate>
          </Field>
          <Field name="targetDate">
            {tr('Target Date (optional)')}
            <ClearableDate label={tr('Target Date')} value={values.targetDate} onClear={() => change({ targetDate: '' })}>
              <Input type="date" aria-label={tr('Target Date (optional)')} value={values.targetDate} onChange={(event) => change({ targetDate: event.target.value })} />
            </ClearableDate>
          </Field>
          <Field name="scheduleMode" className="field-full">
            {tr('Target date scheduling')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Target date scheduling') }} value={values.scheduleMode} onChange={(event) => change({ scheduleMode: event.target.value as ScheduleMode })}>
                <MenuItem value="BOTTOM_UP">{scheduleModeLabels.BOTTOM_UP}</MenuItem>
                <MenuItem value="TOP_DOWN_FIXED">{scheduleModeLabels.TOP_DOWN_FIXED}</MenuItem>
              </Select>
            </FormControl>
          </Field>
        </>}
        picture={<>
          <label className="field-full">
            <span className="inline-meta">
              <Checkbox checked={values.moonshot} onChange={(event) => change({ moonshot: event.target.checked })} />
              {tr('Moonshot dream')}
            </span>
          </label>
          {values.moonshot && (
            <Field name="moonshotVision" className="field-full">
              {tr('Moonshot vision')}
              <Textarea value={values.moonshotVision} onChange={(event) => change({ moonshotVision: event.target.value })} />
            </Field>
          )}
          <Field name="imageUrl" className="field-full">
            {tr('Visual anchor (image link)')}
            <Input type="url" value={values.imageUrl} onChange={(event) => change({ imageUrl: event.target.value })} placeholder="https://..." />
          </Field>
        </>}
      />
    </CrudModalForm>
    </RecordTheme>
  );
}

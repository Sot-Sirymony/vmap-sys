import { FormEvent, useState } from 'react';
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
import { ErrorMessage } from '../common/ErrorMessage';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { tr } from '../../i18n/translate';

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
  const [error, setError] = useState('');
  const [dreamTitle, setDreamTitle] = useState(dream.title);
  const [dreamDescription, setDreamDescription] = useState(dream.description ?? '');
  const [dreamWhyImportant, setDreamWhyImportant] = useState(dream.whyImportant ?? '');
  const [dreamSuccessDefinition, setDreamSuccessDefinition] = useState(dream.successDefinition ?? '');
  const [dreamTypeField, setDreamTypeField] = useState<DreamType>(dream.dreamType);
  const [dreamPriority, setDreamPriority] = useState<Priority>(dream.priority);
  const [dreamLetterRank, setDreamLetterRank] = useState(dream.letterRank ?? '');
  const [dreamTargetDate, setDreamTargetDate] = useState(dream.targetDate ?? '');
  // V72.1 (FR-72.1-35): optional start date.
  const [dreamStartDate, setDreamStartDate] = useState(dream.startDate ?? '');
  const [dreamStatusField, setDreamStatusField] = useState<DreamStatus>(initialStatus ?? dream.status);
  const [dreamMoonshot, setDreamMoonshot] = useState(dream.moonshot);
  const [dreamMoonshotVision, setDreamMoonshotVision] = useState(dream.moonshotVision ?? '');
  const [dreamImageUrl, setDreamImageUrl] = useState(dream.imageUrl ?? '');
  const [dreamScheduleMode, setDreamScheduleMode] = useState<ScheduleMode>(dream.scheduleMode);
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
  const [dreamSaving, setDreamSaving] = useState(false);

  // FR-55.1: same gate as DreamsPage's flat form — Gate B (two linked
  // counselors) isn't checked here; the backend enforces the real either/or rule.
  const showDreamDecisionChecklist = !dreamDecisionGateClearedAt
    && dreamMoonshot
    && (dreamPriority === 'HIGH' || dreamPriority === 'CRITICAL')
    && dreamStatusField === 'ACTIVE';

  async function submitDreamEdit(event: FormEvent) {
    event.preventDefault();
    setDreamSaving(true);
    setError('');
    try {
      const request: DreamRequest = {
        visionAreaId: dream.visionAreaId,
        title: dreamTitle,
        description: dreamDescription,
        whyImportant: dreamWhyImportant,
        successDefinition: dreamSuccessDefinition,
        dreamType: dreamTypeField,
        priority: dreamPriority,
        letterRank: dreamLetterRank || undefined,
        startDate: dreamStartDate || null,
        targetDate: dreamTargetDate || undefined,
        status: dreamStatusField,
        moonshot: dreamMoonshot,
        moonshotVision: dreamMoonshot ? dreamMoonshotVision : undefined,
        imageUrl: dreamImageUrl.trim() || undefined,
        scheduleMode: dreamScheduleMode,
        decisionSkippedResearch: dreamDecisionAnswers.decisionSkippedResearch ?? undefined,
        decisionAssumedNoChange: dreamDecisionAnswers.decisionAssumedNoChange ?? undefined,
        decisionTrustedUnverifiedClaim: dreamDecisionAnswers.decisionTrustedUnverifiedClaim ?? undefined,
        decisionJudgedByAppearance: dreamDecisionAnswers.decisionJudgedByAppearance ?? undefined,
        decisionUnderTimePressure: dreamDecisionAnswers.decisionUnderTimePressure ?? undefined,
        decisionNoOutsideInput: dreamDecisionAnswers.decisionNoOutsideInput ?? undefined,
        decisionChasedEasyReward: dreamDecisionAnswers.decisionChasedEasyReward ?? undefined,
        decisionDismissedDisagreeingAdvice: dreamDecisionAnswers.decisionDismissedDisagreeingAdvice ?? undefined,
      };
      await updateDream(token, dream.id, request);
      await onSaved();
      onClose();
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save dream.'));
      return false;
    } finally {
      setDreamSaving(false);
    }
  }

  return (
    <CrudModalForm
      editing
      createLabel={tr('Save')}
      editTitle={tr('Edit Dream')}
      saving={dreamSaving}
      onSubmit={submitDreamEdit}
      onCancelEdit={onClose}
    >
      {error && <ErrorMessage message={error} />}
      <label>
        {tr('Title')}
        <Input value={dreamTitle} onChange={(event) => setDreamTitle(event.target.value)} required autoFocus />
      </label>
      <label>
        {tr('Type')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Type') }} value={dreamTypeField} onChange={(event) => setDreamTypeField(event.target.value as DreamType)}>
            <MenuItem value="SHORT_TERM">{tr('Short Term')}</MenuItem>
            <MenuItem value="LONG_TERM">{tr('Long Term')}</MenuItem>
            <MenuItem value="LIFETIME">{tr('Lifetime')}</MenuItem>
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Start Date (optional)')}
        <Input type="date" value={dreamStartDate} max={dreamTargetDate || undefined}
          onChange={(event) => setDreamStartDate(event.target.value)} />
      </label>
      <label>
        {tr('Target Date (optional)')}
        <Input type="date" value={dreamTargetDate} onChange={(event) => setDreamTargetDate(event.target.value)} />
      </label>
      <label>
        {tr('Priority')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={dreamPriority} onChange={(event) => setDreamPriority(event.target.value as Priority)}>
            {PRIORITY_OPTIONS.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Rank within this area')}
        <Input
          value={dreamLetterRank}
          onChange={(event) => setDreamLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
          placeholder={tr('e.g. A')}
          maxLength={1}
        />
      </label>
      <label>
        {tr('Status')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={dreamStatusField} onChange={(event) => setDreamStatusField(event.target.value as DreamStatus)}>
            {DREAM_STATUSES.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label className="field-full">
        <span className="inline-meta">
          <Checkbox checked={dreamMoonshot} onChange={(event) => setDreamMoonshot(event.target.checked)} />
          {tr('Moonshot dream')}
        </span>
      </label>
      {dreamMoonshot && (
        <label className="field-full">
          {tr('Moonshot vision')}
          <Textarea value={dreamMoonshotVision} onChange={(event) => setDreamMoonshotVision(event.target.value)} />
        </label>
      )}
      <label className="field-full">
        Visual anchor (image link)
        <Input type="url" value={dreamImageUrl} onChange={(event) => setDreamImageUrl(event.target.value)} placeholder="https://..." />
      </label>
      <label className="field-full">
        {tr('Target date scheduling')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Target date scheduling') }} value={dreamScheduleMode} onChange={(event) => setDreamScheduleMode(event.target.value as ScheduleMode)}>
            <MenuItem value="BOTTOM_UP">{scheduleModeLabels.BOTTOM_UP}</MenuItem>
            <MenuItem value="TOP_DOWN_FIXED">{scheduleModeLabels.TOP_DOWN_FIXED}</MenuItem>
          </Select>
        </FormControl>
      </label>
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
      {/* V17 BL-FR-11, BL-FR-13: the dream is the outcome only. */}
      <OutcomeOnlyHint level="dream" texts={[dreamTitle, dreamDescription, dreamSuccessDefinition]} recordKey={`dream-${dream.id}`} />
      <label className="field-full">
        {tr('Why Important')}
        <Textarea value={dreamWhyImportant} onChange={(event) => setDreamWhyImportant(event.target.value)} />
      </label>
      <label className="field-full">
        {tr('Success Definition')}
        <Textarea value={dreamSuccessDefinition} onChange={(event) => setDreamSuccessDefinition(event.target.value)} />
      </label>
      <label className="field-full">
        {tr('Description')}
        <Textarea value={dreamDescription} onChange={(event) => setDreamDescription(event.target.value)} />
      </label>
    </CrudModalForm>
  );
}

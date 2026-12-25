import { useState } from 'react';
import { offered } from '../../utils/visibility';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { tr } from '../../i18n/translate';
import type { Dream, Goal, OfferType, PartnerMotivator, PartnerStatus, PartnerSupportType, TaskItem, VisionArea, VisionStep, WorkStyleArchetype } from '../../types/vision';
import { INTEGRITY_CHECKLIST_QUESTIONS, offerTypeLabels, partnerMotivatorLabels, partnerStatusLabels, partnerSupportTypeLabels } from '../../utils/enumLabels';
import { workStyleArchetypeLabels } from '../../utils/workStyleAssessment';
import { Disclosure } from '../common/Disclosure';
import { Field } from '../common/Field';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { SUPPORT_TYPES, type PartnerForm, type PartnerTextField } from './usePartnerForm';

const STATUSES: PartnerStatus[] = ['TO_CONTACT', 'CONTACTED', 'IN_TALKS', 'AGREED', 'ACTIVE', 'WAITING', 'DECLINED', 'COMPLETED'];

/** V94 (FR-94-16): the fields under More about them, which opens when a failed save marks one. */
const MORE_FIELDS = ['offerType', 'primaryMotivator', 'workStyleType', 'strength', 'relatedVisionAreaId', 'relatedDreamId',
  'relatedGoalId', 'relatedStepId', 'relatedTaskId', 'notes'];

type Props = {
  form: PartnerForm;
  visionAreas: VisionArea[];
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
};

function Choice<T extends string>({ label, value, onChange, options, empty = true }: Readonly<{
  label: string;
  value: T | '';
  onChange: (value: T | '') => void;
  options: { value: string; label: string }[];
  empty?: boolean;
}>) {
  return (
    <FormControl fullWidth size="small">
      <Select SelectDisplayProps={{ 'aria-label': label }} displayEmpty={empty} value={value} onChange={(event) => onChange(event.target.value as T | '')}>
        {empty && <MenuItem value="">{tr('None')}</MenuItem>}
        {options.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
      </Select>
    </FormControl>
  );
}

/**
 * V48 (FR-48-07): the short partner form. Name, role, organization, email,
 * phone, support type and status come first; More about them holds what
 * drives them, their work style, strength, notes and plan links. The
 * integrity check before a first move to Active is unchanged.
 */
export function PartnerFormFields({ form, visionAreas, dreams, goals, steps, tasks }: Readonly<Props>) {
  const { values, set } = form;
  const [moreOpen, setMoreOpen] = useState(form.hasMoreAbout);

  const text = (field: PartnerTextField, label: string, extra: { type?: string; autoFocus?: boolean; required?: boolean } = {}) => (
    <Field name={field}>
      {tr(label)}
      <Input value={values[field]} onChange={(event) => set(field)(event.target.value)} {...extra} />
    </Field>
  );
  const link = (field: PartnerTextField, label: string, options: { id: number; name: string }[]) => (
    <Field name={field}>
      {tr(label)}
      <Choice label={tr(label)} value={values[field]} onChange={set(field)}
        options={options.map((option) => ({ value: String(option.id), label: option.name }))} />
    </Field>
  );

  return (
    <>
      {text('name', 'Name', { required: true, autoFocus: true })}
      {text('role', 'Role')}
      {text('organization', 'Organization')}
      {text('email', 'Email', { type: 'email' })}
      {text('phone', 'Phone', { type: 'tel' })}
      <Field name="supportType">
        {tr('Support type')}
        <Choice<PartnerSupportType> label={tr('Support type')} empty={false} value={form.supportType}
          onChange={(value) => form.setSupportType(value as PartnerSupportType)}
          options={SUPPORT_TYPES.map((value) => ({ value, label: partnerSupportTypeLabels[value] }))} />
      </Field>
      <Field name="status">
        {tr('Status')}
        <Choice<PartnerStatus> label={tr('Status')} empty={false} value={form.status} onChange={(value) => form.setStatus(value as PartnerStatus)}
          options={STATUSES.map((value) => ({ value, label: partnerStatusLabels[value] }))} />
      </Field>
      {/* V66 (GS-FR-21): the exchange, in a few words each. */}
      {text('brings', 'What they bring')}
      {text('iOffer', 'What I offer them')}
      {form.showIntegrityChecklist && (
        <div className="field-full diligence-checklist">
          <strong>{tr('Before you move this partner to Active…')}</strong>
          <p>
            {tr('Check anything that concerns you. If nothing does, moving to Active needs no extra step. If something does, you\'ll need to record why you\'re proceeding anyway.')}
          </p>
          {INTEGRITY_CHECKLIST_QUESTIONS.map((question) => (
            <div className="diligence-row" key={question.key}>
              <span>{question.label}</span>
              <ToggleButtonGroup size="small" exclusive value={form.integrityFlags[question.key] ? 'yes' : 'no'} aria-label={question.label}
                onChange={(_event, value) => form.setIntegrityFlags((current) => ({ ...current, [question.key]: value === 'yes' }))}>
                <ToggleButton value="no">{tr('No concern')}</ToggleButton>
                <ToggleButton value="yes">{tr('Flag it')}</ToggleButton>
              </ToggleButtonGroup>
            </div>
          ))}
          <Field name="riskOverrideNote">
            {tr('Why proceed anyway (needed only if something is flagged above)')}
            <Textarea value={values.riskOverrideNote} onChange={(event) => set('riskOverrideNote')(event.target.value)} />
          </Field>
        </div>
      )}
      <Disclosure label={tr('More about them')} open={moreOpen} onToggle={setMoreOpen}
        hint={tr('What drives them, work style, strength, notes and plan links')} fieldNames={MORE_FIELDS}>
        <Field name="offerType">
          {tr('Offer type')}
          <Choice<OfferType> label={tr('Offer type')} value={form.offerType} onChange={form.setOfferType}
            options={(['MONEY', 'SHARED_VISION', 'RECOGNITION', 'EXPERIENCE', 'OTHER'] as const).map((value) => ({ value, label: offerTypeLabels[value] }))} />
          <span className="field-hint">{tr('What this partner most likely responds to in exchange for their help.')}</span>
        </Field>
        <Field name="primaryMotivator">
          {tr('Primary motivator')}
          <Choice<PartnerMotivator> label={tr('Primary motivator')} value={form.primaryMotivator} onChange={form.setPrimaryMotivator}
            options={(['FINANCIAL_GAIN', 'AVOIDING_LOSS', 'SHARED_VISION', 'RECOGNITION', 'OTHER'] as const).map((value) => ({ value, label: partnerMotivatorLabels[value] }))} />
          <span className="field-hint">{tr('What drives this partner, as distinct from what you\'re offering them.')}</span>
        </Field>
        <Field name="workStyleType">
          {tr('Work style')}
          <Choice<WorkStyleArchetype> label={tr('Work style')} value={form.workStyleType} onChange={form.setWorkStyleType}
            options={(['DRIVER', 'CONNECTOR', 'STEADIER', 'PLANNER'] as const).map((value) => ({ value, label: workStyleArchetypeLabels[value] }))} />
          <span className="field-hint">{tr('Your own estimate of their style, not something they told you.')}</span>
        </Field>
        {text('strength', 'Strength')}
        {link('relatedVisionAreaId', 'Vision Area', offered(visionAreas, values.relatedVisionAreaId).map((area) => ({ id: area.id, name: area.name })))}
        {link('relatedDreamId', 'Dream', offered(dreams, values.relatedDreamId).map((dream) => ({ id: dream.id, name: dream.title })))}
        {link('relatedGoalId', 'Goal', offered(goals, values.relatedGoalId).map((goal) => ({ id: goal.id, name: goal.title })))}
        {link('relatedStepId', 'Step', offered(steps, values.relatedStepId).map((step) => ({ id: step.id, name: step.title })))}
        {link('relatedTaskId', 'Task', offered(tasks, values.relatedTaskId).map((task) => ({ id: task.id, name: task.title })))}
        <Field name="notes" className="field-full">
          {tr('Notes')}
          <Textarea value={values.notes} onChange={(event) => set('notes')(event.target.value)} />
        </Field>
      </Disclosure>
    </>
  );
}

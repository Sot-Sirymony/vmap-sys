import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { tr } from '../../i18n/translate';
import type { ExpectationAgreement } from '../../types/vision';
import { CONFLICT_CHECKLIST_QUESTIONS, isConflictChecklistComplete } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { Field } from '../common/Field';
import { Textarea } from '../common/Textarea';
import { ConflictHelp } from './ConflictHelp';
import type { ObstacleForm } from './useObstacleForm';

/**
 * The conflict worksheet, the resolve checklist and criticism mining of a
 * partner-conflict obstacle (split out of ObstaclesPage, NFR-48-06). V48
 * (FR-48-05) shows it in its own Conflict section; the rules on resolving a
 * conflict are unchanged.
 */
export function ObstacleConflictSection({ form, token, obstacleId, releasing, onRelease, onTurnCriticismIntoTask }: Readonly<{
  form: ObstacleForm;
  token: string | null;
  obstacleId: number | null;
  releasing: boolean;
  onRelease: () => void;
  onTurnCriticismIntoTask: () => void;
}>) {
  const { text, set } = form;
  const answered = CONFLICT_CHECKLIST_QUESTIONS.filter((question) => form.checklist[question.key] !== null).length;
  return (
    <div className="field-full diligence-checklist">
      <strong>{tr('Conflict worksheet')}</strong>
      <p>{tr('Optional, and never gates this obstacle\'s status — a way to work through what happened, not another required field.')}</p>
      <Field name="conflictIncident" className="field-full">
        {tr('What happened')}
        <Textarea value={text.conflictIncident} onChange={(event) => set('conflictIncident')(event.target.value)} />
      </Field>
      <Field name="conflictCost" className="field-full">
        {tr('What it cost')}
        <Textarea value={text.conflictCost} onChange={(event) => set('conflictCost')(event.target.value)} />
        <span className="field-hint">{tr('Time, trust, an opportunity — whatever this actually cost.')}</span>
      </Field>
      <Field name="conflictOtherPerspective" className="field-full">
        {tr('Their likely perspective')}
        <Textarea value={text.conflictOtherPerspective} onChange={(event) => set('conflictOtherPerspective')(event.target.value)} />
      </Field>
      <Field name="conflictLesson" className="field-full">
        {tr('What\'s worth keeping from this')}
        <Textarea value={text.conflictLesson} onChange={(event) => set('conflictLesson')(event.target.value)} />
      </Field>
      <Field name="conflictPrivateNote" className="field-full">
        {tr('Private note')} — <strong>{tr('never shared or exported')}</strong>
        <Textarea value={text.conflictPrivateNote} onChange={(event) => set('conflictPrivateNote')(event.target.value)} />
        <span className="field-hint">{tr('A space to work through your own reaction. It never appears in an Excel export, in any sheet.')}</span>
      </Field>
      <Field name="conflictNextAction" className="field-full">
        {tr('One concrete next action')}
        <Textarea value={text.conflictNextAction} onChange={(event) => set('conflictNextAction')(event.target.value)} />
      </Field>
      {token && (
        // V15 (AH-FR-40): help with the worksheet; the private reaction only when ticked.
        <ConflictHelp token={token} obstacleId={obstacleId} read={form.read} privateNote={text.conflictPrivateNote} apply={form.apply} />
      )}
      <Field name="conflictExpectation" className="field-full">
        {tr('What did you expect to happen — spoken or not?')}
        <Textarea value={text.conflictExpectation} onChange={(event) => set('conflictExpectation')(event.target.value)} />
      </Field>
      <label className="field-full">
        {tr('Did the other person actually agree to this expectation?')}
        <ToggleButtonGroup size="small" exclusive value={form.expectationAgreed || null}
          onChange={(_event, value: ExpectationAgreement | null) => form.setExpectationAgreed(value ?? '')}
          aria-label={tr('Did the other person actually agree to this expectation?')}>
          <ToggleButton value="YES">{tr('Yes')}</ToggleButton>
          <ToggleButton value="NO">{tr('No')}</ToggleButton>
          <ToggleButton value="UNSURE">{tr('Unsure')}</ToggleButton>
        </ToggleButtonGroup>
      </label>
      <div className="field-full inline-meta">
        {form.expectationReleasedAt ? (
          <span className="field-hint">{tr('Expectation released — a one-time marker, and it doesn\'t change anything else about this obstacle.')}</span>
        ) : (
          <Button type="button" variant="secondary" disabled={obstacleId === null || releasing} onClick={onRelease}>
            {releasing ? tr('Releasing…') : tr('Release this expectation')}
          </Button>
        )}
      </div>
      <div className="field-full diligence-checklist">
        <strong>{tr('Before you mark this Resolved…')}</strong>
        <p>{tr('A "No" here never blocks anything — only leaving one unanswered does, and only for a Resolved transition.')}</p>
        {CONFLICT_CHECKLIST_QUESTIONS.map((question) => (
          <div className="diligence-row" key={question.key}>
            <span>{question.label}</span>
            <ToggleButtonGroup size="small" exclusive aria-label={question.label}
              value={form.checklist[question.key] === null ? '' : form.checklist[question.key] ? 'yes' : 'no'}
              onChange={(_event, value) => {
                if (value !== null) {
                  form.setChecklist((current) => ({ ...current, [question.key]: value === 'yes' }));
                }
              }}>
              <ToggleButton value="no">{tr('No')}</ToggleButton>
              <ToggleButton value="yes">{tr('Yes')}</ToggleButton>
            </ToggleButtonGroup>
          </div>
        ))}
        <span className="field-hint">
          {isConflictChecklistComplete(form.checklist)
            ? tr('All four answered — Resolved is unblocked.')
            : tr('{done} of {total} answered.', { done: answered, total: CONFLICT_CHECKLIST_QUESTIONS.length })}
        </span>
      </div>
      <strong className="field-full">{tr('Mining criticism you received')}</strong>
      <Field name="criticismOverstated" className="field-full">
        {tr('Overstated — what was exaggerated or absolute, and can be set aside')}
        <Textarea value={text.criticismOverstated} onChange={(event) => set('criticismOverstated')(event.target.value)} />
      </Field>
      <Field name="criticismDelivery" className="field-full">
        {tr('Delivery — what was about tone or timing, not substance')}
        <Textarea value={text.criticismDelivery} onChange={(event) => set('criticismDelivery')(event.target.value)} />
      </Field>
      <Field name="criticismSubstance" className="field-full">
        {tr('Substance — the one actionable truth worth keeping, if any')}
        <Textarea value={text.criticismSubstance} onChange={(event) => set('criticismSubstance')(event.target.value)} />
        <Button type="button" variant="secondary" disabled={!text.criticismSubstance.trim()} onClick={onTurnCriticismIntoTask}>
          {tr('Turn this into a task')}
        </Button>
      </Field>
      {token && (
        <ConflictHelp token={token} obstacleId={obstacleId} read={form.read} privateNote={text.conflictPrivateNote} apply={form.apply} />
      )}
    </div>
  );
}

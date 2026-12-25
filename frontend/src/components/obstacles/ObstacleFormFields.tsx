import { useEffect, useState } from 'react';
import { offered } from '../../utils/visibility';
import { Link as RouterLink } from 'react-router';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { tr } from '../../i18n/translate';
import type { Dream, Goal, Helper, Obstacle, ObstacleStatus, ObstacleType, Partner, Severity, TaskItem, VisionStep } from '../../types/vision';
import { obstacleStatusLabels, obstacleTypeLabels, priorityLabels } from '../../utils/enumLabels';
import { groupStepsForPicker, placementOf, stepContext } from '../../utils/obstaclePlacement';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import { HelpWithThis } from '../ai/page-assistant/PageAssistant';
import { Disclosure } from '../common/Disclosure';
import { Field } from '../common/Field';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { obstacleTypeHint } from '../../utils/obstacleTypeHints';
import { ObstacleConflictSection } from './ObstacleConflictSection';
import { MAX_HELPERS, ObstacleHelperPicker, linkFor } from './ObstacleHelperPicker';
import { ObstacleHelpers } from './ObstacleHelpers';
import { CONFLICT_FIELDS, MORE_DETAIL_FIELDS, OBSTACLE_STATUSES, OBSTACLE_TYPES, SEVERITIES, type ObstacleForm } from './useObstacleForm';

type Props = {
  form: ObstacleForm;
  token: string | null;
  editingId: number | null;
  editing: Obstacle | undefined;
  ownerName: string;
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  helpers: Helper[];
  partners: Partner[];
  /** Resolved obstacles of the same type, so a prior root cause is at hand (FR-36.2). */
  relatedObstacles: Obstacle[];
  releasing: boolean;
  onRelease: () => void;
  onTurnCriticismIntoTask: () => void;
  onHelperCreated: (helper: Helper) => void;
  onActionCreated: () => void;
};

/**
 * V48 (FR-48-05): the short obstacle form. Title, kind (with the one-line
 * hint Get help uses), where and severity first (V80 FR-80-08 and FR-80-09: status moved into More details, and the
 * real cause and other ways forward show only while closing); More details holds
 * the helpers, description, solution, root cause, creative alternatives and
 * rank. A partner conflict adds its own Conflict section, closed unless
 * already filled or being resolved. Nothing is removed and no rule changes.
 */
export function ObstacleFormFields(props: Readonly<Props>) {
  const { form, token, editingId, editing, dreams, goals, steps, tasks } = props;
  const { text, set } = form;
  const closing = form.status === 'RESOLVED' || form.status === 'ACCEPTED';
  const hasDetails = MORE_DETAIL_FIELDS.some((field) => text[field].trim()) || form.helperLinks.length > 0;
  const hasConflict = CONFLICT_FIELDS.some((field) => text[field].trim()) || Object.values(form.checklist).some((value) => value !== null);
  const [moreOpen, setMoreOpen] = useState(hasDetails || closing);
  const [conflictOpen, setConflictOpen] = useState(hasConflict || form.status === 'RESOLVED');
  // Resolving needs a root cause and accepting needs alternatives, so those open with the choice (AC-48-10).
  useEffect(() => {
    if (closing) {
      setMoreOpen(true);
    }
    if (form.status === 'RESOLVED') {
      setConflictOpen(true);
    }
  }, [closing, form.status]);

  const partnerSuggestion = suggestPartnerFor(form.obstacleType);
  const stepGroups = groupStepsForPicker(steps, goals, dreams, text.relatedDreamId ? Number(text.relatedDreamId) : undefined);
  const stepTasks = tasks.filter((task) => !task.archived && String(task.stepId) === text.relatedStepId);
  const unplacedContext = editing && placementOf(editing) === 'NONE'
    ? [goals.find((goal) => goal.id === editing.relatedGoalId)?.title, dreams.find((dream) => dream.id === editing.relatedDreamId)?.title]
      .filter(Boolean).join(' · ')
    : '';
  const alternativeCount = text.creativeAlternatives.split('\n').filter((line) => line.trim().length > 0).length;

  function chooseStep(stepId: string) {
    set('relatedStepId')(stepId);
    if (text.relatedTaskId && !tasks.some((task) => String(task.id) === text.relatedTaskId && String(task.stepId) === stepId)) {
      set('relatedTaskId')('');
    }
  }

  return (
    <>
      <div className="field-full">
        <HelpWithThis area="form" itemId={editingId} title={text.title || tr('New obstacle')} />
      </div>
      <Field name="title" className="field-full">
        {tr('What is blocking you?')}
        <Input value={text.title} onChange={(event) => set('title')(event.target.value)} required autoFocus />
      </Field>
      {/* V80 (FR-80-10): how a past one of the same type was solved, once, under the title. */}
      {props.relatedObstacles.length > 0 && (
        <div className="field-full coaching-panel">
          <strong>
            {tr('You have resolved {count} {kind} obstacle(s) before', { count: props.relatedObstacles.length,
              kind: obstacleTypeLabels[form.obstacleType].toLowerCase() })}
          </strong>
          <p>{tr('How you cracked it last time — reuse it instead of relearning it.')}</p>
          <ul>
            {props.relatedObstacles.slice(0, 3).map((item) => (
              <li key={item.id}><span>{item.title}</span>{item.rootCause ?? ''}</li>
            ))}
          </ul>
        </div>
      )}
      <Field name="obstacleType">
        {tr('What kind of blocker is it?')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('What kind of blocker is it?') }} value={form.obstacleType}
            onChange={(event) => form.setObstacleType(event.target.value as ObstacleType)}>
            {OBSTACLE_TYPES.map((value) => <MenuItem value={value} key={value}>{obstacleTypeLabels[value]}</MenuItem>)}
          </Select>
        </FormControl>
        <span className="field-hint">{obstacleTypeHint(form.obstacleType)}</span>
        {partnerSuggestion && <span className="field-hint">{tr('Suggested support: {partner}', { partner: partnerSuggestion.label })}</span>}
      </Field>
      <Field name="severity">
        {tr('How serious is it?')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('How serious is it?') }} value={form.severity} onChange={(event) => form.setSeverity(event.target.value as Severity)}>
            {SEVERITIES.map((value) => <MenuItem value={value} key={value}>{priorityLabels[value]}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      {/* V17 BL-FR-03: one step picker (FR-70-05: Get help's words). The goal and dream follow from the step. */}
      <Field name="relatedStepId">
        {tr('Which step does it block?')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Which step does it block?') }} displayEmpty value={text.relatedStepId}
            onChange={(event) => chooseStep(event.target.value)}>
            <MenuItem value="">{tr('Choose a step')}</MenuItem>
            {stepGroups.flatMap((group) => [
              <ListSubheader key={`group-${group.key}`}>{group.label}</ListSubheader>,
              ...offered(group.steps, text.relatedStepId).map((step) => <MenuItem value={String(step.id)} key={step.id}>{step.title}</MenuItem>),
            ])}
          </Select>
        </FormControl>
        <span className="field-hint">
          {text.relatedStepId
            ? stepContext(Number(text.relatedStepId), steps, goals, dreams)
            : tr('Put it on the step it holds up. Dreams and goals describe the outcome; blockers live in the steps.')}
        </span>
        {stepGroups.length === 0 && (
          // V17 BL-FR-16: with no steps yet, the first move is to add one.
          <Link component={RouterLink} to="/steps?create=step" className="field-hint">{tr('Add a step first')}</Link>
        )}
      </Field>
      <Field name="relatedTaskId">
        {tr('Task (optional)')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Task (optional)') }} displayEmpty value={text.relatedTaskId}
            disabled={!text.relatedStepId} onChange={(event) => set('relatedTaskId')(event.target.value)}>
            <MenuItem value="">{tr('The whole step')}</MenuItem>
            {offered(stepTasks, text.relatedTaskId).map((task) => <MenuItem value={String(task.id)} key={task.id}>{task.title}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      {!text.relatedStepId && !text.relatedTaskId && unplacedContext && (
        // BL-FR-06: an older obstacle keeps its dream or goal until it is moved.
        <p className="field-full field-hint placement-missing-hint">
          {tr('Now on: {where}. Choose a step above to move it.', { where: unplacedContext })}
        </p>
      )}
      {!text.relatedStepId && form.obstacleType === 'PARTNER' && (
        // BL-FR-04: a partner conflict may stay off the steps, with a dream for context.
        <Field name="relatedDreamId">
          {tr('Dream (for a partner conflict)')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Dream (for a partner conflict)') }} displayEmpty value={text.relatedDreamId}
              onChange={(event) => { set('relatedDreamId')(event.target.value); set('relatedGoalId')(''); }}>
              <MenuItem value="">{tr('None')}</MenuItem>
              {offered(dreams, text.relatedDreamId).map((dream) => <MenuItem value={String(dream.id)} key={dream.id}>{dream.title}</MenuItem>)}
            </Select>
          </FormControl>
          <span className="field-hint">{tr('A conflict with a person can stay off the steps once you fill in the conflict or criticism questions below.')}</span>
        </Field>
      )}

      <Disclosure label={tr('More details')} open={moreOpen} onToggle={setMoreOpen}
        hint={tr('Helpers, description, solution, order to tackle, status')} fieldNames={[...MORE_DETAIL_FIELDS, 'helpers', 'status']}>
        {token && (
          // V15 Phase 2 (AH-FR-31 to AH-FR-37): helpers that fill this form or open another normal form.
          <ObstacleHelpers token={token} obstacleId={editingId} obstacleType={form.obstacleType} read={form.read} apply={form.apply}
            chosenHelperIds={form.helperLinks.map((link) => link.helperId)} helpersFull={form.helperLinks.length >= MAX_HELPERS}
            onAddHelper={(helper) => form.setHelperLinks((current) => (current.length >= MAX_HELPERS || current.some((link) => link.helperId === helper.id)
              ? current : [...current, linkFor({ ...helper, partnerId: 'partnerId' in helper ? helper.partnerId : null, archived: false })]))}
            onHelperCreated={props.onHelperCreated} />
        )}
        {token && (
          <ObstacleHelperPicker token={token} obstacleType={form.obstacleType} value={form.helperLinks} onChange={form.setHelperLinks}
            helpers={props.helpers} onHelperCreated={props.onHelperCreated}
            title={text.title} description={text.description} solution={text.solution}
            savedObstacle={editing ?? null} defaultOwner={props.ownerName} severity={form.severity}
            onActionCreated={props.onActionCreated} partners={props.partners} />
        )}
        <Field name="description" className="field-full">
          {tr('Description')}
          <Textarea value={text.description} onChange={(event) => set('description')(event.target.value)} />
        </Field>
        <Field name="solution" className="field-full">
          {tr('Solution')}
          <Textarea value={text.solution} onChange={(event) => set('solution')(event.target.value)} />
        </Field>
        {/* V80 (FR-80-08): the closing questions show only while closing here; Close on the row asks them too. */}
        {closing && (
          <>
            <Field name="rootCause" className="field-full">
              {tr('Real cause')}
              <Textarea value={text.rootCause} onChange={(event) => set('rootCause')(event.target.value)} required={form.status === 'RESOLVED'} />
              <span className="field-hint">{tr('Why it happened, not only how you got around it. You need it to mark the obstacle Resolved.')}</span>
            </Field>
            <Field name="creativeAlternatives" className="field-full">
              {tr('Other ways forward')}
              <Textarea value={text.creativeAlternatives} onChange={(event) => set('creativeAlternatives')(event.target.value)}
                required={form.status === 'ACCEPTED'} />
              <span className="field-hint">
                {tr('One per line. Three are needed to mark it Accepted, so giving up is never the first choice. {count} of 3 so far.',
                  { count: alternativeCount })}
              </span>
            </Field>
          </>
        )}
        <Field name="letterRank">
          {tr('Order to tackle')}
          <Input value={text.letterRank} placeholder={tr('e.g. A')} maxLength={1}
            onChange={(event) => set('letterRank')(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))} />
          <span className="field-hint">{tr('Optional. A, B, C… given after you list everything. Ties are fine.')}</span>
        </Field>
        {/* V80 (FR-80-09): the status lives here; Close on the row is the usual way to finish an obstacle. */}
        <Field name="status">
          {tr('Status')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={form.status} onChange={(event) => form.setStatus(event.target.value as ObstacleStatus)}>
              {OBSTACLE_STATUSES.map((value) => <MenuItem value={value} key={value}>{obstacleStatusLabels[value]}</MenuItem>)}
            </Select>
          </FormControl>
        </Field>
      </Disclosure>

      {form.obstacleType === 'PARTNER' && (
        <Disclosure label={tr('Questions for a conflict with a person')} open={conflictOpen} onToggle={setConflictOpen}
          hint={tr('Work through a conflict with a person, and check yourself before resolving it')} fieldNames={CONFLICT_FIELDS}>
          <ObstacleConflictSection form={form} token={token} obstacleId={editingId} releasing={props.releasing}
            onRelease={props.onRelease} onTurnCriticismIntoTask={props.onTurnCriticismIntoTask} />
        </Disclosure>
      )}
    </>
  );
}

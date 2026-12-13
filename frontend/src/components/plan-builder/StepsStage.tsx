import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { suggestDraftGoalSteps, suggestSteps } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DraftGoal, DraftStep, Dream, ObstacleType, PlanAsk, PlanDraftContent, Priority, RefineAction, VisionStep } from '../../types/vision';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import { GAP_KINDS } from '../../utils/gapStep';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import {
  type DraftUpdate, addClarification, addHelpersAndRisks, addSteps, approveItems, awaitsApproval, emptyHelper, emptyRisk, emptyStep,
  isReplaceable, removeHelper, removeRisk, removeStep, replaceSteps, stepsFromSuggestions, updateHelper, updateRisk, updateStep,
} from './draftModel';
import { arrangeFor } from './arrange';
import { AnswerQuestion, ApproveAll, DateField, Disclosure, ItemCard, Prompts, RefineBar, ReviewableItem, twoColumns } from './parts';
import { GoalSwitcher, type SwitcherGoal, nextGoalKey } from './GoalSwitcher';
import { HelperCard, RiskCard, helperTargets, riskTargets, targetValue } from './HelpersStage';
import { DETAIL_FIELDS, type Problem, fieldId, goalProblemCount } from './problems';
import { useOpenOnFocus } from './focus';
import { useAiAction } from './useAiAction';

type Props = {
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  existingSteps: VisionStep[];
  token: string;
  language: string;
  aiReady: boolean;
  /** V53 (FR-53-10): the goal shown, and how to show another. */
  activeGoalKey: string | null;
  onActiveGoal: (key: string) => void;
  /** The problems shown, for each goal's mark. */
  problems: Problem[];
};

/**
 * Stage 3: the actions, in order, for each goal. V53: one goal at a time,
 * short step forms, and helpers and risks under the step they belong to. A step that needs several
 * actions is marked complex for stage 4. As with goals, a clarifying question
 * is answered in place and each goal's suggested steps can be refined.
 */
export function StepsStage({ dream, content, onChange, existingSteps, token, language, aiReady, activeGoalKey, onActiveGoal, problems }: Props) {
  const ai = useAiAction();
  const goals = content.goals.filter((goal) => goal.existingId != null || goal.title.trim());

  function request(goal: DraftGoal, ask: PlanAsk) {
    return goal.existingId != null
      ? suggestSteps(token, goal.existingId, language, ask)
      : suggestDraftGoalSteps(token, dream.id, language, goal, ask);
  }

  function suggest(goal: DraftGoal, extra: PlanAsk = {}, answers = content.clarifications ?? []) {
    return ai.run(goal.key, async () => {
      const answer = await request(goal, { answers, ...extra });
      if (answer.steps.length > 0) {
        const next = stepsFromSuggestions(answer.steps, answer.requestId, tr('People'));
        onChange((current) => addSteps(current, goal.key, next));
      }
      return { question: answer.clarifyingQuestion, requestId: answer.requestId };
    });
  }

  function answerQuestion(goal: DraftGoal, text: string) {
    const item = { question: ai.question ?? '', answer: text };
    const answers = addClarification(content, item).clarifications;
    onChange((current) => addClarification(current, item));
    void suggest(goal, {}, answers);
  }

  function refine(goal: DraftGoal, action: RefineAction, note: string, only?: DraftStep) {
    const fresh = goal.steps.filter((step) => step.existingId == null);
    const replacing = only ? [only] : fresh.filter(isReplaceable);
    const keys = replacing.map((step) => step.key);
    const keep = fresh.filter((step) => !keys.includes(step.key)).map((step) => step.title).filter(Boolean);
    return ai.run(only ? only.key : goal.key, async () => {
      const answer = await request(goal, {
        answers: content.clarifications ?? [], refine: action, note: note || undefined, keep, replace: replacing.map((step) => step.title),
      });
      const next = stepsFromSuggestions(answer.steps, answer.requestId, tr('People'));
      if (next.length > 0) {
        onChange((current) => replaceSteps(current, goal.key, keys, next));
      }
      return { requestId: answer.requestId };
    });
  }

  // PB-FR-13: steps for every goal that has none yet, one goal after another.
  const unplanned = goals.filter((goal) => goal.steps.every((step) => step.existingId != null)
    && !existingSteps.some((step) => step.goalId === goal.existingId && !step.archived));

  async function suggestAll() {
    for (const goal of unplanned) {
      await suggest(goal);
    }
  }

  if (goals.length === 0) {
    return <Typography variant="body2" color="text.secondary">{tr('Add a goal first, then break it into steps here.')}</Typography>;
  }
  const savedFor = (goal: DraftGoal) => (goal.existingId != null
    ? existingSteps.filter((step) => step.goalId === goal.existingId && !step.archived)
      .sort((left, right) => left.sequenceNumber - right.sequenceNumber)
    : []);
  const switcher: SwitcherGoal[] = goals.map((goal) => {
    const count = goal.steps.filter((step) => step.existingId == null).length + savedFor(goal).length;
    return { goal, count, problems: goalProblemCount(problems, 'STEPS', goal.key), done: count > 0 };
  });
  const goal = goals.find((item) => item.key === activeGoalKey) ?? goals[0];
  const saved = savedFor(goal);
  const fresh = goal.steps.filter((step) => step.existingId == null);
  const waiting = fresh.filter(awaitsApproval);
  const update = (step: DraftStep, patch: Partial<DraftStep>) => onChange((current) => updateStep(current, goal.key, step.key, patch));
  const next = nextGoalKey(switcher, goal.key);
  return (
    <Stack spacing={2}>
      <Prompts questions={['What must happen first?', 'What can be done in one sitting?', 'What does each step need: money, tools, skills or people?']} />
      <GoalSwitcher goals={switcher} activeKey={goal.key} onChoose={onActiveGoal} countLabel="{count} step(s)">
        {aiReady && unplanned.length > 1 && (
          <Box>
            <Button disabled={ai.busy !== null} onClick={() => void suggestAll()}>
              {tr('Suggest steps for all {count} goals without steps', { count: unplanned.length })}
            </Button>
          </Box>
        )}
      </GoalSwitcher>
      {ai.error && <Alert severity="error">{ai.error}</Alert>}
      <SuggestionRating key={ai.requestId ?? 'none'} token={token} requestId={ai.requestId} />
      <Box key={goal.key} component="section" aria-label={goal.title} sx={{ display: 'grid', gap: 1 }}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>{goal.title}</Typography>
        {saved.length > 0 && (
          // V53 (FR-53-13): the steps already in the plan, folded.
          <Disclosure label={tr('Already in your plan ({count})', { count: saved.length })}>
            {saved.map((step) => <ItemCard key={step.id} title={step.title} existing />)}
          </Disclosure>
        )}
        {fresh.map((step) => (
          <StepCard key={step.key} step={step} goal={goal} earlier={fresh.slice(0, fresh.indexOf(step))} content={content}
            onChange={onChange} update={(patch) => update(step, patch)} busy={ai.busy !== null}
            onAnother={aiReady && isReplaceable(step) ? () => void refine(goal, 'ANOTHER', '', step) : undefined}
            loading={ai.busy === step.key} />
        ))}
        <ApproveAll count={waiting.filter((step) => step.owner.trim() && step.title.trim()).length}
          onApprove={() => onChange((current) => approveItems(current, waiting.filter((step) => step.owner.trim() && step.title.trim())
            .map((step) => step.key)))} />
        {aiReady && (
          <RefineBar replaceable={fresh.filter(isReplaceable).length} busy={ai.busy !== null}
            onRefine={(action, note) => void refine(goal, action, note)} />
        )}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="secondary" id={fieldId(goal.key, 'add')}
            onClick={() => onChange((current) => addSteps(current, goal.key, [emptyStep()]))}>
            {tr('Add a step')}
          </Button>
          {aiReady && (
            <Button disabled={ai.busy !== null} onClick={() => void suggest(goal)}>{tr('Suggest steps')}</Button>
          )}
          {next && <Button variant="text" onClick={() => onActiveGoal(next)}>{tr('Next goal')}</Button>}
        </Box>
        {ai.busy === goal.key && <Loading />}
        {ai.lastId === goal.key && (
          <AnswerQuestion key={ai.question ?? 'none'} question={ai.question} busy={ai.busy !== null}
            onAnswer={(text) => answerQuestion(goal, text)} onSuggestAnyway={() => void suggest(goal, { suggestAnyway: true })} />
        )}
      </Box>
    </Stack>
  );
}

/** V53 (FR-53-11): what More details holds, in one line ("High · 4 h · after Search literature"). */
export function stepDetailsLine(step: DraftStep, earlier: DraftStep[]) {
  const after = step.startsAfterKey ? earlier.find((item) => item.key === step.startsAfterKey) : undefined;
  const parts = [
    step.priority !== 'MEDIUM' ? tr(step.priority.charAt(0) + step.priority.slice(1).toLowerCase()) : null,
    step.estimatedHours ? tr('{hours} h', { hours: step.estimatedHours }) : null,
    after ? tr('after {step}', { step: after.title || tr('Untitled step') }) : null,
    step.gapKind ? `${tr('Gap')}: ${obstacleTypeLabels[step.gapKind]}` : null,
    (step.resources ?? '').trim() ? tr('needs: {what}', { what: (step.resources ?? '').trim().split('\n')[0].slice(0, 60) }) : null,
  ].filter((part): part is string => part !== null);
  return parts.join(' · ');
}

/**
 * V53 (FR-53-11, FR-53-12): one step: title, owner, date (optional here) and
 * Needs several tasks; More details holds the rest, with the helpers and
 * risks tied to this step. A suggested step is approved, edited or removed.
 */
function StepCard({ step, goal, earlier, content, onChange, update, busy, onAnother, loading }: {
  step: DraftStep;
  goal: DraftGoal;
  earlier: DraftStep[];
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  update: (patch: Partial<DraftStep>) => void;
  busy: boolean;
  onAnother?: () => void;
  loading: boolean;
}) {
  const [details, setDetails] = useState(false);
  const helpers = (content.helpers ?? []).filter((helper) => helper.linkKey === step.key);
  const risks = (content.risks ?? []).filter((risk) => risk.linkKey === step.key);
  useOpenOnFocus(step.key, () => setDetails(true), DETAIL_FIELDS);
  // Show me on a helper or risk of this step opens More details too.
  useOpenOnFocus(helpers[0]?.key, () => setDetails(true));
  useOpenOnFocus(risks[0]?.key, () => setDetails(true));
  const summary = stepDetailsLine(step, earlier);
  const fromAi = step.requestId != null;
  const helperTargetList = helperTargets(content);
  const riskTargetList = riskTargets(content);
  return (
    <ReviewableItem itemKey={step.key} title={step.title} fromAi={fromAi} approved={step.approved} edited={step.edited}
      locked={step.locked} busy={busy}
      summary={[step.owner ? `${tr('Owner')}: ${step.owner}` : tr('No owner yet'), summary].filter(Boolean).join(' · ')}
      needs={!step.title.trim() ? 'title' : !step.owner.trim() ? 'owner' : null}
      onApprove={() => onChange((current) => approveItems(current, [step.key]))}
      onToggleLock={fromAi ? () => update({ locked: !step.locked }) : undefined}
      onAnother={onAnother}
      onRemove={() => onChange((current) => removeStep(current, goal.key, step.key))}
      arrange={arrangeFor(content, { goalKey: goal.key, stepKey: step.key }, onChange)}>
      <TextField size="small" label={tr('Step')} value={step.title} required id={fieldId(step.key, 'title')}
        onChange={(event) => update({ title: event.target.value })} />
      <Box sx={twoColumns}>
        <TextField size="small" label={tr('Owner')} value={step.owner} required id={fieldId(step.key, 'owner')}
          onChange={(event) => update({ owner: event.target.value })} />
        <DateField label="Date (optional here)" value={step.targetDate} id={fieldId(step.key, 'date')}
          onChange={(value) => update({ targetDate: value })} />
      </Box>
      <FormControlLabel label={tr('Needs several tasks')} control={(
        <Checkbox checked={step.complex} onChange={(event) => update({ complex: event.target.checked })} />
      )} />
      {summary && !details && <Typography variant="caption" color="text.secondary">{summary}</Typography>}
      <Disclosure label={tr('More details')} open={details} onToggle={setDetails} id={fieldId(step.key, 'details')}>
        <Box sx={twoColumns}>
          <TextField select size="small" label={tr('Priority')} value={step.priority} id={fieldId(step.key, 'priority')}
            onChange={(event) => update({ priority: event.target.value as Priority })}>
            {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((priority) => (
              <MenuItem key={priority} value={priority}>{tr(priority.charAt(0) + priority.slice(1).toLowerCase())}</MenuItem>
            ))}
          </TextField>
          <TextField size="small" type="number" label={tr('Estimated hours')} value={step.estimatedHours ?? ''}
            slotProps={{ htmlInput: { min: 0, max: 999, step: 0.5 } }}
            onChange={(event) => update({ estimatedHours: event.target.value === '' ? null : Number(event.target.value) })} />
          <TextField select size="small" label={tr('Starts after')} value={step.startsAfterKey ?? ''}
            onChange={(event) => update({ startsAfterKey: event.target.value || null })}>
            <MenuItem value="">{tr('Can start any time')}</MenuItem>
            {earlier.map((item) => (
              <MenuItem key={item.key} value={item.key}>{item.title || tr('Untitled step')}</MenuItem>
            ))}
          </TextField>
        </Box>
        <TextField size="small" label={tr('Resources and people')} value={step.resources ?? ''} multiline id={fieldId(step.key, 'resources')}
          onChange={(event) => update({ resources: event.target.value })} />
        {(step.resources ?? '').trim() && <GapKindField step={step} onChange={(gapKind) => update({ gapKind })} />}
        <Box component="section" aria-label={tr('Who or what helps')} sx={{ display: 'grid', gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Who or what helps')}</Typography>
          {helpers.map((helper) => (
            <HelperCard key={helper.key} helper={helper} targets={helperTargetList} linkValue={targetValue(helperTargetList, helper.linkKey)}
              onChange={(patch) => onChange((current) => updateHelper(current, helper.key, patch))}
              onRemove={() => onChange((current) => removeHelper(current, helper.key))} />
          ))}
          {risks.map((risk) => (
            <RiskCard key={risk.key} risk={risk} helpers={content.helpers ?? []} targets={riskTargetList}
              linkValue={targetValue(riskTargetList, risk.linkKey)}
              onChange={(patch) => onChange((current) => updateRisk(current, risk.key, patch))}
              onRemove={() => onChange((current) => removeRisk(current, risk.key))} />
          ))}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" id={fieldId(step.key, 'addhelper')}
              onClick={() => onChange((current) => addHelpersAndRisks(current, [{ ...emptyHelper(), linkKey: step.key }], []))}>
              {tr('Add a helper')}
            </Button>
            <Button variant="secondary"
              onClick={() => onChange((current) => addHelpersAndRisks(current, [], [{ ...emptyRisk(), linkKey: step.key }]))}>
              {tr('Add a risk')}
            </Button>
          </Box>
        </Box>
      </Disclosure>
      {loading && <Loading />}
    </ReviewableItem>
  );
}

/**
 * V31 R-06 (DC-FR-31, D-31-8): what kind of gap the step's resources describe.
 * The helper type comes from the same fixed map as the server, never from AI.
 */
function GapKindField({ step, onChange }: { step: DraftStep; onChange: (gapKind: ObstacleType | null) => void }) {
  const helper = step.gapKind ? suggestPartnerFor(step.gapKind) : null;
  return (
    <TextField select size="small" label={tr('Kind of gap')} value={step.gapKind ?? ''} id={fieldId(step.key, 'gap')}
      helperText={helper ? tr('Who usually helps: {helper}', { helper: helper.label }) : tr('Choose one so the right kind of helper can be suggested.')}
      onChange={(event) => onChange((event.target.value || null) as ObstacleType | null)}>
      <MenuItem value="">{tr('Not set')}</MenuItem>
      {GAP_KINDS.map((kind) => <MenuItem key={kind} value={kind}>{obstacleTypeLabels[kind]}</MenuItem>)}
    </TextField>
  );
}

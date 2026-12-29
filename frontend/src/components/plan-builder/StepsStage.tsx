import { type ReactNode, useState } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { suggestDraftGoalSteps, suggestHelpersAndRisks, suggestSteps } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DraftGap, DraftGoal, DraftStep, Dream, Goal, PlanAsk, PlanDraftContent, Priority, RefineAction, VisionStep } from '../../types/vision';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import {
  type DraftUpdate, acceptedGaps, addClarification, addSteps, addSuggestedGaps, answerNeeds, approveGap, approveItems, awaitsApproval,
  emptyStep, ensureStepContainer, gapsFromAnswer, isReplaceable, onStep, removeGap, removeStep, replaceSteps, saveGap,
  savedStepKey, stepsFromSuggestions, updateGoal, updateStep, waitingInALoop,
} from './draftModel';
import { arrangeFor } from './arrange';
import { AnswerQuestion, ApproveAll, DateField, Disclosure, ItemCard, Prompts, RefineBar, ReviewableItem, twoColumns } from './parts';
import { GoalSwitcher, type SwitcherGoal, nextGoalKey } from './GoalSwitcher';
import { suggestForGap } from './gapIdeas';
import { useHelpChoices } from './helpChoices';
import { type NeedsActions, StepNeeds } from './StepNeeds';
import { CoverQuestion } from './StepsCoverage';
import { DETAIL_FIELDS, type Problem, fieldId, goalProblemCount } from './problems';
import { useOpenOnFocus } from './focus';
import type { Currency } from '../../types/situation';
import { readAmount } from '../../utils/money';
import { useDreamCurrency } from '../money/useDreamCurrency';
import { AiFailed } from '../ai/AiStateLine';
import { useAiAction } from './useAiAction';

/** V113 (FR-113-22): the one action that asks for several goals. */
const ALL = 'all';

/** FR-76-04: goes with "Suggest a step for this" as one more clarifying answer, with the goal's measure. */
const MISSING_STEP = 'My steps do not reach this goal yet. Which result is a step still missing for?';

type Props = {
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  existingSteps: VisionStep[];
  /** V76 (FR-76-04): the plan's goals, for a saved goal's measure. */
  planGoals?: Goal[];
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
 * V76: each step says whether something is missing (a gap) and who or what can
 * help, and the goal's steps are checked against its measure.
 */
export function StepsStage({ dream, content, onChange, existingSteps, planGoals = [], token, language, aiReady, activeGoalKey, onActiveGoal, problems }: Props) {
  const ai = useAiAction();
  const gapsAi = useAiAction();
  const choices = useHelpChoices(token);
  const [progress, setProgress] = useState<{ at: number; of: number } | null>(null);
  const [useFears, setUseFears] = useState(false);
  const [found, setFound] = useState<{ goalKey: string; count: number } | null>(null);
  const goals = content.goals.filter((goal) => goal.existingId != null || goal.title.trim());

  function request(goal: DraftGoal, ask: PlanAsk) {
    return goal.existingId != null
      ? suggestSteps(token, goal.existingId, language, ask)
      : suggestDraftGoalSteps(token, dream.id, language, goal, ask);
  }

  function suggest(goal: DraftGoal, extra: PlanAsk = {}, answers = content.clarifications ?? []) {
    return ai.run(goal.key, async (live) => {
      const answer = await request(goal, { answers, ...extra });
      if (live() && answer.steps.length > 0) {
        const next = stepsFromSuggestions(answer.steps, answer.requestId);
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
      const next = stepsFromSuggestions(answer.steps, answer.requestId);
      if (next.length > 0) {
        onChange((current) => replaceSteps(current, goal.key, keys, next));
      }
      return { requestId: answer.requestId };
    });
  }

  // PB-FR-13: steps for every goal that has none yet, one goal after another.
  const unplanned = goals.filter((goal) => goal.steps.every((step) => step.existingId != null)
    && !existingSteps.some((step) => step.goalId === goal.existingId && !step.archived));

  /** V113 (FR-113-22): one request per goal, in turn. An error, such as the draft's limit, stops it; what arrived stays. */
  function suggestAll() {
    return ai.run(ALL, async (live) => {
      let requestId: number | null | undefined;
      try {
        for (const [index, goal] of unplanned.entries()) {
          if (!live()) {
            break;
          }
          setProgress({ at: index + 1, of: unplanned.length });
          const answer = await request(goal, { answers: content.clarifications ?? [], suggestAnyway: true });
          if (live() && answer.steps.length > 0) {
            onChange((current) => addSteps(current, goal.key, stepsFromSuggestions(answer.steps, answer.requestId)));
          }
          requestId = answer.requestId;
        }
      } finally {
        if (live()) {
          setProgress(null);
        }
      }
      return { requestId };
    });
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
  const currency = useDreamCurrency(token, dream.id);
  const update = (step: DraftStep, patch: Partial<DraftStep>) => onChange((current) => updateStep(current, goal.key, step.key, patch));
  const next = nextGoalKey(switcher, goal.key);
  const measure = (goal.successCriteria ?? planGoals.find((item) => item.id === goal.existingId)?.successCriteria ?? '').trim() || goal.title;
  const looped = waitingInALoop(goal.steps);
  const container = (step: VisionStep) => goal.steps.find((item) => item.existingId === step.id);
  const choicesOf = (step: DraftStep) => [
    ...saved.map((item) => ({ key: savedStepKey(item.id), title: item.title })),
    ...fresh.filter((item) => item.key !== step.key).map((item) => ({ key: item.key, title: item.title })),
  ];
  // A step already in the plan has a key of its own until it gets a place in the draft.
  const stepItem = (key: string, title: string, step?: DraftStep) => ({
    key, kind: 'STEP' as const, title, goalKey: goal.key,
    resources: step ? acceptedGaps(step).map((gap) => gap.note).join('; ').slice(0, 1000) || null : null,
  });
  const goalItem = { key: goal.key, kind: 'GOAL' as const, title: goal.title };
  const answers = { answers: content.clarifications ?? [] };

  /** FR-76-09: ideas for one gap. The gap goes along as what the step is missing. */
  const helpersForGap = (title: string, gap: DraftGap) => suggestForGap({ token, dreamId: dream.id, language, goal, title, gap, ask: answers });

  /** FR-76-09: likely gaps in this goal's steps; each waits for approval on its step. */
  function findGaps() {
    setFound(null);
    return gapsAi.run(goal.key, async () => {
      const items = [goalItem, ...saved.map((step) => stepItem(savedStepKey(step.id), step.title, container(step))),
        ...fresh.filter((step) => step.title.trim()).map((step) => stepItem(step.key, step.title, step))].slice(0, 60);
      const answer = await suggestHelpersAndRisks(token, dream.id, language, { items, useFears, ask: answers });
      const gaps = gapsFromAnswer(answer).filter((item) => items.some((sent) => sent.kind === 'STEP' && sent.key === item.stepKey));
      onChange((current) => {
        let draft = current;
        const placed = gaps.map((item) => {
          const step = saved.find((candidate) => savedStepKey(candidate.id) === item.stepKey);
          if (!step) {
            return item;
          }
          const [withStep, key] = ensureStepContainer(draft, goal.key, step);
          draft = withStep;
          return { ...item, stepKey: key };
        });
        return addSuggestedGaps(draft, placed);
      });
      setFound({ goalKey: goal.key, count: gaps.length });
      return { requestId: answer.requestId };
    });
  }

  const needsOf = (step: { key: string } | { saved: VisionStep }, title: string): NeedsActions => {
    const change = (action: (draft: PlanDraftContent, stepKey: string) => PlanDraftContent) =>
      onChange((current) => onStep(current, goal.key, step, action));
    return {
      onAnswer: (answer) => change((draft, key) => answerNeeds(draft, key, answer)),
      onSaveGap: (gap) => change((draft, key) => saveGap(draft, key, gap)),
      onApproveGap: (key) => onChange((current) => approveGap(current, key)),
      onRemoveGap: (key) => onChange((current) => removeGap(current, key)),
      onSuggest: aiReady ? (gap) => helpersForGap(title, gap) : undefined,
    };
  };
  const addStep = () => onChange((current) => addSteps(current, goal.key, [emptyStep()]));
  return (
    <Stack spacing={2}>
      <Typography variant="body2">
        {tr('A step is an action. A gap is something a step needs that you don\'t have yet. A helper is a person or thing that can fill a gap.')}
      </Typography>
      <Prompts questions={['What must happen first?', 'What can be done in one sitting?', 'What does each step need: money, tools, skills or people?']} />
      <GoalSwitcher goals={switcher} activeKey={goal.key} onChoose={onActiveGoal} countLabel="{count} step(s)">
        {aiReady && unplanned.length > 1 && (
          <Box>
            <Button variant="secondary" disabled={ai.busy !== null} onClick={() => void suggestAll()}>
              {tr('Suggest steps for all {count} goals · uses up to {count} requests', { count: unplanned.length })}
            </Button>
          </Box>
        )}
      </GoalSwitcher>
      {ai.busy === ALL && progress && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Typography variant="body2" role="status">{tr('{at} of {of} goals', progress)}</Typography>
          <Button variant="text" onClick={() => { ai.cancel(); setProgress(null); }}>{tr('Cancel')}</Button>
        </Box>
      )}
      {ai.error && aiReady && <AiFailed message={ai.error} onRetry={() => void (ai.failedId() === ALL ? suggestAll() : ai.retry())} />}
      <SuggestionRating key={ai.requestId ?? 'none'} token={token} requestId={ai.requestId} />
      <Box key={goal.key} component="section" aria-label={goal.title} sx={{ display: 'grid', gap: 1 }}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>{goal.title}</Typography>
        {saved.length > 0 && (
          // V53 (FR-53-13): the steps already in the plan, folded.
          <Disclosure label={tr('Already in your plan ({count})', { count: saved.length })}>
            {saved.map((step) => (
              <Box key={step.id} sx={{ display: 'grid', gap: 0.5 }}>
                <ItemCard title={step.title} existing />
                <StepNeeds step={container(step)} title={step.title} choices={choices} token={token} actions={needsOf({ saved: step }, step.title)} />
              </Box>
            ))}
          </Disclosure>
        )}
        {fresh.map((step) => (
          <StepCard key={step.key} step={step} goal={goal} others={choicesOf(step)} looped={looped.has(step.key)} content={content}
            currency={currency}
            onChange={onChange} update={(patch) => update(step, patch)} busy={ai.busy !== null}
            onAnother={aiReady && isReplaceable(step) ? () => void refine(goal, 'ANOTHER', '', step) : undefined}
            loading={ai.busy === step.key}
            needs={awaitsApproval(step) ? null : (
              <StepNeeds step={step} title={step.title} choices={choices} token={token} actions={needsOf(step, step.title)} />
            )} />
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
            onClick={addStep}>
            {tr('Add a step')}
          </Button>
          {aiReady && (
            <Button disabled={ai.busy !== null} onClick={() => void suggest(goal)}>{tr('Suggest steps')}</Button>
          )}
          {next && <Button variant="text" onClick={() => onActiveGoal(next)}>{tr('Next goal')}</Button>}
        </Box>
        {aiReady && saved.length + fresh.length > 0 && (
          <Box sx={{ display: 'grid', gap: 0.5 }}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button variant="secondary" disabled={gapsAi.busy !== null} onClick={() => void findGaps()}>{tr('Find gaps in these steps')}</Button>
              <FormControlLabel control={<Checkbox size="small" checked={useFears} onChange={(event) => setUseFears(event.target.checked)} />}
                label={tr('Also look at my fear journal (sends your recent fears to the AI for this request only)')} />
            </Box>
            {gapsAi.busy && <Box><Loading /><Typography variant="caption" color="text.secondary">{tr('This can take up to 30 seconds.')}</Typography></Box>}
            {gapsAi.error && <AiFailed message={gapsAi.error} onRetry={() => void findGaps()} />}
            {found?.goalKey === goal.key && (
              <Typography variant="body2" role="status">
                {found.count > 0 ? tr('Look at the suggested gaps on the steps. Approve, edit or remove each one.') : tr('No new gaps found.')}
              </Typography>
            )}
            <SuggestionRating key={gapsAi.requestId ?? 'none'} token={token} requestId={gapsAi.requestId} />
          </Box>
        )}
        {saved.length + fresh.length > 0 && (
          <CoverQuestion question={tr("When these steps are done, will '{measure}' be met?", { measure })} answer={goal.coverAnswer}
            addLabel={tr('Add a step')} suggestLabel={tr('Suggest a step for this')} testId="steps-coverage"
            aiReady={aiReady} busy={ai.busy !== null} onAdd={addStep}
            onAnswer={(answer) => onChange((current) => updateGoal(current, goal.key, { coverAnswer: answer }))}
            onSuggest={() => void suggest(goal, {}, [...(content.clarifications ?? []).filter((item) => item.question !== MISSING_STEP),
              { question: MISSING_STEP, answer: measure }].slice(-6))} />
        )}
        {ai.busy === goal.key && <Loading />}
        {ai.lastId === goal.key && (
          <AnswerQuestion key={ai.question ?? 'none'} question={ai.question} busy={ai.busy !== null}
            onAnswer={(text) => answerQuestion(goal, text)} onSuggestAnyway={() => void suggest(goal, { suggestAnyway: true })} />
        )}
      </Box>
    </Stack>
  );
}

/** V53 (FR-53-11): what More details holds, and what is missing, in one line ("High · 4 h · after Search literature"). */
export function stepDetailsLine(step: DraftStep, others: StepChoice[]) {
  const after = step.startsAfterKey ? others.find((item) => item.key === step.startsAfterKey) : undefined;
  const parts = [
    step.priority !== 'MEDIUM' ? tr(step.priority.charAt(0) + step.priority.slice(1).toLowerCase()) : null,
    step.estimatedHours ? tr('{hours} h', { hours: step.estimatedHours }) : null,
    after ? tr('after {step}', { step: after.title || tr('Untitled step') }) : null,
  ].filter((part): part is string => part !== null);
  return parts.join(' · ');
}

/** V76 (FR-76-03): a step another one can start after: a new one by its key, a saved one as "saved:{id}". */
type StepChoice = { key: string; title: string };

/**
 * V53 (FR-53-11, FR-53-12): one step: title, owner, date (optional here) and
 * Needs several tasks; More details holds the rest. V76: the reason stays in
 * view while a suggestion waits, and what the step needs sits at its end. A
 * suggested step is approved, edited or removed.
 */
function StepCard({ step, goal, others, looped, content, currency, onChange, update, busy, onAnother, loading, needs }: {
  step: DraftStep;
  goal: DraftGoal;
  others: StepChoice[];
  looped: boolean;
  content: PlanDraftContent;
  currency: Currency | null;
  onChange: (update: DraftUpdate) => void;
  update: (patch: Partial<DraftStep>) => void;
  busy: boolean;
  onAnother?: () => void;
  loading: boolean;
  needs: ReactNode;
}) {
  const [details, setDetails] = useState(false);
  useOpenOnFocus(step.key, () => setDetails(true), DETAIL_FIELDS);
  const summary = stepDetailsLine(step, others);
  const fromAi = step.requestId != null;
  const suggestedGaps = (step.gaps ?? []).map((gap) => gap.note).filter(Boolean).join('; ');
  const after = step.startsAfterKey && others.some((item) => item.key === step.startsAfterKey) ? step.startsAfterKey : '';
  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <ReviewableItem itemKey={step.key} title={step.title} fromAi={fromAi} approved={step.approved} edited={step.edited}
        locked={step.locked} busy={busy}
        summary={[step.owner ? `${tr('Owner')}: ${step.owner}` : tr('No owner yet'), summary].filter(Boolean).join(' · ')}
        needs={!step.title.trim() ? 'title' : !step.owner.trim() ? 'owner' : null}
        note={(
          <>
            {step.reason && <Typography variant="body2" color="text.secondary">{tr('Why this step: {reason}', { reason: step.reason })}</Typography>}
            {suggestedGaps && <Typography variant="body2" color="text.secondary">{tr('It may need: {what}', { what: suggestedGaps })}</Typography>}
          </>
        )}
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
            {/* V134 (FR-134-25): empty means the cost is not known. */}
            {currency && (
              <TextField size="small" type="number" label={tr('Estimated cost ({currency})', { currency })} value={step.estimatedCost ?? ''}
                slotProps={{ htmlInput: { min: 0, step: currency === 'USD' ? 0.01 : 1 } }}
                onChange={(event) => update({ estimatedCost: readAmount(event.target.value, currency) ?? null })} />
            )}
            <TextField select size="small" label={tr('Starts after')} value={after} id={fieldId(step.key, 'after')} error={looped}
              onChange={(event) => update({ startsAfterKey: event.target.value || null })}>
              <MenuItem value="">{tr('Can start any time')}</MenuItem>
              {others.map((item) => (
                <MenuItem key={item.key} value={item.key}>{item.title || tr('Untitled step')}</MenuItem>
              ))}
            </TextField>
          </Box>
        </Disclosure>
        {loading && <Loading />}
      </ReviewableItem>
      {looped && <Typography variant="body2" color="error" role="alert">{tr('These steps wait for each other.')}</Typography>}
      {needs}
    </Box>
  );
}

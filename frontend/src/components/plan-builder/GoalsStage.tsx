import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { suggestGoals } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DraftGoal, Dream, Goal, PlanAsk, PlanDraftContent, RefineAction, VisionStep } from '../../types/vision';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import {
  type DraftUpdate, addClarification, addGoals, approveItems, emptyGoal, goalFromSuggestion, isReplaceable, removeGoal, replaceGoals,
  restoreGoal, updateGoal,
} from './draftModel';
import { arrangeFor } from './arrange';
import { ChangeSuggestions, CoverageCheck, DreamStrip, ExistingGoals, WaitingForGoals, dayText } from './goalParts';
import { MAX_NEW_GOALS, afterDream, answersWithCoverage, measureState } from './goalStep';
import { AnswerQuestion, ApproveAll, DateField, Disclosure, PrioritySelect, ReviewableItem, twoColumns } from './parts';
import { fieldId } from './problems';
import { useAiAction } from './useAiAction';

type Props = {
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  token: string;
  language: string;
  aiReady: boolean;
  /** FR-58-14: the plan's own goals and steps, for the folded existing goals. */
  planGoals?: Goal[];
  planSteps?: VisionStep[];
  /** FR-58-05 (DC-FR-42): a later date on the dream itself. */
  onMoveDreamDate?: (date: string) => void;
  /** FR-58-01, Q-58-4: back to step 1 to add the success line. */
  onEditDream?: () => void;
  /** FR-58-14: open Steps on this goal. */
  onAddSteps?: (goalKey: string) => void;
};

type Removed = { goal: DraftGoal; index: number; steps: number };

/**
 * Step 3: goals that add up to the dream (V58). The dream stays in view; each
 * goal says what makes a good one, and a date after the dream's is fixed in
 * place. Suggestions say why they were made, which are stretch goals, and
 * which will change; Keep and edits are never changed. Goals are numbered in
 * the order they are saved; the user checks they add up, and Undo restores a
 * removed goal with its steps. AI suggestions land in the draft for approval
 * (PB-FR-08 to PB-FR-11, PB-FR-19 to PB-FR-21, R-07).
 */
export function GoalsStage({ dream, content, onChange, token, language, aiReady, planGoals = [], planSteps = [], onMoveDreamDate,
  onEditDream = () => undefined, onAddSteps = () => undefined }: Props) {
  const ai = useAiAction();
  const existing = content.goals.filter((goal) => goal.existingId != null);
  const fresh = content.goals.filter((goal) => goal.existingId == null);
  const replaceable = fresh.filter(isReplaceable);
  const [removed, setRemoved] = useState<Removed | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  // FR-58-16: requests whose suggestions the user has approved, edited or removed.
  const [acted, setActed] = useState<number[]>([]);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (undoTimer.current) {
      clearTimeout(undoTimer.current);
    }
  }, []);

  useEffect(() => {
    if (focusKey) {
      document.getElementById(fieldId(focusKey, 'title'))?.focus();
      setFocusKey(null);
    }
  }, [focusKey]);

  const actOn = (goal: DraftGoal) => {
    if (goal.requestId != null && !acted.includes(goal.requestId)) {
      setActed((current) => [...current, goal.requestId as number]);
    }
  };

  /** Every request carries the answers given so far (PB-FR-09) and a "Not yet" note (FR-58-12). */
  function ask(extra: PlanAsk = {}, answers = content.clarifications ?? []): PlanAsk {
    return { answers: answersWithCoverage(content, answers), ...extra };
  }

  function suggest(stretch: boolean, extra: PlanAsk = {}, answers?: PlanDraftContent['clarifications']) {
    return ai.run(stretch ? 'stretch' : 'goals', async (live) => {
      const answer = await suggestGoals(token, dream.id, language, stretch, ask(extra, answers));
      if (live() && answer.goals.length > 0) {
        onChange((current) => addGoals(current, answer.goals.map((goal) => goalFromSuggestion(goal, answer.requestId))));
      }
      return { question: answer.clarifyingQuestion, requestId: answer.requestId };
    });
  }

  function answerQuestion(text: string) {
    const item = { question: ai.question ?? '', answer: text };
    const answers = addClarification(content, item).clarifications;
    onChange((current) => addClarification(current, item));
    void suggest(false, {}, answers);
  }

  function refine(action: RefineAction, note: string, only?: DraftGoal) {
    const replacing = only ? [only] : replaceable;
    const keys = replacing.map((goal) => goal.key);
    const keep = fresh.filter((goal) => !keys.includes(goal.key)).map((goal) => goal.title).filter(Boolean);
    return ai.run(only ? only.key : 'refine', async (live) => {
      const answer = await suggestGoals(token, dream.id, language, false, ask({
        refine: action, note: note || undefined, keep, replace: replacing.map((goal) => goal.title),
      }));
      const next = answer.goals.map((goal) => goalFromSuggestion(goal, answer.requestId));
      if (live() && next.length > 0) {
        onChange((current) => replaceGoals(current, keys, next));
      }
      return { requestId: answer.requestId };
    });
  }

  function addGoal() {
    const goal = emptyGoal();
    onChange((current) => addGoals(current, [goal]));
    setFocusKey(goal.key);
  }

  /** FR-58-13: removed with its new steps and tasks; Undo for 10 seconds puts it all back in place. */
  function remove(goal: DraftGoal) {
    actOn(goal);
    const index = content.goals.findIndex((item) => item.key === goal.key);
    onChange((current) => removeGoal(current, goal.key));
    setRemoved({ goal, index, steps: goal.steps.filter((step) => step.existingId == null).length });
    if (undoTimer.current) {
      clearTimeout(undoTimer.current);
    }
    undoTimer.current = setTimeout(() => setRemoved(null), 10_000);
  }

  function undoRemove() {
    if (removed) {
      onChange((current) => restoreGoal(current, removed.goal, removed.index));
      setRemoved(null);
    }
  }

  const suggested = fresh.filter((goal) => goal.requestId != null).length;
  const waiting = ai.busy === 'goals' || ai.busy === 'stretch' || ai.busy === 'refine';
  const ratedRequest = ai.requestId != null && acted.includes(ai.requestId) ? ai.requestId : null;

  return (
    <Stack spacing={2}>
      <DreamStrip dream={dream} onEditDream={onEditDream} />
      {/* FR-58-02: how many goals, and the R-02 Should line, on this step. */}
      <Box>
        <Typography variant="body2">{tr('{count} goals · 2 to 5 usually work best', { count: content.goals.length })}</Typography>
        {fresh.length > MAX_NEW_GOALS && (
          <Typography variant="body2" color="warning.main">{tr('More than five can spread you thin. Merge or remove some?')}</Typography>
        )}
      </Box>
      {!aiReady && (
        <Typography variant="body2" color="text.secondary">{tr('AI suggestions are off. Write your goals with the hints.')}</Typography>
      )}
      <AnswerQuestion key={ai.question ?? 'none'} question={ai.question} busy={ai.busy !== null}
        effect={tr('Your answer is kept for later suggestions.')}
        onAnswer={answerQuestion} onSuggestAnyway={() => void suggest(false, { suggestAnyway: true })} />
      <ExistingGoals goals={existing} planGoals={planGoals} planSteps={planSteps} onAddSteps={onAddSteps} />
      {fresh.map((goal, position) => {
        const fromAi = goal.requestId != null;
        const measure = measureState(goal.successCriteria);
        const late = afterDream(goal.targetDate, dream.targetDate);
        const dreamDate = dream.targetDate ? dayText(dream.targetDate) : null;
        const kept = fromAi && (goal.locked || goal.edited);
        const reason = goal.reason?.trim();
        return (
          <ReviewableItem key={goal.key} itemKey={goal.key} title={goal.title} fromAi={fromAi} approved={goal.approved}
            // V31 R-07: a goal counts only once approved; an edit is not enough on its own.
            edited={false} locked={goal.locked} busy={ai.busy !== null}
            number={tr('Goal {number}', { number: existing.length + position + 1 })}
            badges={goal.moonshot ? <Chip size="small" color="secondary" label={tr('Stretch')}
              title={tr('A bolder goal that would make the dream bigger')} /> : undefined}
            keepToggle
            note={reason ? <Typography variant="body2" color="text.secondary">{tr('Why this goal: {reason}', { reason })}</Typography> : undefined}
            summary={[goal.successCriteria, goal.targetDate].filter(Boolean).join(' · ')}
            needs={!goal.title.trim() ? 'title' : null}
            onApprove={() => {
              actOn(goal);
              onChange((current) => updateGoal(current, goal.key, { approved: true }));
            }}
            onEdit={() => actOn(goal)}
            onToggleLock={fromAi ? () => onChange((current) => updateGoal(current, goal.key, { locked: !goal.locked })) : undefined}
            onAnother={aiReady && isReplaceable(goal) ? () => void refine('ANOTHER', '', goal) : undefined}
            onRemove={() => remove(goal)}
            arrange={arrangeFor(content, { goalKey: goal.key }, onChange)}>
            {reason && <Typography variant="body2" color="text.secondary">{tr('Why this goal: {reason}', { reason })}</Typography>}
            {kept && (
              <Typography variant="caption" color="text.secondary">
                {goal.locked ? tr("Refining won't change this goal.") : tr("Edited: refining won't change this")}
              </Typography>
            )}
            <TextField size="small" label={tr('Goal')} value={goal.title} required id={fieldId(goal.key, 'title')}
              helperText={goal.title.trim() ? undefined : tr('A result, not an activity. Example: Land my first two paying clients')}
              onChange={(event) => onChange((current) => updateGoal(current, goal.key, { title: event.target.value }))} />
            <TextField size="small" label={tr("How you'll know it's done")} value={goal.successCriteria ?? ''} multiline required
              id={fieldId(goal.key, 'success')}
              helperText={measure === 'CLEAR' ? undefined : measure === 'MISSING'
                ? tr('A number, a date or a test someone could check')
                : tr('Could be clearer: add a number or a clear test. Example: 3 clients signed')}
              onChange={(event) => onChange((current) => updateGoal(current, goal.key, { successCriteria: event.target.value }))} />
            <Box sx={twoColumns}>
              <DateField label="By when" value={goal.targetDate} id={fieldId(goal.key, 'date')}
                helperText={!late && dreamDate ? tr('By {date} at the latest', { date: dreamDate }) : undefined}
                onChange={(value) => onChange((current) => updateGoal(current, goal.key, { targetDate: value }))} />
              <PrioritySelect value={goal.priority}
                onChange={(value) => onChange((current) => updateGoal(current, goal.key, { priority: value }))} />
            </Box>
            {late && dream.targetDate && goal.targetDate && (
              // FR-58-05: the R-04 Must item, fixed in one tap on this step.
              <Alert severity="warning" data-testid={`goal-late-${goal.key}`}>
                <Box sx={{ display: 'grid', gap: 1 }}>
                  <span>{tr("This is after your dream's date.")}</span>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button variant="secondary" onClick={() => onChange((current) => updateGoal(current, goal.key, { targetDate: dream.targetDate }))}>
                      {tr('Use {date}', { date: dreamDate ?? '' })}
                    </Button>
                    {onMoveDreamDate && (
                      <Button variant="text" onClick={() => onMoveDreamDate(goal.targetDate as string)}>
                        {tr('Move the dream to {date}', { date: dayText(goal.targetDate) })}
                      </Button>
                    )}
                  </Box>
                </Box>
              </Alert>
            )}
            {fromAi && (
              <Disclosure label={tr('More')}>
                <TextField size="small" label={tr('Description')} value={goal.description ?? ''} multiline
                  onChange={(event) => onChange((current) => updateGoal(current, goal.key, { description: event.target.value }))} />
              </Disclosure>
            )}
            {ai.busy === goal.key && <Loading />}
          </ReviewableItem>
        );
      })}
      {removed && (
        <Alert severity="info" role="status" action={<Button variant="text" onClick={undoRemove}>{tr('Undo')}</Button>}>
          {removed.steps > 0
            ? tr("Removed '{goal}' and its {count} new steps.", { goal: removed.goal.title || tr('Untitled'), count: removed.steps })
            : tr("Removed '{goal}'.", { goal: removed.goal.title || tr('Untitled') })}
        </Alert>
      )}
      {waiting && <WaitingForGoals onCancel={ai.cancel} />}
      <ApproveAll count={fresh.filter((goal) => goal.requestId != null && !goal.approved && goal.title.trim()).length}
        onApprove={() => onChange((current) => approveItems(current,
          fresh.filter((goal) => goal.requestId != null && !goal.approved && goal.title.trim()).map((goal) => goal.key)))} />
      {content.goals.length === 0 && !waiting && (
        <Typography variant="body2" color="text.secondary">{tr('No goals yet. Add your first one, or ask for suggestions.')}</Typography>
      )}
      {aiReady && (
        <ChangeSuggestions replaceable={replaceable.length} suggested={suggested} busy={ai.busy !== null}
          onChange={(action, note) => void refine(action, note)} />
      )}
      <Box sx={{ display: 'grid', gap: 1 }}>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="secondary" id={fieldId('goals', 'add')} onClick={addGoal}>{tr('Add a goal')}</Button>
          {aiReady && (
            <>
              <Button disabled={ai.busy !== null} onClick={() => void suggest(false)}>{tr('Suggest goals')}</Button>
              <Button variant="secondary" disabled={ai.busy !== null} onClick={() => void suggest(true)}>{tr('Suggest a stretch goal')}</Button>
            </>
          )}
        </Box>
        {aiReady && (
          <Typography variant="caption" color="text.secondary">
            {tr('Suggest goals: a few goals for this dream, for you to approve.')}{' '}
            {tr('Suggest a stretch goal: a bolder goal that would make the dream bigger. Keep it only if it excites you.')}
          </Typography>
        )}
      </Box>
      {ai.error && <Alert severity="error">{ai.error}</Alert>}
      {ai.busy && !waiting && <Loading />}
      <CoverageCheck dream={dream} content={content} count={content.goals.length} aiReady={aiReady} busy={ai.busy !== null}
        onAnswer={(answer) => onChange((current) => ({ ...current, goalsCover: answer }))}
        onNote={(note) => onChange((current) => ({ ...current, coverageNote: note }))}
        onAddGoal={addGoal} onSuggest={() => void suggest(false)} onEditDream={onEditDream} />
      {ratedRequest != null && (
        // FR-58-16: asked once, after the user acted on the suggestions, and folded.
        <Disclosure label={tr('Rate these suggestions')}>
          <SuggestionRating key={ratedRequest} token={token} requestId={ratedRequest} />
        </Disclosure>
      )}
    </Stack>
  );
}

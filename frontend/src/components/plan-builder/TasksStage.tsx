import { useContext, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { suggestDraftStepTasks, suggestTasks } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DraftGoal, DraftTask, Dream, PlanAsk, PlanDraftContent, RefineAction, TaskItem, VisionStep } from '../../types/vision';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import {
  type DraftUpdate, type StepRow, addClarification, addTasksToStep, approveItems, awaitsApproval, isReplaceable, needsTasks, replaceTasks, setNeedsTasks,
  stepRows, taskFromSuggestion,
} from './draftModel';
import { FocusContext } from './focus';
import { suggestForGap } from './gapIdeas';
import { AnswerQuestion, ApproveAll, Prompts } from './parts';
import { GoalSwitcher, type SwitcherGoal, nextGoalKey } from './GoalSwitcher';
import { useHelpChoices } from './helpChoices';
import { type Problem, goalProblemCount } from './problems';
import { StepSwitcher } from './StepSwitcher';
import { StepTasks } from './StepTasks';
import { AiFailed } from '../ai/AiStateLine';
import { useAiAction } from './useAiAction';
import { useUndo } from './useUndo';

/** FR-76-27: goes with "Suggest a task for this" as one more clarifying answer, with the step's title. */
const MISSING_TASK = 'My tasks do not finish this step yet. Which result is a task still missing for?';
const ALL = 'all';

type Props = {
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  existingSteps: VisionStep[];
  existingTasks: TaskItem[];
  token: string;
  language: string;
  aiReady: boolean;
  /** V53 (FR-53-10): the goal shown, and how to show another. */
  activeGoalKey: string | null;
  onActiveGoal: (key: string) => void;
  problems: Problem[];
};

/**
 * Stage 5: steps broken into small tasks, each with owner, date and priority
 * (CLAUDE.md rule 5). V76 (FR-76-16 to FR-76-28): one step at a time, the ones
 * that need tasks first; any step can be broken into tasks here. With AI, the
 * task builder suggests 2 to 8 tasks (PB-FR-14) for one step or for each step
 * without tasks in turn.
 */
export function TasksStage({ dream, content, onChange: save, existingSteps, existingTasks, token, language, aiReady, activeGoalKey, onActiveGoal,
  problems }: Props) {
  const ai = useAiAction();
  const undo = useUndo();
  const choices = useHelpChoices(token);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<{ at: number; of: number } | null>(null);
  const request = useContext(FocusContext);
  const seq = request?.seq ?? 0;

  const all = content.goals.map((goal) => ({ goal, rows: stepRows(goal, existingSteps, existingTasks) })).filter(({ rows }) => rows.length > 0);
  const { goal, rows } = all.find((item) => item.goal.key === activeGoalKey) ?? all[0] ?? { goal: undefined, rows: [] };
  const breakable = rows.some((row) => row.complex);
  const row = rows.find((item) => item.complex && item.id === chosen[goal?.key ?? '']) ?? (breakable ? rows[0] : undefined);

  useEffect(() => {
    // Show me on a task or a step opens the step it is in.
    const key = request?.target.itemKey;
    const found = all.flatMap((item) => item.rows).find((item) => item.stepKey === key || item.draft?.tasks.some((task) => task.key === key));
    if (found) {
      setChosen((current) => ({ ...current, [found.goal.key]: found.id }));
    }
    // Only a new request moves the step shown; editing must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);

  if (!goal) {
    return <Typography variant="body2" color="text.secondary">{tr('Add steps first, then break them into tasks here.')}</Typography>;
  }

  const show = (item: StepRow) => setChosen((current) => ({ ...current, [item.goal.key]: item.id }));
  // Adding the first task moves a step down the list; the step shown stays the same.
  const onChange = (update: DraftUpdate) => {
    if (row) {
      show(row);
    }
    save(update);
  };
  const answered = { answers: content.clarifications ?? [] };

  function ask(item: StepRow, extra: PlanAsk) {
    if (item.existing) {
      return suggestTasks(token, item.existing.id, language, extra);
    }
    return suggestDraftStepTasks(token, dream.id, language, {
      goalTitle: item.goal.title, goalTargetDate: item.goal.targetDate, stepTitle: item.title,
      stepDescription: item.draft?.description, stepTargetDate: item.targetDate,
    }, extra);
  }

  async function askAndAdd(item: StepRow, extra: PlanAsk, live: () => boolean) {
    const answer = await ask(item, extra);
    if (live() && answer.tasks.length > 0) {
      const tasks = answer.tasks.map((task) => taskFromSuggestion(task, answer.requestId));
      save((current) => addTasksToStep(current, item.goal.key, { key: item.stepKey, existing: item.existing }, tasks));
    }
    return answer;
  }

  function suggest(item: StepRow, extra: PlanAsk = {}, answers = content.clarifications ?? []) {
    show(item);
    return ai.run(item.id, async (live) => {
      const answer = await askAndAdd(item, { answers, ...extra }, live);
      return { question: answer.clarifyingQuestion, requestId: answer.requestId };
    });
  }

  /** FR-76-26: one request per step, in turn. An error, such as the session limit, stops it; what arrived stays. */
  function suggestAll(waiting: StepRow[]) {
    return ai.run(ALL, async (live) => {
      let requestId: number | null | undefined;
      try {
        for (const [index, item] of waiting.entries()) {
          if (!live()) {
            break;
          }
          setProgress({ at: index + 1, of: waiting.length });
          requestId = (await askAndAdd(item, { ...answered, suggestAnyway: true }, live)).requestId;
        }
      } finally {
        if (live()) {
          setProgress(null);
        }
      }
      return { requestId };
    });
  }

  function answerQuestion(item: StepRow, text: string) {
    const note = { question: ai.question ?? '', answer: text };
    const answers = addClarification(content, note).clarifications;
    onChange((current) => addClarification(current, note));
    void suggest(item, {}, answers);
  }

  function refine(item: StepRow, action: RefineAction, note: string, only?: DraftTask) {
    const tasks = item.draft?.tasks ?? [];
    const replacing = only ? [only] : tasks.filter(isReplaceable);
    const keys = replacing.map((task) => task.key);
    const keep = tasks.filter((task) => !keys.includes(task.key)).map((task) => task.title).filter(Boolean);
    return ai.run(only ? only.key : item.id, async (live) => {
      const answer = await ask(item, { ...answered, refine: action, note: note || undefined, keep, replace: replacing.map((task) => task.title) });
      const next = answer.tasks.map((task) => taskFromSuggestion(task, answer.requestId));
      if (live() && next.length > 0 && item.stepKey) {
        save((current) => replaceTasks(current, item.goal.key, item.stepKey as string, keys, next));
      }
      return { requestId: answer.requestId };
    });
  }

  /** FR-76-17: a simple step becomes one with tasks, with Undo until it has some. */
  function choose(item: StepRow) {
    undo.clear();
    show(item);
    if (item.complex) {
      return;
    }
    const step = { key: item.stepKey, existing: item.existing };
    save((current) => setNeedsTasks(current, item.goal.key, step, true));
    undo.offerUndo(tr('"{step}" now has its own tasks.', { step: item.title.trim() || tr('Untitled step') }),
      () => save((current) => setNeedsTasks(current, item.goal.key, step, false)), true);
  }

  const switcher: SwitcherGoal[] = all.map((item) => ({
    goal: item.goal, count: item.rows.reduce((sum, step) => sum + step.count, 0),
    problems: goalProblemCount(problems, 'TASKS', item.goal.key), done: !item.rows.some(needsTasks),
  }));
  const waiting = rows.filter(needsTasks);
  const suggested = (row?.draft?.tasks ?? []).filter(awaitsApproval).filter((task) => task.owner.trim() && task.title.trim());
  const nextStep = nextWithoutTasks(all, row);
  const nextGoal = nextGoalKey(switcher, goal.key);
  return (
    <Stack spacing={2}>
      <Prompts questions={['Can this be done in one action?', 'Who will do each task, and by when?', 'How long will each take?']} />
      <GoalSwitcher goals={switcher} activeKey={goal.key} onChoose={onActiveGoal} countLabel="{count} task(s)">
        {aiReady && waiting.length > 1 && (
          <Box>
            <Button variant="secondary" disabled={ai.busy !== null} onClick={() => void suggestAll(waiting)}>
              {tr('Suggest tasks for {count} steps without tasks · uses up to {count} requests', { count: waiting.length })}
            </Button>
          </Box>
        )}
      </GoalSwitcher>
      {ai.busy === ALL && progress && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Typography variant="body2" role="status">{tr('{at} of {of} steps', progress)}</Typography>
          <Button variant="text" onClick={() => { ai.cancel(); setProgress(null); }}>{tr('Cancel')}</Button>
        </Box>
      )}
      {ai.error && aiReady && <AiFailed message={ai.error} onRetry={() => void (ai.failedId() === ALL ? suggestAll(waiting) : ai.retry())} />}
      <SuggestionRating key={ai.requestId ?? 'none'} token={token} requestId={ai.requestId} />
      {!breakable && <Typography variant="body2">{tr('No step needs tasks yet. Any step can be broken into tasks.')}</Typography>}
      <StepSwitcher rows={rows} activeId={row?.id ?? ''} onChoose={choose} />
      {undo.offer && !(undo.offer.untilUsed && row && row.count > 0) && (
        <Alert severity="info" role="status" action={<Button variant="text" onClick={() => { undo.offer?.undo(); undo.clear(); }}>{tr('Undo')}</Button>}>
          {undo.offer.message}
        </Alert>
      )}
      {row && (
        <StepTasks key={row.id} row={row} content={content} onChange={onChange} choices={choices} token={token} aiReady={aiReady}
          busy={ai.busy !== null} busyId={ai.busy} offerUndo={undo.offerUndo} onSuggest={() => void suggest(row)}
          onSuggestMissing={() => void suggest(row, {}, [...answered.answers.filter((item) => item.question !== MISSING_TASK),
            { question: MISSING_TASK, answer: row.title }].slice(-6))}
          onRefine={(action, note, only) => void refine(row, action, note, only)}
          onHelpers={aiReady ? (task, gap) => suggestForGap({ token, dreamId: dream.id, language, goal, title: task.title, gap, ask: answered }) : undefined} />
      )}
      {row && ai.busy === row.id && <Loading />}
      {row && ai.lastId === row.id && (
        <AnswerQuestion key={ai.question ?? 'none'} question={ai.question} busy={ai.busy !== null}
          onAnswer={(text) => answerQuestion(row, text)} onSuggestAnyway={() => void suggest(row, { suggestAnyway: true })} />
      )}
      <ApproveAll count={suggested.length} onApprove={() => onChange((current) => approveItems(current, suggested.map((task) => task.key)))} />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {nextStep && (
          <Button variant="secondary" onClick={() => { undo.clear(); show(nextStep); onActiveGoal(nextStep.goal.key); }}>{tr('Next step without tasks')}</Button>
        )}
        {nextGoal && <Button variant="text" onClick={() => onActiveGoal(nextGoal)}>{tr('Next goal')}</Button>}
      </Box>
    </Stack>
  );
}

/** FR-76-16: the next step that needs tasks after the one shown, in this goal and then the others, from the top again at the end. */
function nextWithoutTasks(all: { goal: DraftGoal; rows: StepRow[] }[], shown?: StepRow): StepRow | undefined {
  const at = Math.max(0, all.findIndex((item) => item.goal.key === shown?.goal.key));
  return [...all.slice(at), ...all.slice(0, at)].flatMap((item) => item.rows).find((row) => needsTasks(row) && row.id !== shown?.id);
}

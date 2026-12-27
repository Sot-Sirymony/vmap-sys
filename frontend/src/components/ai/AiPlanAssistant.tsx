import { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getResourceIdeas, getStepResourceIdeas } from '../../api/aiDailyApi';
import { addPlan, analyseBlockers, checkPlan, suggestGoals, suggestSteps, suggestTasks, undoPlan } from '../../api/aiPlanApi';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type {
  BlockerAnalysis, Dream, Goal, GoalSuggestion, PlanAddResult, PlanCheck, ResourceIdea, StepSuggestion, TaskItem, TaskSuggestion,
  VisionStep,
} from '../../types/vision';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { safeHttpUrl } from '../../utils/safeUrl';
import { AiFailed, AiLeftLine, AiStateLine } from './AiStateLine';
import { aiFailureText, useAiState } from './aiState';
import { SuggestionRating, wasEdited } from './SuggestionRating';
import { BlockerAnalysisResult } from './BlockerAnalysisResult';
import { MarkBlockedDialog, type BlockTarget } from './MarkBlockedDialog';

type Props = {
  dream: Dream;
  goals: Goal[];
  steps: VisionStep[];
  /** Lets a blocked task be broken down from the blocker analysis. */
  tasks?: TaskItem[];
  token: string;
  onDataChange: () => Promise<void>;
};

type GoalRow = GoalSuggestion & { picked: boolean; original: GoalSuggestion };
// V31 R-07: the owner is empty when Claude named a person, so the participant picks one before adding.
type StepRow = StepSuggestion & { owner: string; picked: boolean; original: StepSuggestion };
type TaskRow = TaskSuggestion & { owner: string; picked: boolean; original: TaskSuggestion };
type Result =
  | { kind: 'goals'; rows: GoalRow[]; question?: string | null; requestId?: number | null }
  | { kind: 'steps'; goalId: number; rows: StepRow[]; question?: string | null; requestId?: number | null }
  | { kind: 'tasks'; stepId: number; rows: TaskRow[]; question?: string | null; requestId?: number | null }
  | { kind: 'check'; check: PlanCheck }
  | { kind: 'blockers'; analysis: BlockerAnalysis }
  | { kind: 'resources'; ideas: ResourceIdea[] };

const ISSUE_LABELS: Record<string, string> = {
  MISSING_OWNER: 'No owner',
  MISSING_DATE: 'No date',
  MISSING_RESOURCE: 'No resources',
  GAP_NEEDS_HELP: 'Needs a helper',
  NO_STEPS: 'No steps',
  AFTER_GOAL_DATE: 'After the goal date',
  OVERDUE: 'Overdue',
  VAGUE_STEP: 'Vague',
  UNREALISTIC_TIMING: 'Timing',
  GAP: 'Gap',
};

/**
 * V9 Phase 5: the AI goal builder (AI-FR-07), stretch goal (AI-FR-10), plan
 * builder (AI-FR-08) and plan check (AI-FR-09) for one dream. Suggestions can
 * be edited and are only saved when the participant adds them (AI-FR-04). The
 * plan check works without AI too, using its built-in rules.
 */
export function AiPlanAssistant({ dream, goals, steps, tasks = [], token, onDataChange }: Props) {
  const { language } = useI18n();
  const aiState = useAiState(token);
  const aiReady = aiState.ready;
  /** The request that failed, for Try again. The plan check and the blockers work without AI. */
  const failed = useRef<{ action: () => Promise<Result>; withoutAi: boolean } | null>(null);
  const [goalId, setGoalId] = useState('');
  const [stepId, setStepId] = useState('');
  // V28 BA-FR-11: '' marks the whole step; a task id marks that task.
  const [blockTaskId, setBlockTaskId] = useState('');
  const [marking, setMarking] = useState<BlockTarget | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // V11 (PB-FR-32): what the last add saved, so it can be undone.
  const [lastAdd, setLastAdd] = useState<(PlanAddResult & { requestId?: number | null }) | null>(null);

  const dreamGoals = goals.filter((goal) => goal.dreamId === dream.id && !goal.archived);
  const goalSteps = steps
    .filter((step) => goalId !== '' && step.goalId === Number(goalId) && !step.archived)
    .sort((first, second) => (first.sequenceNumber ?? 0) - (second.sequenceNumber ?? 0));

  const stepTasks = tasks.filter((task) => stepId !== '' && task.stepId === Number(stepId) && !task.archived
    && task.status !== 'COMPLETED');

  function startMarking() {
    const step = goalSteps.find((item) => item.id === Number(stepId));
    const task = stepTasks.find((item) => item.id === Number(blockTaskId));
    if (task) {
      setMarking({ itemType: 'TASK', itemId: task.id, title: task.title, reason: task.blockerReason ?? null });
    } else if (step) {
      setMarking({ itemType: 'STEP', itemId: step.id, title: step.title, obstacleType: step.gapKind ?? null });
    }
  }

  // BA-FR-13: after marking, reload the map and, when the analysis is open, run it again.
  async function afterMarked() {
    setMarking(null);
    await onDataChange();
    if (result?.kind === 'blockers') {
      await askBlockers();
    }
    setNotice(tr('Marked as blocked.'));
  }

  async function run(action: () => Promise<Result>, withoutAi = false) {
    setBusy(true);
    setError('');
    setNotice('');
    setLastAdd(null);
    setResult(null);
    failed.current = null;
    try {
      setResult(await action());
    } catch (runError) {
      failed.current = { action, withoutAi };
      setError(aiFailureText(runError));
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  function tryAgain() {
    if (failed.current) {
      void run(failed.current.action, failed.current.withoutAi);
    }
  }

  const askGoals = (stretch: boolean) => run(async () => {
    const answer = await suggestGoals(token, dream.id, language, stretch);
    return {
      kind: 'goals',
      rows: answer.goals.map((goal) => ({ ...goal, picked: true, original: goal })),
      question: answer.clarifyingQuestion,
      requestId: answer.requestId,
    };
  });

  const askSteps = () => run(async () => {
    const id = Number(goalId);
    const answer = await suggestSteps(token, id, language);
    return {
      kind: 'steps',
      goalId: id,
      rows: answer.steps.map((step) => ({ ...step, owner: step.owner ?? '', picked: true, original: step })),
      question: answer.clarifyingQuestion,
      requestId: answer.requestId,
    };
  });

  const askCheck = () => run(async () => ({ kind: 'check', check: await checkPlan(token, dream.id, language) }), true);

  // What holds the dream back, ranked. The built-in half works without AI.
  const askBlockers = () => run(async () => ({ kind: 'blockers', analysis: await analyseBlockers(token, dream.id, language) }), true);

  // AI-FR-13: ideas only, each to check before use until admins keep an approved list.
  const askResources = () => run(async () => ({ kind: 'resources', ideas: (await getResourceIdeas(token, Number(goalId), language)).resources }));

  // Tasks for the chosen step, built from its description, resources and people.
  const askTasks = () => run(async () => {
    const id = Number(stepId);
    const answer = await suggestTasks(token, id, language);
    return {
      kind: 'tasks',
      stepId: id,
      rows: answer.tasks.map((task) => ({ ...task, owner: task.owner ?? '', picked: true, original: task })),
      question: answer.clarifyingQuestion,
      requestId: answer.requestId,
    };
  });

  const askStepResources = () => run(async () => ({
    kind: 'resources', ideas: (await getStepResourceIdeas(token, Number(stepId), language)).resources,
  }));

  // V11 (PB-FR-31): everything picked is saved in one request, or nothing is.
  async function addGoals(rows: GoalRow[], requestId?: number | null) {
    const picked = rows.filter((item) => item.picked);
    await save('Unable to save goal.', requestId, {
      goals: picked.map((row) => ({
        edited: wasEdited(row.original, row, ['title', 'successCriteria', 'targetDate']),
        goal: {
          dreamId: dream.id,
          title: row.title,
          description: row.description ?? undefined,
          successCriteria: row.successCriteria ?? undefined,
          priority: row.priority,
          startDate: null,
          targetDate: row.targetDate || undefined,
          status: 'NOT_STARTED',
          moonshot: row.moonshot,
          moonshotVision: row.moonshot ? row.reason ?? undefined : undefined,
          scheduleMode: dream.scheduleMode ?? 'BOTTOM_UP',
        },
      })),
    }, tr('{count} goal(s) added to your plan.', { count: picked.length }));
  }

  async function addSteps(forGoal: number, rows: StepRow[], requestId?: number | null) {
    const picked = rows.filter((item) => item.picked);
    const sequence = steps.filter((step) => step.goalId === forGoal && !step.archived).length;
    await save('Unable to save step.', requestId, {
      steps: picked.map((row, index) => ({
        edited: wasEdited(row.original, row, ['title', 'owner', 'targetDate', 'resources', 'people']),
        step: {
          goalId: forGoal,
          title: row.title,
          description: row.description ?? undefined,
          owner: row.owner,
          sequenceNumber: sequence + index + 1,
          complex: row.complex ?? false,
          priority: row.priority ?? 'MEDIUM',
          estimatedHours: row.estimatedHours ?? undefined,
          startDate: null,
          targetDate: row.targetDate ?? undefined,
          status: 'NOT_STARTED',
          resources: [row.resources, row.people ? `${tr('People')}: ${row.people}` : null].filter(Boolean).join('\n'),
        },
      })),
    }, tr('{count} step(s) added to your plan.', { count: picked.length }));
  }

  async function addTasks(forStep: number, rows: TaskRow[], requestId?: number | null) {
    await save('Unable to save task.', requestId, {
      tasks: rows.map((row) => ({
        edited: wasEdited(row.original, row, ['title', 'owner', 'dueDate']),
        task: {
          stepId: forStep,
          title: row.title,
          owner: row.owner,
          priority: row.priority ?? 'MEDIUM',
          dueDate: row.dueDate ?? '',
          status: 'NOT_STARTED',
          progressPercent: 0,
          estimatedHours: row.estimatedHours ?? undefined,
        },
      })),
    }, tr('{count} task(s) added to your plan.', { count: rows.length }));
  }

  async function save(failure: string, requestId: number | null | undefined, body: Parameters<typeof addPlan>[1], done: string) {
    setBusy(true);
    failed.current = null;
    setError('');
    try {
      const added = await addPlan(token, { ...body, requestId });
      setResult(null);
      setLastAdd({ ...added, requestId });
      setNotice(done);
      await onDataChange();
    } catch (addError) {
      setError(addError instanceof Error ? tr(addError.message) : tr(failure));
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    if (!lastAdd) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await undoPlan(token, lastAdd);
      setLastAdd(null);
      setNotice(tr('Undone. What was just added is archived.'));
      await onDataChange();
    } catch (undoError) {
      setError(undoError instanceof Error ? tr(undoError.message) : tr('Unable to undo.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title={tr('AI suggestions')}
        subheader={tr('Saves straight to your plan. You can edit each suggestion before you add it.')}
      />
      <CardContent>
        <Stack spacing={1.5}>
          <AiStateLine token={token} state={aiState} />
          <AiLeftLine status={aiState.status} />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {aiReady && <Button disabled={busy} onClick={() => void askGoals(false)}>{tr('Suggest goals')}</Button>}
            {aiReady && <Button variant="secondary" disabled={busy} onClick={() => void askGoals(true)}>{tr('Suggest a stretch goal')}</Button>}
            <Button variant="secondary" disabled={busy} onClick={() => void askCheck()}>{tr('Check my plan')}</Button>
            <Button variant="secondary" disabled={busy} onClick={() => void askBlockers()}>{tr('Analyse blockers')}</Button>
            {/* V113 (FR-113-18): the same work as a draft, stage by stage. */}
            <MuiButton component={RouterLink} to={`/dreams/${dream.id}/build`}>{tr('Build it step by step')}</MuiButton>
          </Box>
          {dreamGoals.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Select
                size="small"
                displayEmpty
                value={goalId}
                onChange={(event) => {
                  setGoalId(event.target.value);
                  setStepId('');
                }}
                sx={{ minWidth: 220, maxWidth: '100%' }}
                SelectDisplayProps={{ 'aria-label': tr('Goal to plan') }}
              >
                <MenuItem value="">{tr('Choose a goal')}</MenuItem>
                {dreamGoals.map((goal) => <MenuItem key={goal.id} value={String(goal.id)}>{goal.title}</MenuItem>)}
              </Select>
              {aiReady && <Button variant="secondary" disabled={busy || !goalId} onClick={() => void askSteps()}>
                {tr('Suggest steps')}
              </Button>}
              {aiReady && <Button variant="secondary" disabled={busy || !goalId} onClick={() => void askResources()}>
                {tr('Resource ideas')}
              </Button>}
            </Box>
          )}
          {goalSteps.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Select
                size="small"
                displayEmpty
                value={stepId}
                onChange={(event) => {
                  setStepId(event.target.value);
                  setBlockTaskId('');
                }}
                sx={{ minWidth: 220, maxWidth: '100%' }}
                SelectDisplayProps={{ 'aria-label': tr('Step to plan') }}
              >
                <MenuItem value="">{tr('Choose a step')}</MenuItem>
                {goalSteps.map((step) => <MenuItem key={step.id} value={String(step.id)}>{step.title}</MenuItem>)}
              </Select>
              {aiReady && <Button variant="secondary" disabled={busy || !stepId} onClick={() => void askTasks()}>
                {tr('Suggest tasks')}
              </Button>}
              {aiReady && <Button variant="secondary" disabled={busy || !stepId} onClick={() => void askStepResources()}>
                {tr('Resource ideas')}
              </Button>}
            </Box>
          )}
          {stepId !== '' && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Select
                size="small"
                displayEmpty
                value={blockTaskId}
                onChange={(event) => setBlockTaskId(event.target.value)}
                sx={{ minWidth: 220, maxWidth: '100%' }}
                SelectDisplayProps={{ 'aria-label': tr('What to mark as blocked') }}
              >
                <MenuItem value="">{tr('Whole step')}</MenuItem>
                {stepTasks.map((task) => <MenuItem key={task.id} value={String(task.id)}>{task.title}</MenuItem>)}
              </Select>
              <Button variant="secondary" disabled={busy} onClick={startMarking}>{tr('Mark as blocked')}</Button>
            </Box>
          )}
          {marking && (
            <MarkBlockedDialog token={token} target={marking} onClose={() => setMarking(null)} onSaved={() => void afterMarked()} />
          )}
          {busy && (
            <Box>
              <Loading />
              <Typography variant="caption" color="text.secondary">{tr('This can take up to 30 seconds.')}</Typography>
            </Box>
          )}
          {error && (aiReady || !failed.current || failed.current.withoutAi) && <AiFailed message={error} onRetry={failed.current ? tryAgain : undefined} busy={busy} />}
          {notice && (
            <Alert
              severity="success"
              action={lastAdd ? <Button variant="secondary" disabled={busy} onClick={() => void undo()}>{tr('Undo')}</Button> : undefined}
            >
              {notice}
            </Alert>
          )}
          {result?.kind === 'goals' && (
            <GoalRows result={result} busy={busy} onChange={setResult} onAdd={(rows) => void addGoals(rows, result.requestId)} />
          )}
          {result?.kind === 'steps' && (
            <StepRows result={result} busy={busy} onChange={setResult} onAdd={(rows) => void addSteps(result.goalId, rows, result.requestId)} />
          )}
          {result?.kind === 'tasks' && (
            <TaskRows result={result} busy={busy} onChange={setResult} onAdd={(rows) => void addTasks(result.stepId, rows, result.requestId)} />
          )}
          {result?.kind === 'check' && <CheckResult check={result.check} />}
          {result?.kind === 'blockers' && (
            <BlockerAnalysisResult analysis={result.analysis} dreamId={dream.id} tasks={tasks} token={token} onDataChange={onDataChange}
              onMarked={() => void afterMarked()} />
          )}
          {result && result.kind !== 'resources' && (
            <SuggestionRating
              key={ratedRequestId(result) ?? undefined}
              token={token}
              requestId={ratedRequestId(result)}
            />
          )}
          {result?.kind === 'resources' && <ResourceList ideas={result.ideas} />}
        </Stack>
      </CardContent>
    </Card>
  );
}

/** The AI request a thumbs up or down applies to, when the answer came from AI. */
function ratedRequestId(result: Exclude<Result, { kind: 'resources' }>) {
  if (result.kind === 'check') return result.check.requestId;
  if (result.kind === 'blockers') return result.analysis.requestId;
  return result.requestId;
}

function Question({ question }: { question?: string | null }) {
  if (!question) {
    return null;
  }
  return (
    <Alert severity="info">
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{question}</Typography>
      <Typography variant="body2">{tr('Add the answer to your dream or goal, or talk it through with the assistant, then ask again.')}</Typography>
    </Alert>
  );
}

function GoalRows({ result, busy, onChange, onAdd }: {
  result: Extract<Result, { kind: 'goals' }>;
  busy: boolean;
  onChange: (next: Result) => void;
  onAdd: (rows: GoalRow[]) => void;
}) {
  const update = (index: number, patch: Partial<GoalRow>) =>
    onChange({ ...result, rows: result.rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)) });
  const picked = result.rows.filter((row) => row.picked && row.title.trim()).length;
  return (
    <Stack spacing={1.5}>
      <Question question={result.question} />
      {result.rows.map((row, index) => (
        <Box key={index} sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Checkbox checked={row.picked} onChange={(event) => update(index, { picked: event.target.checked })}
              slotProps={{ input: { 'aria-label': tr('Add {title}', { title: row.title }) } }} />
            <Chip size="small" label={tr('AI suggestion')} />
            {row.moonshot && <Chip size="small" color="secondary" label={tr('Stretch goal')} />}
          </Box>
          <TextField size="small" label={tr('Goal')} value={row.title} onChange={(event) => update(index, { title: event.target.value })} />
          <TextField size="small" label={tr("How you'll know it's done")} value={row.successCriteria ?? ''} multiline
            onChange={(event) => update(index, { successCriteria: event.target.value })} />
          <TextField size="small" type="date" label={tr('Target date')} value={row.targetDate ?? ''}
            onChange={(event) => update(index, { targetDate: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
          {row.reason && <Typography variant="caption" color="text.secondary">{row.reason}</Typography>}
        </Box>
      ))}
      {result.rows.length > 0 && (
        <Box>
          <Button disabled={busy || picked === 0} onClick={() => onAdd(result.rows.filter((row) => row.picked && row.title.trim()))}>
            {tr('Add {count} selected goal(s)', { count: picked })}
          </Button>
        </Box>
      )}
    </Stack>
  );
}

function StepRows({ result, busy, onChange, onAdd }: {
  result: Extract<Result, { kind: 'steps' }>;
  busy: boolean;
  onChange: (next: Result) => void;
  onAdd: (rows: StepRow[]) => void;
}) {
  const update = (index: number, patch: Partial<StepRow>) =>
    onChange({ ...result, rows: result.rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)) });
  const ready = result.rows.filter((row) => row.picked && row.title.trim() && row.owner.trim() && row.targetDate);
  const missingDate = result.rows.some((row) => row.picked && !row.targetDate);
  return (
    <Stack spacing={1.5}>
      <Question question={result.question} />
      {result.rows.map((row, index) => (
        <Box key={index} sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Checkbox checked={row.picked} onChange={(event) => update(index, { picked: event.target.checked })}
              slotProps={{ input: { 'aria-label': tr('Add {title}', { title: row.title }) } }} />
            <Chip size="small" label={tr('AI suggestion')} />
          </Box>
          <TextField size="small" label={tr('Step')} value={row.title} onChange={(event) => update(index, { title: event.target.value })} />
          <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField size="small" label={tr('Owner')} value={row.owner} onChange={(event) => update(index, { owner: event.target.value })} />
            <TextField size="small" type="date" label={tr('Target date')} value={row.targetDate ?? ''}
              onChange={(event) => update(index, { targetDate: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
          </Box>
          <TextField size="small" label={tr('Resources and people')} multiline
            value={[row.resources, row.people ? `${tr('People')}: ${row.people}` : null].filter(Boolean).join('\n')}
            onChange={(event) => update(index, { resources: event.target.value, people: null })} />
          {row.reason && <Typography variant="caption" color="text.secondary">{row.reason}</Typography>}
        </Box>
      ))}
      {missingDate && <Typography variant="caption" color="text.secondary">{tr('Pick a date for each step you want to add.')}</Typography>}
      {result.rows.length > 0 && (
        <Box>
          <Button disabled={busy || ready.length === 0 || missingDate} onClick={() => onAdd(ready)}>
            {tr('Add {count} selected step(s)', { count: ready.length })}
          </Button>
        </Box>
      )}
    </Stack>
  );
}

function TaskRows({ result, busy, onChange, onAdd }: {
  result: Extract<Result, { kind: 'tasks' }>;
  busy: boolean;
  onChange: (next: Result) => void;
  onAdd: (rows: TaskRow[]) => void;
}) {
  const update = (index: number, patch: Partial<TaskRow>) =>
    onChange({ ...result, rows: result.rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)) });
  const ready = result.rows.filter((row) => row.picked && row.title.trim() && row.owner.trim() && row.dueDate);
  const missingDate = result.rows.some((row) => row.picked && !row.dueDate);
  return (
    <Stack spacing={1.5}>
      <Question question={result.question} />
      {result.rows.map((row, index) => (
        <Box key={index} sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Checkbox checked={row.picked} onChange={(event) => update(index, { picked: event.target.checked })}
              slotProps={{ input: { 'aria-label': tr('Add {title}', { title: row.title }) } }} />
            <Chip size="small" label={tr('AI suggestion')} />
          </Box>
          <TextField size="small" label={tr('Task')} value={row.title} onChange={(event) => update(index, { title: event.target.value })} />
          <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField size="small" label={tr('Owner')} value={row.owner} onChange={(event) => update(index, { owner: event.target.value })} />
            <TextField size="small" type="date" label={tr('Due date')} value={row.dueDate ?? ''}
              onChange={(event) => update(index, { dueDate: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
          </Box>
          {row.reason && <Typography variant="caption" color="text.secondary">{row.reason}</Typography>}
        </Box>
      ))}
      {missingDate && <Typography variant="caption" color="text.secondary">{tr('Pick a due date for each task you want to add.')}</Typography>}
      {result.rows.length > 0 && (
        <Box>
          <Button disabled={busy || ready.length === 0 || missingDate} onClick={() => onAdd(ready)}>
            {tr('Add {count} selected task(s)', { count: ready.length })}
          </Button>
        </Box>
      )}
    </Stack>
  );
}

function CheckResult({ check }: { check: PlanCheck }) {
  return (
    <Stack spacing={1}>
      {!check.aiChecked && (
        <Typography variant="caption" color="text.secondary">
          {tr('Showing the built-in checks only. The AI review was not available.')}
        </Typography>
      )}
      {check.issues.length === 0 && <Alert severity="success">{tr('No problems found. Your plan looks ready.')}</Alert>}
      {check.issues.map((issue, index) => (
        <Box key={index} sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Chip size="small" label={tr(ISSUE_LABELS[issue.kind] ?? issue.kind)} />
            {issue.fromAi && <Chip size="small" variant="outlined" label={tr('AI suggestion')} />}
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {issue.itemType === 'GOAL' ? tr('Goal') : tr('Step')}: {issue.itemTitle}
            </Typography>
          </Box>
          <Typography variant="body2">{tr(issue.problem)}</Typography>
          {issue.fix && <Typography variant="body2" color="text.secondary">{tr(issue.fix)}</Typography>}
        </Box>
      ))}
    </Stack>
  );
}

const RESOURCE_KIND_LABELS: Record<string, string> = {
  COURSE: 'Course',
  BOOK: 'Book',
  TOOL: 'Tool',
  ORGANISATION: 'Organisation',
  FUNDING: 'Funding',
  PERSON: 'Person to ask',
  OTHER: 'Other',
};

function ResourceList({ ideas }: { ideas: ResourceIdea[] }) {
  if (ideas.length === 0) {
    return <Typography variant="body2" color="text.secondary">{tr('No resource ideas this time.')}</Typography>;
  }
  return (
    <Stack spacing={1}>
      {ideas.some((idea) => idea.checkBeforeUse) && (
        <Alert severity="warning">{tr('AI ideas, not recommendations. Check each one yourself before you rely on it or pay for it.')}</Alert>
      )}
      {ideas.map((idea, index) => (
        <Box key={index} sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Chip size="small" label={tr(RESOURCE_KIND_LABELS[idea.kind] ?? 'Other')} />
            {safeHttpUrl(idea.url)
              ? <Link href={safeHttpUrl(idea.url)} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 600 }}>{idea.name}</Link>
              : <Typography variant="body2" sx={{ fontWeight: 600 }}>{idea.name}</Typography>}
            {idea.checkBeforeUse
              ? <Chip size="small" variant="outlined" color="warning" label={tr('Check before use')} />
              : <Chip size="small" color="success" label={tr('Approved by the program')} />}
          </Box>
          {idea.why && <Typography variant="body2" color="text.secondary">{idea.why}</Typography>}
        </Box>
      ))}
    </Stack>
  );
}

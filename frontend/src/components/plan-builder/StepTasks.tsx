import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftGap, DraftGapHelper, DraftTask, PlanDraftContent, RefineAction } from '../../types/vision';
import { obstacleTypeLabels, workStatusLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { arrangeFor } from './arrange';
import {
  type DraftUpdate, MAX_STEP_TASKS, type StepRow, acceptedGaps, addTasksToStep, approveItems, hoursDiffer, isReplaceable, onStep, ownersUsed,
  removeTask, restoreTask, splitTask, taskHours, updateStep, updateTask,
} from './draftModel';
import type { HelpChoices } from './helpChoices';
import { Disclosure, RefineBar } from './parts';
import { fieldId } from './problems';
import { QuickAdd } from './QuickAdd';
import { CoverQuestion } from './StepsCoverage';
import { day } from './TaskChips';
import { TaskRow } from './TaskRow';

/** The step's id for Show me, whether or not it has a place in the draft yet. */
export const addFieldId = (row: StepRow) => fieldId(row.stepKey ?? row.id, 'add');

/** V76 (FR-76-18 to FR-76-27): one step with its tasks. */
export function StepTasks({ row, content, onChange, choices, token, aiReady, busy, busyId, offerUndo, onSuggest, onSuggestMissing, onRefine, onHelpers }: Readonly<{
  row: StepRow;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  choices: HelpChoices;
  token: string;
  aiReady: boolean;
  busy: boolean;
  busyId: string | null;
  offerUndo: (message: string, undo: () => void) => void;
  onSuggest: () => void;
  onSuggestMissing: () => void;
  onRefine: (action: RefineAction, note: string, only?: DraftTask) => void;
  onHelpers?: (task: DraftTask, gap: DraftGap) => Promise<{ ideas: DraftGapHelper[]; requestId?: number | null }>;
}>) {
  const { goal, savedTasks } = row;
  const title = row.title.trim() || tr('Untitled step');
  const tasks = row.draft?.tasks ?? [];
  const stepKey = row.stepKey ?? '';
  const gaps = row.draft ? acceptedGaps(row.draft) : [];
  const total = taskHours(row);
  const estimate = row.estimatedHours;
  const owners = ownersUsed(content);
  const target = row.existing ? { saved: row.existing } : { key: stepKey };
  const add = (fresh: DraftTask[]) => onChange((current) => addTasksToStep(current, goal.key, { key: row.stepKey, existing: row.existing }, fresh));
  const remove = (task: DraftTask, index: number) => {
    onChange((current) => removeTask(current, goal.key, stepKey, task.key));
    offerUndo(tr('Removed "{title}".', { title: task.title.trim() || tr('Untitled') }),
      () => onChange((current) => restoreTask(current, goal.key, stepKey, task, index)));
  };
  return (
    <Box component="section" aria-label={title} sx={{ display: 'grid', gap: 1.5 }}>
      <Box data-testid="step-strip" sx={{ display: 'grid', gap: 0.5 }}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{title}</Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {row.targetDate ? tr('Due {date}', { date: day(row.targetDate) }) : tr('No date yet')}
            {' · '}
            {estimate ? tr('Estimated {hours} h', { hours: estimate }) : tr('No estimate')}
          </Typography>
          {gaps.map((gap) => (
            <Chip key={gap.key} size="small" variant="outlined"
              label={gap.kind ? tr('Missing: {kind}', { kind: obstacleTypeLabels[gap.kind] }) : tr('Missing: choose a kind')} />
          ))}
        </Box>
        {total > 0 && (
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              {estimate ? tr('Tasks add up to {total} h · step estimated {estimate} h', { total, estimate }) : tr('Tasks add up to {total} h', { total })}
            </Typography>
            {/* A step already in the plan keeps its own estimate (D-76-5). */}
            {!row.existing && hoursDiffer(total, estimate) && (
              <MuiButton size="small" onClick={() => onChange((current) => updateStep(current, goal.key, stepKey, { estimatedHours: Math.min(999, total) }))}>
                {tr('Use {total} h for the step', { total })}
              </MuiButton>
            )}
          </Box>
        )}
        {savedTasks.length > 0 && (
          <Disclosure label={tr('Already in your plan ({count})', { count: savedTasks.length })}>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {savedTasks.map((task) => (
                <Typography component="li" variant="body2" key={task.id} sx={{ overflowWrap: 'anywhere' }}>
                  {[task.title, task.owner, task.dueDate ? day(task.dueDate) : null, workStatusLabels[task.status]].filter(Boolean).join(' · ')}
                </Typography>
              ))}
            </Box>
          </Disclosure>
        )}
      </Box>
      {tasks.length > 0 && (
        <Box component="ol" aria-label={tr('New tasks')} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {tasks.map((task, index) => {
            const path = { goalKey: goal.key, stepKey, taskKey: task.key };
            return (
              <TaskRow key={task.key} task={task} number={savedTasks.length + index + 1} stepDate={row.targetDate} owners={owners} choices={choices}
                token={token} busy={busy} loading={busyId === task.key} arrange={arrangeFor(content, path, onChange)}
                onChange={(patch) => onChange((current) => updateTask(current, goal.key, stepKey, task.key, patch))}
                onApprove={() => onChange((current) => approveItems(current, [task.key]))}
                onSplit={() => onChange((current) => splitTask(current, path))}
                onAnother={aiReady && isReplaceable(task) ? () => onRefine('ANOTHER', '', task) : undefined}
                onRemove={() => remove(task, index)}
                onSuggestHelpers={onHelpers && ((gap) => onHelpers(task, gap))} />
            );
          })}
        </Box>
      )}
      <QuickAdd key={row.id} id={addFieldId(row)} room={MAX_STEP_TASKS - tasks.length} onAdd={add} />
      {aiReady && (
        <Box><Button variant="secondary" disabled={busy || !row.title.trim()} onClick={onSuggest}>{tr('Suggest tasks')}</Button></Box>
      )}
      {aiReady && <RefineBar replaceable={tasks.filter(isReplaceable).length} busy={busy} onRefine={(action, note) => onRefine(action, note)} />}
      {row.count > 0 && (
        <CoverQuestion question={tr("When these tasks are done, is '{step}' done?", { step: title })} answer={row.draft?.coverAnswer}
          addLabel={tr('Add a task')} suggestLabel={tr('Suggest a task for this')} testId="tasks-coverage" aiReady={aiReady} busy={busy}
          onAnswer={(answer) => onChange((current) => onStep(current, goal.key, target,
            (draft, key) => updateStep(draft, goal.key, key, { coverAnswer: answer })))}
          onAdd={() => document.getElementById(addFieldId(row))?.focus()} onSuggest={onSuggestMissing} />
      )}
    </Box>
  );
}

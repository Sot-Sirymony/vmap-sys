import { DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { listObstacles } from '../../api/obstacleApi';
import { createProgressLog } from '../../api/progressLogApi';
import { ProgressCell } from './ProgressCell';
import { BlockerRollupLink } from '../coaching/BlockerRollupLink';
import { computeBlockerRollup, rollupFor } from '../../utils/blockerRollup';
import type { Obstacle } from '../../types/vision';
import { OutcomeOnlyHint } from '../coaching/OutcomeOnlyHint';
import { GapStepDialog } from '../coaching/GapStepDialog';
import { GAP_KINDS } from '../../utils/gapStep';
import { canBreakDown, isRepeatedlyBlocked, leavesBlocked } from '../../utils/taskBreakdown';
import { BreakDownDialog } from '../coaching/BreakDownDialog';
import { WhatChangedDialog } from '../coaching/WhatChangedDialog';
import { ChevronDown, ChevronRight, Lightbulb, Rocket } from 'lucide-react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import { useNavigate } from 'react-router';
import Select from '@mui/material/Select';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import {
  setDreamProgress,
  clearDreamCustomProgress,
  archiveDream, getDreamArchiveImpact, permanentlyDeleteDream, restoreDream, updateDream,
} from '../../api/dreamApi';
import {
  archiveGoal, createGoal, getGoalArchiveImpact, permanentlyDeleteGoal, reorderGoals, restoreGoal, setGoalProgress, clearGoalCustomProgress, updateGoal, updateGoalStatus,
} from '../../api/goalApi';
import {
  archiveStep, createStep, getStepArchiveImpact, permanentlyDeleteStep, reorderSteps, restoreStep, setStepProgress, clearStepCustomProgress, updateStep, updateStepStatus,
} from '../../api/stepApi';
import {
  archiveTask, createTask, permanentlyDeleteTask, reorderTasks, restoreTask, updateTask, updateTaskStatus,
} from '../../api/taskApi';
import { useAuth } from '../../context/AuthContext';
import { useStoredState } from '../../hooks/useStoredState';
import { useEnergyOvercommitNudge } from '../../hooks/useEnergyOvercommitNudge';
import { moonshotTint, moonshotViolet, moonshotVioletDeep, statusColor, visionAreaDotColor, type StatusToken } from '../../theme';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { tintColors } from '../common/TintedChip';
import type {
  Dream, DreamRequest, DreamStatus, DreamType, EnergyDemand, Goal, GoalRequest, ObstacleType, Priority,
  ScheduleMode, TaskItem, TaskItemRequest, VisionStep, VisionStepRequest, WorkStatus,
} from '../../types/vision';
import { useToast } from '../../context/ToastContext';
import { dreamRequest, goalRequest, stepRequest, taskRequest } from '../../utils/entityRequests';
import { nudgeAfterTaskComplete } from '../../utils/completionNudge';
import { suggestPartnerFor } from '../../utils/partnerSuggestion';
import {
  DECISION_CHECKLIST_QUESTIONS, EMPTY_DECISION_ANSWERS, energyDemandLabels, isDecisionChecklistComplete,
  obstacleTypeLabels, scheduleModeLabels, type DecisionChecklistKey,
} from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { topLevelSelection } from './selectionArchive';
import { Input } from '../common/Input';
import { CrudModalForm } from '../common/CrudModalForm';
import { PriorityBadge } from '../common/PriorityBadge';
import { RelativeDate } from '../common/RelativeDate';
import { RowActionsMenu } from '../common/RowActionsMenu';
import { StatusBadge } from '../common/StatusBadge';
import { Textarea } from '../common/Textarea';
import { tr } from '../../i18n/translate';
import { formatDate } from '../../i18n/formatDate';
import { progressToneLegend } from '../../utils/progressTone';
import { safeHttpUrl } from '../../utils/safeUrl';

type VisionMapTreeProps = {
  dream: Dream;
  visionAreaName: string;
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  token: string;
  onDataChange: () => Promise<void>;
  /** Fired after the dream itself is permanently deleted — nothing is left to show here. */
  onDreamPermanentlyDeleted?: () => void;
  /**
   * Narrows which goals/steps/tasks render. The dream itself is never
   * filtered out — it's already the one thing the page's Dream picker
   * selects. Empty string means "no filter" for either.
   */
  priorityFilter?: string;
  statusFilter?: string;
  /**
   * V16 (TL-FR-27): asks the tree to open one record's edit form, so the
   * timeline uses the same forms. A new `nonce` repeats the same request.
   */
  editRequest?: { kind: 'dream' | 'goal' | 'step' | 'task'; id: number; nonce: number } | null;
  /** V16 (TL-FR-31): unfold a dream, goal or step and focus its "add" field. */
  addRequest?: { kind: 'dream' | 'goal' | 'step'; id: number; nonce: number } | null;
};

const WORK_STATUSES: { value: WorkStatus; label: string }[] = [
  { value: 'NOT_STARTED', label: tr('Not Started') },
  { value: 'IN_PROGRESS', label: tr('In Progress') },
  { value: 'WAITING', label: tr('Waiting') },
  { value: 'BLOCKED', label: tr('Blocked') },
  { value: 'COMPLETED', label: tr('Completed') },
  { value: 'PAUSED', label: tr('Paused') },
];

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

const BLOCKER_CATEGORIES: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'DECISION', 'PARTNER', 'MOTIVATION'];

type RowInfo = {
  key: string;
  kind: 'dream' | 'goal' | 'step' | 'task';
  level: number;
  parentKey: string | null;
  collapsible: boolean;
};

/**
 * FR-24: the Vision Map as a working surface, not a viewer. One accessible
 * tree (role=tree / treeitem, roving tabindex) where every level supports
 * inline rename (Enter / double-click), quick status, quick-add of a child
 * (N), a full edit modal, and archive/restore/permanent-delete — remembered
 * expand/collapse per dream.
 *
 * Keyboard: ↑/↓ move · → expand or first child · ← collapse or parent ·
 * Enter rename · N add child · Esc cancels an edit.
 *
 * Archived rows (visible only once the page's "Show archived" toggle loads
 * them in) drop inline rename/status/quick-add in favor of the row actions
 * menu's Restore / Delete permanently — the same rule every list page
 * already applies to archived records.
 */
/** Visible to screen readers only. */
const SCREEN_READER_ONLY = {
  position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
} as const;

export function VisionMapTree({
  dream, visionAreaName, goals, steps, tasks, token, onDataChange, onDreamPermanentlyDeleted,
  priorityFilter = '', statusFilter = '', editRequest = null, addRequest = null,
}: VisionMapTreeProps) {
  // V29 (29.0.1) AR-FR-07: tick boxes on every row, to archive one or several items at once.
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmSelection, setConfirmSelection] = useState(false);
  useEffect(() => {
    setSelected([]);
  }, [dream.id]);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { settings: themeSettings, resolvedMode } = useThemeSettings();
  const { showToast } = useToast();
  const energyNudge = useEnergyOvercommitNudge();
  const filtering = Boolean(priorityFilter || statusFilter);
  // V17 BL-FR-15: what blocks the steps and tasks under each goal and the dream.
  // Re-read when tasks change, so marking a task Blocked updates the count.
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const loaded = await listObstacles(token);
        if (live && Array.isArray(loaded)) {
          setObstacles(loaded);
        }
      } catch {
        // The count is a convenience; the map works without it.
      }
    })();
    return () => {
      live = false;
    };
  }, [token, tasks]);
  const blockerRollup = useMemo(
    () => computeBlockerRollup({ obstacles, tasks, steps, goals }),
    [obstacles, tasks, steps, goals],
  );
  // The dream's own progress and quick-add sequencing always read the full,
  // unfiltered set — a view filter narrows what's shown, not what exists.
  // Sorted by sortOrder (drag-and-drop reorder), nulls last, id as a stable
  // tie-break for legacy rows that predate the field.
  const dreamGoals = goals
    .filter((goal) => goal.dreamId === dream.id)
    .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id);

  // A row matches directly against both filters (either may be empty, in
  // which case it's ignored). A goal/step is also included when it isn't a
  // direct match itself but leads to a descendant that is, so a filtered
  // view never orphans a matching row without its ancestry.
  function matchesFilter(priority: string, status: string): boolean {
    return (!priorityFilter || priority === priorityFilter) && (!statusFilter || status === statusFilter);
  }

  // Sorted by sortOrder (drag-and-drop reorder), nulls last, id as a stable
  // tie-break for legacy rows that predate the field.
  function tasksForStep(stepId: number): TaskItem[] {
    return tasks
      .filter((task) => task.stepId === stepId)
      .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id);
  }

  function taskMatches(task: TaskItem): boolean {
    return matchesFilter(task.priority, task.status);
  }

  function stepQualifies(step: VisionStep): boolean {
    return matchesFilter(step.priority, step.status) || tasksForStep(step.id).some(taskMatches);
  }

  // Tasks shown under a step: everything, when the step matched directly (a
  // match on the step is a match on its whole subtree); otherwise only the
  // tasks that themselves match — they're the reason the step is here at all.
  function visibleTasksForStep(step: VisionStep): TaskItem[] {
    const all = tasksForStep(step.id);
    if (!filtering || matchesFilter(step.priority, step.status)) {
      return all;
    }
    return all.filter(taskMatches);
  }

  // Sorted by sequenceNumber (drag-and-drop reorder reuses this existing
  // field rather than adding a second order column), id as a stable
  // tie-break.
  function stepsForGoal(goalId: number): VisionStep[] {
    return steps
      .filter((step) => step.goalId === goalId)
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber || a.id - b.id);
  }

  function goalQualifies(goal: Goal): boolean {
    return matchesFilter(goal.priority, goal.status) || stepsForGoal(goal.id).some(stepQualifies);
  }

  function visibleStepsForGoal(goal: Goal): VisionStep[] {
    const all = stepsForGoal(goal.id);
    if (!filtering || matchesFilter(goal.priority, goal.status)) {
      return all;
    }
    return all.filter(stepQualifies);
  }

  const visibleGoals = filtering ? dreamGoals.filter(goalQualifies) : dreamGoals;

  const [collapsedKeys, setCollapsedKeys] = useStoredState<string[]>(`vms-map-collapsed-${dream.id}`, []);
  const collapsed = new Set(collapsedKeys);
  const [focusedKey, setFocusedKey] = useState<string>('dream');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [error, setError] = useState('');
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const addRefs = useRef(new Map<string, HTMLInputElement>());

  // Drag-and-drop reorder (goals within a dream, steps within a goal, tasks
  // within a step) — native HTML5 DnD, no extra dependency. draggedKey is
  // the row currently being dragged; dragOverKey is whichever row it's
  // hovering, for the drop-target outline.
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // --- Full edit modals: one shared field set per entity kind, repopulated
  // whenever a row's "Edit" action opens it (only one modal is open at a
  // time). Mirrors the field sets on the Dreams/Goals/Steps/Tasks pages,
  // minus the parent selector — a node's place in this tree already fixes
  // its parent, so reparenting stays a list-page action.
  const [editingDream, setEditingDream] = useState(false);
  const [dreamTitle, setDreamTitle] = useState('');
  const [dreamDescription, setDreamDescription] = useState('');
  const [dreamWhyImportant, setDreamWhyImportant] = useState('');
  const [dreamSuccessDefinition, setDreamSuccessDefinition] = useState('');
  const [dreamTypeField, setDreamTypeField] = useState<DreamType>('LONG_TERM');
  const [dreamPriority, setDreamPriority] = useState<Priority>('HIGH');
  const [dreamLetterRank, setDreamLetterRank] = useState('');
  const [dreamTargetDate, setDreamTargetDate] = useState('');
  const [dreamStatusField, setDreamStatusField] = useState<DreamStatus>('ACTIVE');
  const [dreamMoonshot, setDreamMoonshot] = useState(false);
  const [dreamMoonshotVision, setDreamMoonshotVision] = useState('');
  const [dreamImageUrl, setDreamImageUrl] = useState('');
  const [dreamScheduleMode, setDreamScheduleMode] = useState<ScheduleMode>('BOTTOM_UP');
  const [dreamDecisionAnswers, setDreamDecisionAnswers] = useState<Record<DecisionChecklistKey, boolean | null>>(EMPTY_DECISION_ANSWERS);
  // FR-55.4: null until the BR-44 gate has cleared for this dream — that's
  // when the checklist below is shown; once cleared, it never re-fires.
  const [dreamDecisionGateClearedAt, setDreamDecisionGateClearedAt] = useState<string | null>(null);
  const [dreamSaving, setDreamSaving] = useState(false);

  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDescription, setGoalDescription] = useState('');
  const [goalSuccessCriteria, setGoalSuccessCriteria] = useState('');
  const [goalPriority, setGoalPriority] = useState<Priority>('HIGH');
  const [goalLetterRank, setGoalLetterRank] = useState('');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [goalStatus, setGoalStatus] = useState<WorkStatus>('NOT_STARTED');
  const [goalMoonshot, setGoalMoonshot] = useState(false);
  const [goalMoonshotVision, setGoalMoonshotVision] = useState('');
  const [goalScheduleMode, setGoalScheduleMode] = useState<ScheduleMode>('BOTTOM_UP');
  const [goalSaving, setGoalSaving] = useState(false);

  const [editingStepId, setEditingStepId] = useState<number | null>(null);
  const [stepTitle, setStepTitle] = useState('');
  const [stepDescription, setStepDescription] = useState('');
  const [stepResources, setStepResources] = useState('');
  // V17 BL-FR-18, BL-FR-19: the kind of gap, and the step whose gap becomes a "find help" step.
  const [stepGapKind, setStepGapKind] = useState<ObstacleType | ''>('');
  const [gapSourceStep, setGapSourceStep] = useState<VisionStep | null>(null);
  const [stepOwner, setStepOwner] = useState('');
  const [stepSequenceNumber, setStepSequenceNumber] = useState(1);
  const [stepComplex, setStepComplex] = useState(false);
  const [stepPriority, setStepPriority] = useState<Priority>('HIGH');
  const [stepTargetDate, setStepTargetDate] = useState('');
  const [stepStatus, setStepStatus] = useState<WorkStatus>('NOT_STARTED');
  const [stepSaving, setStepSaving] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskOwner, setTaskOwner] = useState('');
  const [taskPriority, setTaskPriority] = useState<Priority>('HIGH');
  const [taskLetterRank, setTaskLetterRank] = useState('');
  const [taskStartDate, setTaskStartDate] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskStatus, setTaskStatus] = useState<WorkStatus>('NOT_STARTED');
  const [taskProgressPercent, setTaskProgressPercent] = useState(0);
  const [taskEstimatedHours, setTaskEstimatedHours] = useState('');
  const [taskActualHours, setTaskActualHours] = useState('');
  const [taskBlockerReason, setTaskBlockerReason] = useState('');
  const [taskBlockerCategory, setTaskBlockerCategory] = useState<ObstacleType | ''>('');
  const [taskNextAction, setTaskNextAction] = useState('');
  const [taskEnergyDemand, setTaskEnergyDemand] = useState<EnergyDemand>('NEUTRAL');
  const [taskSaving, setTaskSaving] = useState(false);
  // V17 BL-FR-24 to BL-FR-27: breaking a stuck task down, and "What changed?" when it leaves Blocked.
  const [taskChangeNote, setTaskChangeNote] = useState('');
  const [breakTask, setBreakTask] = useState<TaskItem | null>(null);
  const [pendingTaskMove, setPendingTaskMove] = useState<{ task: TaskItem; status: string } | null>(null);

  // Flat list of visible rows in reading order — the keyboard walks this.
  const visibleRows: RowInfo[] = [{ key: 'dream', kind: 'dream', level: 0, parentKey: null, collapsible: true }];
  if (!collapsed.has('dream')) {
    for (const goal of visibleGoals) {
      const goalKey = `g${goal.id}`;
      visibleRows.push({ key: goalKey, kind: 'goal', level: 1, parentKey: 'dream', collapsible: true });
      if (!collapsed.has(goalKey)) {
        for (const step of visibleStepsForGoal(goal)) {
          const stepKey = `s${step.id}`;
          visibleRows.push({ key: stepKey, kind: 'step', level: 2, parentKey: goalKey, collapsible: true });
          if (!collapsed.has(stepKey)) {
            for (const task of visibleTasksForStep(step)) {
              visibleRows.push({ key: `t${task.id}`, kind: 'task', level: 3, parentKey: stepKey, collapsible: false });
            }
          }
        }
      }
    }
  }

  function toggleCollapsed(key: string) {
    setCollapsedKeys(collapsed.has(key) ? collapsedKeys.filter((item) => item !== key) : [...collapsedKeys, key]);
  }

  function expand(key: string) {
    if (collapsed.has(key)) {
      setCollapsedKeys(collapsedKeys.filter((item) => item !== key));
    }
  }

  function focusRow(key: string) {
    setFocusedKey(key);
    rowRefs.current.get(key)?.focus();
  }

  function entityTitle(row: RowInfo): string {
    if (row.kind === 'dream') {
      return dream.title;
    }
    const id = Number(row.key.slice(1));
    if (row.kind === 'goal') {
      return goals.find((item) => item.id === id)?.title ?? '';
    }
    if (row.kind === 'step') {
      return steps.find((item) => item.id === id)?.title ?? '';
    }
    return tasks.find((item) => item.id === id)?.title ?? '';
  }

  function isRowArchived(row: RowInfo): boolean {
    if (row.kind === 'dream') {
      return dream.archived;
    }
    const id = Number(row.key.slice(1));
    if (row.kind === 'goal') {
      return goals.find((item) => item.id === id)?.archived ?? false;
    }
    if (row.kind === 'step') {
      return steps.find((item) => item.id === id)?.archived ?? false;
    }
    return tasks.find((item) => item.id === id)?.archived ?? false;
  }

  function startEdit(row: RowInfo) {
    setEditingKey(row.key);
    setEditValue(entityTitle(row));
  }

  async function saveEdit(row: RowInfo) {
    const title = editValue.trim();
    setEditingKey(null);
    if (!title || title === entityTitle(row)) {
      setTimeout(() => focusRow(row.key), 30);
      return;
    }
    setError('');
    const id = Number(row.key.slice(1));
    try {
      if (row.kind === 'dream') {
        await updateDream(token, dream.id, { ...dreamRequest(dream), title });
      } else if (row.kind === 'goal') {
        const goal = goals.find((item) => item.id === id);
        if (goal) {
          await updateGoal(token, goal.id, { ...goalRequest(goal), title });
        }
      } else if (row.kind === 'step') {
        const step = steps.find((item) => item.id === id);
        if (step) {
          await updateStep(token, step.id, { ...stepRequest(step), title });
        }
      } else {
        const task = tasks.find((item) => item.id === id);
        if (task) {
          await updateTask(token, task.id, { ...taskRequest(task), title });
        }
      }
      await onDataChange();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to rename.'));
    }
    setTimeout(() => focusRow(row.key), 50);
  }

  async function changeStatus(row: RowInfo, status: string) {
    // FR-55.1: a High/Critical moonshot dream's first move to Active needs
    // either the checklist or two linked counselors, which the quick status
    // dropdown can't collect — open the edit modal (pre-set to Active)
    // instead of completing the change directly.
    if (row.kind === 'dream' && status === 'ACTIVE' && !dream.decisionGateClearedAt
      && dream.moonshot && (dream.priority === 'HIGH' || dream.priority === 'CRITICAL')) {
      openDreamEdit();
      setDreamStatusField('ACTIVE');
      return;
    }
    setError('');
    const id = Number(row.key.slice(1));
    const movingTask = row.kind === 'task' ? tasks.find((item) => item.id === id) : undefined;
    if (movingTask && leavesBlocked(movingTask.status, status)) {
      setPendingTaskMove({ task: movingTask, status });
      return;
    }
    await applyStatus(row.kind, id, status);
  }

  // V17 BL-FR-27: changeNote is sent only for a task leaving Blocked.
  async function applyStatus(kind: RowInfo['kind'], id: number, status: string, changeNote?: string) {
    const row = { kind };
    try {
      if (row.kind === 'dream') {
        await updateDream(token, dream.id, { ...dreamRequest(dream), status: status as DreamStatus });
      } else if (row.kind === 'goal') {
        await updateGoalStatus(token, id, status);
      } else if (row.kind === 'step') {
        await updateStepStatus(token, id, status);
      } else {
        await (changeNote ? updateTaskStatus(token, id, status, changeNote) : updateTaskStatus(token, id, status));
      }
      await onDataChange();
      if (row.kind === 'task' && status === 'COMPLETED') {
        nudgeAfterTaskComplete({ token, completedTaskId: id, tasks, steps, goals, showToast, onApplied: () => void onDataChange() });
      }
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : tr('Unable to update status.'));
    }
  }

  // Drag-and-drop reorder: siblingIds is the full current order for that
  // parent; dragging draggedId onto targetId moves it to targetId's slot and
  // shifts the rest, then the whole reshuffled order is sent to the server.
  async function reorderSiblings(kind: 'goal' | 'step' | 'task', parentId: number, siblingIds: number[], draggedId: number, targetId: number) {
    if (draggedId === targetId) {
      return;
    }
    const fromIndex = siblingIds.indexOf(draggedId);
    const toIndex = siblingIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) {
      return;
    }
    const nextOrder = [...siblingIds];
    nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, draggedId);
    setError('');
    try {
      if (kind === 'goal') {
        await reorderGoals(token, parentId, nextOrder);
      } else if (kind === 'step') {
        await reorderSteps(token, parentId, nextOrder);
      } else {
        await reorderTasks(token, parentId, nextOrder);
      }
      await onDataChange();
    } catch (reorderError) {
      setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder.'));
    }
  }

  // --- Dream edit / archive / restore / delete ---

  function openDreamEdit() {
    setDreamTitle(dream.title);
    setDreamDescription(dream.description ?? '');
    setDreamWhyImportant(dream.whyImportant ?? '');
    setDreamSuccessDefinition(dream.successDefinition ?? '');
    setDreamTypeField(dream.dreamType);
    setDreamPriority(dream.priority);
    setDreamLetterRank(dream.letterRank ?? '');
    setDreamTargetDate(dream.targetDate ?? '');
    setDreamStatusField(dream.status);
    setDreamMoonshot(dream.moonshot);
    setDreamMoonshotVision(dream.moonshotVision ?? '');
    setDreamImageUrl(dream.imageUrl ?? '');
    setDreamScheduleMode(dream.scheduleMode);
    setDreamDecisionAnswers({
      decisionSkippedResearch: dream.decisionSkippedResearch ?? null,
      decisionAssumedNoChange: dream.decisionAssumedNoChange ?? null,
      decisionTrustedUnverifiedClaim: dream.decisionTrustedUnverifiedClaim ?? null,
      decisionJudgedByAppearance: dream.decisionJudgedByAppearance ?? null,
      decisionUnderTimePressure: dream.decisionUnderTimePressure ?? null,
      decisionNoOutsideInput: dream.decisionNoOutsideInput ?? null,
      decisionChasedEasyReward: dream.decisionChasedEasyReward ?? null,
      decisionDismissedDisagreeingAdvice: dream.decisionDismissedDisagreeingAdvice ?? null,
    });
    setDreamDecisionGateClearedAt(dream.decisionGateClearedAt ?? null);
    setEditingDream(true);
  }

  function cancelDreamEdit() {
    setEditingDream(false);
  }

  // FR-55.1: same gate as DreamsPage's flat form — Gate B (two linked
  // counselors) isn't checked here since it isn't cheaply available on this
  // component's props; the backend enforces the real either/or rule.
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
      await onDataChange();
      setEditingDream(false);
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save dream.'));
      return false;
    } finally {
      setDreamSaving(false);
    }
  }

  async function dreamArchiveImpactMessage() {
    try {
      const impact = await getDreamArchiveImpact(token, dream.id);
      return tr('Archiving "{title}" also archives {goals} goal(s), {steps} step(s), and {tasks} task(s). Everything can be restored later with "Show archived".', { title: dream.title, goals: impact.goals, steps: impact.steps, tasks: impact.tasks });
    } catch {
      return 'Archive this dream?';
    }
  }

  async function archiveDreamNode() {
    setError('');
    try {
      await archiveDream(token, dream.id);
      await onDataChange();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : tr('Unable to archive dream.'));
    }
  }

  async function restoreDreamNode() {
    setError('');
    try {
      await restoreDream(token, dream.id);
      await onDataChange();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : tr('Unable to restore dream.'));
    }
  }

  async function deleteDreamNode() {
    setError('');
    try {
      await permanentlyDeleteDream(token, dream.id);
      onDreamPermanentlyDeleted?.();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : tr('Unable to permanently delete dream.'));
    }
  }

  // --- Goal edit / archive / restore / delete ---

  function openGoalEdit(goal: Goal) {
    setEditingGoalId(goal.id);
    setGoalTitle(goal.title);
    setGoalDescription(goal.description ?? '');
    setGoalSuccessCriteria(goal.successCriteria ?? '');
    setGoalPriority(goal.priority);
    setGoalLetterRank(goal.letterRank ?? '');
    setGoalTargetDate(goal.targetDate ?? '');
    setGoalStatus(goal.status);
    setGoalMoonshot(goal.moonshot);
    setGoalMoonshotVision(goal.moonshotVision ?? '');
    setGoalScheduleMode(goal.scheduleMode);
  }

  function cancelGoalEdit() {
    setEditingGoalId(null);
  }

  async function submitGoalEdit(event: FormEvent) {
    event.preventDefault();
    if (editingGoalId === null) {
      return false;
    }
    setGoalSaving(true);
    setError('');
    try {
      const request: GoalRequest = {
        dreamId: dream.id,
        title: goalTitle,
        description: goalDescription,
        successCriteria: goalSuccessCriteria,
        priority: goalPriority,
        letterRank: goalLetterRank || undefined,
        targetDate: goalTargetDate || undefined,
        status: goalStatus,
        moonshot: goalMoonshot,
        moonshotVision: goalMoonshot ? goalMoonshotVision : undefined,
        scheduleMode: goalScheduleMode,
      };
      await updateGoal(token, editingGoalId, request);
      await onDataChange();
      setEditingGoalId(null);
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save goal.'));
      return false;
    } finally {
      setGoalSaving(false);
    }
  }

  async function goalArchiveImpactMessage(goal: Goal) {
    try {
      const impact = await getGoalArchiveImpact(token, goal.id);
      return tr('Archiving "{title}" also archives {steps} step(s) and {tasks} task(s). Everything can be restored later with "Show archived".', { title: goal.title, steps: impact.steps, tasks: impact.tasks });
    } catch {
      return 'Archive this goal?';
    }
  }

  async function archiveGoalNode(goal: Goal) {
    setError('');
    try {
      await archiveGoal(token, goal.id);
      await onDataChange();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : tr('Unable to archive goal.'));
    }
  }

  async function restoreGoalNode(goal: Goal) {
    setError('');
    try {
      await restoreGoal(token, goal.id);
      await onDataChange();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : tr('Unable to restore goal.'));
    }
  }

  async function deleteGoalNode(goal: Goal) {
    setError('');
    try {
      await permanentlyDeleteGoal(token, goal.id);
      await onDataChange();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : tr('Unable to permanently delete goal.'));
    }
  }

  // --- Step edit / archive / restore / delete ---

  function openStepEdit(step: VisionStep) {
    setEditingStepId(step.id);
    setStepTitle(step.title);
    setStepDescription(step.description ?? '');
    setStepResources(step.resources ?? '');
    setStepGapKind(step.gapKind ?? '');
    setStepOwner(step.owner);
    setStepSequenceNumber(step.sequenceNumber);
    setStepComplex(step.complex);
    setStepPriority(step.priority);
    setStepTargetDate(step.targetDate ?? '');
    setStepStatus(step.status);
  }

  function cancelStepEdit() {
    setEditingStepId(null);
  }

  async function submitStepEdit(event: FormEvent) {
    event.preventDefault();
    if (editingStepId === null) {
      return false;
    }
    setStepSaving(true);
    setError('');
    try {
      const step = steps.find((item) => item.id === editingStepId);
      const request: VisionStepRequest = {
        goalId: step?.goalId ?? 0,
        title: stepTitle,
        description: stepDescription,
        owner: stepOwner.trim(),
        sequenceNumber: stepSequenceNumber,
        complex: stepComplex,
        priority: stepPriority,
        targetDate: stepTargetDate,
        status: stepStatus,
        resources: stepResources,
        gapKind: stepGapKind,
      };
      await updateStep(token, editingStepId, request);
      await onDataChange();
      setEditingStepId(null);
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save step.'));
      return false;
    } finally {
      setStepSaving(false);
    }
  }

  async function stepArchiveImpactMessage(step: VisionStep) {
    try {
      const impact = await getStepArchiveImpact(token, step.id);
      return tr('Archiving "{title}" also archives {tasks} task(s). Everything can be restored later with "Show archived".', { title: step.title, tasks: impact.tasks });
    } catch {
      return 'Archive this step?';
    }
  }

  async function archiveStepNode(step: VisionStep) {
    setError('');
    try {
      await archiveStep(token, step.id);
      await onDataChange();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : tr('Unable to archive step.'));
    }
  }

  async function restoreStepNode(step: VisionStep) {
    setError('');
    try {
      await restoreStep(token, step.id);
      await onDataChange();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : tr('Unable to restore step.'));
    }
  }

  async function deleteStepNode(step: VisionStep) {
    setError('');
    try {
      await permanentlyDeleteStep(token, step.id);
      await onDataChange();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : tr('Unable to permanently delete step.'));
    }
  }

  // --- Task edit / archive / restore / delete ---

  function openTaskEdit(task: TaskItem) {
    setEditingTaskId(task.id);
    setTaskTitle(task.title);
    setTaskDescription(task.description ?? '');
    setTaskOwner(task.owner);
    setTaskPriority(task.priority);
    setTaskLetterRank(task.letterRank ?? '');
    setTaskStartDate(task.startDate ?? '');
    setTaskDueDate(task.dueDate);
    setTaskStatus(task.status);
    setTaskProgressPercent(task.progressPercent);
    setTaskEstimatedHours(task.estimatedHours != null ? String(task.estimatedHours) : '');
    setTaskActualHours(task.actualHours != null ? String(task.actualHours) : '');
    setTaskBlockerReason(task.blockerReason ?? '');
    setTaskBlockerCategory('');
    setTaskNextAction(task.nextAction ?? '');
    setTaskEnergyDemand(task.energyDemand ?? 'NEUTRAL');
    setTaskChangeNote('');
  }

  function cancelTaskEdit() {
    setEditingTaskId(null);
  }

  // V16 (TL-FR-31): the timeline's "+" lands here, on the row's own add field.
  useEffect(() => {
    if (!addRequest) {
      return;
    }
    // Row keys: 'dream' for the dream itself, then g12 / s34 for goals and steps.
    const key = addRequest.kind === 'dream' ? 'dream' : `${addRequest.kind[0]}${addRequest.id}`;
    expand(key);
    setTimeout(() => addRefs.current.get(key)?.focus(), 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addRequest?.nonce]);

  // V16 (TL-FR-27): a bar on the timeline opens the same form as the tree.
  useEffect(() => {
    if (!editRequest) {
      return;
    }
    if (editRequest.kind === 'dream') {
      openDreamEdit();
    } else if (editRequest.kind === 'goal') {
      const goal = goals.find((item) => item.id === editRequest.id);
      if (goal) openGoalEdit(goal);
    } else if (editRequest.kind === 'step') {
      const step = steps.find((item) => item.id === editRequest.id);
      if (step) openStepEdit(step);
    } else {
      const task = tasks.find((item) => item.id === editRequest.id);
      if (task) openTaskEdit(task);
    }
    // Only a new request opens a form; later data changes must not reopen it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRequest?.nonce]);

  async function submitTaskEdit(event: FormEvent) {
    event.preventDefault();
    if (editingTaskId === null) {
      return false;
    }
    setTaskSaving(true);
    setError('');
    try {
      const task = tasks.find((item) => item.id === editingTaskId);
      const request: TaskItemRequest = {
        stepId: task?.stepId ?? 0,
        title: taskTitle,
        description: taskDescription,
        owner: taskOwner,
        priority: taskPriority,
        letterRank: taskLetterRank || undefined,
        startDate: taskStartDate || undefined,
        dueDate: taskDueDate,
        status: taskStatus,
        progressPercent: taskProgressPercent,
        estimatedHours: taskEstimatedHours ? Number(taskEstimatedHours) : undefined,
        actualHours: taskActualHours ? Number(taskActualHours) : undefined,
        blockerReason: taskBlockerReason || undefined,
        nextAction: taskNextAction,
        energyDemand: taskEnergyDemand,
        changeNote: task && leavesBlocked(task.status, taskStatus) && taskChangeNote.trim() ? taskChangeNote.trim() : undefined,
      };
      await updateTask(token, editingTaskId, request);
      await onDataChange();
      if (taskStatus === 'COMPLETED') {
        nudgeAfterTaskComplete({
          token, completedTaskId: editingTaskId, tasks, steps, goals, showToast, onApplied: () => void onDataChange(),
        });
      }
      // FR-34.4: coaching prompt when this DRAIN task tips its week over the
      // threshold; never blocks the save.
      energyNudge.maybeNudge(taskDueDate, taskEnergyDemand, editingTaskId, tasks);
      setEditingTaskId(null);
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save task.'));
      return false;
    } finally {
      setTaskSaving(false);
    }
  }

  async function archiveTaskNode(task: TaskItem) {
    setError('');
    try {
      await archiveTask(token, task.id);
      await onDataChange();
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : tr('Unable to archive task.'));
    }
  }

  async function restoreTaskNode(task: TaskItem) {
    setError('');
    try {
      await restoreTask(token, task.id);
      await onDataChange();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : tr('Unable to restore task.'));
    }
  }

  async function deleteTaskNode(task: TaskItem) {
    setError('');
    try {
      await permanentlyDeleteTask(token, task.id);
      await onDataChange();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : tr('Unable to permanently delete task.'));
    }
  }

  // N on a node jumps to its child quick-add (expanding first if needed).
  function focusAdd(row: RowInfo) {
    const addKey = row.kind === 'task' ? row.parentKey : row.key;
    if (!addKey) {
      return;
    }
    expand(addKey);
    setTimeout(() => addRefs.current.get(addKey)?.focus(), 60);
  }

  function handleTreeKeyDown(event: React.KeyboardEvent) {
    const target = event.target as HTMLElement;
    // Navigation only from the rows themselves — typing in an edit input or
    // quick-add field must behave like a normal input.
    if (!target.dataset.rowKey) {
      return;
    }
    const index = visibleRows.findIndex((row) => row.key === target.dataset.rowKey);
    if (index === -1) {
      return;
    }
    const row = visibleRows[index];
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (index + 1 < visibleRows.length) {
        focusRow(visibleRows[index + 1].key);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (index > 0) {
        focusRow(visibleRows[index - 1].key);
      }
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (row.collapsible && collapsed.has(row.key)) {
        expand(row.key);
      } else if (index + 1 < visibleRows.length && visibleRows[index + 1].parentKey === row.key) {
        focusRow(visibleRows[index + 1].key);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (row.collapsible && !collapsed.has(row.key)) {
        toggleCollapsed(row.key);
      } else if (row.parentKey) {
        focusRow(row.parentKey);
      }
    } else if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault();
      if (!isRowArchived(row)) {
        startEdit(row);
      }
    } else if (event.key === 'n' || event.key === 'N') {
      event.preventDefault();
      if (!isRowArchived(row)) {
        focusAdd(row);
      }
    }
  }

  // drag, when given, makes this row draggable among its siblings — see
  // reorderSiblings. Omitted for the dream row (no siblings here), a
  // filtered view (siblingIds wouldn't be the full set), or an archived row.
  function rowShellProps(row: RowInfo, drag?: { kind: 'goal' | 'step' | 'task'; parentId: number; id: number; siblingIds: number[] }) {
    const base = {
      role: 'treeitem',
      'aria-level': row.level + 1,
      'aria-selected': focusedKey === row.key,
      ...(row.collapsible ? { 'aria-expanded': !collapsed.has(row.key) } : {}),
      tabIndex: focusedKey === row.key ? 0 : -1,
      'data-row-key': row.key,
      ref: (element: HTMLDivElement | null) => {
        if (element) {
          rowRefs.current.set(row.key, element);
        } else {
          rowRefs.current.delete(row.key);
        }
      },
      onFocus: () => setFocusedKey(row.key),
    };
    if (!drag) {
      return base;
    }
    return {
      ...base,
      draggable: true,
      onDragStart: (event: DragEvent<HTMLDivElement>) => {
        event.dataTransfer.effectAllowed = 'move';
        setDraggedKey(row.key);
      },
      onDragOver: (event: DragEvent<HTMLDivElement>) => {
        if (!draggedKey || draggedKey === row.key) {
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDragOverKey(row.key);
      },
      onDragLeave: () => {
        setDragOverKey((current) => (current === row.key ? null : current));
      },
      onDrop: (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const sourceKey = draggedKey;
        setDraggedKey(null);
        setDragOverKey(null);
        if (!sourceKey || sourceKey === row.key) {
          return;
        }
        void reorderSiblings(drag.kind, drag.parentId, drag.siblingIds, Number(sourceKey.slice(1)), drag.id);
      },
      onDragEnd: () => {
        setDraggedKey(null);
        setDragOverKey(null);
      },
    };
  }

  function dragRowClass(key: string): string {
    return `${draggedKey === key ? ' map-row--dragging' : ''}${dragOverKey === key ? ' map-row--drag-over' : ''}`;
  }

  function chevron(row: RowInfo) {
    if (!row.collapsible) {
      return <span className="map-chevron map-chevron--spacer" />;
    }
    const isCollapsed = collapsed.has(row.key);
    return (
      <button
        type="button"
        className="map-chevron"
        tabIndex={-1}
        aria-hidden="true"
        onClick={(event) => {
          event.stopPropagation();
          toggleCollapsed(row.key);
        }}
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
      </button>
    );
  }

  function titleOrEdit(row: RowInfo, title: string) {
    if (editingKey !== row.key) {
      return <span className="map-title" onDoubleClick={() => startEdit(row)}>{title}</span>;
    }
    return (
      <input
        className="map-title-edit"
        value={editValue}
        // Focus moves here because the participant asked to rename this row.
        ref={(element) => element?.focus()}
        aria-label={tr('Rename')}
        onChange={(event) => setEditValue(event.target.value)}
        onBlur={() => void saveEdit(row)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            void saveEdit(row);
          }
          if (event.key === 'Escape') {
            setEditingKey(null);
            setTimeout(() => focusRow(row.key), 30);
          }
        }}
      />
    );
  }

  // Archived rows are frozen — same as every list page, only Restore / Delete
  // permanently apply, so the plain title replaces the rename affordance.
  /** V29 AR-FR-09: why an archived row was archived, when "Show archived" is on. */
  function archivedReasonLine(archived: boolean, reason?: string | null) {
    return archived && reason ? <p className="map-meta map-archive-reason">{tr('Archived: {reason}', { reason })}</p> : null;
  }

  /** V29 AR-FR-07: a tick box on the dream, goal, step and task rows; archived rows cannot be picked. */
  function selectBox(key: string, title: string, archived: boolean) {
    if (archived) return null;
    return (
      <Checkbox
        size="small"
        checked={selected.includes(key)}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        onChange={(event) => setSelected((current) => (event.target.checked
          ? [...current, key] : current.filter((item) => item !== key)))}
        slotProps={{ input: { 'aria-label': tr('Select {title}', { title }) } }}
        sx={{ p: 0.5 }}
      />
    );
  }

  async function archiveSelection() {
    setConfirmSelection(false);
    setError('');
    const items = topLevelSelection(selected, steps, tasks);
    let done = 0;
    try {
      for (const item of items) {
        if (item.kind === 'dream') await archiveDream(token, item.id);
        else if (item.kind === 'goal') await archiveGoal(token, item.id);
        else if (item.kind === 'step') await archiveStep(token, item.id);
        else await archiveTask(token, item.id);
        done += 1;
      }
    } catch {
      setError(tr('Archived {done} of {total}. The rest could not be archived.', { done, total: items.length }));
    }
    setSelected([]);
    await onDataChange();
  }

  function titleCell(row: RowInfo, title: string, archived: boolean) {
    if (archived) {
      return <span className="map-title map-title--archived">{title}</span>;
    }
    return titleOrEdit(row, title);
  }

  // The status hue in effect, the same one the status badges use (dark mode
  // and high contrast included), so a Blocked dropdown looks like a Blocked badge.
  function statusHue(status: string) {
    return statusColor(status as StatusToken, resolvedMode, themeSettings.highContrast);
  }

  function statusSelect(row: RowInfo, value: string) {
    const options = row.kind === 'dream' ? DREAM_STATUSES : WORK_STATUSES;
    const tint = tintColors(statusHue(value));
    return (
      <FormControl size="small" className="map-status">
        <Select
          value={value}
          onChange={(event) => void changeStatus(row, event.target.value)}
          SelectDisplayProps={{ 'aria-label': tr('Status of {title}', { title: entityTitle(row) }) }}
          sx={{
            bgcolor: tint.background,
            color: tint.text,
            fontWeight: 600,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: tint.border },
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: tint.text },
            '& .MuiSelect-icon': { color: tint.text },
          }}
        >
          {options.map((option) => (
            <MenuItem value={option.value} key={option.value}>
              <span className="status-dot" style={{ backgroundColor: statusHue(option.value) }} aria-hidden="true" />
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  }

  function statusCell(row: RowInfo, value: string, archived: boolean) {
    if (archived) {
      return <StatusBadge status={value} />;
    }
    return statusSelect(row, value);
  }

  /** V38.6: "3 steps", or null when there is nothing under the row (its progress is then typed). */
  function childCount(count: number, one: string, many: string): string | null {
    if (count === 0) {
      return null;
    }
    return count === 1 ? one : tr(many, { count });
  }

  /** V38.6: saves a typed progress, then reloads; a refusal shows above the tree and the box goes back. */
  async function saveProgress(kind: RowInfo['kind'], id: number, percent: number) {
    setError('');
    try {
      if (kind === 'dream') {
        await setDreamProgress(token, id, percent);
      } else if (kind === 'goal') {
        await setGoalProgress(token, id, percent);
      } else if (kind === 'step') {
        await setStepProgress(token, id, percent);
      } else {
        const task = tasks.find((item) => item.id === id);
        await createProgressLog(token, {
          relatedTaskId: id, progressPercentBefore: Number(task?.progressPercent ?? 0), progressPercentAfter: percent,
        });
      }
      await onDataChange();
    } catch (progressError) {
      setError(progressError instanceof Error ? progressError.message : tr('Unable to save the progress.'));
      throw progressError;
    }
  }

  /** V38.13: removes a custom progress, then reloads; a refusal shows above the tree. */
  async function useAutoProgress(kind: RowInfo['kind'], id: number) {
    setError('');
    try {
      if (kind === 'dream') {
        await clearDreamCustomProgress(token, id);
      } else if (kind === 'goal') {
        await clearGoalCustomProgress(token, id);
      } else if (kind === 'step') {
        await clearStepCustomProgress(token, id);
      }
      await onDataChange();
    } catch (progressError) {
      setError(progressError instanceof Error ? progressError.message : tr('Unable to save the progress.'));
      throw progressError;
    }
  }

  function rail(kind: RowInfo['kind'], id: number, title: string, progress: number, workedOutFrom: string | null,
    archived: boolean, custom = false) {
    return (
      <ProgressCell value={progress} title={title} workedOutFrom={workedOutFrom} readOnly={archived}
        custom={custom && workedOutFrom !== null}
        onSave={(percent) => saveProgress(kind, id, percent)}
        onUseAuto={() => useAutoProgress(kind, id)} />
    );
  }

  const registerAdd = (key: string) => (element: HTMLInputElement | null) => {
    if (element) {
      addRefs.current.set(key, element);
    } else {
      addRefs.current.delete(key);
    }
  };

  // V38.6: the average of its active goals; with none, the progress typed for the dream.
  // V38.13: a custom progress replaces the average.
  const activeDreamGoals = dreamGoals.filter((goal) => !goal.archived);
  const dreamProgress = activeDreamGoals.length === 0 || dream.progressCustom
    ? Number(dream.progressPercent ?? 0)
    : activeDreamGoals.reduce((sum, goal) => sum + Number(goal.progressPercent), 0) / activeDreamGoals.length;
  const dreamRow = visibleRows[0];

  return (
    <div>
      {error && <p className="map-error" role="alert">{error}</p>}
      <p className="map-hint">
        {/* Keyboard keys mean nothing on a phone; CSS shows the touch hint
            instead when the main pointer is a finger. */}
        <span className="map-hint--keys">{tr('↑↓ move · → ← expand / collapse · Enter rename · N add child · drag a row to reorder it among its siblings')}</span>
        <span className="map-hint--touch">{tr('Tap the arrow to open or close a branch · tap ⋮ to edit, archive or delete')}</span>
      </p>
      <ProgressLegend />
      {energyNudge.dialog}

      {editingDream && (
        <CrudModalForm
          editing
          createLabel={tr('Save')}
          editTitle="Edit Dream"
          saving={dreamSaving}
          onSubmit={submitDreamEdit}
          onCancelEdit={cancelDreamEdit}
        >
          <label>
            {tr('Title')}
            <Input value={dreamTitle} onChange={(event) => setDreamTitle(event.target.value)} required autoFocus />
          </label>
          <label>
            {tr('Type')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Type' }} value={dreamTypeField} onChange={(event) => setDreamTypeField(event.target.value as DreamType)}>
                <MenuItem value="SHORT_TERM">{tr('Short Term')}</MenuItem>
                <MenuItem value="LONG_TERM">{tr('Long Term')}</MenuItem>
                <MenuItem value="LIFETIME">{tr('Lifetime')}</MenuItem>
              </Select>
            </FormControl>
          </label>
          <label>
            {tr('Target Date')}
            <Input type="date" value={dreamTargetDate} onChange={(event) => setDreamTargetDate(event.target.value)} />
          </label>
          <label>
            {tr('Priority')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Priority' }} value={dreamPriority} onChange={(event) => setDreamPriority(event.target.value as Priority)}>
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
              <Select SelectDisplayProps={{ 'aria-label': 'Status' }} value={dreamStatusField} onChange={(event) => setDreamStatusField(event.target.value as DreamStatus)}>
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
              <Select SelectDisplayProps={{ 'aria-label': 'Target date scheduling' }} value={dreamScheduleMode} onChange={(event) => setDreamScheduleMode(event.target.value as ScheduleMode)}>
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
            Description
            <Textarea value={dreamDescription} onChange={(event) => setDreamDescription(event.target.value)} />
          </label>
        </CrudModalForm>
      )}

      {editingGoalId !== null && (
        <CrudModalForm
          editing
          createLabel={tr('Save')}
          editTitle="Edit Goal"
          saving={goalSaving}
          onSubmit={submitGoalEdit}
          onCancelEdit={cancelGoalEdit}
        >
          <label>
            {tr('Title')}
            <Input value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} required autoFocus />
          </label>
          <label>
            {tr('Priority')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Priority' }} value={goalPriority} onChange={(event) => setGoalPriority(event.target.value as Priority)}>
                {PRIORITY_OPTIONS.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          <label>
            {tr('Rank')}
            <Input
              value={goalLetterRank}
              onChange={(event) => setGoalLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
              placeholder={tr('e.g. A')}
              maxLength={1}
            />
            <span className="field-hint">
              {tr('Optional. A, B, C… — assigned after listing everything, to mark which goals under this dream come first. Ties are fine; nothing enforces a unique order.')}
            </span>
          </label>
          <label>
            {tr('Status')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Status' }} value={goalStatus} onChange={(event) => setGoalStatus(event.target.value as WorkStatus)}>
                {WORK_STATUSES.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          <label>
            {tr('Target Date')}
            <Input type="date" value={goalTargetDate} onChange={(event) => setGoalTargetDate(event.target.value)} />
          </label>
          {/* V17 BL-FR-12, BL-FR-13: the goal is the result only. */}
          <OutcomeOnlyHint level="goal" texts={[goalTitle, goalDescription, goalSuccessCriteria]}
            recordKey={editingGoalId !== null && editingGoalId > 0 ? `goal-${editingGoalId}` : undefined} />
          <label className="field-full">
            {tr('Success Criteria')}
            <Textarea value={goalSuccessCriteria} onChange={(event) => setGoalSuccessCriteria(event.target.value)} />
          </label>
          <label className="field-full">
            <span className="inline-meta">
              <Checkbox checked={goalMoonshot} onChange={(event) => setGoalMoonshot(event.target.checked)} />
              {tr('Moonshot goal')}
            </span>
          </label>
          {goalMoonshot && (
            <label className="field-full">
              {tr('Moonshot vision')}
              <Textarea value={goalMoonshotVision} onChange={(event) => setGoalMoonshotVision(event.target.value)} />
            </label>
          )}
          <label className="field-full">
            {tr('Target date scheduling')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Target date scheduling' }} value={goalScheduleMode} onChange={(event) => setGoalScheduleMode(event.target.value as ScheduleMode)}>
                <MenuItem value="BOTTOM_UP">{scheduleModeLabels.BOTTOM_UP}</MenuItem>
                <MenuItem value="TOP_DOWN_FIXED">{scheduleModeLabels.TOP_DOWN_FIXED}</MenuItem>
              </Select>
            </FormControl>
          </label>
          <label className="field-full">
            Description
            <Textarea value={goalDescription} onChange={(event) => setGoalDescription(event.target.value)} />
          </label>
        </CrudModalForm>
      )}

      {editingStepId !== null && (
        <CrudModalForm
          editing
          createLabel={tr('Save')}
          editTitle="Edit Step"
          saving={stepSaving}
          onSubmit={submitStepEdit}
          onCancelEdit={cancelStepEdit}
        >
          <label>
            {tr('Title')}
            <Input value={stepTitle} onChange={(event) => setStepTitle(event.target.value)} required autoFocus />
          </label>
          <label>
            Sequence
            <Input type="number" min="0" value={stepSequenceNumber} onChange={(event) => setStepSequenceNumber(Number(event.target.value))} required />
          </label>
          <label>
            {tr('Owner')}
            <Input value={stepOwner} onChange={(event) => setStepOwner(event.target.value)} required />
          </label>
          <label>
            {tr('Target Date')}
            <Input type="date" value={stepTargetDate} onChange={(event) => setStepTargetDate(event.target.value)} required />
          </label>
          <label>
            {tr('Priority')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Priority' }} value={stepPriority} onChange={(event) => setStepPriority(event.target.value as Priority)}>
                {PRIORITY_OPTIONS.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          <label>
            {tr('Status')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Status' }} value={stepStatus} onChange={(event) => setStepStatus(event.target.value as WorkStatus)}>
                {WORK_STATUSES.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          <label className="field-full">
            <span className="inline-meta">
              <Checkbox checked={stepComplex} onChange={(event) => setStepComplex(event.target.checked)} />
              {tr('Complex step')}
            </span>
          </label>
          <label className="field-full">
            Description
            <Textarea value={stepDescription} onChange={(event) => setStepDescription(event.target.value)} />
          </label>
          <label className="field-full">
            {tr('What is missing, and who or what could supply it?')}
            <Textarea
              value={stepResources}
              placeholder={tr('Money, tools, skills, information, and who could help')}
              onChange={(event) => setStepResources(event.target.value)}
            />
            <span className="field-hint">{tr("Skill, money, time or knowledge you don't have yet.")}</span>
          </label>
          <label>
            {tr('Kind of gap')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Kind of gap') }} value={stepGapKind} displayEmpty
                onChange={(event) => setStepGapKind(event.target.value as ObstacleType | '')}>
                <MenuItem value="">{tr('None')}</MenuItem>
                {GAP_KINDS.map((kind) => <MenuItem value={kind} key={kind}>{obstacleTypeLabels[kind]}</MenuItem>)}
              </Select>
            </FormControl>
            {stepGapKind && suggestPartnerFor(stepGapKind) && (
              <span className="field-hint">{tr('Suggested helper: {helper}', { helper: suggestPartnerFor(stepGapKind)?.label ?? '' })}</span>
            )}
          </label>
        </CrudModalForm>
      )}

      {breakTask && (
        <BreakDownDialog
          token={token}
          task={breakTask}
          onClose={() => setBreakTask(null)}
          onSaved={() => {
            setBreakTask(null);
            void onDataChange();
          }}
        />
      )}
      {pendingTaskMove && (
        <WhatChangedDialog
          taskTitle={pendingTaskMove.task.title}
          onCancel={() => setPendingTaskMove(null)}
          onSubmit={(note) => {
            const move = pendingTaskMove;
            setPendingTaskMove(null);
            void applyStatus('task', move.task.id, move.status, note);
          }}
        />
      )}
      {gapSourceStep && (
        <GapStepDialog
          token={token}
          source={{ kind: 'step', step: gapSourceStep }}
          goals={goals}
          ownerName={user?.fullName ?? ''}
          onClose={() => setGapSourceStep(null)}
          onSaved={() => {
            setGapSourceStep(null);
            void onDataChange();
          }}
        />
      )}

      {editingTaskId !== null && (
        <CrudModalForm
          editing
          createLabel={tr('Save')}
          editTitle="Edit Task"
          saving={taskSaving}
          onSubmit={submitTaskEdit}
          onCancelEdit={cancelTaskEdit}
        >
          <label>
            {tr('Title')}
            <Input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} required autoFocus />
          </label>
          <label>
            {tr('Owner')}
            <Input value={taskOwner} onChange={(event) => setTaskOwner(event.target.value)} required />
          </label>
          <label>
            {tr('Priority')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Priority' }} value={taskPriority} onChange={(event) => setTaskPriority(event.target.value as Priority)}>
                {PRIORITY_OPTIONS.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          <label>
            {tr('Rank')}
            <Input
              value={taskLetterRank}
              onChange={(event) => setTaskLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
              placeholder={tr('e.g. A')}
              maxLength={1}
            />
            <span className="field-hint">
              {tr('Optional. A, B, C… — assigned after listing everything, to mark which tasks under this step come first. Ties are fine; nothing enforces a unique order.')}
            </span>
          </label>
          <label>
            {tr('Status')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Status' }} value={taskStatus} onChange={(event) => setTaskStatus(event.target.value as WorkStatus)}>
                {WORK_STATUSES.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          {taskStatus === 'BLOCKED' && (
            <label>
              {tr('What\'s missing?')}
              <FormControl fullWidth size="small">
                <Select SelectDisplayProps={{ 'aria-label': "What's missing?" }} displayEmpty value={taskBlockerCategory} onChange={(event) => setTaskBlockerCategory(event.target.value as ObstacleType)}>
                  <MenuItem value="" disabled><em>{tr('Select a category...')}</em></MenuItem>
                  {BLOCKER_CATEGORIES.map((category) => <MenuItem value={category} key={category}>{obstacleTypeLabels[category]}</MenuItem>)}
                </Select>
              </FormControl>
              {taskBlockerCategory && (
                <span className="field-hint">
                  {suggestPartnerFor(taskBlockerCategory)?.label ?? tr('Look for a partner or connector who can help directly.')}
                </span>
              )}
            </label>
          )}
          {taskStatus === 'BLOCKED' && (
            <label className="field-full">
              {tr('Blocker Reason')}
              <Textarea value={taskBlockerReason} onChange={(event) => setTaskBlockerReason(event.target.value)} required />
            </label>
          )}
          {(() => {
            const editing = tasks.find((item) => item.id === editingTaskId);
            return (
              <>
                {editing && leavesBlocked(editing.status, taskStatus) && (
                  <label className="field-full">
                    {tr('What changed, or what will you do differently?')}
                    <Input value={taskChangeNote} maxLength={1000} placeholder={tr('Optional')} onChange={(event) => setTaskChangeNote(event.target.value)} />
                  </label>
                )}
                {editing && canBreakDown(editing) && (
                  <div className="field-full">
                    <Button type="button" variant="secondary" onClick={() => { cancelTaskEdit(); setBreakTask(editing); }}>
                      {tr('Break into smaller tasks')}
                    </Button>
                  </div>
                )}
              </>
            );
          })()}
          <label>
            {tr('Start Date')}
            <Input type="date" value={taskStartDate} onChange={(event) => setTaskStartDate(event.target.value)} />
          </label>
          <label>
            {tr('Due Date')}
            <Input type="date" value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)} required />
          </label>
          <label>
            {tr('Progress')}
            <Input type="number" min="0" max="100" value={taskProgressPercent} onChange={(event) => setTaskProgressPercent(Number(event.target.value))} required />
          </label>
          <label>
            {tr('Estimated Hours')}
            <Input type="number" min="0" step="0.5" value={taskEstimatedHours} onChange={(event) => setTaskEstimatedHours(event.target.value)} />
          </label>
          <label>
            {tr('Actual Hours')}
            <Input type="number" min="0" step="0.5" value={taskActualHours} onChange={(event) => setTaskActualHours(event.target.value)} />
          </label>
          <label>
            {tr('Energy')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': 'Energy' }} value={taskEnergyDemand} onChange={(event) => setTaskEnergyDemand(event.target.value as EnergyDemand)}>
                {(Object.keys(energyDemandLabels) as EnergyDemand[]).map((value) => (
                  <MenuItem value={value} key={value}>{energyDemandLabels[value]}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </label>
          <label className="field-full">
            {tr('Next Action')}
            <Textarea value={taskNextAction} onChange={(event) => setTaskNextAction(event.target.value)} />
          </label>
          <label className="field-full">
            Description
            <Textarea value={taskDescription} onChange={(event) => setTaskDescription(event.target.value)} />
          </label>
        </CrudModalForm>
      )}

    {/* Announces the count to screen readers; the bar below shows it on screen. */}
    <Box component="span" role="status" aria-live="polite" sx={SCREEN_READER_ONLY}>
      {selected.length > 0 ? tr('{count} selected', { count: selected.length }) : ''}
    </Box>
    {selected.length > 0 && (
      <Box className="map-select-bar" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
        <span aria-hidden="true">{tr('{count} selected', { count: selected.length })}</span>
        <Button type="button" variant="danger" onClick={() => setConfirmSelection(true)}>
          {tr('Archive selected ({count})', { count: selected.length })}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setSelected([])}>{tr('Clear')}</Button>
      </Box>
    )}
    {confirmSelection && (
      <ConfirmDialog
        title={tr('Archive selected')}
        message={tr('Archive {count} item(s)? Everything under them is archived too. Everything can be restored later with "Show archived".', { count: selected.length })}
        confirmLabel={tr('Archive')}
        danger
        onConfirm={() => void archiveSelection()}
        onClose={() => setConfirmSelection(false)}
      />
    )}
    <div className="map-tree" role="tree" tabIndex={-1} aria-label={tr('Vision map for {title}', { title: dream.title })} onKeyDown={handleTreeKeyDown}>
      <div className="map-node map-node--dream" role="none">
        <div className={`map-row${dream.archived ? ' map-row--archived' : ''}`} {...rowShellProps(dreamRow)}>
          {chevron(dreamRow)}
          {selectBox('d' + dream.id, dream.title, dream.archived)}
          {safeHttpUrl(dream.imageUrl) && (
            <Box
              component="img"
              className="map-thumb"
              src={safeHttpUrl(dream.imageUrl)}
              alt=""
              loading="lazy"
              sx={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', objectFit: 'cover', flexShrink: 0 }}
              onError={(event) => { event.currentTarget.style.display = 'none'; }}
            />
          )}
          <div className="map-main">
            <p className="map-area"><span className="area-dot" style={{ backgroundColor: visionAreaDotColor(dream.visionAreaId) }} aria-hidden="true" /> {visionAreaName}</p>
            <div className="map-line">
              <span className="map-code">{dream.code}</span>
              {titleCell(dreamRow, dream.title, dream.archived)}
              {dream.moonshot && (
                <Chip
                  size="small"
                  icon={<Rocket size={14} />}
                  label={tr('Moonshot')}
                  sx={{ bgcolor: moonshotTint, color: moonshotVioletDeep, fontWeight: 700, '& .MuiChip-icon': { color: moonshotViolet } }}
                />
              )}
              {dream.letterRank && <Chip size="small" variant="outlined" label={tr('Rank {rank}', { rank: dream.letterRank })} />}
              <PriorityBadge priority={dream.priority} />
            </div>
            {dream.successDefinition && <p className="map-meta">{tr('Success looks like: {text}', { text: dream.successDefinition })}</p>}
            {archivedReasonLine(dream.archived, dream.archiveReason)}
            <BlockerRollupLink count={rollupFor(blockerRollup.byDream, dream.id)} dreamId={dream.id} />
          </div>
          {statusCell(dreamRow, dream.status, dream.archived)}
          {rail('dream', dream.id, dream.title, dreamProgress,
            childCount(activeDreamGoals.length, tr('1 goal'), '{count} goals'), dream.archived, dream.progressCustom)}
          <RowActionsMenu
            onEdit={openDreamEdit}
            onArchive={() => void archiveDreamNode()}
            onRestore={() => void restoreDreamNode()}
            onDeletePermanently={() => void deleteDreamNode()}
            archived={dream.archived}
            confirmArchive={dreamArchiveImpactMessage}
            label={tr('Dream actions')}
          />
        </div>

        {!collapsed.has('dream') && (
          <div className="map-children map-children--1" role="group">
            {visibleGoals.map((goal) => {
              const goalKey = `g${goal.id}`;
              const goalRow = visibleRows.find((row) => row.key === goalKey);
              // Rendered children respect the filter; the sequence-number
              // calc for quick-add needs the full unfiltered set, or a
              // hidden step's number could be handed out twice.
              const allGoalSteps = stepsForGoal(goal.id);
              const goalSteps = visibleStepsForGoal(goal);
              if (!goalRow) {
                return null;
              }
              const goalDrag = !filtering && !goal.archived
                ? { kind: 'goal' as const, parentId: dream.id, id: goal.id, siblingIds: dreamGoals.map((item) => item.id) }
                : undefined;
              return (
                <div className="map-node map-node--goal" role="none" key={goal.id}>
                  <div className={`map-row${goal.archived ? ' map-row--archived' : ''}${dragRowClass(goalKey)}`} {...rowShellProps(goalRow, goalDrag)}>
                    {chevron(goalRow)}
                    {selectBox(goalKey, goal.title, goal.archived)}
                    <div className="map-main">
                      <div className="map-line">
                        <span className="map-code">{goal.code}</span>
                        {titleCell(goalRow, goal.title, goal.archived)}
                        {goal.moonshot && (
                          <Chip
                            size="small"
                            icon={<Rocket size={14} />}
                            label={tr('Moonshot')}
                            sx={{ bgcolor: moonshotTint, color: moonshotVioletDeep, fontWeight: 700, '& .MuiChip-icon': { color: moonshotViolet } }}
                          />
                        )}
                        <PriorityBadge priority={goal.priority} />
                      </div>
                      {archivedReasonLine(goal.archived, goal.archiveReason)}
                      <BlockerRollupLink count={rollupFor(blockerRollup.byGoal, goal.id)} goalId={goal.id} />
                    </div>
                    {statusCell(goalRow, goal.status, goal.archived)}
                    {rail('goal', goal.id, goal.title, Number(goal.progressPercent),
                      childCount(stepsForGoal(goal.id).filter((item) => !item.archived).length, tr('1 step'), '{count} steps'), goal.archived, goal.progressCustom)}
                    <RowActionsMenu
                      onEdit={() => openGoalEdit(goal)}
                      onArchive={() => void archiveGoalNode(goal)}
                      onRestore={() => void restoreGoalNode(goal)}
                      onDeletePermanently={() => void deleteGoalNode(goal)}
                      archived={goal.archived}
                      confirmArchive={() => goalArchiveImpactMessage(goal)}
                      // V27 SR-FR-11: trim this goal's steps and tasks.
                      extraActions={goal.archived ? [] : [{ label: tr('Streamline'), onClick: () => navigate(`/streamline/new?goalId=${goal.id}`) }]}
                      label={tr('Goal actions')}
                    />
                  </div>
                  {!collapsed.has(goalKey) && (
                    <div className="map-children map-children--2" role="group">
                      {goalSteps.map((step) => {
                        const stepKey = `s${step.id}`;
                        const stepRow = visibleRows.find((row) => row.key === stepKey);
                        const stepTasks = visibleTasksForStep(step);
                        if (!stepRow) {
                          return null;
                        }
                        const stepDrag = !filtering && !step.archived
                          ? { kind: 'step' as const, parentId: goal.id, id: step.id, siblingIds: allGoalSteps.map((item) => item.id) }
                          : undefined;
                        return (
                          <div className="map-node map-node--step" role="none" key={step.id}>
                            <div className={`map-row${step.archived ? ' map-row--archived' : ''}${dragRowClass(stepKey)}`} {...rowShellProps(stepRow, stepDrag)}>
                              {chevron(stepRow)}
                              {selectBox(stepKey, step.title, step.archived)}
                              <div className="map-main">
                                <div className="map-line">
                                  <span className="map-code">{step.code}</span>
                                  {titleCell(stepRow, step.title, step.archived)}
                                  {step.complex && <Chip variant="outlined" size="small" label={tr('Complex')} />}
                                  <PriorityBadge priority={step.priority} />
                                </div>
                                {archivedReasonLine(step.archived, step.archiveReason)}
                              </div>
                              {statusCell(stepRow, step.status, step.archived)}
                              {rail('step', step.id, step.title, Number(step.progressPercent),
                                childCount(tasksForStep(step.id).filter((item) => !item.archived).length, tr('1 task'), '{count} tasks'), step.archived, step.progressCustom)}
                              <RowActionsMenu
                                onEdit={() => openStepEdit(step)}
                                onArchive={() => void archiveStepNode(step)}
                                onRestore={() => void restoreStepNode(step)}
                                onDeletePermanently={() => void deleteStepNode(step)}
                                archived={step.archived}
                                confirmArchive={() => stepArchiveImpactMessage(step)}
                                extraActions={step.archived ? [] : [
                                  // V27 SR-FR-11: trim this step's tasks.
                                  { label: tr('Streamline'), onClick: () => navigate(`/streamline/new?stepId=${step.id}`) },
                                  ...(step.resources?.trim()
                                    ? [{ label: tr('Turn this gap into a step'), onClick: () => setGapSourceStep(step) }]
                                    : []),
                                ]}
                                label={tr('Step actions')}
                              />
                            </div>
                            {!collapsed.has(stepKey) && (
                              <div className="map-children map-children--3" role="group">
                                {stepTasks.map((task) => {
                                  const taskKey = `t${task.id}`;
                                  const taskRow = visibleRows.find((row) => row.key === taskKey);
                                  if (!taskRow) {
                                    return null;
                                  }
                                  const taskDrag = !filtering && !task.archived
                                    ? { kind: 'task' as const, parentId: step.id, id: task.id, siblingIds: tasksForStep(step.id).map((item) => item.id) }
                                    : undefined;
                                  return (
                                    <div className="map-node map-node--task" role="none" key={task.id}>
                                      <div
                                        className={`map-row${task.status === 'COMPLETED' ? ' map-row--done' : ''}${task.archived ? ' map-row--archived' : ''}${dragRowClass(taskKey)}`}
                                        {...rowShellProps(taskRow, taskDrag)}
                                      >
                                        <span className="map-chevron map-chevron--spacer" />
                                        {selectBox(taskKey, task.title, task.archived)}
                                        <div className="map-main">
                                          <div className="map-line">
                                            <span className="map-code">{task.code}</span>
                                            {titleCell(taskRow, task.title, task.archived)}
                                            <PriorityBadge priority={task.priority} />
                                          </div>
                                          <p className="map-meta">{task.owner} · Due <RelativeDate date={task.dueDate} completed={task.status === 'COMPLETED'} /></p>
                                          {task.blockerReason && <p className="map-blocker">{task.blockerReason}</p>}
                                          {archivedReasonLine(task.archived, task.archiveReason)}
                                          {isRepeatedlyBlocked(task) && (
                                            <p className="map-blocker">
                                              {tr('Blocked {count} times. Break it down, or add an obstacle on this task.', { count: task.blockedCount ?? 0 })}
                                            </p>
                                          )}
                                        </div>
                                        {statusCell(taskRow, task.status, task.archived)}
                                        {rail('task', task.id, task.title, Number(task.progressPercent), null, task.archived)}
                                        <RowActionsMenu
                                          onEdit={() => openTaskEdit(task)}
                                          onArchive={() => void archiveTaskNode(task)}
                                          onRestore={() => void restoreTaskNode(task)}
                                          onDeletePermanently={() => void deleteTaskNode(task)}
                                          archived={task.archived}
                                          extraActions={canBreakDown(task) ? [{ label: tr('Break into smaller tasks'), onClick: () => setBreakTask(task) }] : []}
                                          label={tr('Task actions')}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                                {!filtering && step.complex && tasksForStep(step.id).length === 0 && !step.archived && (
                                  <MapNudge emphasis>{tr('This step is marked complex — break it into tasks so each piece is small enough to do.')}</MapNudge>
                                )}
                                {!step.archived && (
                                  <TaskAddRow
                                    stepId={step.id}
                                    token={token}
                                    defaultOwner={user?.fullName ?? ''}
                                    stepTargetDate={step.targetDate ?? null}
                                    onDataChange={onDataChange}
                                    inputRef={registerAdd(stepKey)}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {!filtering && allGoalSteps.length === 0 && !goal.archived && (
                        <MapNudge>{tr('No steps yet — what has to happen, in order, to reach this goal?')}</MapNudge>
                      )}
                      {!goal.archived && (
                        <StepAddRow
                          goalId={goal.id}
                          nextSequence={allGoalSteps.reduce((max, step) => Math.max(max, step.sequenceNumber), 0) + 1}
                          token={token}
                          defaultOwner={user?.fullName ?? ''}
                          parentDate={goal.targetDate ?? dream.targetDate ?? null}
                          parentIsGoal={Boolean(goal.targetDate)}
                          onDataChange={onDataChange}
                          inputRef={registerAdd(goalKey)}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {filtering && visibleGoals.length === 0 && (
              <p className="map-meta">{tr('No goals match these filters.')}</p>
            )}
            {!filtering && dreamGoals.length === 0 && !dream.archived && (
              <MapNudge>{tr('Start by breaking this dream into goals — the major results that, together, make it real.')}</MapNudge>
            )}
            {!dream.archived && (
              <TitleAddRow
                placeholder={tr('New goal title')}
                level={2}
                onAdd={async (title) => {
                  await createGoal(token, { dreamId: dream.id, title, priority: 'MEDIUM', status: 'NOT_STARTED', moonshot: false, scheduleMode: 'BOTTOM_UP' });
                  await onDataChange();
                }}
                inputRef={registerAdd('dream')}
              />
            )}
          </div>
        )}
      </div>
    </div>
    </div>
  );
}

// What the progress colours mean, above the tree. The colour always sits
// next to its number, so it adds meaning without being the only signal.
function ProgressLegend() {
  return (
    <ul className="progress-legend" aria-label={tr('Progress colours')}>
      {progressToneLegend().map((item) => (
        <li key={item.tone}>
          <span className={`progress-legend-dot progress-dot--${item.tone}`} aria-hidden="true" />
          {item.label} <span className="progress-legend-range">{item.range}</span>
        </li>
      ))}
    </ul>
  );
}

// Guided-flow coaching prompt (FR guided flow): shown on an empty branch,
// just above its quick-add row, to name the next method step instead of
// leaving a dead-end. `emphasis` is the actual call-to-action variant used
// for a complex step with no tasks (BR-16 #7 — a complex step should have at
// least one task). Plain descriptive text, matching the existing "No goals
// match these filters" message that already sits inside a tree group.
function MapNudge({ children, emphasis = false }: { children: React.ReactNode; emphasis?: boolean }) {
  return (
    <p className={`map-nudge${emphasis ? ' map-nudge--strong' : ''}`}>
      <Lightbulb size={14} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function TitleAddRow({ placeholder, level, onAdd, inputRef }: {
  placeholder: string;
  level: number;
  onAdd: (title: string) => Promise<void>;
  inputRef: (element: HTMLInputElement | null) => void;
}) {
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onAdd(title.trim());
      setTitle('');
    } catch (saveError) {
      // As in StepAddRow: a failed add says why, instead of failing silently.
      setError(saveError instanceof Error ? saveError.message : tr('Unable to add goal.'));
    } finally {
      setBusy(false);
    }
  }

  // A treeitem in its own right — the "add a child here" affordance — so the
  // enclosing group's children stay valid for the ARIA tree pattern.
  return (
    <div role="treeitem" aria-level={level} aria-selected={false}>
      <form className="map-add" onSubmit={(event) => void handleSubmit(event)}>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={placeholder} aria-label={placeholder} inputRef={inputRef} />
        <Button type="submit" variant="secondary" disabled={busy || !title.trim()}>{busy ? tr('Adding...') : tr('Add')}</Button>
      </form>
      {error && <p className="map-meta" role="alert">{error}</p>}
    </div>
  );
}

// FR-64: a step needs an owner and a date. Owner defaults to the signed-in
// user and the date is asked inline, the same way TaskAddRow does it.
function StepAddRow({ goalId, nextSequence, token, defaultOwner, parentDate, parentIsGoal, onDataChange, inputRef }: {
  goalId: number;
  nextSequence: number;
  token: string;
  defaultOwner: string;
  /** The goal's target date, or the dream's when the goal has none: a step added without a date is due then. */
  parentDate: string | null;
  parentIsGoal: boolean;
  onDataChange: () => Promise<void>;
  inputRef: (element: HTMLInputElement | null) => void;
}) {
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState(defaultOwner);
  const [targetDate, setTargetDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // The date is optional (28 Nov 2026, product owner). Left empty, the step
  // takes its goal's date (or the dream's); when neither has one, it is saved
  // without a date and can get one later.
  const effectiveTargetDate = targetDate || parentDate || '';
  const ready = Boolean(title.trim() && owner.trim());

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createStep(token, {
        goalId,
        title: title.trim(),
        owner: owner.trim(),
        sequenceNumber: nextSequence,
        complex: false,
        priority: 'MEDIUM',
        targetDate: effectiveTargetDate || undefined,
        status: 'NOT_STARTED',
      });
      setTitle('');
      setTargetDate('');
      await onDataChange();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to add step.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="treeitem" aria-level={3} aria-selected={false}>
      <form className={`map-add map-add--task${title.trim() ? ' map-add--open' : ''}`} onSubmit={(event) => void handleSubmit(event)}>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={tr('New step title')} aria-label={tr('New step title')} inputRef={inputRef} />
        <Input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder={tr('Owner')} aria-label={tr('Step owner')} />
        <Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)}
          aria-label={tr('Step target date (optional)')} />
        <Button type="submit" variant="secondary" disabled={busy || !ready}>{busy ? tr('Adding...') : tr('Add')}</Button>
      </form>
      {title.trim() && !targetDate && parentDate && (
        <p className="map-meta">
          {tr(parentIsGoal ? 'No date chosen: due with the goal on {date}.' : 'No date chosen: due with the dream on {date}.',
            { date: formatDate(new Date(`${parentDate}T00:00:00`), { year: true }) })}
        </p>
      )}
      {title.trim() && !targetDate && !parentDate && (
        <p className="map-meta">{tr('No date chosen: you can add one later.')}</p>
      )}
      {error && <p className="map-meta" role="alert">{error}</p>}
    </div>
  );
}

function TaskAddRow({ stepId, token, defaultOwner, stepTargetDate, onDataChange, inputRef }: {
  stepId: number;
  token: string;
  defaultOwner: string;
  /** The step's own target date: a task added without a date is due then. */
  stepTargetDate: string | null;
  onDataChange: () => Promise<void>;
  inputRef: (element: HTMLInputElement | null) => void;
}) {
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState(defaultOwner);
  const [dueDate, setDueDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // BR-16: a task needs title + owner + due date. The owner defaults to the
  // signed-in user. The due date may be left empty here: the task is then due
  // on its step's target date, and can be changed later (business rule 5 still
  // holds, every task has a date). Only a step with no date asks for one.
  const effectiveDueDate = dueDate || stepTargetDate || '';
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !owner.trim() || !effectiveDueDate) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createTask(token, {
        stepId,
        title: title.trim(),
        owner: owner.trim(),
        priority: 'MEDIUM',
        dueDate: effectiveDueDate,
        status: 'NOT_STARTED',
        progressPercent: 0,
      });
      setTitle('');
      setDueDate('');
      await onDataChange();
    } catch (saveError) {
      // As in StepAddRow: a failed add says why, instead of failing silently.
      setError(saveError instanceof Error ? saveError.message : tr('Unable to add task.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="treeitem" aria-level={4} aria-selected={false}>
      <form className={`map-add map-add--task${title.trim() ? ' map-add--open' : ''}`} onSubmit={(event) => void handleSubmit(event)}>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={tr('New task title')} aria-label={tr('New task title')} inputRef={inputRef} />
        <Input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder={tr('Owner')} aria-label={tr('Owner')} />
        <Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)}
          aria-label={stepTargetDate ? tr('Due date (optional)') : tr('Due date')} />
        <Button type="submit" variant="secondary" disabled={busy || !title.trim() || !owner.trim() || !effectiveDueDate}>
          {busy ? tr('Adding...') : tr('Add task')}
        </Button>
      </form>
      {title.trim() && !dueDate && stepTargetDate && (
        <p className="map-meta">{tr('No date chosen: due with the step on {date}.', { date: formatDate(new Date(`${stepTargetDate}T00:00:00`), { year: true }) })}</p>
      )}
      {title.trim() && !stepTargetDate && !dueDate && (
        <p className="map-meta">{tr('This step has no target date, so choose a due date for the task.')}</p>
      )}
      {error && <p className="map-meta" role="alert">{error}</p>}
    </div>
  );
}

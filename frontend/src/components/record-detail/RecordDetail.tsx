import { useAuth } from '../../context/AuthContext';
import { useCallback, useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import { isInView } from '../../utils/visibility';
import { VisibilityControl } from '../common/VisibilityControl';
import { useMoveWindow } from '../move/useMoveWindow';
import { RecordDateInput } from './RecordDateInput';
import { HiddenBanner } from '../common/HiddenBanner';
import { Link, useNavigate } from 'react-router';
import { PlaceLink } from '../in-place/PlaceLink';
import { useRecordsChanged } from '../in-place/recordsChanged';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import { ChevronDown, ChevronRight, Copy, Maximize2, MoreHorizontal, Plus, X } from 'lucide-react';
import { applyRecordChanges, type RecordKind as ChangeKind } from '../../api/recordChangeApi';
import { refusalText } from '../../utils/recordChanges';
import { fetchAllPages } from '../../api/apiClient';
import { listMyCoachComments } from '../../api/cohortApi';
import { listDreams } from '../../api/dreamApi';
import { listGoals, updateGoal, updateGoalStatus, archiveGoal } from '../../api/goalApi';
import { listObstacles } from '../../api/obstacleApi';
import { createProgressLog } from '../../api/progressLogApi';
import { listSteps, updateStep, updateStepStatus, archiveStep } from '../../api/stepApi';
import { archiveTask, getTaskActivity, listTasks, updateTask, updateTaskStatus } from '../../api/taskApi';
import { listVisionAreas } from '../../api/visionAreaApi';
import { listFollowUps } from '../../api/followUpApi';
import { FollowUpSourceLink } from '../follow-ups/FollowUpSource';
import { useNextActionPrompts } from '../../context/NextActionPromptContext';
import { useArchive } from '../../context/ArchiveContext';
import { useToast } from '../../context/ToastContext';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { formatDate, formatDateTime } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { statusFamily } from '../../theme';
import { styleTokens } from '../../design/tokens';
import type {
  CoachComment, CommunicationMessage, Dream, FollowUp, Goal, Obstacle, Partner, Priority, TaskActivity, TaskItem, VisionArea, VisionStep, WorkStatus,
} from '../../types/vision';
import { goalRequest, stepRequest, taskRequest } from '../../utils/entityRequests';
import { nudgeAfterStepComplete, nudgeAfterTaskComplete } from '../../utils/completionNudge';
import { communicationStatusLabels, priorityLabels, severityLabels, workStatusLabels } from '../../utils/enumLabels';
import { archiveQuestion, PLAN_KIND } from '../../utils/archiveTexts';
import { ArchivedBelowNotice } from '../common/ArchivedBelowNotice';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MissingRecord } from '../common/MissingRecord';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { Lozenge } from '../common/Lozenge';
import { OwnerInitials } from '../common/OwnerInitials';
import { PriorityBadge } from '../common/PriorityBadge';
import { ProgressBar } from '../common/ProgressBar';
import { RecordCode } from '../common/RecordCode';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { InlineEditText } from './InlineEditText';
import { RecordProgress } from './RecordProgress';
import { GoalCostLine } from '../money/GoalCostLine';
import { StepCostLine } from '../money/StepCostLine';
import { RecordWay } from './RecordWay';
import { RecordKeyContext } from './useKeptText';
import { goalExtraRows, stepExtraRows, taskExtraRows } from './planFields';
import { usePageTitle } from '../../hooks/usePageTitle';
import { askServer } from '../../utils/formErrors';
import { BlockerReasonDialog } from './BlockerReasonDialog';
import { useStatusUndo } from '../../hooks/useStatusUndo';
import type { StatusChange } from '../../utils/statusChange';
import { WhatChangedDialog } from '../coaching/WhatChangedDialog';
import { BreakDownDialog } from '../coaching/BreakDownDialog';
import { GetHelpWindow } from '../obstacles/GetHelpWindow';
import { stageWords } from '../../utils/growthContent';
import { obstacleHelpLine } from '../who-can-help/personHelpStatus';
import { STUCK_ACTIONS } from '../../utils/terms';
import { canBreakDown, leavesBlocked } from '../../utils/taskBreakdown';
import { useEnergyOvercommitNudge } from '../../hooks/useEnergyOvercommitNudge';
import { TaskChecklist } from './TaskChecklist';
import { GoalSetbacksLine } from './GoalSetbacksLine';
import { byStepOrder } from '../../utils/taskOrder';
import { MoveToDialog } from '../move/MoveToDialog';
import { byPlanOrder, dreamOf } from '../move/moveTargets';
import { useMoveMessage } from '../move/useMoveMessage';
import { movePlanItem } from '../../api/planMoveApi';
import { mapAddress, showState } from '../../utils/mapAddress';
import { ICON_SIZE } from '../../design/sizes';

export type RecordKind = 'task' | 'step' | 'goal';

const WORK_STATUSES: WorkStatus[] = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'BLOCKED', 'COMPLETED', 'PAUSED'];
const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

/** The URL of a record's full page (BRD 41 §5.1). */
export function recordPath(kind: RecordKind, id: number): string {
  return `/${kind === 'step' ? 'steps' : kind === 'goal' ? 'goals' : 'tasks'}/${id}`;
}

/** Everything a record page reads. The drawer keeps it, so that the next record needs no reading (NFR-115-03). */
export type RecordPlan = {
  areas: VisionArea[];
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  obstacles: Obstacle[];
  partners: Partner[];
  messages: CommunicationMessage[];
  comments: CoachComment[];
  /** V42 (D-42-7): every follow-up, to say what this record acts on. */
  followUps: FollowUp[];
};

function recordIn(plan: RecordPlan, kind: RecordKind, id: number): Goal | VisionStep | TaskItem | null {
  const list: (Goal | VisionStep | TaskItem)[] = { task: plan.tasks, step: plan.steps, goal: plan.goals }[kind];
  return list.find((item) => item.id === id) ?? null;
}

type ActivityEntry = { key: string; kind: 'progress' | 'history' | 'comment'; at: string; content: ReactNode };

/** Optional lists fail soft: a missing side panel must not hide the record. */
function soft<T>(promise: Promise<T[]>): Promise<T[]> {
  return promise.catch(() => [] as T[]);
}

function relativeInstant(iso?: string): string {
  if (!iso) {
    return '';
  }
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return tr('just now');
  if (minutes < 60) return minutes === 1 ? tr('1 minute ago') : tr('{count} minutes ago', { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? tr('1 hour ago') : tr('{count} hours ago', { count: hours });
  const days = Math.round(hours / 24);
  if (days < 30) return days === 1 ? tr('1 day ago') : tr('{count} days ago', { count: days });
  return formatDate(new Date(iso));
}

function exactTime(iso: string): string {
  return formatDateTime(new Date(iso));
}

const PLAN_RECORD_KIND = { goal: 'GOAL', step: 'STEP', task: 'TASK' } as const;

/**
 * BRD 41 §5.1 — the record detail for a task, step or goal: a sticky top bar
 * (breadcrumbs and actions), a left column (about 65%) for what the record is
 * and what happened, and a right column (about 35%) for its status and
 * structured fields. Both columns scroll on their own. It is a layout, so it
 * works in every interface style (D-41-11); Tracker only styles it.
 *
 * Every save uses the existing update or status endpoint, so the business
 * rules run as they do elsewhere: a Blocked task needs a blocker reason
 * (rule 6), completing a goal with unfinished steps asks for the override
 * (rule 8), and finishing the last task suggests finishing its step (rule 11).
 */
export function RecordDetail({
  kind,
  id,
  token,
  userName,
  variant,
  readOnly = false,
  onClose,
  onChanged,
  kept,
}: {
  kind: RecordKind;
  id: number;
  token: string;
  userName?: string;
  variant: 'drawer' | 'page';
  /** A coach's view of a participant's record (rule 14): no edit controls. */
  readOnly?: boolean;
  onClose?: () => void;
  /** Tells the host list to reload after a save. */
  onChanged?: () => void;
  /** Where the plan is kept from one record to the next. */
  kept?: RefObject<RecordPlan | null>;
}) {
  const archives = useArchive();
  const [archiveAsk, setArchiveAsk] = useState<string | null>(null);
  const { showToast } = useToast();
  const mover = useMoveWindow(token, () => afterSave());
  const offerUndo = useStatusUndo(token);
  const { user } = useAuth();
  const nextActionPrompts = useNextActionPrompts();
  const { settings, resolvedMode } = useThemeSettings();
  const lozenges = styleTokens[settings.interfaceStyle][resolvedMode].statusShape === 'lozenge';
  const [plan, setPlan] = useState<RecordPlan | null>(() => (kept?.current && recordIn(kept.current, kind, id) ? kept.current : null));
  const [activity, setActivity] = useState<TaskActivity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMenu, setStatusMenu] = useState<HTMLElement | null>(null);
  const [moreMenu, setMoreMenu] = useState<HTMLElement | null>(null);
  const [blockerFor, setBlockerFor] = useState<string | null>(null);
  // BRD 47 (A-02): what the Tree's task form also asked, now asked here.
  const [leavingBlocked, setLeavingBlocked] = useState<WorkStatus | null>(null);
  const [breakingDown, setBreakingDown] = useState(false);
  const [moving, setMoving] = useState(false);
  const navigate = useNavigate();
  // V71 (FR-71-14): Get help for a blocked task or step.
  const [gettingHelp, setGettingHelp] = useState(false);
  const energyNudge = useEnergyOvercommitNudge();
  const [confirmGoalComplete, setConfirmGoalComplete] = useState(false);
  // V85 (FR-85-24): on a phone Details starts folded, so the title shows on the first screen.
  const [detailsOpen, setDetailsOpen] = useState(() => !(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 599.95px)').matches));
  const [obstaclesOpen, setObstaclesOpen] = useState(false);
  const [partnersOpen, setPartnersOpen] = useState(false);
  const [activityTab, setActivityTab] = useState<'all' | 'progress' | 'history' | 'comments'>('all');
  const [newestFirst, setNewestFirst] = useState(true);

  const loadActivity = useCallback(async () => {
    if (kind === 'task') setActivity(await getTaskActivity(token, id).catch(() => ({ progress: [], history: [] })));
  }, [token, kind, id]);

  const load = useCallback(async () => {
    try {
      const [areas, dreams, goals, steps, tasks, obstacles, partners, messages, comments, followUps] = await Promise.all([
        listVisionAreas(token, true),
        listDreams(token, true),
        listGoals(token, true),
        listSteps(token, true),
        listTasks(token, true),
        soft(listObstacles(token)),
        soft(fetchAllPages<Partner>('/partners?includeArchived=false', token)),
        soft(fetchAllPages<CommunicationMessage>('/communication-messages?includeArchived=false', token)),
        soft(listMyCoachComments(token)),
        soft(listFollowUps(token)),
      ]);
      const next = { areas, dreams, goals, steps, tasks, obstacles, partners, messages, comments, followUps };
      if (kept) kept.current = next;
      setPlan(next);
      await loadActivity();
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not load this record.'));
    }
  }, [token, kept, loadActivity]);

  // V115 (NFR-115-03): the next record in the drawer is shown from the plan that is there already.
  useEffect(() => {
    if (kept?.current && recordIn(kept.current, kind, id)) void loadActivity();
    else void load();
  }, [load, loadActivity, kept, kind, id]);
  // V121: a window over the drawer saved something.
  useRecordsChanged(() => void load());

  const record = useMemo(() => (plan ? recordIn(plan, kind, id) : null), [plan, kind, id]);
  // V101 (FR-101-02): only the full page names the browser tab; a drawer stands over another page.
  usePageTitle(variant === 'page' ? record?.title : undefined);

  const task = kind === 'task' ? (record as TaskItem | null) : null;
  // V42 (D-42-7): the newest follow-up this task or step is, if any.
  const createdFrom = plan && kind !== 'goal'
    ? plan.followUps.find((row) => row.kind === (kind === 'task' ? 'TASK' : 'STEP') && row.recordId === id)
    : undefined;
  const step = plan ? (kind === 'step' ? (record as VisionStep | null) : task ? plan.steps.find((item) => item.id === task.stepId) ?? null : null) : null;
  const stuckRecord = !record?.archived && ((kind === 'task' && task?.status === 'BLOCKED') || (kind === 'step' && step?.status === 'BLOCKED'));
  const goal = plan ? (kind === 'goal' ? (record as Goal | null) : step ? plan.goals.find((item) => item.id === step.goalId) ?? null : null) : null;
  const dream = plan && goal ? plan.dreams.find((item) => item.id === goal.dreamId) ?? null : null;
  const area = plan && dream ? plan.areas.find((item) => item.id === dream.visionAreaId) ?? null : null;
  const locked = readOnly || Boolean(record?.archived);

  async function afterSave(message?: string) {
    await load();
    onChanged?.();
    if (message) {
      showToast(message);
    }
  }

  const sayMoved = useMoveMessage({
    token,
    onChanged: () => afterSave(),
    onShow: (moved, movedId, parentId) => {
      const target = plan ? dreamOf(moved, parentId, plan) : undefined;
      if (target !== undefined) navigate(mapAddress(target, moved, movedId), { state: showState() });
    },
  });

  /** V115 (FR-115-01, FR-115-12): Move to… from the record; a refusal says why, with Try again. */
  async function moveTo(parentId: number) {
    try {
      const moved = await movePlanItem(token, kind, id, parentId);
      await afterSave();
      sayMoved(moved);
    } catch (caught) {
      showToast(caught instanceof Error ? caught.message : tr('Unable to move it.'), {
        kind: 'error', key: 'plan-move', untilPageChange: true, action: { label: tr('Try again'), onClick: () => void moveTo(parentId) },
      });
    }
  }

  /** V100 (FR-100-20): after a change of status, the message has Undo. */
  async function afterStatus(change: StatusChange) {
    await afterSave();
    offerUndo(tr('Status changed to {status}.', { status: workStatusLabels[change.after.status] }), change, () => void afterSave());
  }

  /**
   * V103 (FR-103-08): the priority or the date alone goes through the same call as in the lists, so that nothing else
   * of the record is sent. Answers false for any other change.
   */
  async function saveOneField(recordKind: ChangeKind, saved: { id: number; priority: Priority; date?: string }, changes: object) {
    const [name, ...others] = Object.keys(changes);
    if (others.length > 0 || !['priority', 'dueDate', 'targetDate'].includes(name)) return false;
    const field = name === 'priority' ? 'PRIORITY' as const : 'DATE' as const;
    const to = (changes as Record<string, string | undefined>)[name] || null;
    const from = (field === 'PRIORITY' ? saved.priority : saved.date) ?? null;
    if (from === to) return true;
    const [result] = await applyRecordChanges(token, [{ kind: recordKind, id: saved.id, field, from, to }]);
    await afterSave();
    if (!result.saved) throw new Error(result.reason ?? refusalText(result, (value) => value));
    return true;
  }

  async function saveTask(changes: Partial<TaskItem>) {
    if (!task) return;
    const next = { ...task, ...changes };
    const request = taskRequest(next);
    // V68 GM-FR-02: the planned week is sent only when it is the change ('' clears it).
    if ('plannedWeek' in changes) request.plannedWeek = changes.plannedWeek ?? '';
    if (!await saveOneField('TASK', { id: task.id, priority: task.priority, date: task.dueDate }, changes)) {
      await updateTask(token, task.id, request);
      await afterSave();
    }
    // FR-34.4: a DRAIN task that tips its week over the limit gets a prompt; it never blocks the save.
    if (plan && ('energyDemand' in changes || 'dueDate' in changes)) {
      energyNudge.maybeNudge(next.dueDate, next.energyDemand, task.id, plan.tasks);
    }
  }

  async function saveStep(changes: Partial<VisionStep>) {
    if (!step || await saveOneField('STEP', { id: step.id, priority: step.priority, date: step.targetDate }, changes)) return;
    await updateStep(token, step.id, stepRequest({ ...step, ...changes }));
    await afterSave();
  }

  async function saveGoal(changes: Partial<Goal>) {
    if (!goal || await saveOneField('GOAL', { id: goal.id, priority: goal.priority, date: goal.targetDate }, changes)) return;
    await updateGoal(token, goal.id, goalRequest({ ...goal, ...changes }));
    await afterSave();
  }

  async function changeStatus(next: WorkStatus) {
    setStatusMenu(null);
    if (!record || !plan || next === record.status) return;
    try {
      if (kind === 'task' && task) {
        if (next === 'BLOCKED') {
          // Rule 6: a blocked task needs a reason, asked before saving.
          setBlockerFor(task.blockerReason ?? '');
          return;
        }
        if (leavesBlocked(task.status, next)) {
          // V17 BL-FR-27: leaving Blocked asks what changed first.
          setLeavingBlocked(next);
          return;
        }
        await saveTaskStatus(next);
      } else if (kind === 'step' && step) {
        const after = await updateStepStatus(token, step.id, next);
        await afterStatus({ kind: 'STEP', before: step, after: { ...step, ...after, status: next }, parents: { goal } });
        if (next === 'COMPLETED') {
          nextActionPrompts.afterComplete(createdFrom);
          nudgeAfterStepComplete({
            token, completedStepId: step.id,
            steps: plan.steps.map((item) => (item.id === step.id ? { ...item, status: 'COMPLETED' as WorkStatus } : item)),
            goals: plan.goals, showToast, onApplied: () => void afterSave(),
          });
        }
      } else if (kind === 'goal' && goal) {
        const open = plan.steps.filter((item) => item.goalId === goal.id && !item.archived && item.status !== 'COMPLETED');
        if (next === 'COMPLETED' && open.length > 0) {
          // Rule 8: unfinished steps need the manual override, confirmed.
          setConfirmGoalComplete(true);
          return;
        }
        const after = await updateGoalStatus(token, goal.id, next);
        await afterStatus({ kind: 'GOAL', before: goal, after: { ...goal, ...after, status: next } });
      }
    } catch (caught) {
      showToast(caught instanceof Error ? caught.message : tr('Could not change the status.'), { kind: 'error' });
    }
  }

  async function saveTaskStatus(next: WorkStatus, changeNote?: string) {
    if (!task || !plan) return;
    const after = await (changeNote ? updateTaskStatus(token, task.id, next, changeNote) : updateTaskStatus(token, task.id, next));
    await afterStatus({ kind: 'TASK', before: task, after: { ...task, ...after, status: next }, parents: { step, goal } });
    if (next === 'COMPLETED') {
      nextActionPrompts.afterComplete(createdFrom);
      nudgeAfterTaskComplete({
        token, completedTaskId: task.id,
        tasks: plan.tasks.map((item) => (item.id === task.id ? { ...item, status: 'COMPLETED' as WorkStatus } : item)),
        steps: plan.steps, goals: plan.goals, showToast, onApplied: () => void afterSave(),
      });
    }
  }

  async function leaveBlocked(next: WorkStatus, note: string | undefined) {
    await saveTaskStatus(next, note);
    setLeavingBlocked(null);
  }

  async function saveBlocked(reason: string) {
    if (!task) return;
    const blocked = { ...task, status: 'BLOCKED' as const, blockerReason: reason };
    const after = await updateTask(token, task.id, taskRequest(blocked));
    setBlockerFor(null);
    await afterStatus({ kind: 'TASK', before: task, after: { ...blocked, ...after } });
  }

  async function completeGoalAnyway() {
    if (!goal) return;
    const after = await askServer(() => updateGoalStatus(token, goal.id, 'COMPLETED'), tr('Could not change the status.'));
    await afterStatus({ kind: 'GOAL', before: goal, after: { ...goal, ...after, status: 'COMPLETED' } });
  }

  async function archiveNow() {
    const send = { task: archiveTask, step: archiveStep, goal: archiveGoal }[kind];
    await askServer(() => send(token, id), tr('Unable to archive.'), { onGone: () => void load() });
    archives.announceArchived({ token, items: [{ kind: PLAN_KIND[kind], id }], message: tr('Archived.'), onChanged: () => afterSave() });
    await afterSave();
  }

  async function archiveOrRestore() {
    setMoreMenu(null);
    if (!record) return;
    try {
      if (record.archived) {
        await archives.restore({ token, items: [{ kind: PLAN_KIND[kind], id }], title: record.title, onChanged: () => afterSave() });
      } else if (kind === 'task') {
        await archiveNow();
      } else {
        // V102 (FR-102-09): a record with others under it is asked about, with the numbers.
        setArchiveAsk(await archiveQuestion(token, PLAN_KIND[kind], record));
      }
    } catch (caught) {
      showToast(caught instanceof Error ? caught.message : tr('Could not save. Please try again.'), { kind: 'error' });
    }
  }

  async function copyLink() {
    const url = `${window.location.origin}${recordPath(kind, id)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(tr('Link copied.'));
    } catch {
      showToast(url);
    }
  }

  if (error) {
    return <div className="record-detail record-detail--message"><ErrorMessage message={error} /></div>;
  }
  if (!plan) {
    return <div className="record-detail record-detail--message"><Loading /></div>;
  }
  if (!record) {
    return (
      <div className="record-detail record-detail--message">
        <MissingRecord kind={kind}>
          {onClose && <Button type="button" variant="secondary" onClick={onClose}>{tr('Close')}</Button>}
        </MissingRecord>
      </div>
    );
  }

  const kindLabel = kind === 'task' ? tr('Task') : kind === 'step' ? tr('Step') : tr('Goal');
  const status = record.status as WorkStatus;

  /* ---------- child records (hidden when there are none) ---------- */
  // V102.1: a hidden record opened by its address shows what is under it (FR-102.1-19).
  const listed = (item: Goal | VisionStep | TaskItem) => !item.archived && (isInView(item) || !isInView(record));
  const childTasks = kind === 'step' ? plan.tasks.filter((item) => item.stepId === id && listed(item)).sort(byStepOrder) : [];
  const childSteps = kind === 'goal' ? plan.steps.filter((item) => item.goalId === id && listed(item)).sort(byPlanOrder) : [];
  // V115 (FR-115-15): what stands beside it under the same parent, in the order of the plan.
  const brothers: (Goal | VisionStep | TaskItem)[] = record.archived ? [] : {
    task: () => plan.tasks.filter((item) => item.stepId === task?.stepId && listed(item)).sort(byStepOrder),
    step: () => plan.steps.filter((item) => item.goalId === step?.goalId && listed(item)).sort(byPlanOrder),
    goal: () => plan.goals.filter((item) => item.dreamId === goal?.dreamId && listed(item)).sort(byStepOrder),
  }[kind]();
  const obstacles = plan.obstacles.filter((item) => !item.archived && (
    kind === 'task' ? item.relatedTaskId === id : kind === 'step' ? item.relatedStepId === id : item.relatedGoalId === id));
  const partners = plan.partners.filter((item) => !item.archived && (
    kind === 'task' ? item.relatedTaskId === id : kind === 'step' ? item.relatedStepId === id : item.relatedGoalId === id));
  const messages = plan.messages.filter((item) => !item.archived && (
    kind === 'task' ? item.relatedTaskId === id : kind === 'goal' ? item.relatedGoalId === id : false));

  /* ---------- activity ---------- */
  const commentTarget = kind === 'goal' ? { type: 'GOAL', id } : step ? { type: 'STEP', id: step.id } : null;
  const comments = commentTarget
    ? plan.comments.filter((comment) => comment.targetType === commentTarget.type && comment.targetId === commentTarget.id)
    : [];
  const entries: ActivityEntry[] = [
    ...(activity?.progress ?? []).map((entry) => ({
      key: `p-${entry.id}`,
      kind: 'progress' as const,
      at: entry.loggedAt,
      content: (
        <>
          <strong>{tr('Progress {before}% → {after}%', { before: Math.round(Number(entry.before)), after: Math.round(Number(entry.after)) })}</strong>
          {entry.note && <span className="record-activity-note">{entry.note}</span>}
        </>
      ),
    })),
    ...(activity?.history ?? []).map((entry, index) => ({
      key: `h-${index}-${entry.changedAt}`,
      kind: 'history' as const,
      at: entry.changedAt,
      content: entry.fromStatus ? (
        <span className="record-activity-move">
          <StatusBadge status={entry.fromStatus} /> <span aria-hidden>→</span><span className="sr-only">{tr('to')}</span> <StatusBadge status={entry.toStatus} />
        </span>
      ) : (
        <span className="record-activity-move">{tr('Created as')} <StatusBadge status={entry.toStatus} /></span>
      ),
    })),
    ...comments.map((comment) => ({
      key: `c-${comment.id}`,
      kind: 'comment' as const,
      at: comment.createdAt,
      content: (
        <>
          <strong>{comment.coachName ?? tr('Your coach')}</strong>
          {kind === 'task' && step && <span className="record-activity-label">{tr('On step {code}', { code: step.code })}</span>}
          <span className="record-activity-note">{comment.body}</span>
        </>
      ),
    })),
  ];
  const tabs: { value: typeof activityTab; label: string }[] = kind === 'task'
    ? [{ value: 'all', label: tr('All') }, { value: 'progress', label: tr('Progress') }, { value: 'history', label: tr('History') }, { value: 'comments', label: tr('Comments') }]
    : [{ value: 'all', label: tr('All') }, { value: 'comments', label: tr('Comments') }];
  const shownEntries = entries
    .filter((entry) => activityTab === 'all' || (activityTab === 'comments' ? entry.kind === 'comment' : entry.kind === activityTab))
    .sort((a, b) => (newestFirst ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at)));

  /* ---------- quick add (opens the existing add flows) ---------- */
  const quickAdd: { label: string; to: string }[] = locked ? [] : kind === 'task' && task
    ? [
        { label: tr('Obstacle'), to: `/obstacles?create=obstacle&taskId=${task.id}&stepId=${task.stepId}&title=${encodeURIComponent(task.title)}` },
        { label: tr('Partner'), to: `/partners?create=partner${goal ? `&relatedGoalId=${goal.id}` : ''}&relatedTaskId=${task.id}` },
        { label: tr('Message'), to: `/communication?create=message${goal ? `&goalId=${goal.id}` : ''}&taskId=${task.id}` },
      ]
    : kind === 'step' && step
      ? [
          { label: tr('Task'), to: `/tasks?create=task&parent=${step.id}` },
          { label: tr('Obstacle'), to: `/obstacles?create=obstacle&stepId=${step.id}&title=${encodeURIComponent(step.title)}` },
          { label: tr('Partner'), to: `/partners?create=partner&relatedGoalId=${step.goalId}&relatedStepId=${step.id}` },
        ]
      : goal
        ? [
            { label: tr('Step'), to: `/steps?create=step&parent=${goal.id}` },
            { label: tr('Partner'), to: `/partners?create=partner&relatedGoalId=${goal.id}` },
            { label: tr('Message'), to: `/communication?create=message&dreamId=${goal.dreamId}&goalId=${goal.id}` },
          ]
        : [];

  /* ---------- Details fields ---------- */
  const detailRows: { label: string; value: ReactNode }[] = [];
  if (createdFrom) {
    detailRows.push({ label: tr('Created from'), value: <FollowUpSourceLink followUp={createdFrom} /> });
  }
  const prioritySelect = (value: Priority, onChange: (next: Priority) => void) => (
    <FormControl size="small" fullWidth>
      <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={value} disabled={locked} onChange={(event) => onChange(event.target.value as Priority)}>
        {PRIORITIES.map((priority) => <MenuItem key={priority} value={priority}>{priorityLabels[priority]}</MenuItem>)}
      </Select>
    </FormControl>
  );
  const dateInput = (label: string, value: string | undefined, onSave: (next: string) => Promise<void>, required = false) => (
    <RecordDateInput key={`${kind}-${(task ?? step ?? goal)?.id}-${label}`} label={label} value={value} disabled={locked}
      required={required} onSave={(next) => onSave(next).catch((caught: unknown) => {
        showToast(caught instanceof Error ? caught.message : tr('Could not save. Please try again.'), { kind: 'error' });
        throw caught;
      })} />
  );
  const save = (fn: () => Promise<void>) => () => {
    fn().catch((caught) => showToast(caught instanceof Error ? caught.message : tr('Could not save. Please try again.'), { kind: 'error' }));
  };

  if (kind === 'task' && task) {
    detailRows.push(
      {
        label: tr('Owner'),
        value: (
          <span className="record-owner">
            <input
              className="record-field-input"
              aria-label={tr('Owner')}
              defaultValue={task.owner}
              key={`owner-${task.owner}`}
              disabled={locked}
              onBlur={(event) => {
                const next = event.target.value.trim();
                if (next && next !== task.owner) save(() => saveTask({ owner: next }))();
                if (!next) event.target.value = task.owner;
              }}
            />
            {!locked && userName && userName !== task.owner && (
              <Button type="button" variant="text" onClick={save(() => saveTask({ owner: userName }))}>{tr('Me')}</Button>
            )}
          </span>
        ),
      },
      { label: tr('Priority'), value: prioritySelect(task.priority, (next) => save(() => saveTask({ priority: next }))()) },
      { label: tr('Start date'), value: dateInput(tr('Start date'), task.startDate, (next) => saveTask({ startDate: next || undefined })) },
      {
        label: tr('Due date'),
        value: (
          <span className="record-due">
            {dateInput(tr('Due date'), task.dueDate, (next) => saveTask({ dueDate: next }), true)}
            <RelativeDate date={task.dueDate} completed={task.status === 'COMPLETED'} />
          </span>
        ),
      },
      {
        label: tr('Progress'),
        value: (
          <span className="record-progress">
            <input
              type="number"
              min={0}
              max={100}
              className="record-field-input record-field-input--short"
              aria-label={tr('Progress %')}
              defaultValue={Math.round(Number(task.progressPercent))}
              key={`progress-${task.progressPercent}`}
              disabled={locked}
              onBlur={(event) => {
                const next = Math.min(100, Math.max(0, Math.round(Number(event.target.value))));
                if (Number.isFinite(next) && next !== Math.round(Number(task.progressPercent))) {
                  save(async () => {
                    await createProgressLog(token, { relatedTaskId: task.id, progressPercentBefore: Number(task.progressPercent), progressPercentAfter: next });
                    await afterSave();
                  })();
                }
              }}
            />
            <span aria-hidden>%</span>
            <ProgressBar value={Number(task.progressPercent)} />
          </span>
        ),
      },
      {
        label: tr('Estimated hours'),
        value: (
          <input type="number" min={0} step={0.5} className="record-field-input record-field-input--short" aria-label={tr('Estimated hours')}
            defaultValue={task.estimatedHours ?? ''} key={`est-${task.estimatedHours}`} disabled={locked}
            onBlur={(event) => {
              const next = event.target.value === '' ? undefined : Number(event.target.value);
              if (next !== task.estimatedHours) save(() => saveTask({ estimatedHours: next }))();
            }} />
        ),
      },
      {
        label: tr('Actual hours'),
        value: (
          <input type="number" min={0} step={0.5} className="record-field-input record-field-input--short" aria-label={tr('Actual hours')}
            defaultValue={task.actualHours ?? ''} key={`act-${task.actualHours}`} disabled={locked}
            onBlur={(event) => {
              const next = event.target.value === '' ? undefined : Number(event.target.value);
              if (next !== task.actualHours) save(() => saveTask({ actualHours: next }))();
            }} />
        ),
      },
    );
    if (task.status === 'BLOCKED') {
      detailRows.push({
        label: tr('Blocker reason'),
        value: <InlineEditText label={tr('Blocker reason')} value={task.blockerReason ?? ''} required multiline readOnly={locked} onSave={(next) => saveTask({ blockerReason: next })} />,
      });
    }
    detailRows.push(...taskExtraRows(task, locked, save, saveTask));
  } else if (kind === 'step' && step) {
    detailRows.push(
      { label: tr('Sequence'), value: <span>{step.sequenceNumber}</span> },
      {
        label: tr('Complex'),
        value: (
          <span className="record-complex">
            <select className="record-field-input" aria-label={tr('Complex')} value={step.complex ? 'yes' : 'no'} disabled={locked}
              onChange={(event) => save(() => saveStep({ complex: event.target.value === 'yes' }))()}>
              <option value="no">{tr('No')}</option>
              <option value="yes">{tr('Yes')}</option>
            </select>
            {step.complex && childTasks.length === 0 && (
              <span className="record-hint">{tr('This step is complex. Break it into tasks.')}</span>
            )}
          </span>
        ),
      },
      { label: tr('Priority'), value: prioritySelect(step.priority, (next) => save(() => saveStep({ priority: next }))()) },
      // V72.1 (FR-72.1-35): the start date, beside the target date.
      { label: tr('Start date'), value: dateInput(tr('Start date'), step.startDate ?? undefined, (next) => saveStep({ startDate: next || null })) },
      { label: tr('Target date'), value: dateInput(tr('Target date'), step.targetDate, (next) => saveStep({ targetDate: next || undefined })) },
      {
        label: tr('Progress'),
        value: <RecordProgress token={token} kind="step" record={step} plan={plan} locked={locked} onChanged={() => afterSave()} />,
      },
      // V134 (FR-134-25): never on a page for somebody else.
      ...(readOnly ? [] : [{ label: tr('Estimated cost'), value: <StepCostLine key={step.id} token={token} stepId={step.id} locked={locked} /> }]),
      ...stepExtraRows(step, locked, save, saveStep),
    );
  } else if (goal) {
    detailRows.push(
      { label: tr('Dream'), value: dream ? <PlaceLink to={`/dreams/${dream.id}?edit=dream`}>{dream.title}</PlaceLink> : <span>—</span> },
      { label: tr('Priority'), value: prioritySelect(goal.priority, (next) => save(() => saveGoal({ priority: next }))()) },
      // V72.1 (FR-72.1-35): the start date, beside the target date.
      { label: tr('Start date'), value: dateInput(tr('Start date'), goal.startDate ?? undefined, (next) => saveGoal({ startDate: next || null })) },
      { label: tr('Target date'), value: dateInput(tr('Target date'), goal.targetDate, (next) => saveGoal({ targetDate: next || undefined })) },
      {
        label: tr('Progress'),
        value: <RecordProgress token={token} kind="goal" record={goal} plan={plan} locked={locked} onChanged={() => afterSave()} />,
      },
      // V134 (FR-134-28)
      ...(readOnly || !dream ? [] : [{ label: tr('What the steps cost'), value: <GoalCostLine key={goal.id} token={token} dreamId={dream.id} goalId={goal.id} /> }]),
      ...goalExtraRows(goal, locked, save, saveGoal),
    );
  }

  const statusLabel = workStatusLabels[status] ?? status;
  const timestamps = record as { createdAt?: string; updatedAt?: string };

  return (
    <RecordKeyContext.Provider value={`${kind}-${id}`}>
    <article className={`record-detail record-detail--${variant}`} aria-label={`${kindLabel} ${record.code}`}>
      <header className="record-topbar">
        <nav aria-label={tr('Breadcrumb')} className="record-breadcrumbs">
          <ol>
            {area && <li><PlaceLink to={`/vision-areas?edit=${area.id}`}>{area.name}</PlaceLink></li>}
            {dream && <li><PlaceLink to={`/dreams/${dream.id}?edit=dream`}>{dream.title}</PlaceLink></li>}
            {goal && kind !== 'goal' && <li><PlaceLink from={record.code} to={recordPath('goal', goal.id)}>{goal.title}</PlaceLink></li>}
            {step && kind === 'task' && <li><PlaceLink from={record.code} to={recordPath('step', step.id)}><RecordCode code={step.code} /></PlaceLink></li>}
            <li aria-current="page"><RecordCode code={record.code} /></li>
          </ol>
        </nav>
        <div className="record-actions">
          <Tooltip title={tr('Copy link')}>
            <IconButton size="small" aria-label={tr('Copy link')} onClick={() => void copyLink()}><Copy size={ICON_SIZE.control} /></IconButton>
          </Tooltip>
          {variant === 'drawer' && (
            <Tooltip title={tr('Full screen')}>
              <IconButton size="small" aria-label={tr('Full screen')} component={Link} to={recordPath(kind, id)}><Maximize2 size={ICON_SIZE.control} /></IconButton>
            </Tooltip>
          )}
          {!readOnly && (
            <>
              <Tooltip title={tr('More actions')}>
                <IconButton size="small" aria-label={tr('More actions')} aria-haspopup="menu" onClick={(event) => setMoreMenu(event.currentTarget)}><MoreHorizontal size={ICON_SIZE.control} /></IconButton>
              </Tooltip>
              <Menu anchorEl={moreMenu} open={Boolean(moreMenu)} onClose={() => setMoreMenu(null)}>
                {stuckRecord && (
                  <MenuItem onClick={() => { setMoreMenu(null); setGettingHelp(true); }}>{tr(STUCK_ACTIONS.getHelp)}</MenuItem>
                )}
                {task && canBreakDown(task) && (
                  <MenuItem onClick={() => { setMoreMenu(null); setBreakingDown(true); }}>{tr(STUCK_ACTIONS.breakDown)}</MenuItem>
                )}
                {!record.archived && (
                  <MenuItem onClick={() => { setMoreMenu(null); setMoving(true); }}>{tr('Move to…')}</MenuItem>
                )}
                {!record.archived && (
                  <MenuItem onClick={() => { setMoreMenu(null); mover.open({ kind: kind.toUpperCase() as 'GOAL' | 'STEP' | 'TASK', id, title: record.title }); }}>
                    {tr('Move dates…')}
                  </MenuItem>
                )}
                <MenuItem onClick={() => void archiveOrRestore()}>{record.archived ? tr('Restore') : tr('Archive')}</MenuItem>
              </Menu>
            </>
          )}
          {variant === 'drawer' && onClose && (
            <Tooltip title={tr('Close')}>
              <IconButton size="small" aria-label={tr('Close')} onClick={onClose}><X size={ICON_SIZE.control} /></IconButton>
            </Tooltip>
          )}
        </div>
      </header>

      {!readOnly && (
        <RecordWay kind={kind} id={id} code={record.code} brothers={brothers} dreamId={dream?.id} inDrawer={variant === 'drawer'}>
          {isInView(record) && <VisibilityControl kind={PLAN_RECORD_KIND[kind]} record={record} onChanged={load} />}
        </RecordWay>
      )}
      {!readOnly && !isInView(record) && <HiddenBanner kind={PLAN_RECORD_KIND[kind]} record={record} onChanged={load} />}

      {/* V71 (FR-71-20): on a phone the drawer's main action stays at the bottom, in reach. */}
      {variant === 'drawer' && !readOnly && !locked && !record.archived && (stuckRecord || status !== 'COMPLETED') && (
        <div className="record-phone-bar" data-testid="record-phone-bar">
          {stuckRecord ? (
            <Button type="button" onClick={() => setGettingHelp(true)}>{tr(STUCK_ACTIONS.getHelp)}</Button>
          ) : (
            <Button type="button" onClick={() => void changeStatus('COMPLETED')}>{tr('Mark complete')}</Button>
          )}
          {onClose && <Button type="button" variant="secondary" onClick={onClose}>{tr('Close')}</Button>}
        </div>
      )}

      {record.archived && (
        <div className="record-banner" role="status">
          {tr('This {kind} is archived.', { kind: kindLabel.toLowerCase() })}
          {!readOnly && <Button type="button" variant="secondary" onClick={() => void archiveOrRestore()}>{tr('Restore')}</Button>}
        </div>
      )}

      {!readOnly && !record.archived && dream && kind !== 'task' && (
        <ArchivedBelowNotice key={`${kind}-${id}`} token={token} kind={kind === 'goal' ? 'GOAL' : 'STEP'} id={id} dreamId={dream.id} onChanged={() => afterSave()} />
      )}
      {archiveAsk !== null && (
        <ConfirmDialog title={tr('Confirm archive')} message={archiveAsk} confirmLabel={tr('Archive')} busyLabel={tr('Archiving...')}
          onConfirm={archiveNow} onClose={() => setArchiveAsk(null)} />
      )}

      <div className="record-columns">
        <section className="record-main" aria-label={tr('Details of the {kind}', { kind: kindLabel.toLowerCase() })}>
          <InlineEditText
            as="h1"
            label={tr('Title')}
            value={record.title}
            required
            maxLength={220}
            readOnly={locked}
            onSave={(next) => (kind === 'task' ? saveTask({ title: next }) : kind === 'step' ? saveStep({ title: next }) : saveGoal({ title: next }))}
          />
          {quickAdd.length > 0 && (
            <div className="record-quick-add" role="group" aria-label={tr('Add to this {kind}', { kind: kindLabel.toLowerCase() })}>
              {quickAdd.map((item) => (
                <PlaceLink key={item.label} className="record-quick-add-link" from={record.code} to={item.to}><Plus size={ICON_SIZE.inline} aria-hidden /> {item.label}</PlaceLink>
              ))}
            </div>
          )}
          <section className="record-section">
            <h2>{tr('Description')}</h2>
            <InlineEditText
              label={tr('Description')}
              value={record.description ?? ''}
              multiline
              maxLength={3000}
              readOnly={locked}
              onSave={(next) => (kind === 'task' ? saveTask({ description: next }) : kind === 'step' ? saveStep({ description: next }) : saveGoal({ description: next }))}
            />
          </section>
          {kind === 'task' && task && (
            <section className="record-section">
              <h2>{tr('Next action')}</h2>
              <InlineEditText label={tr('Next action')} value={task.nextAction ?? ''} multiline readOnly={locked} onSave={(next) => saveTask({ nextAction: next })} />
            </section>
          )}
          {kind === 'task' && task && <TaskChecklist token={token} taskId={task.id} readOnly={locked} />}
          {kind === 'goal' && goal && (
            <section className="record-section">
              <h2>{tr("How you'll know it's done")}</h2>
              <InlineEditText label={tr("How you'll know it's done")} value={goal.successCriteria ?? ''} multiline readOnly={locked} onSave={(next) => saveGoal({ successCriteria: next })} />
              <GoalSetbacksLine token={token} goalId={goal.id} />
            </section>
          )}

          {(childTasks.length > 0 || childSteps.length > 0 || (kind === 'task' && obstacles.length > 0)) && (
            <section className="record-section">
              <h2>{kind === 'step' ? tr('Tasks') : kind === 'goal' ? tr('Steps') : tr('Obstacles on this task')}</h2>
              <table className="record-children">
                <thead>
                  <tr>
                    {kind === 'goal' && <th scope="col">{tr('No.')}</th>}
                    {kind !== 'task' && <th scope="col">{tr('Code')}</th>}
                    <th scope="col">{tr('Title')}</th>
                    <th scope="col">{tr('Status')}</th>
                    {kind !== 'task' && <th scope="col">{tr('Owner')}</th>}
                    {kind !== 'task' && <th scope="col">{kind === 'step' ? tr('Due date') : tr('Target date')}</th>}
                    <th scope="col">{kind === 'task' ? tr('Severity') : tr('Progress')}</th>
                  </tr>
                </thead>
                <tbody>
                  {childTasks.map((child) => (
                    <tr key={child.id}>
                      <td><RecordCode code={child.code} /></td>
                      <td><PlaceLink from={record.code} to={recordPath('task', child.id)}>{child.title}</PlaceLink></td>
                      <td><StatusBadge status={child.status} /></td>
                      <td><OwnerInitials owner={child.owner} /></td>
                      <td><RelativeDate date={child.dueDate} completed={child.status === 'COMPLETED'} /></td>
                      <td><ProgressBar value={Number(child.progressPercent)} /></td>
                    </tr>
                  ))}
                  {childSteps.map((child, at) => (
                    <tr key={child.id}>
                      <td>{at + 1}</td>
                      <td><RecordCode code={child.code} /></td>
                      <td><PlaceLink from={record.code} to={recordPath('step', child.id)}>{child.title}</PlaceLink></td>
                      <td><StatusBadge status={child.status} /></td>
                      <td>{child.owner ? <OwnerInitials owner={child.owner} /> : '—'}</td>
                      <td>{child.targetDate ? <RelativeDate date={child.targetDate} completed={child.status === 'COMPLETED'} /> : '—'}</td>
                      <td><ProgressBar value={Number(child.progressPercent)} /></td>
                    </tr>
                  ))}
                  {kind === 'task' && obstacles.map((child) => (
                    <tr key={child.id}>
                      <td><PlaceLink from={record.code} to={`/obstacles/${child.id}`}>{child.title}</PlaceLink></td>
                      <td><StatusBadge status={child.status} /></td>
                      <td>{severityLabels[child.severity] ?? child.severity} · {obstacleHelpLine(child.helpers ?? [])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="record-section record-activity">
            <div className="record-activity-head">
              <h2>{tr('Activity')}</h2>
              <div role="tablist" aria-label={tr('Activity')} className="record-tabs">
                {tabs.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={activityTab === tab.value}
                    className={`record-tab${activityTab === tab.value ? ' record-tab--active' : ''}`}
                    onClick={() => setActivityTab(tab.value)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Button type="button" variant="text" onClick={() => setNewestFirst((value) => !value)}>
                {newestFirst ? tr('Newest first') : tr('Oldest first')}
              </Button>
            </div>
            {shownEntries.length === 0 ? (
              <p className="record-empty">{tr('Nothing here yet.')}</p>
            ) : (
              <ol className="record-activity-list">
                {shownEntries.map((entry) => (
                  <li key={entry.key} className={`record-activity-item record-activity-item--${entry.kind}`}>
                    <div className="record-activity-body">{entry.content}</div>
                    <time dateTime={entry.at} title={exactTime(entry.at)} className="record-activity-time">{relativeInstant(entry.at)}</time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </section>

        <aside className="record-side" aria-label={tr('Status and fields')}>
          <div className="record-status">
            {readOnly ? (
              <StatusBadge status={status} bold />
            ) : (
              <>
                <button
                  type="button"
                  className="record-status-button"
                  aria-haspopup="menu"
                  aria-label={tr('Status: {status}. Change status', { status: statusLabel })}
                  onClick={(event) => setStatusMenu(event.currentTarget)}
                  disabled={locked}
                >
                  {lozenges ? <Lozenge label={statusLabel} family={statusFamily(status)} bold mode={resolvedMode} highContrast={settings.highContrast} /> : <StatusBadge status={status} />}
                  <ChevronDown size={ICON_SIZE.inline} aria-hidden />
                </button>
                <Menu anchorEl={statusMenu} open={Boolean(statusMenu)} onClose={() => setStatusMenu(null)}>
                  {WORK_STATUSES.filter((option) => option !== status).map((option) => (
                    <MenuItem key={option} onClick={() => void changeStatus(option)}>{workStatusLabels[option]}</MenuItem>
                  ))}
                </Menu>
              </>
            )}
            <PriorityBadge priority={record.priority} />
          </div>

          <section className="record-panel">
            <h2>
              <button type="button" className="record-panel-toggle" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((open) => !open)}>
                {detailsOpen ? <ChevronDown size={ICON_SIZE.inline} aria-hidden /> : <ChevronRight size={ICON_SIZE.inline} aria-hidden />} {tr('Details')}
              </button>
            </h2>
            {detailsOpen && (
              <dl className="record-fields">
                {detailRows.map((row) => (
                  <div key={row.label} className="record-field">
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {/* V115 (FR-115-24): on a task they stand in the main column already. */}
          {kind !== 'task' && (
            <section className="record-panel">
              <h2>
                <button type="button" className="record-panel-toggle" aria-expanded={obstaclesOpen} onClick={() => setObstaclesOpen((open) => !open)}>
                  {obstaclesOpen ? <ChevronDown size={ICON_SIZE.inline} aria-hidden /> : <ChevronRight size={ICON_SIZE.inline} aria-hidden />} {tr('Obstacles')}
                  <span className="record-count">{obstacles.length}</span>
                </button>
              </h2>
              {obstaclesOpen && (
                obstacles.length === 0 ? <p className="record-empty">{tr('No obstacles.')}</p> : (
                  <ul className="record-panel-list">
                    {obstacles.map((obstacle) => (
                      <li key={obstacle.id}>
                        <PlaceLink from={record.code} to={`/obstacles/${obstacle.id}`}>{obstacle.title}</PlaceLink>
                        <span className="record-panel-meta">
                          {severityLabels[obstacle.severity] ?? obstacle.severity} · {obstacleHelpLine(obstacle.helpers ?? [])}
                        </span>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </section>
          )}

          <section className="record-panel">
            <h2>
              <button type="button" className="record-panel-toggle" aria-expanded={partnersOpen} onClick={() => setPartnersOpen((open) => !open)}>
                {partnersOpen ? <ChevronDown size={ICON_SIZE.inline} aria-hidden /> : <ChevronRight size={ICON_SIZE.inline} aria-hidden />} {tr('Partners and messages')}
                <span className="record-count">{partners.length + messages.length}</span>
              </button>
            </h2>
            {partnersOpen && (
              partners.length + messages.length === 0 ? <p className="record-empty">{tr('No partners or messages linked.')}</p> : (
                <ul className="record-panel-list">
                  {partners.map((partner) => (
                    <li key={`p-${partner.id}`}>
                      <PlaceLink from={record.code} to={`/partners/${partner.id}`}>{partner.name}</PlaceLink>
                      <span className="record-panel-meta">{stageWords(partner.status)}</span>
                    </li>
                  ))}
                  {messages.map((message) => (
                    <li key={`m-${message.id}`}>
                      <PlaceLink from={record.code} to={`/communication/${message.id}`}>{message.subject || tr('Message')}</PlaceLink>
                      <span className="record-panel-meta">
                        {communicationStatusLabels[message.status] ?? message.status}
                        {message.followUpDate && <> · {tr('Follow up')} <RelativeDate date={message.followUpDate} /></>}
                      </span>
                    </li>
                  ))}
                </ul>
              )
            )}
          </section>

          {(timestamps.createdAt || timestamps.updatedAt) && (
            <p className="record-audit">
              {timestamps.createdAt && <span title={exactTime(timestamps.createdAt)}>{tr('Created {date}', { date: formatDate(new Date(timestamps.createdAt)) })}</span>}
              {timestamps.createdAt && timestamps.updatedAt && ' · '}
              {timestamps.updatedAt && <span title={exactTime(timestamps.updatedAt)}>{tr('Updated {when}', { when: relativeInstant(timestamps.updatedAt) })}</span>}
            </p>
          )}
        </aside>
      </div>

      {blockerFor !== null && (
        <BlockerReasonDialog initial={blockerFor} onCancel={() => setBlockerFor(null)} onSave={saveBlocked} />
      )}
      {leavingBlocked && task && (
        <WhatChangedDialog taskTitle={task.title} onCancel={() => setLeavingBlocked(null)}
          onSubmit={(note) => leaveBlocked(leavingBlocked, note)} />
      )}
      {moving && (
        <MoveToDialog item={{ kind, id, title: record.title, parentId: task?.stepId ?? (kind === 'step' ? goal?.id : dream?.id) ?? 0 }} plan={plan}
          onClose={() => setMoving(false)}
          onPick={(target) => { setMoving(false); void moveTo(target.id); }} />
      )}
      {breakingDown && task && (
        <BreakDownDialog token={token} task={task} onClose={() => setBreakingDown(false)}
          onSaved={() => { setBreakingDown(false); void afterSave(); }} />
      )}
      {gettingHelp && stuckRecord && (
        <GetHelpWindow token={token} fromTask={kind === 'task' ? task : null} fromStep={kind === 'step' ? step : null}
          defaultOwner={user?.fullName ?? ''} onClose={() => setGettingHelp(false)} onChanged={() => void afterSave()} />
      )}
      {energyNudge.dialog}
      {confirmGoalComplete && (
        <ConfirmDialog
          title={tr('Complete this goal anyway?')}
          message={tr('Some steps of this goal are not completed yet. Mark the goal completed anyway? This is a manual override.')}
          confirmLabel={tr('Complete anyway')}
          busyLabel={tr('Saving...')}
          onConfirm={completeGoalAnyway}
          onClose={() => setConfirmGoalComplete(false)}
        />
      )}
      {mover.window}
    </article>
    </RecordKeyContext.Provider>
  );
}

import { useAuth } from '../../context/AuthContext';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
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
import { AlignLeft, ChevronDown, ChevronRight, Copy, Maximize2, MessagesSquare, Minimize2, MoreHorizontal, Plus, X } from 'lucide-react';
import { applyRecordChanges, type RecordKind as ChangeKind } from '../../api/recordChangeApi';
import { refusalText } from '../../utils/recordChanges';
import { fetchAllPages } from '../../api/apiClient';
import { listMyCoachComments } from '../../api/cohortApi';
import { listDreams } from '../../api/dreamApi';
import { listGoals, setGoalProgress, updateGoal, updateGoalStatus, archiveGoal } from '../../api/goalApi';
import { listObstacles } from '../../api/obstacleApi';
import { createProgressLog } from '../../api/progressLogApi';
import { listSteps, setStepProgress, updateStep, updateStepStatus, archiveStep } from '../../api/stepApi';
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
import { GoalsIcon, StepsIcon, TasksIcon } from '../common/concept-icons';
import { RecordCode } from '../common/RecordCode';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { InlineEditText } from './InlineEditText';
import { RecordProgress } from './RecordProgress';
import { GoalCostLine } from '../money/GoalCostLine';
import { StepCostLine } from '../money/StepCostLine';
import { RecordWay } from './RecordWay';
import { RecordKeyContext } from './useKeptText';
import { goalExtraRows, stepSupportRows, taskExtraRows, type Row } from './planFields';
import { GapCard } from './GapCard';
import { ProgressSlider } from './ProgressSlider';
import { RecordFooter } from './RecordFooter';
import { RecordNote } from './RecordNote';
import { archivePlanComment, createPlanComment, listPlanComments, restorePlanComment, type PlanComment } from '../../api/planCommentApi';
import { RequiredInput } from './RequiredInput';
import { recordSheet, recordText } from './recordCopy';
import { useRecordDraft } from './useRecordDraft';
import { useRecordLook, RecordTheme } from './RecordLook';
import { useDialogAction } from '../../hooks/useDialogAction';
import { saveBlob } from '../../utils/saveBlob';
import './record-window.css';
import { usePageTitle } from '../../hooks/usePageTitle';
import { askServer, failureText } from '../../utils/formErrors';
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
/** How long the Undo offer stays, as on the Timeline. */
const UNDO_MS = 10_000;
const KIND_ICONS = { goal: GoalsIcon, step: StepsIcon, task: TasksIcon };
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

/** What was changed in the window of a record of any of the three kinds. */
type Changes = Partial<TaskItem & VisionStep & Goal>;

type ActivityEntry = { key: string; kind: 'progress' | 'history' | 'comment'; at: string; content: ReactNode; own?: PlanComment };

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
 * BRD 41 §5.1, V135 — the record detail for a task, step or goal: a top bar
 * (breadcrumbs and actions), a main column for what the record is and what
 * happened, a side column of cards for its fields, and a footer that is always
 * in view. It is a layout, so it works in every interface style (D-41-11).
 *
 * V135 (FR-135-10): changed fields are kept together and sent by Save changes.
 * The status, and what stands under the record, are saved at once.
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
  expanded = false,
  onExpand,
  closeGuard,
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
  /** The drawer has its full width. */
  expanded?: boolean;
  onExpand?: () => void;
  /** Gets the drawer's way to close: it asks first when something is not saved. */
  closeGuard?: RefObject<(() => void) | null>;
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
  const [ownComments, setOwnComments] = useState<PlanComment[]>([]);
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
  const [supportOpen, setSupportOpen] = useState(true);
  // V135: the person's own choice to look only, so that nothing is changed by accident.
  const [viewing, setViewing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const saving = useDialogAction();
  const look = useRecordLook();
  const article = useRef<HTMLElement>(null);

  const loadActivity = useCallback(async () => {
    if (kind === 'task') setActivity(await getTaskActivity(token, id).catch(() => ({ progress: [], history: [] })));
    // V138 (D-138-1): they are for their writer only, so a coach's view does not ask for them.
    else if (!readOnly) setOwnComments(await soft(listPlanComments(token, PLAN_RECORD_KIND[kind], id)));
  }, [token, kind, id, readOnly]);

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
  const locked = readOnly || viewing || Boolean(record?.archived);

  /** V135: the record as it is on the screen: what is saved, with the changes that are not. */
  const draft = useRecordDraft<TaskItem & VisionStep & Goal>(`${kind}-${id}`, record as (TaskItem & VisionStep & Goal) | null, readOnly || Boolean(record?.archived));
  const { changes, change, dirty } = draft;
  const shown = record ? { ...record, ...changes } as TaskItem & VisionStep & Goal : null;

  // Leaving with changes: they stay in this tab, and the person is told (FR-135-13).
  const leaving = useRef<string | null>(null);
  useEffect(() => { leaving.current = dirty && record ? record.code : null; }, [dirty, record]);
  useEffect(() => () => {
    if (leaving.current) showToast(tr('The changes to {code} are not saved yet. Open it again to go on.', { code: leaving.current }), { key: 'record-draft' });
  }, [showToast]);

  /** Cancel, Close, Escape and a press outside ask before changes are lost (FR-135-14). */
  function leave() {
    if (dirty) setDiscarding(true);
    else onClose?.();
  }
  useEffect(() => {
    if (!closeGuard) return undefined;
    closeGuard.current = leave;
    return () => { closeGuard.current = null; };
  });

  function discard() {
    leaving.current = null;
    draft.discard();
    saving.close();
    setDiscarding(false);
    onClose?.();
  }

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
  async function sendOneField(recordKind: ChangeKind, saved: { id: number; priority: Priority; date?: string }, fields: object) {
    const [name, ...others] = Object.keys(fields);
    if (others.length > 0 || !['priority', 'dueDate', 'targetDate'].includes(name)) return false;
    const field = name === 'priority' ? 'PRIORITY' as const : 'DATE' as const;
    const to = (fields as Record<string, string | undefined>)[name] || null;
    const from = (field === 'PRIORITY' ? saved.priority : saved.date) ?? null;
    const [result] = await applyRecordChanges(token, [{ kind: recordKind, id: saved.id, field, from, to }]);
    if (!result.saved) throw new Error(result.reason ?? refusalText(result, (value) => value));
    return true;
  }

  async function sendFields(fields: Changes) {
    if (kind === 'task' && task) {
      if (await sendOneField('TASK', { id: task.id, priority: task.priority, date: task.dueDate }, fields)) return;
      const request = taskRequest({ ...task, ...fields });
      // V68 GM-FR-02: the planned week is sent only when it is the change ('' clears it).
      if ('plannedWeek' in fields) request.plannedWeek = fields.plannedWeek ?? '';
      await updateTask(token, task.id, request);
    } else if (kind === 'step' && step) {
      if (await sendOneField('STEP', { id: step.id, priority: step.priority, date: step.targetDate }, fields)) return;
      await updateStep(token, step.id, stepRequest({ ...step, ...fields }));
    } else if (goal) {
      if (await sendOneField('GOAL', { id: goal.id, priority: goal.priority, date: goal.targetDate }, fields)) return;
      await updateGoal(token, goal.id, goalRequest({ ...goal, ...fields }));
    }
  }

  async function sendProgress(percent: number) {
    if (kind === 'task' && task) {
      await createProgressLog(token, { relatedTaskId: task.id, progressPercentBefore: Number(task.progressPercent), progressPercentAfter: percent });
    } else await (kind === 'step' ? setStepProgress : setGoalProgress)(token, id, percent);
  }

  /**
   * V135 (FR-135-10): the fields go in one request. The progress has its own, sent last: 100% completes a task, which
   * the other request would take back. What was saved is no longer a change, also when the second one is refused.
   */
  async function send({ progressPercent, ...fields }: Changes) {
    let sent: Changes = {};
    try {
      if (Object.keys(fields).length > 0) {
        await sendFields(fields);
        sent = fields;
      }
      if (progressPercent !== undefined && progressPercent !== null) {
        await sendProgress(Number(progressPercent));
        sent = { ...sent, progressPercent };
      }
    } finally {
      // Read first, so that the old values are not seen in between; also after a refusal, to show what is saved now.
      await afterSave();
      draft.sent(sent);
    }
  }

  /** The send of the latest render, so that Undo works on the record as it is now. */
  const latestSend = useRef(send);
  useEffect(() => { latestSend.current = send; });

  async function saveChanges() {
    // A date that cannot be right is shown at its field, and nothing is sent.
    const wrong = article.current?.querySelector<HTMLElement>('.record-columns [aria-invalid="true"]');
    if (wrong) {
      wrong.focus();
      return;
    }
    if (!record || !dirty) return;
    const next = Object.fromEntries(Object.entries(changes)
      .map(([name, value]) => [name, typeof value === 'string' ? value.trim() : value])) as Changes;
    const before = Object.fromEntries(Object.keys(next).map((name) => [name, record[name as keyof typeof record]])) as Changes;
    if (!await saving.run(() => send(next), tr('Could not save. Please try again.'))) return;
    showToast(tr('Changes saved.'), {
      duration: UNDO_MS, key: `record-${kind}-${id}`,
      action: {
        label: tr('Undo'),
        onClick: () => {
          latestSend.current(before).catch((caught: unknown) => showToast(failureText(caught, tr('Could not save. Please try again.')), { kind: 'error' }));
        },
      },
    });
    // FR-34.4: a DRAIN task that tips its week over the limit gets a prompt; it never blocks the save.
    if (task && plan && ('energyDemand' in next || 'dueDate' in next)) {
      const { dueDate, energyDemand } = { ...task, ...next };
      energyNudge.maybeNudge(dueDate, energyDemand, task.id, plan.tasks);
    }
  }

  async function addNote(note: string) {
    if (kind !== 'task') {
      await createPlanComment(token, { place: PLAN_RECORD_KIND[kind], recordId: id, body: note });
      await loadActivity();
      return;
    }
    if (!task) return;
    const percent = Number(task.progressPercent);
    await createProgressLog(token, { relatedTaskId: task.id, progressPercentBefore: percent, progressPercentAfter: percent, note });
    await loadActivity();
  }

  /** V138 (FR-138-03): removed with one press; Undo brings it back. */
  async function removeComment(comment: PlanComment) {
    const failed = (caught: unknown) => showToast(failureText(caught, tr('Could not save. Please try again.')), { kind: 'error' });
    const bringBack = () => restorePlanComment(token, comment.id).then(loadActivity).catch(failed);
    try {
      await archivePlanComment(token, comment.id);
      await loadActivity();
      showToast(tr('Comment removed.'), { duration: UNDO_MS, key: `comment-${comment.id}`, action: { label: tr('Undo'), onClick: () => void bringBack() } });
    } catch (caught) {
      failed(caught);
    }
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

  async function copyDetails() {
    setMoreMenu(null);
    if (!shown) return;
    try {
      await navigator.clipboard.writeText(recordText(recordSheet(kind, shown, [area?.name, dream?.title, kind === 'goal' ? undefined : goal?.title])));
      showToast(tr('Details copied.'));
    } catch {
      showToast(tr('Could not copy.'), { kind: 'error' });
    }
  }

  function exportDetails() {
    setMoreMenu(null);
    if (!shown) return;
    const sheet = recordSheet(kind, shown, [area?.name, dream?.title, kind === 'goal' ? undefined : goal?.title]);
    saveBlob(new Blob([JSON.stringify(sheet, null, 2)], { type: 'application/json' }), `${shown.code}.json`);
  }

  function reviewGap() {
    setSupportOpen(true);
    setTimeout(() => article.current?.querySelector<HTMLElement>('.record-support select')?.focus(), 0);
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
  if (!record || !shown) {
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
      // The same number before and after: it is a note.
      kind: Number(entry.before) === Number(entry.after) && entry.note ? 'comment' as const : 'progress' as const,
      at: entry.loggedAt,
      content: Number(entry.before) === Number(entry.after) && entry.note ? (
        <>
          <strong>{tr('Note')}</strong>
          <span className="record-activity-note">{entry.note}</span>
        </>
      ) : (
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
    ...ownComments.filter((comment) => comment.recordId === id && comment.place === commentTarget?.type).map((comment) => ({
      key: `o-${comment.id}`,
      kind: 'comment' as const,
      at: comment.createdAt,
      own: comment,
      content: (
        <>
          <strong>{tr('You')}</strong>
          <span className="record-activity-note">{comment.body}</span>
        </>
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
  const detailRows: Row[] = [];
  if (createdFrom) {
    detailRows.push({ label: tr('Created from'), value: <FollowUpSourceLink followUp={createdFrom} /> });
  }
  const priorityRow: Row = {
    label: tr('Priority'),
    value: (
      <FormControl size="small" fullWidth>
        <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={shown.priority} disabled={locked}
          onChange={(event) => change({ priority: event.target.value as Priority })}>
          {PRIORITIES.map((priority) => <MenuItem key={priority} value={priority}>{priorityLabels[priority]}</MenuItem>)}
        </Select>
      </FormControl>
    ),
  };
  const dateInput = (label: string, name: 'startDate' | 'dueDate' | 'targetDate', required = false) => (
    <RecordDateInput label={label} value={shown[name]} disabled={locked} required={required}
      onChange={(next) => change({ [name]: next || undefined })} />
  );
  const startRow: Row = { label: tr('Start date'), value: dateInput(tr('Start date'), 'startDate') };
  const targetRow: Row = { label: tr('Target date'), value: dateInput(tr('Target date'), 'targetDate') };
  const hoursRow = (label: string, name: 'estimatedHours' | 'actualHours'): Row => ({
    label,
    value: (
      <input type="number" min={0} step={0.5} className="record-field-input record-field-input--short" aria-label={label}
        value={shown[name] ?? ''} disabled={locked}
        onChange={(event) => change({ [name]: event.target.value === '' ? undefined : Number(event.target.value) })} />
    ),
  });
  const ownerRow: Row = {
    label: tr('Owner'),
    value: (
      <span className="record-owner">
        <RequiredInput label={tr('Owner')} value={shown.owner ?? ''} disabled={locked} onChange={(owner) => change({ owner })} />
        {!locked && userName && userName !== shown.owner && (
          <Button type="button" variant="text" onClick={() => change({ owner: userName })}>{tr('Me')}</Button>
        )}
      </span>
    ),
  };
  const progressRow = (value: ReactNode): Row => ({ label: tr('Progress'), value });

  if (kind === 'task') {
    detailRows.push(
      ownerRow,
      priorityRow,
      startRow,
      {
        label: tr('Due date'),
        value: (
          <span className="record-due">
            {dateInput(tr('Due date'), 'dueDate', true)}
            <RelativeDate date={shown.dueDate} completed={status === 'COMPLETED'} />
          </span>
        ),
      },
      progressRow(<ProgressSlider value={Number(shown.progressPercent)} disabled={locked} onChange={(progressPercent) => change({ progressPercent })} />),
      hoursRow(tr('Estimated hours'), 'estimatedHours'),
      hoursRow(tr('Actual hours'), 'actualHours'),
    );
    if (status === 'BLOCKED') {
      detailRows.push({
        label: tr('Blocker reason'),
        wide: true,
        value: <InlineEditText label={tr('Blocker reason')} value={shown.blockerReason ?? ''} required readOnly={locked} rows={2} onChange={(blockerReason) => change({ blockerReason })} />,
      });
    }
    detailRows.push(...taskExtraRows(shown, locked, change));
  } else if (kind === 'step') {
    detailRows.push(
      ownerRow,
      priorityRow,
      { label: tr('Sequence'), value: <span>{shown.sequenceNumber}</span> },
      {
        label: tr('Complex'),
        value: (
          <span className="record-complex">
            <select className="record-field-input" aria-label={tr('Complex')} value={shown.complex ? 'yes' : 'no'} disabled={locked}
              onChange={(event) => change({ complex: event.target.value === 'yes' })}>
              <option value="no">{tr('No')}</option>
              <option value="yes">{tr('Yes')}</option>
            </select>
            {shown.complex && childTasks.length === 0 && (
              <span className="record-hint">{tr('This step is complex. Break it into tasks.')}</span>
            )}
          </span>
        ),
      },
      startRow,
      targetRow,
      progressRow(<RecordProgress token={token} kind="step" record={shown} plan={plan} locked={locked}
        onChange={(progressPercent) => change({ progressPercent })} onChanged={() => afterSave()} />),
      // V134 (FR-134-25): never on a page for somebody else.
      ...(step && !readOnly ? [{ label: tr('Estimated cost'), value: <StepCostLine key={step.id} token={token} stepId={step.id} locked={locked} />, wide: true }] : []),
    );
  } else {
    detailRows.push(
      { label: tr('Dream'), value: dream ? <PlaceLink to={`/dreams/${dream.id}?edit=dream`}>{dream.title}</PlaceLink> : <span>—</span> },
      priorityRow,
      startRow,
      targetRow,
      progressRow(<RecordProgress token={token} kind="goal" record={shown} plan={plan} locked={locked}
        onChange={(progressPercent) => change({ progressPercent })} onChanged={() => afterSave()} />),
      // V134 (FR-134-28)
      ...(goal && dream && !readOnly ? [{ label: tr('What the steps cost'), value: <GoalCostLine key={goal.id} token={token} dreamId={dream.id} goalId={goal.id} />, wide: true }] : []),
      ...goalExtraRows(shown, locked, (next) => change(next as Changes)),
    );
  }
  const fields = (rows: Row[]) => (
    <dl className="record-fields">
      {rows.map((row) => (
        <div key={row.label} className={`record-field${row.wide ? ' record-field--wide' : ''}`}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );

  const statusLabel = workStatusLabels[status] ?? status;
  const KindIcon = KIND_ICONS[kind];
  const timestamps = record as { createdAt?: string; updatedAt?: string };

  return (
    <RecordKeyContext.Provider value={`${kind}-${id}`}>
    <RecordTheme look={look}>
    <article ref={article} className={`record-detail record-detail--${variant} ${look.surface.className}`} style={look.surface.style} aria-label={`${kindLabel} ${record.code}`}>
      <header className="record-topbar">
        <span className="record-kind-icon"><KindIcon size={ICON_SIZE.control} aria-hidden /></span>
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
          {onExpand && (
            <Tooltip title={expanded ? tr('Make smaller') : tr('Expand')}>
              <IconButton size="small" className="record-expand" aria-label={expanded ? tr('Make smaller') : tr('Expand')} onClick={onExpand}>
                {expanded ? <Minimize2 size={ICON_SIZE.control} /> : <Maximize2 size={ICON_SIZE.control} />}
              </IconButton>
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
                {!record.archived && (
                  <MenuItem onClick={() => { setMoreMenu(null); setViewing((now) => !now); }}>{viewing ? tr('Edit again') : tr('Read-only view')}</MenuItem>
                )}
                {variant === 'drawer' && <MenuItem component={Link} to={recordPath(kind, id)}>{tr('Open as a page')}</MenuItem>}
                <MenuItem onClick={() => void copyDetails()}>{tr('Copy details')}</MenuItem>
                <MenuItem onClick={exportDetails}>{tr('Export as JSON')}</MenuItem>
                <MenuItem onClick={() => void archiveOrRestore()}>{record.archived ? tr('Restore') : tr('Archive')}</MenuItem>
              </Menu>
            </>
          )}
          {variant === 'drawer' && onClose && (
            <Tooltip title={tr('Close')}>
              <IconButton size="small" aria-label={tr('Close')} onClick={leave}><X size={ICON_SIZE.control} /></IconButton>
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
          <div className="record-status">
            <span className="record-status-code"><RecordCode code={record.code} /></span>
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
            <PriorityBadge priority={shown.priority} flag />
          </div>
          <InlineEditText as="h1" label={tr('Title')} value={shown.title} required maxLength={220} readOnly={locked}
            onChange={(title) => change({ title })} />
          {quickAdd.length > 0 && (
            <div className="record-quick-add" role="group" aria-label={tr('Add to this {kind}', { kind: kindLabel.toLowerCase() })}>
              {quickAdd.map((item) => (
                <PlaceLink key={item.label} className="record-quick-add-link" from={record.code} to={item.to}><Plus size={ICON_SIZE.inline} aria-hidden /> {item.label}</PlaceLink>
              ))}
            </div>
          )}
          <section className="record-section">
            <h2><AlignLeft size={ICON_SIZE.control} aria-hidden /> {tr('Description')}</h2>
            <InlineEditText label={tr('Description')} value={shown.description ?? ''} maxLength={3000} readOnly={locked}
              placeholder={tr('Add {label}', { label: tr('Description').toLowerCase() })} onChange={(description) => change({ description })} />
          </section>
          {kind === 'step' && shown.gapKind && <GapCard gapKind={shown.gapKind} onReview={reviewGap} />}
          {kind === 'task' && (
            <section className="record-section">
              <h2>{tr('Next action')}</h2>
              <InlineEditText label={tr('Next action')} value={shown.nextAction ?? ''} rows={2} readOnly={locked}
                placeholder={tr('Add {label}', { label: tr('Next action').toLowerCase() })} onChange={(nextAction) => change({ nextAction })} />
            </section>
          )}
          {kind === 'task' && task && <TaskChecklist token={token} taskId={task.id} readOnly={locked} />}
          {kind === 'goal' && goal && (
            <section className="record-section">
              <h2>{tr("How you'll know it's done")}</h2>
              <InlineEditText label={tr("How you'll know it's done")} value={shown.successCriteria ?? ''} rows={2} readOnly={locked}
                placeholder={tr('Add {label}', { label: tr("How you'll know it's done").toLowerCase() })} onChange={(successCriteria) => change({ successCriteria })} />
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
              <h2><MessagesSquare size={ICON_SIZE.control} aria-hidden /> {tr('Activity')}</h2>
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
                    {entry.own && !locked && (
                      <Tooltip title={tr('Remove comment')}>
                        <IconButton size="small" className="record-comment-remove" aria-label={tr('Remove comment')}
                          onClick={() => void removeComment(entry.own as PlanComment)}><X size={ICON_SIZE.inline} aria-hidden /></IconButton>
                      </Tooltip>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {/* A note on a task at 100% would move the time the task was completed. */}
            {!locked && (kind !== 'task' || Number(record.progressPercent) < 100) && <RecordNote comment={kind !== 'task'} onPost={addNote} />}
          </section>
        </section>

        <aside className="record-side" aria-label={tr('Details')}>
          <section className="record-panel">
            <h2>
              <button type="button" className="record-panel-toggle" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((open) => !open)}>
                {detailsOpen ? <ChevronDown size={ICON_SIZE.inline} aria-hidden /> : <ChevronRight size={ICON_SIZE.inline} aria-hidden />} {tr('Details')}
              </button>
            </h2>
            {detailsOpen && fields(detailRows)}
          </section>

          {kind === 'step' && (
            <section className="record-panel record-support">
              <h2>
                <button type="button" className="record-panel-toggle" aria-expanded={supportOpen} onClick={() => setSupportOpen((open) => !open)}>
                  {supportOpen ? <ChevronDown size={ICON_SIZE.inline} aria-hidden /> : <ChevronRight size={ICON_SIZE.inline} aria-hidden />} {tr('Support needed')}
                </button>
              </h2>
              {supportOpen && fields(stepSupportRows(shown, locked, (next) => change(next as Changes)))}
            </section>
          )}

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

      {/* V71 (FR-71-20): on a phone the drawer's main action stays at the bottom, in reach; V135: with
          unsaved changes Save changes stands there instead. */}
      {variant === 'drawer' && !readOnly && !locked && !dirty && !saving.running && !record.archived && (stuckRecord || status !== 'COMPLETED') && (
        <div className="record-phone-bar" data-testid="record-phone-bar">
          {stuckRecord ? (
            <Button type="button" onClick={() => setGettingHelp(true)}>{tr(STUCK_ACTIONS.getHelp)}</Button>
          ) : (
            <Button type="button" onClick={() => void changeStatus('COMPLETED')}>{tr('Mark complete')}</Button>
          )}
          {onClose && <Button type="button" variant="secondary" onClick={onClose}>{tr('Close')}</Button>}
        </div>
      )}

      {!readOnly && !record.archived && (
        <RecordFooter dirty={dirty} action={saving} onSave={() => void saveChanges()} onCancel={dirty || onClose ? leave : undefined} />
      )}
      {discarding && (
        <ConfirmDialog title={tr('Discard your changes?')} message={tr('What you changed here is not saved.')} danger
          confirmLabel={tr('Discard changes')} cancelLabel={tr('Keep editing')} onConfirm={discard} onClose={() => setDiscarding(false)} />
      )}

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
    </RecordTheme>
    </RecordKeyContext.Provider>
  );
}

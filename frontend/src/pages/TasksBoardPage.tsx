import { PlaceLink } from '../components/in-place/PlaceLink';
import { useFormLayer, usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { isInView, offered } from '../utils/visibility';
import { GripVertical } from 'lucide-react';
import { TasksIcon } from '../components/common/concept-icons';
import { useNavigate, } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listIdealPartnerProfiles } from '../api/idealPartnerProfileApi';
import { listSteps } from '../api/stepApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { archiveTask, permanentlyDeleteTask, createTask, listTasks, planTasksWeek, reorderTaskList, reorderTasks, updateTask, updateTaskStatus } from '../api/taskApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { BulkMenu } from '../components/common/BulkMenu';
import { BlockerReasonDialog } from '../components/record-detail/BlockerReasonDialog';
import { useHiddenColumns } from '../components/common/useHiddenColumns';
import { useBulkChange } from '../hooks/useBulkChange';
import { usePhoneSelect } from '../hooks/usePhoneSelect';
import { Button } from '../components/common/Button';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable, type DataTableColumn, type RowTools } from '../components/common/DataTable';
import { saveMove as saveNewPlace, type Reordered } from '../utils/reorder';
import { EmptyState } from '../components/common/EmptyState';
import { NEW_TASK, TaskFormFields, taskFormValues, type TaskFormValues } from '../components/forms/TaskFormFields';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { QuickAddRow } from '../components/common/QuickAddRow';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { PhoneCard } from '../components/common/PhoneCard';
import { StatusMenuButton } from '../components/common/StatusMenuButton';
import { useRowChange, type RowChangeConfig } from '../hooks/useRowChange';
import { DateCell, Phase, RowNoteLine, ValueCell } from '../components/common/RowValue';
import { PhoneStatusChip, usePhoneStatusSheet } from '../components/vision-map/tree/PhoneControls';
import { createProgressLog } from '../api/progressLogApi';
import { RelativeDate } from '../components/common/RelativeDate';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type TaskViewMode, type ViewMode } from '../components/common/ViewToggle';
import { TaskBoardCard } from '../components/tasks/TaskBoardCard';
import { PlanningLook } from '../components/planning/PlanningLook';
import { OwnerCell, ProgressCell, useListDensity, ViewButton } from '../components/planning/ListCells';
import { STATUS_ICONS, familyOf } from '../components/common/StatusChip';
import { WeekPlanView } from '../components/tasks/WeekPlanView';
import { thisMonday } from '../components/tasks/PlannedWeekField';
import { deleteQuestion } from '../utils/archiveTexts';
import { addDays } from '../utils/growthContent';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { TopThreeScores } from '../components/growth/TopThreeScores';
import { useToast } from '../context/ToastContext';
import { useKeptList } from '../hooks/useKeptList';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useParentFirst, type ParentsState } from '../hooks/useParentFirst';
import { ParentFirstDialog, parentFirstLabel } from '../components/common/ParentFirstDialog';
import { useFormStore } from '../hooks/useFormValues';
import { PlanFormWindow } from '../components/common/PlanFormWindow';
import { useListAddress } from '../hooks/useListAddress';
import { useEnergyOvercommitNudge } from '../hooks/useEnergyOvercommitNudge';
import { useStoredState } from '../hooks/useStoredState';
import { useInterfaceStyle } from '../hooks/useInterfaceStyle';
import { useThemeSettings } from '../context/ThemeModeContext';
import { followUpKey, useFollowUps } from '../hooks/useFollowUps';
import { FollowUpSourceIcon, FollowUpSourceLink } from '../components/follow-ups/FollowUpSource';
import { useNextActionPrompts } from '../context/NextActionPromptContext';
import { listChecklistCounts } from '../api/checklistApi';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { useUrlFlag } from '../hooks/useUrlFilter';
import type { ChecklistCount, Dream, Goal, IdealPartnerProfile, Priority, TaskItem, TaskItemRequest, VisionArea, VisionStep, WorkStatus } from '../types/vision';
import { nudgeAfterStepComplete, nudgeAfterTaskComplete } from '../utils/completionNudge';
import { taskRequest } from '../utils/entityRequests';
import { localDateIso, personNow } from '../utils/localDate';
import { isOverdue } from '../utils/overdue';
import { priorityLabels, workStatusLabels } from '../utils/enumLabels';
import { idOf, isDate, isFlag, isLetter, isText, oneOf } from '../utils/listFilters';
import { matchesSearch } from '../utils/search';
import { useLatestCallbacks } from '../hooks/useLatestCallbacks';
import { priorityRank, workStatusRank, letterRankFilterOptions } from '../utils/sortRank';
import { canBreakDown, isRepeatedlyBlocked, leavesBlocked } from '../utils/taskBreakdown';
import { BreakDownDialog } from '../components/coaching/BreakDownDialog';
import { GetHelpWindow } from '../components/obstacles/GetHelpWindow';
import { STUCK_ACTIONS } from '../utils/terms';
import { WhatChangedDialog } from '../components/coaching/WhatChangedDialog';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { failureText, fieldFailure } from '../utils/formErrors';
import { byStepOrder } from '../utils/taskOrder';
import { ICON_SIZE } from '../design/sizes';

const columns: WorkStatus[] = ['NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'BLOCKED', 'COMPLETED', 'PAUSED'];
/** V88 (D-88-2): folded until the person folds or opens a column. */
const FOLDED_AT_FIRST: WorkStatus[] = ['COMPLETED', 'PAUSED'];
/** V88 (D-88-4): the Completed column starts with this many, the most recent first. */
const COMPLETED_SHOWN = 20;
/** V144 (D-144-6): a finished task is not made from the board. */
const NO_QUICK_CREATE: WorkStatus = 'COMPLETED';

export function TasksBoardPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const energyNudge = useEnergyOvercommitNudge();
  // BRD 41 §4.3: the style decides whether a blocked card also shows a lozenge
  // (a token, never the style's name).
  const { statusShape } = useInterfaceStyle().tokens;
  const [searchParams, setSearchParams] = usePageParams();
  const fromEntry = useFormLayer()?.fromEntry;
  const [autoOpenCreate, setAutoOpenCreate] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  // The dashboard's "New Task" button lands here with ?new=true — open the
  // create form once and drop the flag, so refresh or back doesn't reopen it.
  const [openCreateFromUrl, setOpenCreateFromUrl] = useUrlFlag('new');
  useEffect(() => {
    if (openCreateFromUrl) {
      setCreateOpen(true);
      setOpenCreateFromUrl(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateFromUrl]);
  const crud = useCrudEntity<TaskItem, TaskItemRequest>({
    token,
    entityLabel: 'tasks',
    large: true,
    list: listTasks,
    create: createTask,
    update: updateTask,
    archive: archiveTask,
    permanentlyDelete: permanentlyDeleteTask,
    planKind: 'TASK',
  });
  // BRD 41 §5.1: the record detail opens as a drawer over this list (?open=<id>).
  const recordDrawer = useRecordDrawer('task', () => void crud.reload());
  const statusSheet = usePhoneStatusSheet();
  // V158 (FR-158-04): a row that is kept keeps its handlers, and opening a record reads the page address.
  const record = useLatestCallbacks({ open: (id: number) => recordDrawer.open(id) });
  const isPhone = useMediaQuery('(max-width:599.95px)');
  const [steps, setSteps] = useKeptList<VisionStep>(token, 'TasksBoard:steps');
  const [goals, setGoals] = useKeptList<Goal>(token, 'TasksBoard:goals');
  const [dreams, setDreams] = useKeptList<Dream>(token, 'TasksBoard:dreams');
  const [visionAreas, setVisionAreas] = useKeptList<VisionArea>(token, 'TasksBoard:visionAreas');
  // Ideal partner profiles by step (FR-15.5): a blocked task whose step has one
  // points at it, so the fix is one click away instead of a memory exercise.
  const [profiles, setProfiles] = useState<IdealPartnerProfile[]>([]);
  const [quickParentId, setQuickParentId] = useState('');
  const [parents, setParents] = useState<ParentsState>('loading');
  // V99: the fields live in TaskFormFields; the values stay here. FR-22.2: the owner starts as the signed-in user.
  // They are in a store: this page with its whole list is not drawn again for each letter.
  const formStore = useFormStore<TaskFormValues>({ ...NEW_TASK, owner: user?.fullName ?? '' });
  const { change: changeForm, replace: setForm } = formStore;
  const [pendingMove, setPendingMove] = useState<{ task: TaskItem; nextStatus: WorkStatus } | null>(null);
  // V17 BL-FR-24, BL-FR-25: the task being broken into smaller tasks.
  const [breakTask, setBreakTask] = useState<TaskItem | null>(null);
  const [blockAsk, setBlockAsk] = useState<TaskItem | null>(null);
  const [getHelpTask, setGetHelpTask] = useState<TaskItem | null>(null);
  // In the URL, not component state: the dashboard links straight into a
  // filtered board, and a filtered board stays shareable and bookmarkable.
  const list = useListAddress({
    visionAreaId: idOf(visionAreas), dreamId: idOf(dreams), goalId: idOf(goals), stepId: idOf(steps), owner: isText,
    // In board view this narrows the board to a single column ("show me the
    // blocked ones" means showing one column); in list view it filters rows, so
    // a dashboard drill-down lands on the same set either way.
    status: oneOf(workStatusLabels), priority: oneOf(priorityLabels), letterRank: isLetter,
    // Due-date range (BRD C-6). Inclusive on both ends; either bound may be empty.
    // This is what makes the dashboard's "Due This Week" tile a link.
    dueFrom: isDate, dueTo: isDate, overdue: isFlag,
    // V42 (FU-FR-13): only tasks that follow up an obstacle, helper, partner or message.
    followups: isFlag,
  });
  const {
    visionAreaId: filterVisionAreaId, dreamId: filterDreamId, goalId: filterGoalId, stepId: filterStepId, owner: filterOwner, status: filterStatus,
    priority: filterPriority, letterRank: filterLetterRank, dueFrom: filterDueFrom, dueTo: filterDueTo, overdue: filterOverdueOnly,
    followups: filterFollowUpsOnly,
  } = list.filters;
  const followUps = useFollowUps(token);
  // V44 (FR-30, FR-32): close the loop when a follow-up is done.
  const nextActionPrompts = useNextActionPrompts();
  // V44 (FR-03): "2/3" on cards with a checklist; reloaded with the tasks.
  const [checklistCounts, setChecklistCounts] = useState<Map<number, ChecklistCount>>(new Map());
  useEffect(() => {
    if (!token) return;
    listChecklistCounts(token)
      .then((counts) => setChecklistCounts(new Map(counts.map((count) => [count.taskId, count]))))
      .catch(() => setChecklistCounts(new Map()));
  }, [token, crud.items]);
  const visibleColumns = filterStatus
    ? columns.filter((column) => column === filterStatus)
    : columns;
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [storedViewMode, setViewMode] = useStoredState<ViewMode>('vms-view-tasks', 'list');
  // V68 GM-FR-03: This week's plan lives in the address (?view=week), so the Monday email can link to it.
  const weekView = searchParams.get('view') === 'week';
  const viewMode: TaskViewMode = weekView ? 'week' : storedViewMode;
  const phoneSelect = usePhoneSelect();
  function changeView(next: TaskViewMode) {
    const params = new URLSearchParams(searchParams);
    if (next === 'week') {
      params.set('view', 'week');
    } else {
      params.delete('view');
      setViewMode(next);
    }
    setSearchParams(params, { replace: true });
  }
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const { className: densityClass, choice: densityChoice } = useListDensity('tasks', useThemeSettings().settings.density === 'compact');
  const [weekSaving, setWeekSaving] = useState(false);

  // V68 GM-FR-02: Plan for this week, Plan for next week, Clear planned week.
  async function applyPlannedWeek(week: string) {
    if (!token || selectedIds.size === 0) {
      return;
    }
    setWeekSaving(true);
    try {
      const count = selectedIds.size;
      await planTasksWeek(token, [...selectedIds], week);
      await crud.reload();
      showToast(count === 1 ? tr('Updated 1 task.') : tr('Updated {count} tasks.', { count }));
      setSelectedIds(new Set());
    } catch (bulkError) {
      crud.setError(bulkError instanceof Error ? bulkError.message : tr('Unable to update selected tasks.'));
    } finally {
      setWeekSaving(false);
    }
  }

  // FR-29.4 preset filters: one tap to the two triage views used daily.
  function applyMyOverdue() {
    list.setFilters({ owner: user?.fullName ?? '', overdue: 'true' });
  }

  function applyDueThisWeek() {
    const today = personNow();
    const end = new Date(today);
    end.setDate(today.getDate() + 7);
    list.setFilters({ dueFrom: localDateIso(today), dueTo: localDateIso(end) });
  }

  // V99 (FR-99-20): Create is never off; what is missing is made first, then the form opens.
  const parentFirst = useParentFirst('task', parents === 'known' ? { dream: dreams.length, goal: goals.length, step: steps.length } : {});

  // Arrived from a step's "Add task" shortcut (or FR-60.2's "turn into a
  // task" from an obstacle's criticism triage): pre-select that step and
  // open the create form, optionally pre-filling the title, then strip the
  // params so a refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'task') {
      return;
    }
    // V15 (AH-FR-37): an obstacle's suggested next task also brings its description, owner, due date and priority.
    const asked = (key: string) => searchParams.get(key) ?? '';
    const priority = asked('priority');
    const dueDate = asked('dueDate');
    changeForm({
      ...(asked('parent') && { stepId: asked('parent') }),
      ...(asked('title') && { title: asked('title') }),
      ...(asked('description') && { description: asked('description') }),
      ...(asked('owner') && { owner: asked('owner') }),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(dueDate) && { dueDate }),
      ...(priority in priorityLabels && { priority: priority as Priority }),
    });
    setAutoOpenCreate(true);
    const next = new URLSearchParams(searchParams);
    for (const key of ['create', 'parent', 'then', 'title', 'description', 'owner', 'dueDate', 'priority']) {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    const stepsRead = listSteps(token).then((stepData) => {
      setSteps(stepData);
      setForm((current) => ({ ...current, stepId: current.stepId || filterStepId || String(stepData.find(isInView)?.id ?? '') }));
      setQuickParentId((current) => current || filterStepId || String(stepData.find(isInView)?.id ?? ''));
    });
    void Promise.all([stepsRead, listGoals(token).then(setGoals), listDreams(token).then(setDreams)]).then(() => setParents('known'), () => setParents('failed'));
    void listVisionAreas(token).then(setVisionAreas);
    void listIdealPartnerProfiles(token).then(setProfiles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // V107 (FR-107-12): from an entry, the steps of its goal come first, or those of the current dream.
  const stepsOffered = useMemo(() => {
    if (!fromEntry) return steps;
    const goalIds = new Set(fromEntry.goalId ? [fromEntry.goalId]
      : goals.filter((goal) => dreams.some((dream) => dream.current && dream.id === goal.dreamId)).map((goal) => goal.id));
    const first = (step: VisionStep) => goalIds.has(step.goalId) && step.status !== 'COMPLETED';
    return [...steps.filter(first), ...steps.filter((step) => !first(step))];
  }, [fromEntry, steps, goals, dreams]);
  useEffect(() => {
    if (fromEntry && parents === 'known') changeForm({ stepId: String(stepsOffered.find(isInView)?.id ?? '') });
    // Once, when everything it depends on has been read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parents]);

  // An active step filter is a strong hint of which step the next task
  // belongs under.
  // V144 (FR-144-09): a column's + sets the first status of this one form only.
  const fromColumn = useRef(false);
  function openCreateTask(status?: WorkStatus) {
    if (status) {
      fromColumn.current = true;
      changeForm({ status });
    }
    if (filterStepId) {
      changeForm({ stepId: filterStepId });
    }
    setCreateOpen(true);
  }

  // FR-22.1/22.2 quick-add: owner defaults to the signed-in user; the due
  // date — which no default can supply — is asked inline (BR-16).
  async function handleQuickAdd(title: string, dueDate: string | undefined, saveNumber: string) {
    if (!token || !quickParentId || !dueDate) {
      return false;
    }
    // As on Goals and Steps: a failed add says why, instead of failing silently.
    try {
      await createTask(token, {
        stepId: Number(quickParentId),
        title,
        owner: user?.fullName ?? 'Me',
        priority: 'MEDIUM',
        dueDate,
        status: 'NOT_STARTED',
        progressPercent: 0,
      }, saveNumber);
      await crud.reload();
      return true;
    } catch (addError) {
      crud.setError(failureText(addError, tr('Unable to add task.')));
      return false;
    }
  }

  const draft = {
    // V107: words of a private entry are kept for that entry, and are not offered in another new task.
    name: fromEntry ? `task-${fromEntry.key}` : 'task', id: crud.editingId, open: createOpen || crud.editingId !== null,
    counts: ({ stepId: _filledIn, ...typed }: TaskFormValues) => typed,
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const form = formStore.get();
    if (!form.stepId) {
      crud.form.setFailure(fieldFailure({ stepId: tr('Choose one from the list.') }));
      return false;
    }
    const { blockerCategory: _suggestionOnly, changeNote, estimatedHours, actualHours, ...values } = form;
    const success = await crud.save({
      ...values,
      stepId: Number(form.stepId),
      letterRank: form.letterRank || undefined,
      startDate: form.startDate || undefined,
      estimatedHours: estimatedHours ? Number(estimatedHours) : undefined,
      actualHours: actualHours ? Number(actualHours) : undefined,
      blockerReason: form.blockerReason || undefined,
      changeNote: editingLeavesBlocked(form) && changeNote.trim() ? changeNote.trim() : undefined,
    });
    if (success) {
      if (token && crud.editingId !== null && form.status === 'COMPLETED') {
        nudgeAfterTaskComplete({
          token,
          completedTaskId: crud.editingId,
          tasks: crud.items,
          steps,
          goals,
          showToast,
          onApplied: () => void crud.reload(),
        });
      }
      // FR-34.4: coaching prompt when this DRAIN task tips its week over the
      // threshold. Fires whether creating or editing; never blocks the save.
      energyNudge.maybeNudge(form.dueDate, form.energyDemand, crud.editingId, crud.items);
      // The next one starts with the same step, owner, date and priority; the fields behind More details start again.
      fromColumn.current = false;
      setForm((current) => ({
        ...NEW_TASK, stepId: current.stepId, owner: user?.fullName ?? '',
        ...(crud.editingId === null && { owner: current.owner, dueDate: current.dueDate, priority: current.priority }),
      }));
    }
    return success;
  }

  // BL-FR-27: a move out of Blocked asks one optional line first.
  function handleMove(id: number, nextStatus: WorkStatus): Promise<void> | undefined {
    const task = crud.items.find((item) => item.id === id);
    // V103 (R-4): a card moved to Blocked asks what blocks it, as the list does.
    if (task && nextStatus === 'BLOCKED' && task.status !== 'BLOCKED') {
      setBlockAsk(task);
      return;
    }
    if (task && leavesBlocked(task.status, nextStatus)) {
      setPendingMove({ task, nextStatus });
      return;
    }
    return saveMove(id, nextStatus);
  }

  /** With `inDialog` a refusal is thrown for the dialog to show; otherwise it stands under the row. */
  async function saveMove(id: number, nextStatus: WorkStatus, note?: string, inDialog = false) {
    const result = await inRow.change(id, 'STATUS', nextStatus, { answers: note ? { changeNote: note } : undefined, throwOnRefusal: inDialog });
    if (result?.saved && nextStatus === 'COMPLETED') {
      nextActionPrompts.afterComplete(followUps.byRecord.get(followUpKey('TASK', id)));
      nudgeAfterTaskComplete({
        token: token!,
        completedTaskId: id,
        tasks: crud.items,
        steps,
        goals,
        showToast,
        onApplied: () => void crud.reload(),
      });
    }
  }

  function startEdit(task: TaskItem) {
    crud.startEdit(task.id);
    setForm(taskFormValues(task));
  }

  // V17 BL-FR-24: "Break into smaller tasks" for a Blocked or overdue task.
  // V39 (D-39-2): a Blocked task can open Get help, filled from the task.
  function breakDownActions(task: TaskItem) {
    return [
      ...(task.status === 'BLOCKED' && !task.archived ? [{ label: tr(STUCK_ACTIONS.getHelp), onClick: () => setGetHelpTask(task) }] : []),
      ...(canBreakDown(task) ? [{ label: tr(STUCK_ACTIONS.breakDown), onClick: () => setBreakTask(task) }] : []),
    ];
  }

  // V17 BL-FR-28: blocked a third time, suggest breaking it down or recording an obstacle on it.
  function repeatedBlockNote(task: TaskItem) {
    if (!isRepeatedlyBlocked(task)) {
      return null;
    }
    const obstacleLink = `/obstacles?create=obstacle&taskId=${task.id}&stepId=${task.stepId}&title=${encodeURIComponent(task.blockerReason ?? task.title)}`;
    return (
      <div className="coaching-panel repeated-block">
        <strong>{tr('Blocked {count} times', { count: task.blockedCount ?? 0 })}</strong>
        <p>{tr('This keeps getting stuck. Break it into smaller tasks, or record what is in the way as an obstacle on this task.')}</p>
        <div className="row-actions">
          <Button type="button" variant="secondary" onClick={() => setBreakTask(task)}>{tr(STUCK_ACTIONS.breakDown)}</Button>
          <PlaceLink to={obstacleLink}>{tr('Add an obstacle on this task')}</PlaceLink>
        </div>
      </div>
    );
  }

  function changeCreateOpen(open: boolean) {
    setCreateOpen(open);
    if (!open) forgetColumnStatus();
  }

  function forgetColumnStatus() {
    if (!fromColumn.current) return;
    fromColumn.current = false;
    changeForm({ status: NEW_TASK.status, blockerReason: '', blockerCategory: '' });
  }

  function cancelEdit() {
    crud.cancelEdit();
    setForm((current) => ({ ...NEW_TASK, stepId: current.stepId, owner: user?.fullName ?? '' }));
  }

  const editingTask = crud.editingId === null ? undefined : crud.items.find((item) => item.id === crud.editingId);
  const editingLeavesBlocked = (form: TaskFormValues) => !!editingTask && leavesBlocked(editingTask.status, form.status);
  const stepById = new Map(steps.map((step) => [step.id, step]));
  const goalById = new Map(goals.map((goal) => [goal.id, goal]));
  const profileByStepId = new Map(profiles.map((profile) => [profile.stepId, profile]));
  const dreamById = new Map(dreams.map((dream) => [dream.id, dream]));
  const dreamsForFilter = filterVisionAreaId
    ? dreams.filter((dream) => String(dream.visionAreaId) === filterVisionAreaId)
    : dreams;
  const goalsForFilter = filterDreamId
    ? goals.filter((goal) => String(goal.dreamId) === filterDreamId)
    : goals;

  // V76 (FR-76-28): one step's tasks show in the step's own order, as on the vision map.
  const inOrder = filterStepId ? byStepOrder<TaskItem> : byListOrder;
  const inView = (task: TaskItem) => !task.archived && (!filterStepId || String(task.stepId) === filterStepId);
  const visibleTasks = crud.items.filter((task) => {
    if (!crud.isShown(task)) return false;
    if (filterStepId && String(task.stepId) !== filterStepId) {
      return false;
    }
    if (filterOwner && !task.owner.toLowerCase().includes(filterOwner.toLowerCase())) {
      return false;
    }
    if (filterPriority && crud.asLoaded(task).priority !== filterPriority) {
      return false;
    }
    if (filterLetterRank && task.letterRank !== filterLetterRank) {
      return false;
    }
    // V100 (FR-100-24): a row changed here stays until the list is loaded again.
    const { status: statusLoaded } = crud.asLoaded(task);
    if (filterStatus && statusLoaded !== filterStatus) {
      return false;
    }
    if (filterOverdueOnly && !isOverdue(crud.asLoaded(task).dueDate, statusLoaded)) {
      return false;
    }
    if (filterFollowUpsOnly && !followUps.byRecord.has(followUpKey('TASK', task.id))) {
      return false;
    }
    // Due-date range: string compare is safe because dueDate is ISO yyyy-MM-dd.
    if (filterDueFrom && crud.asLoaded(task).dueDate < filterDueFrom) {
      return false;
    }
    if (filterDueTo && crud.asLoaded(task).dueDate > filterDueTo) {
      return false;
    }
    if (!matchesSearch(list.search, task.code, task.title, task.owner, task.description, task.nextAction, task.blockerReason)) {
      return false;
    }
    const step = stepById.get(task.stepId);
    if (filterGoalId && String(step?.goalId ?? '') !== filterGoalId) {
      return false;
    }
    if (filterDreamId) {
      const goal = step ? goalById.get(step.goalId) : undefined;
      if (String(goal?.dreamId ?? '') !== filterDreamId) {
        return false;
      }
    }
    if (filterVisionAreaId) {
      const goal = step ? goalById.get(step.goalId) : undefined;
      const dream = goal ? dreamById.get(goal.dreamId) : undefined;
      if (String(dream?.visionAreaId ?? '') !== filterVisionAreaId) {
        return false;
      }
    }
    return true;
  }).sort(inOrder);

  // V103: the bar and the values in the row save through the same calls.
  const changes: RowChangeConfig = {
    token,
    kind: 'TASK',
    recordOf: (id) => {
      const task = crud.items.find((item) => item.id === id);
      return task && {
        code: task.code, title: task.title, archived: task.archived, completed: task.status === 'COMPLETED',
        values: { STATUS: task.status, PRIORITY: task.priority, DATE: task.dueDate ?? null }, blockerReason: task.blockerReason,
      };
    },
    statuses: columns.map((column) => ({ value: column, label: workStatusLabels[column] })),
    level: { field: 'PRIORITY', options: optionsFromLabels(priorityLabels) },
    onSaved: (result) => {
      if (result.record) crud.replace(result.record as TaskItem);
      for (const related of result.related ?? []) {
        if (related.kind === 'STEP') setSteps((current) => current.map((step) => (step.id === related.id ? related.record as VisionStep : step)));
        if (related.kind === 'GOAL') setGoals((current) => current.map((goal) => (goal.id === related.id ? related.record as Goal : goal)));
        if (related.kind === 'TASK') crud.replace(related.record as TaskItem);
      }
    },
    openRecord: (id) => recordDrawer.open(id),
  };
  const bulk = useBulkChange({
    ...changes, date: { optional: false }, selectedIds, onSelectionChange: setSelectedIds,
    visibleIds: visibleTasks.map((task) => task.id), ready: !crud.loading,
  });
  const inRow = useRowChange(changes);
  const noteLine = (id: number) => inRow.note(id) && <RowNoteLine note={inRow.note(id)} onClose={() => inRow.dismiss(id)} />;
  const priorityCell = (task: TaskItem) => (
    <ValueCell row={inRow} id={task.id} field="PRIORITY" label={tr('Priority')} title={task.title} value={task.priority}
      options={optionsFromLabels(priorityLabels)} locked={task.archived || task.status === 'COMPLETED'}
      badge={(value) => <PriorityBadge priority={value} />} />
  );
  const dueCell = (task: TaskItem) => (
    <DateCell row={inRow} id={task.id} label={tr('Due date')} title={task.title} date={task.dueDate} optional={false}
      completed={task.status === 'COMPLETED'} archived={task.archived}
      priority={{ value: task.priority, options: optionsFromLabels(priorityLabels) }} />
  );

  // "#1, #2…": each active task's place in the overall order, so numbers run
  // 1..N even before the first drag (unordered tasks follow, oldest first).
  const orderNumber = new Map(
    crud.items.filter(inView).sort(inOrder).map((task, index) => [task.id, index + 1]),
  );

  // Drag-and-drop reorder (List view, see DataTableReorder): the user's own
  // order across every task, whatever its step — drop a task onto another
  // and it takes that task's place. Separate from the per-step order the
  // Vision Map uses, so this never reshuffles a step there. Used by the List
  // view and the Board (a card dropped onto another card; see StatusBoard).
  async function handleReorderTasks(draggedId: number, targetId: number): Promise<Reordered | false> {
    if (!token || draggedId === targetId) {
      return false;
    }
    const orderedIds = crud.items
      .filter(inView)
      .sort(inOrder)
      .map((item) => item.id);
    return saveNewPlace(orderedIds, draggedId, targetId, async (order) => {
      try {
        await (filterStepId ? reorderTasks(token, Number(filterStepId), order) : reorderTaskList(token, order));
        await crud.reload();
        return true;
      } catch (reorderError) {
        crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder tasks.'));
        return false;
      }
    });
  }

  // FR-23.1 acceptance: from any task row, its step, goal, dream, and area
  // are each one click away.
  function taskCrumbs(task: TaskItem) {
    const step = steps.find((item) => item.id === task.stepId);
    const goal = goals.find((item) => item.id === step?.goalId);
    const dream = dreams.find((item) => item.id === goal?.dreamId);
    const area = visionAreas.find((item) => item.id === dream?.visionAreaId);
    return [
      area && { label: area.name, to: `/dreams?visionAreaId=${area.id}` },
      dream && { label: dream.title, to: `/dreams/${dream.id}` },
      goal && { label: goal.title, to: `/goals?dreamId=${goal.dreamId}` },
      step && { label: step.title, to: `/steps?goalId=${step.goalId}` },
    ].filter(Boolean) as { label: string; to: string }[];
  }

  const taskColumns: DataTableColumn<TaskItem>[] = [
    {
      key: 'position',
      label: tr('Order'),
      sortValue: (task) => orderNumber.get(task.id) ?? Number.MAX_SAFE_INTEGER,
      // A grip beside the number says "drag this row" at a glance.
      render: (task) => (
        <span className="order-cell">
          {!task.archived && <GripVertical size={ICON_SIZE.control} aria-hidden="true" className="order-grip" />}
          {orderNumber.get(task.id) ?? '—'}
        </span>
      ),
    },
    {
      key: 'title',
      label: tr('Task'),
      sortValue: (task) => task.title,
      // Wide enough that the dream › goal › step path stays on a line or
      // two; a squeezed column made each row a screen tall, too tall to drag.
      sx: { fontWeight: 500, minWidth: 280 },
      render: (task, tools) => (
        <>
          <button type="button" className="record-open" onClick={() => record.open(task.id)}>{task.title}</button>
          {followUps.byRecord.get(followUpKey('TASK', task.id)) && <> <FollowUpSourceIcon followUp={followUps.byRecord.get(followUpKey('TASK', task.id))!} /></>}
          {/* V144 (FR-144-22): with the path above the table, the row says its step only. */}
          <Breadcrumbs crumbs={tools.shared ? taskCrumbs(task).slice(-1) : taskCrumbs(task)} />
        </>
      ),
    },
    { key: 'owner', label: tr('Owner'), sortValue: (task) => task.owner, render: (task) => <OwnerCell owner={task.owner} /> },
    { key: 'dueDate', label: tr('Due'), sortValue: (task) => crud.asLoaded(task).dueDate, render: dueCell },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (task) => priorityRank(crud.asLoaded(task).priority),
      render: priorityCell,
    },
    {
      key: 'letterRank',
      label: tr('Rank'),
      sortValue: (task) => task.letterRank ?? '',
      render: (task) => task.letterRank ?? '—',
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (task) => workStatusRank(crud.asLoaded(task).status),
      render: (task) => (task.archived ? <StatusBadge status={task.status} /> : (
        <span className="row-value">
          <StatusMenuButton status={inRow.shown(task.id, 'STATUS', task.status)} title={task.title} blockerReason={task.blockerReason}
            onStatus={(next) => handleMove(task.id, next)} onBlock={(reason) => saveBlocked(task, reason)} />
          <Phase phase={inRow.phase(task.id, 'STATUS')} />
        </span>
      )),
    },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (task) => Number(crud.asLoaded(task).progressPercent),
      sx: { width: 160 },
      render: (task) => <ProgressCell value={Number(task.progressPercent)} />,
    },
    {
      key: 'hours',
      label: tr('Hours'),
      sortValue: (task) => Number(task.actualHours ?? 0),
      align: 'right',
      render: (task) => <span className="task-hours">{formatHours(task)}</span>,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (task, tools) => (
        <span className="planning-row-tools">
          <ViewButton label={tr('View task')} onClick={() => record.open(task.id)} />
          <RowActionsMenu
            visibility={{ kind: 'TASK', record: task, onChanged: () => crud.reload() }}
            onEdit={() => startEdit(task)}
            onArchive={() => crud.archive(task.id)}
            onRestore={() => crud.restore(task.id)}
            onDeletePermanently={() => crud.permanentlyDelete(task.id)}
            confirmDelete={() => deleteQuestion(token ?? '', 'TASK', task)}
            confirmArchive={false}
            archived={task.archived}
            extraActions={[...breakDownActions(task), ...tools.moveActions]}
            label={tr('Task actions')}
          />
        </span>
      ),
    },
  ];
  const hiddenColumns = useHiddenColumns('tasks', taskColumns, densityChoice);

  /** V158 (FR-158-04): what a task's row or card shows or reads, besides the task. A search changes none of it. */
  function taskStamp(task: TaskItem) {
    return [
      crud.items, crud.showArchived, steps, goals, dreams, visionAreas, followUps.byRecord, filterStepId, user, statusShape,
      orderNumber.get(task.id), inRow.note(task.id), inRow.undoOf(task.id),
      ...(['STATUS', 'PRIORITY', 'DATE'] as const).flatMap((field) => [
        inRow.phase(task.id, field), inRow.shown<string | null | undefined>(task.id, field, undefined),
      ]),
    ];
  }

  // The list view's card on a phone: just what you act on. Title and menu,
  // where it sits (goal › step, one line), who and when, badges, progress,
  // and a status dropdown so a task can be moved or ticked off in one tap
  // without opening the full form.
  /** V86 (FR-86-01 to FR-86-05): the task's phone card; the status chip opens the status sheet. */
  function taskMobileCard(task: TaskItem, tools: RowTools) {
    const step = steps.find((item) => item.id === task.stepId);
    const goal = goals.find((item) => item.id === step?.goalId);
    const place = [goal?.title, step?.title].filter(Boolean).join(' › ');
    const done = task.status === 'COMPLETED';
    return (
      <PhoneCard
        title={task.title}
        done={done}
        onOpen={() => record.open(task.id)}
        path={`${orderNumber.has(task.id) ? `#${orderNumber.get(task.id)} · ` : ''}${place}`}
        menu={(
          <RowActionsMenu
            visibility={{ kind: 'TASK', record: task, onChanged: () => crud.reload() }}
            onEdit={() => startEdit(task)}
            onArchive={() => crud.archive(task.id)}
            onRestore={() => crud.restore(task.id)}
            onDeletePermanently={() => crud.permanentlyDelete(task.id)}
            confirmDelete={() => deleteQuestion(token ?? '', 'TASK', task)}
            confirmArchive={false}
            archived={task.archived}
            extraActions={[...breakDownActions(task), ...tools.moveActions]}
            label={tr('Task actions')}
          />
        )}
        status={task.archived ? <StatusBadge status={task.status} /> : (
          <PhoneStatusChip value={task.status} dreamRow={false} title={task.title}
            onOpen={() => statusSheet.open(
              { title: task.title, value: task.status, dreamRow: false, task: { progress: Number(task.progressPercent), blockerReason: task.blockerReason } },
              {
                onStatus: (next) => handleMove(task.id, next as WorkStatus),
                onBlock: (reason) => void blockTask(task, reason),
                onProgress: (percent) => void setTaskPercent(task, percent),
              },
            )} />
        )}
        progress={Number(task.progressPercent)}
        meta={(
          <>
            {tr('Due')} {dueCell(task)}
            {task.owner && task.owner !== user?.fullName && <> · {task.owner}</>}
            {(task.priority === 'HIGH' || task.priority === 'CRITICAL') && <> · {priorityCell(task)}</>}
          </>
        )}
      >
        {task.blockerReason && task.status === 'BLOCKED' && <p className="task-card-blocker">{task.blockerReason}</p>}
        {repeatedBlockNote(task)}
        {noteLine(task.id)}
      </PhoneCard>
    );
  }

  /** V86 (FR-86-03, business rule 6): Blocked saves the reason with it. Rejects with why it was refused. */
  async function saveBlocked(task: TaskItem, reason: string) {
    await inRow.change(task.id, 'STATUS', 'BLOCKED', { answers: { blockerReason: reason }, throwOnRefusal: true });
  }

  /** The same from the phone sheet, which is closed by then: a refusal shows on the page. */
  async function blockTask(task: TaskItem, reason: string) {
    try {
      await saveBlocked(task, reason);
    } catch (blockError) {
      crud.setError(blockError instanceof Error ? blockError.message : tr('Unable to update task status.'));
    }
  }

  /** V86 (FR-86-03): progress from the phone sheet is saved as a progress log, as on the Tree. */
  async function setTaskPercent(task: TaskItem, percent: number) {
    if (!token) return;
    try {
      await createProgressLog(token, { relatedTaskId: task.id, progressPercentBefore: Number(task.progressPercent), progressPercentAfter: percent });
      await crud.reload();
    } catch (progressError) {
      crud.setError(progressError instanceof Error ? progressError.message : tr('Unable to save the progress.'));
    }
  }

  // V44 (UX "Task form"): a follow-up task shows what it acts on, read-only.
  const editingFrom = crud.editingId !== null ? followUps.byRecord.get(followUpKey('TASK', crud.editingId)) : undefined;
  const formFields = (form: TaskFormValues) => (
    <>
      {fromEntry && <FromEntryNote hasCoach={fromEntry.hasCoach} />}
      {editingFrom && (
        <div className="field-full" data-testid="task-form-from">
          <span className="form-section">{tr('From')}</span>
          <FollowUpSourceLink followUp={editingFrom} />
        </div>
      )}
      <TaskFormFields values={form} change={changeForm} steps={stepsOffered} editing={crud.editingId !== null}
        leavesBlocked={editingLeavesBlocked(form)} hasPartnerProfile={profileByStepId.has(Number(form.stepId))}>
        {editingTask && canBreakDown(editingTask) && (
          <div className="field-full">
            <Button type="button" variant="secondary" onClick={() => { const task = editingTask; cancelEdit(); setBreakTask(task); }}>
              {tr(STUCK_ACTIONS.breakDown)}
            </Button>
          </div>
        )}
      </TaskFormFields>
    </>
  );

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    <PlanningLook>
    <PageSection
      title={tr('Tasks')}
      subtitle={tr('Manage executable work by status.')}
      createAction={{ label: tr('Create task'), onClick: () => openCreateTask() }}
      phoneCompact
      summary={(
        <SummaryStrip
          chips={[
            { key: 'total', icon: TasksIcon, label: crud.items.length === 1 ? 'Task' : 'Tasks', count: crud.items.length },
            { key: 'overdue', icon: SUMMARY_ICONS.overdue, label: 'Overdue', count: crud.items.filter((task) => isOverdue(task.dueDate, task.status)).length, tone: 'critical', active: Boolean(filterOverdueOnly), onClick: () => list.toggleFilter('overdue') },
            { key: 'blocked', icon: SUMMARY_ICONS.blocked, label: 'Blocked', count: crud.items.filter((task) => task.status === 'BLOCKED').length, tone: 'blocked', active: filterStatus === 'BLOCKED', onClick: () => list.toggleFilter('status', 'BLOCKED') },
            { key: 'completed', icon: SUMMARY_ICONS.completed, label: 'Completed', count: crud.items.filter((task) => task.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => list.toggleFilter('status', 'COMPLETED') },
            { key: 'preset-mine', icon: SUMMARY_ICONS.overdue, label: 'My overdue', count: crud.items.filter((task) => task.owner === (user?.fullName ?? '') && isOverdue(task.dueDate, task.status)).length, tone: 'critical', active: Boolean(filterOwner && filterOverdueOnly), onClick: applyMyOverdue },
            { key: 'preset-week', icon: SUMMARY_ICONS.dueThisWeek, label: 'Due this week', count: crud.items.filter((task) => { const d = new Date(`${task.dueDate}T00:00:00`); const now = personNow(); const end = new Date(now); end.setDate(now.getDate() + 7); return d >= new Date(now.getFullYear(), now.getMonth(), now.getDate()) && d <= end && task.status !== 'COMPLETED'; }).length, active: Boolean(filterDueFrom && filterDueTo), onClick: applyDueThisWeek },
          ]}
        />
      )}
    >
      {/* V66 (GS-FR-15, GS-FR-17): today's top 3 scored for diligence. */}
      {/* V86 (FR-86-09): on a phone, today's top 3 is on Today only. */}
      {token && !isPhone && !nothingYet && <div className="tasks-top-three"><TopThreeScores token={token} /></div>}
      <PlanFormWindow
        store={formStore}
        draft={draft}
        crud={crud}
        parentFirst={parentFirst}
        createLabel={tr('Create task')}
        editTitle={tr('Edit Task')}
        autoOpenCreate={autoOpenCreate}
        creating={createOpen && parents !== 'loading' && !parentFirst.missing}
        onCreatingChange={changeCreateOpen}
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </PlanFormWindow>
      {createOpen && parentFirst.missing && (
        <ParentFirstDialog wanted="task" missing={parentFirst.missing} onGo={parentFirst.goToMissing} onClose={() => {
          changeCreateOpen(false);
          parentFirst.forget();
        }} />
      )}
      {energyNudge.dialog}
      {crud.loading && <Loading variant="cards" />}
      <CrudPageErrors crud={crud} />
      <ListToolbar list={list} select={viewMode === 'list' ? phoneSelect : undefined} entityLabel="tasks" results={weekView ? undefined : visibleTasks.length} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        hidden={crud.hiddenFilter}
        filters={[
          { key: 'visionAreaId', label: tr('Vision Area'), kind: 'choice', options: optionsFromEntities(visionAreas, (area) => area.name), clears: ['dreamId', 'goalId'] },
          { key: 'dreamId', label: tr('Dream'), kind: 'choice', options: optionsFromEntities(dreamsForFilter, (dream) => dream.title), clears: ['goalId'] },
          { key: 'goalId', label: tr('Goal'), kind: 'choice', options: optionsFromEntities(goalsForFilter, (goal) => goal.title) },
          // Set by the links to one step's tasks; its chip says which step and takes it away.
          { key: 'stepId', label: tr('Step'), kind: 'choice', options: optionsFromEntities(steps, (step) => step.title), linkOnly: true },
          { key: 'owner', label: tr('Owner'), kind: 'text', placeholder: tr('Any owner') },
          { key: 'status', label: tr('Status'), kind: 'choice', options: optionsFromLabels(workStatusLabels) },
          { key: 'priority', label: tr('Priority'), kind: 'choice', options: optionsFromLabels(priorityLabels) },
          { key: 'letterRank', label: tr('Rank'), kind: 'choice', options: letterRankFilterOptions(crud.items) },
          { key: 'dueFrom', label: tr('Due from'), kind: 'date' },
          { key: 'dueTo', label: tr('Due to'), kind: 'date' },
          { key: 'overdue', label: tr('Overdue only'), kind: 'flag' },
          { key: 'followups', label: tr('Follow-ups only'), kind: 'flag' },
        ]}
        view={(
          <>
            <ViewToggle<TaskViewMode> value={viewMode} onChange={changeView} label={tr('Task view')} weekPlan icons />
            {viewMode === 'list' && hiddenColumns.chooser}
          </>
        )}
      />
      {crud.items.length > 0 && steps.length > 0 && (
        <QuickAddRow
          parentLabel={tr('Step')}
          parents={offered(steps, quickParentId).map((step) => ({ value: String(step.id), label: step.title }))}
          parentValue={quickParentId}
          onParentChange={setQuickParentId}
          placeholder={tr('New task title')}
          withDueDate
          onAdd={handleQuickAdd}
        />
      )}
      {weekView && token && (
        <WeekPlanView
          token={token}
          onOpen={(kind, id) => recordDrawer.openRecord(kind === 'STEP' ? 'step' : 'task', id)}
          onChanged={() => void crud.reload()}
          onCompleted={(kind, id) => (kind === 'STEP' ? nudgeAfterStepComplete({
            token,
            completedStepId: id,
            steps,
            goals,
            showToast,
            onApplied: () => void crud.reload(),
          }) : nudgeAfterTaskComplete({
            token,
            completedTaskId: id,
            tasks: crud.items.map((item) => (item.id === id ? { ...item, status: 'COMPLETED' as WorkStatus } : item)),
            steps,
            goals,
            showToast,
            onApplied: () => void crud.reload(),
          }))}
        />
      )}
      {!weekView && !crud.loading && crud.items.length === 0 ? (
        <EmptyState
          headline={tr('No tasks yet')}
          icon={TasksIcon}
          action={
            parentFirst.missing ? (
              <Button type="button" variant="secondary" onClick={parentFirst.goToMissing}>{parentFirstLabel(parentFirst.missing)}</Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Create your first task')}</Button>
            )
          }
        >
          {tr('Tasks are the small executable actions that move a step forward — each with an owner, due date, and priority.')}
        </EmptyState>
      ) : null}
      {nothingYet && !weekView && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {!weekView && crud.items.length > 0 && (viewMode === 'list' ? (
        <Card className={`tasks-list-card ${densityClass}`}>
          <CardContent>
            <DataTable
              storageKey="tasks"
              hiddenColumns={hiddenColumns.hidden}
              rows={visibleTasks}
              columns={taskColumns}
              emptyMessage={!crud.hiddenFilter.shown && crud.hiddenFilter.count > 0 ? tr('Everything here is hidden. Turn on Show hidden to see it.') : tr('No tasks match these filters.')}
              defaultSortKey="position"
              defaultSortDirection="asc"
              shared={{
                // The goal fixes the dream and the area; a task with part of its path missing keeps what it has.
                keyOf: (task) => (taskCrumbs(task).length === 4 ? String(stepById.get(task.stepId)!.goalId) : ''),
                render: (task) => <Breadcrumbs crumbs={taskCrumbs(task).slice(0, 3)} />,
              }}
              reorder={{
                columnKey: 'position',
                onReorder: handleReorderTasks,
                // Any task can go anywhere; archived tasks keep no place in the order.
                canDrag: (id) => !crud.items.find((item) => item.id === id)?.archived,
                canDrop: (_draggedId, targetId) => !crud.items.find((item) => item.id === targetId)?.archived,
              }}
              address={list.table}
              rowNote={(task) => noteLine(task.id)}
              rowClassName={(task) => (task.archived ? 'row-archived' : isOverdue(task.dueDate, task.status) ? 'row-overdue' : task.status === 'COMPLETED' ? 'row-done' : '')}
              mobileCard={taskMobileCard}
              rowStamp={taskStamp}
              selection={{
                selectedIds,
                phone: phoneSelect.on,
                onChange: setSelectedIds,
                rowLabel: (task) => task.title,
                actions: (
                  <>
                    {bulk.menus}
                    <BulkMenu label={tr('Week')} disabled={weekSaving || bulk.busy} onChoose={(value) => void applyPlannedWeek(value)} options={[
                      { value: thisMonday(), label: tr('Plan for this week') },
                      { value: addDays(thisMonday(), 7), label: tr('Plan for next week') },
                      { value: '', label: tr('Clear planned week') },
                    ]} />
                    <BulkArchiveAction
                      selectedIds={selectedIds}
                      onSelectionChange={setSelectedIds}
                      items={crud.items}
                      entityLabel={tr('tasks')} singularLabel={tr('task')}
                      onArchive={crud.archiveMany}
                      onRestore={crud.restoreMany}
                      restoreDirectly
                      onDeletePermanently={crud.permanentlyDeleteMany}
                    />
                  </>
                ),
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <StatusBoard
          movesHaveMessage
          items={visibleTasks}
          columns={visibleColumns.map((column) => ({ value: column, label: workStatusLabels[column] }))}
          moveOptions={columns.map((column) => ({ value: column, label: workStatusLabels[column] }))}
          statusOf={(task) => task.status}
          entityLabel="tasks"
          className="task-board"
          boardKey="tasks"
          defaultFolded={FOLDED_AT_FIRST}
          columnLimit={{
            column: 'COMPLETED',
            limit: COMPLETED_SHOWN,
            compare: byLastCompleted,
            showAll: showAllCompleted || filterStatus === 'COMPLETED' || list.search.trim() !== '',
            onShowAll: () => setShowAllCompleted(true),
          }}
          onMove={(task, nextStatus) => handleMove(task.id, nextStatus)}
          onReorder={handleReorderTasks}
          cardClassName={taskHighlightClass}
          cardPlacesActions
          columnHead={(status) => ({
            icon: STATUS_ICONS[familyOf(status)],
            family: familyOf(status),
            ...(status !== NO_QUICK_CREATE && {
              createLabel: tr('Create task in {status}', { status: tr(workStatusLabels[status]) }),
              onCreate: () => openCreateTask(status),
            }),
          })}
          renderCard={(task, parts) => (
            <>
            <TaskBoardCard
              task={task}
              status={parts.status}
              menu={parts.menu}
              due={dueCell(task)}
              priority={priorityCell(task)}
              stepTitle={stepById.get(task.stepId)?.title}
              goalTitle={goalById.get(stepById.get(task.stepId)?.goalId ?? 0)?.title}
              followUp={followUps.byRecord.get(followUpKey('TASK', task.id))}
              checklist={checklistCounts.get(task.id)}
              hasPartnerProfile={profileByStepId.has(task.stepId)}
              showBlockedLozenge={statusShape === 'lozenge'}
              isPhone={isPhone}
              phoneRepeatedNote={repeatedBlockNote(task)}
              onOpen={() => recordDrawer.open(task.id)}
              onGetHelp={() => setGetHelpTask(task)}
              onBreakDown={() => setBreakTask(task)}
            />
            {!isPhone && noteLine(task.id)}
            </>
          )}
          cardActions={(task, tools) => (
            <RowActionsMenu
              visibility={{ kind: 'TASK', record: task, onChanged: () => crud.reload() }}
              onEdit={() => startEdit(task)}
              onArchive={() => crud.archive(task.id)}
              onRestore={() => crud.restore(task.id)}
              onDeletePermanently={() => crud.permanentlyDelete(task.id)}
              confirmDelete={() => deleteQuestion(token ?? '', 'TASK', task)}
              confirmArchive={false}
              archived={task.archived}
              extraActions={[...breakDownActions(task), ...tools.moveActions]}
              label={tr('Task actions')}
            />
          )}
        />
      ))}
      {getHelpTask && token && (
        <GetHelpWindow token={token} fromTask={getHelpTask} defaultOwner={user?.fullName ?? ''}
          onClose={() => setGetHelpTask(null)} onChanged={() => void crud.reload()} />
      )}
      {breakTask && token && (
        <BreakDownDialog
          token={token}
          task={breakTask}
          onClose={() => setBreakTask(null)}
          onSaved={(result) => {
            setBreakTask(null);
            showToast(tr('Added {count} smaller tasks.', { count: result.created.length }));
            void crud.reload();
          }}
        />
      )}
      {pendingMove && (
        <WhatChangedDialog
          taskTitle={pendingMove.task.title}
          onCancel={() => setPendingMove(null)}
          onSubmit={(note) => saveMove(pendingMove.task.id, pendingMove.nextStatus, note, true).then(() => setPendingMove(null))}
        />
      )}
      {bulk.dialogs}
      {inRow.dialogs}
      {blockAsk && (
        <BlockerReasonDialog initial={blockAsk.blockerReason ?? ''} onCancel={() => setBlockAsk(null)}
          onSave={async (reason) => {
            await saveBlocked(blockAsk, reason);
            setBlockAsk(null);
          }} />
      )}
      {recordDrawer.drawer}
      {statusSheet.sheet}
    </PageSection>
    </PlanningLook>
  );
}

// "actual / estimated h" — either side may be missing.
function formatHours(task: TaskItem) {
  if (task.estimatedHours == null && task.actualHours == null) {
    return '-';
  }
  return `${task.actualHours ?? 0} / ${task.estimatedHours ?? '?'} h`;
}

// The user's overall order (listOrder), unordered tasks last, oldest first.
function byListOrder(left: TaskItem, right: TaskItem) {
  return (left.listOrder ?? Number.MAX_SAFE_INTEGER) - (right.listOrder ?? Number.MAX_SAFE_INTEGER) || left.id - right.id;
}

/** V88 (FR-88-22): last completed first, then last changed; ISO instants compare as text. */
function byLastCompleted(left: TaskItem, right: TaskItem) {
  return (right.completedAt ?? '').localeCompare(left.completedAt ?? '')
    || (right.updatedAt ?? '').localeCompare(left.updatedAt ?? '')
    || right.id - left.id;
}

function taskHighlightClass(task: TaskItem) {
  if (isOverdue(task.dueDate, task.status)) {
    return 'list-card--overdue';
  }
  if (task.status === 'BLOCKED') {
    return 'list-card--blocked';
  }
  return '';
}

/** V107 (FR-107-13, BR-107-1): the words come from a private entry, and a task is not private. */
function FromEntryNote({ hasCoach }: Readonly<{ hasCoach: boolean }>) {
  return (
    <p className="field-full field-hint" data-testid="from-entry-note">
      {hasCoach
        ? tr('Tasks can be read by your coach and in plans you share. Change the words if you need to.')
        : tr('Tasks can be read in plans you share. Change the words if you need to.')}
    </p>
  );
}

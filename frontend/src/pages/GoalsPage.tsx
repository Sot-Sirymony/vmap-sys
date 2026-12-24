import { FormEvent, useEffect, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import { listObstacles } from '../api/obstacleApi';
import { listTasks } from '../api/taskApi';
import { BlockerRollupLink, blockerRollupText } from '../components/coaching/BlockerRollupLink';
import { computeBlockerRollup, rollupFor, type BlockerCount } from '../utils/blockerRollup';
import { OutcomeOnlyHint } from '../components/coaching/OutcomeOnlyHint';
import { useNavigate, useSearchParams } from 'react-router';
import { Rocket, TriangleAlert } from 'lucide-react';
import { GoalsIcon } from '../components/common/concept-icons';
import { listDreams } from '../api/dreamApi';
import { listSteps } from '../api/stepApi';
import { archiveGoal, permanentlyDeleteGoal, createGoal, getGoalArchiveImpact, listGoals, reorderGoals, restoreGoal, updateGoal, updateGoalStatus } from '../api/goalApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import Tooltip from '@mui/material/Tooltip';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable, type DataTableColumn, type PhoneCardTools } from '../components/common/DataTable';
import { PhoneCard } from '../components/common/PhoneCard';
import { PhoneStatusChip, usePhoneStatusSheet } from '../components/vision-map/tree/PhoneControls';
import { EmptyState } from '../components/common/EmptyState';
import { FilterPanel } from '../components/common/FilterPanel';
import { Field } from '../components/common/Field';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { QuickAddRow } from '../components/common/QuickAddRow';
import { RelativeDate } from '../components/common/RelativeDate';
import { ProgressBar } from '../components/common/ProgressBar';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { StreamlineChip } from '../components/streamline/StreamlineChip';
import { useLatestStreamline } from '../hooks/useLatestStreamline';
import { GoalSynergyDialog } from '../components/common/GoalSynergyDialog';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useStoredState } from '../hooks/useStoredState';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { useUrlFilter, useUrlFlag } from '../hooks/useUrlFilter';
import type { Dream, Goal, GoalRequest, Priority, ScheduleMode, VisionArea, WorkStatus } from '../types/vision';
import { moonshotViolet } from '../theme';
import { nudgeContributionForGoal } from '../utils/contributionNudge';
import { goalRequest } from '../utils/entityRequests';
import { priorityLabels, scheduleModeLabels } from '../utils/enumLabels';
import { isOverdue } from '../utils/overdue';
import { matchesSearch } from '../utils/search';
import { priorityRank, workStatusRank, letterRankFilterOptions } from '../utils/sortRank';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { fieldFailure } from '../utils/formErrors';
import { ICON_SIZE } from '../design/sizes';

const statusOptions: { value: WorkStatus; label: string }[] = [
  { value: 'NOT_STARTED', label: tr('Not Started') },
  { value: 'IN_PROGRESS', label: tr('In Progress') },
  { value: 'WAITING', label: tr('Waiting') },
  { value: 'BLOCKED', label: tr('Blocked') },
  { value: 'PAUSED', label: tr('Paused') },
  { value: 'COMPLETED', label: tr('Completed') },
];

export function GoalsPage() {
  const { token } = useAuth();
  const latestStreamline = useLatestStreamline(token);
  const navigate = useNavigate();
  const [autoOpenCreate, setAutoOpenCreate] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const crud = useCrudEntity<Goal, GoalRequest>({
    token,
    entityLabel: 'goals',
    list: listGoals,
    create: createGoal,
    update: updateGoal,
    archive: archiveGoal,
    permanentlyDelete: permanentlyDeleteGoal,
    restore: restoreGoal,
  });
  // BRD 41 §5.1: the record detail opens as a drawer over this list (?open=<id>).
  const recordDrawer = useRecordDrawer('goal', () => void crud.reload());
  const statusSheet = usePhoneStatusSheet();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  // Count of live steps per goal, for the Steps column.
  const [goalBlockers, setGoalBlockers] = useState<Map<number, BlockerCount>>(new Map());
  const [stepCounts, setStepCounts] = useState<Map<number, number>>(new Map());
  // V66 (GS-FR-05): completed steps per goal, for "x of y steps".
  const [stepsDone, setStepsDone] = useState<Map<number, number>>(new Map());
  // V66 (GS-FR-05): the goal's life area; blank uses the dream's.
  const [goalAreaId, setGoalAreaId] = useState('');
  const [dreamId, setDreamId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [successCriteria, setSuccessCriteria] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [letterRank, setLetterRank] = useState('');
  const [targetDate, setTargetDate] = useState('');
  // V72.1 (FR-72.1-35): optional start date.
  const [startDate, setStartDate] = useState('');
  const [status, setStatus] = useState<WorkStatus>('NOT_STARTED');
  const [moonshot, setMoonshot] = useState(false);
  const [moonshotVision, setMoonshotVision] = useState('');
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('BOTTOM_UP');
  // In the URL, not component state: the dashboard links straight into a
  // filtered view, and a filtered list stays shareable and bookmarkable.
  const [filterVisionAreaId, setFilterVisionAreaId] = useUrlFilter('visionAreaId');
  const [filterDreamId, setFilterDreamId] = useUrlFilter('dreamId');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterPriority, setFilterPriority] = useUrlFilter('priority');
  const [filterLetterRank, setFilterLetterRank] = useUrlFilter('letterRank');
  const [filterOverdueOnly, setFilterOverdueOnly] = useUrlFlag('overdue');
  const [filterMoonshotOnly, setFilterMoonshotOnly] = useUrlFlag('moonshot');
  // Target-date range (BRD C-6). Inclusive on both ends; either bound may be
  // empty. Goals without a target date drop out while a bound is set.
  const [filterTargetFrom, setFilterTargetFrom] = useUrlFilter('targetFrom');
  const [filterTargetTo, setFilterTargetTo] = useUrlFilter('targetTo');
  const [quickParentId, setQuickParentId] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<WorkStatus>('IN_PROGRESS');
  const [bulkPriority, setBulkPriority] = useState<Priority>('HIGH');
  const [bulkApplying, setBulkApplying] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  // FR-35: the goal whose synergy links are open in the dialog, if any.
  const [synergyGoal, setSynergyGoal] = useState<Goal | null>(null);
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-goals', 'list');
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  // Arrived from a dream's "Add goal" shortcut: pre-select that dream and open
  // the create form. The create params are then stripped so a refresh or back
  // doesn't reopen an empty form. Runs once on mount.
  useEffect(() => {
    if (searchParams.get('create') !== 'goal') {
      return;
    }
    const parent = searchParams.get('parent');
    if (parent) {
      setDreamId(parent);
    }
    setAutoOpenCreate(true);
    const next = new URLSearchParams(searchParams);
    next.delete('create');
    next.delete('parent');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void Promise.all([listDreams(token), listVisionAreas(token)]).then(([dreamData, areaData]) => {
      setDreams(dreamData.filter((dream) => dream.status !== 'ARCHIVED'));
      setVisionAreas(areaData);
      setDreamId((current) => current || String(dreamData[0]?.id ?? ''));
      setQuickParentId((current) => current || String(dreamData[0]?.id ?? ''));
    });
    void listSteps(token).then((steps) => {
      const counts = new Map<number, number>();
      const done = new Map<number, number>();
      for (const step of steps) {
        counts.set(step.goalId, (counts.get(step.goalId) ?? 0) + 1);
        if (step.status === 'COMPLETED') done.set(step.goalId, (done.get(step.goalId) ?? 0) + 1);
      }
      setStepCounts(counts);
      setStepsDone(done);
      // V17 BL-FR-15: blockers and Blocked tasks under each goal's steps.
      void (async () => {
        try {
          const [tasks, obstacles] = await Promise.all([listTasks(token), listObstacles(token)]);
          if (Array.isArray(tasks) && Array.isArray(obstacles)) {
            setGoalBlockers(computeBlockerRollup({ obstacles, tasks, steps, goals: [] }).byGoal);
          }
        } catch {
          // The count is a convenience; the table works without it.
        }
      })();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!dreamId) {
      crud.form.setFailure(fieldFailure({ dreamId: tr('Choose one from the list.') }));
      return false;
    }
    // FR-59.4: captured before the save so we know whether this is actually
    // a transition INTO Completed, not just "is Completed."
    const editingId = crud.editingId;
    const previousStatus = editingId != null ? crud.items.find((item) => item.id === editingId)?.status : undefined;
    const success = await crud.save({
      dreamId: Number(dreamId),
      title,
      description,
      successCriteria,
      priority,
      letterRank: letterRank || undefined,
      startDate: startDate || null,
      targetDate: targetDate || undefined,
      status,
      moonshot,
      moonshotVision: moonshot ? moonshotVision : undefined,
      scheduleMode,
      visionAreaId: goalAreaId ? Number(goalAreaId) : undefined,
    });
    if (success) {
      setGoalAreaId('');
      setTitle('');
      setDescription('');
      setSuccessCriteria('');
      setLetterRank('');
      setMoonshot(false);
      setMoonshotVision('');
      setScheduleMode('BOTTOM_UP');
      if (token && editingId != null && previousStatus !== 'COMPLETED' && status === 'COMPLETED') {
        void nudgeContributionForGoal({ token, goalId: editingId, showToast, navigate });
      }
    }
    return success;
  }

  function startEdit(goal: Goal) {
    crud.startEdit(goal.id);
    setDreamId(String(goal.dreamId));
    setGoalAreaId(goal.visionAreaId ? String(goal.visionAreaId) : '');
    setTitle(goal.title);
    setDescription(goal.description ?? '');
    setSuccessCriteria(goal.successCriteria ?? '');
    setPriority(goal.priority);
    setLetterRank(goal.letterRank ?? '');
    setTargetDate(goal.targetDate ?? '');
    setStartDate(goal.startDate ?? '');
    setStatus(goal.status);
    setMoonshot(goal.moonshot);
    setMoonshotVision(goal.moonshotVision ?? '');
    setScheduleMode(goal.scheduleMode);
  }

  function cancelEdit() {
    crud.cancelEdit();
    setGoalAreaId('');
    setTitle('');
    setDescription('');
    setSuccessCriteria('');
    setPriority('HIGH');
    setLetterRank('');
    setTargetDate('');
    setStartDate('');
    setStatus('NOT_STARTED');
    setMoonshot(false);
    setMoonshotVision('');
    setScheduleMode('BOTTOM_UP');
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are the dragged goal's own dream's non-archived goals, ordered by
  // current position. Dropping onto a goal from a different dream is a
  // no-op — reordering only makes sense within the same parent.
  async function handleReorderGoals(draggedId: number, targetId: number) {
    const dragged = crud.items.find((item) => item.id === draggedId);
    const target = crud.items.find((item) => item.id === targetId);
    if (!token || !dragged || !target || dragged.dreamId !== target.dreamId) {
      return;
    }
    const orderedIds = crud.items
      .filter((item) => item.dreamId === dragged.dreamId && !item.archived)
      .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id)
      .map((item) => item.id);
    const fromIndex = orderedIds.indexOf(draggedId);
    const toIndex = orderedIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) {
      return;
    }
    const nextOrder = [...orderedIds];
    nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, draggedId);
    try {
      await reorderGoals(token, dragged.dreamId, nextOrder);
      await crud.reload();
    } catch (reorderError) {
      crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder goals.'));
    }
  }

  async function archiveImpactMessage(goal: Goal) {
    if (!token) {
      return 'Archive this goal?';
    }
    const impact = await getGoalArchiveImpact(token, goal.id);
    return tr('Archiving "{title}" also archives {steps} step(s) and {tasks} task(s). Everything can be restored later with "Show archived".', { title: goal.title, steps: impact.steps, tasks: impact.tasks });
  }

  const filteredGoals = crud.items.filter((goal) => {
    if (filterDreamId && String(goal.dreamId) !== filterDreamId) {
      return false;
    }
    if (filterVisionAreaId) {
      const dream = dreams.find((item) => item.id === goal.dreamId);
      if (String(dream?.visionAreaId ?? '') !== filterVisionAreaId) {
        return false;
      }
    }
    if (filterStatus && goal.status !== filterStatus) {
      return false;
    }
    if (filterPriority && goal.priority !== filterPriority) {
      return false;
    }
    if (filterLetterRank && goal.letterRank !== filterLetterRank) {
      return false;
    }
    if (filterOverdueOnly && !isOverdue(goal.targetDate, goal.status)) {
      return false;
    }
    if (filterMoonshotOnly && !goal.moonshot) {
      return false;
    }
    // Target-date range: string compare is safe because targetDate is ISO yyyy-MM-dd.
    if (filterTargetFrom && (!goal.targetDate || goal.targetDate < filterTargetFrom)) {
      return false;
    }
    if (filterTargetTo && (!goal.targetDate || goal.targetDate > filterTargetTo)) {
      return false;
    }
    if (!matchesSearch(searchTerm, goal.code, goal.title, goal.description, goal.successCriteria)) {
      return false;
    }
    return true;
  });

  // FR-57.4-style: only letters actually in use are offered, so the dropdown
  // doesn't show 26 mostly-empty options.
  const letterRankOptions = letterRankFilterOptions(crud.items);

  // Same idea as the quick-add row below: an active dream filter is a strong
  // hint of which dream the next goal belongs under.
  function openCreateGoal() {
    if (filterDreamId) {
      setDreamId(filterDreamId);
    }
    setCreateOpen(true);
  }

  // FR-22.1 quick-add: title + parent only; defaults keep BR-16 satisfied.
  // An active dream filter takes over as the parent so the row creates under
  // the dream it displays and the new goal stays visible in the filtered list.
  const quickAddParentId = filterDreamId || quickParentId;

  function handleQuickParentChange(value: string) {
    setQuickParentId(value);
    if (filterDreamId) {
      setFilterDreamId(value);
    }
  }

  async function handleQuickAdd(title: string) {
    if (!token || !quickAddParentId) {
      return;
    }
    try {
      await createGoal(token, {
        dreamId: Number(quickAddParentId),
        title,
        startDate: null,
        priority: 'MEDIUM',
        status: 'NOT_STARTED',
        moonshot: false,
        scheduleMode: 'BOTTOM_UP',
      });
      await crud.reload();
    } catch (addError) {
      crud.setError(addError instanceof Error ? addError.message : tr('Unable to add goal.'));
    }
  }

  // Board drag/dropdown move, using the goal status PATCH endpoint.
  async function handleMove(goal: Goal, nextStatus: WorkStatus) {
    if (!token || goal.status === nextStatus) {
      return;
    }
    try {
      await updateGoalStatus(token, goal.id, nextStatus);
      await crud.reload();
      if (nextStatus === 'COMPLETED') {
        void nudgeContributionForGoal({ token, goalId: goal.id, showToast, navigate });
      }
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update goal status.'));
    }
  }

  async function handleBulkPriority() {
    if (!token || selectedIds.size === 0) {
      return;
    }
    setBulkApplying(true);
    try {
      await Promise.all([...selectedIds].map((id) => {
        const goal = crud.items.find((item) => item.id === id);
        return goal ? updateGoal(token, goal.id, { ...goalRequest(goal), priority: bulkPriority }) : Promise.resolve();
      }));
      await crud.reload();
      showToast(tr(selectedIds.size === 1 ? tr('Updated 1 goal.') : 'Updated {count} goals.', { count: selectedIds.size }));
      setSelectedIds(new Set());
    } catch (bulkError) {
      crud.setError(bulkError instanceof Error ? bulkError.message : tr('Unable to update selected goals.'));
    } finally {
      setBulkApplying(false);
    }
  }

  async function handleBulkApply() {
    if (!token || selectedIds.size === 0) {
      return;
    }
    setBulkApplying(true);
    try {
      await Promise.all([...selectedIds].map((id) => updateGoalStatus(token, id, bulkStatus)));
      await crud.reload();
      showToast(tr(selectedIds.size === 1 ? tr('Updated 1 goal.') : 'Updated {count} goals.', { count: selectedIds.size }));
      setSelectedIds(new Set());
    } catch (bulkError) {
      crud.setError(bulkError instanceof Error ? bulkError.message : tr('Unable to update selected goals.'));
    } finally {
      setBulkApplying(false);
    }
  }

  // FR-23.1: each goal row shows its ancestry, every segment navigable.
  function goalCrumbs(goal: Goal) {
    const dream = dreams.find((item) => item.id === goal.dreamId);
    const area = visionAreas.find((item) => item.id === dream?.visionAreaId);
    return [
      area && { label: area.name, to: `/dreams?visionAreaId=${area.id}` },
      dream && { label: dream.title, to: `/dreams/${dream.id}` },
    ].filter(Boolean) as { label: string; to: string }[];
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderGoalActions(goal: Goal, more: { label: string; onClick: () => void }[] = []) {
    return (
      <RowActionsMenu
        onEdit={() => startEdit(goal)}
        onArchive={() => crud.archive(goal.id)}
        onRestore={() => void crud.restore(goal.id)}
        onDeletePermanently={() => crud.permanentlyDelete(goal.id)}
        archived={goal.archived}
        confirmArchive={() => archiveImpactMessage(goal)}
        extraActions={[
          { label: tr('View steps'), onClick: () => navigate(`/steps?goalId=${goal.id}`) },
          { label: tr('Add step'), onClick: () => navigate(`/steps?create=step&parent=${goal.id}`) },
          // V27 SR-FR-11: trim this goal's steps and tasks.
          ...(!goal.archived ? [{ label: tr('Streamline'), onClick: () => navigate(`/streamline/new?goalId=${goal.id}&from=PLAN`) }] : []),
          { label: tr('Synergy links'), onClick: () => setSynergyGoal(goal) },
          ...more,
        ]}
        label={tr('Goal actions')}
      />
    );
  }

  /** V86 (FR-86-01 to FR-86-05): the goal's phone card. */
  function goalMobileCard(goal: Goal, tools: PhoneCardTools) {
    const done = goal.status === 'COMPLETED';
    return (
      <PhoneCard
        title={goal.title}
        done={done}
        onOpen={() => recordDrawer.open(goal.id)}
        path={goalCrumbs(goal).slice(1).map((crumb) => crumb.label).join(' › ')}
        menu={renderGoalActions(goal, goal.archived ? [] : tools.moveActions)}
        status={goal.archived ? <StatusBadge status={goal.status} /> : (
          <PhoneStatusChip value={goal.status} dreamRow={false} title={goal.title}
            onOpen={() => statusSheet.open({ title: goal.title, value: goal.status, dreamRow: false }, { onStatus: (next) => void handleMove(goal, next as WorkStatus) })} />
        )}
        progress={Number(goal.progressPercent)}
        meta={(
          <>
            {tr('Target')} <RelativeDate date={goal.targetDate ?? undefined} completed={done} />
            {goal.moonshot && <> · {tr('Moonshot goal')}</>}
            {goal.scheduleOverrun && <> · {tr('Schedule overrun')}</>}
            {(goal.priority === 'HIGH' || goal.priority === 'CRITICAL') && <> · <PriorityBadge priority={goal.priority} /></>}
          </>
        )}
      >
        <StreamlineChip review={latestStreamline.byGoal.get(goal.id)} />
      </PhoneCard>
    );
  }

  const columns: DataTableColumn<Goal>[] = [
    {
      key: 'position',
      label: tr('Order'),
      sortValue: (goal) => goal.sortOrder ?? Number.MAX_SAFE_INTEGER,
      render: (goal) => (goal.sortOrder != null ? goal.sortOrder + 1 : '—'),
    },
    { key: 'code', label: tr('Code'), sortValue: (goal) => goal.code, sx: { fontSize: 'var(--font-caption)', color: 'var(--text-label)' }, render: (goal) => <RecordCode code={goal.code} /> },
    {
      key: 'title',
      label: tr('Goal'),
      sortValue: (goal) => goal.title,
      className: 'title-col',
      sx: { fontWeight: 500 },
      render: (goal) => (
        <>
          <span className="title-line title-line--button">
            {goal.moonshot && (
              <Tooltip title={goal.moonshotVision || tr('Moonshot goal')} arrow>
                <Box component="span" sx={{ display: 'inline-flex', color: moonshotViolet }} role="img" aria-label={tr('Moonshot goal')}>
                  <Rocket size={ICON_SIZE.control} />
                </Box>
              </Tooltip>
            )}
            {goal.scheduleOverrun && (
              <Tooltip title={goal.scheduleOverrunDetail || tr('A step runs past this goal\'s fixed target date.')} arrow>
                <Box component="span" sx={{ display: 'inline-flex', color: 'var(--palette-warning-dark)' }} role="img" aria-label={tr('Schedule overrun')}>
                  <TriangleAlert size={ICON_SIZE.control} />
                </Box>
              </Tooltip>
            )}
            <button type="button" className="record-open" onClick={() => recordDrawer.open(goal.id)}>{goal.title}</button>
          </span>
          {/* V27: the latest Streamline review of this goal. */}
          <StreamlineChip review={latestStreamline.byGoal.get(goal.id)} />
          <Breadcrumbs crumbs={goalCrumbs(goal)} />
        </>
      ),
    },
    {
      // V78 (FR-78-12): the date says "overdue" in words, so the row needs no colour wash.
      key: 'targetDate',
      label: tr('Target'),
      className: 'date-col',
      sortValue: (goal) => goal.targetDate ?? '',
      render: (goal) => <RelativeDate date={goal.targetDate ?? undefined} completed={goal.status === 'COMPLETED'} />,
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (goal) => priorityRank(goal.priority),
      render: (goal) => <PriorityBadge priority={goal.priority} />,
    },
    {
      key: 'letterRank',
      label: tr('Rank'),
      sortValue: (goal) => goal.letterRank ?? '',
      render: (goal) => goal.letterRank ?? '—',
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (goal) => workStatusRank(goal.status),
      render: (goal) => <StatusBadge status={goal.status} />,
    },
    {
      key: 'steps',
      label: tr('Steps'),
      sortValue: (goal) => stepCounts.get(goal.id) ?? 0,
      render: (goal) => tr('{done} of {total} steps', { done: stepsDone.get(goal.id) ?? 0, total: stepCounts.get(goal.id) ?? 0 }),
    },
    {
      // V66 (GS-FR-05): the goal's own life area.
      key: 'lifeArea',
      label: tr('Life area'),
      sortValue: (goal) => visionAreas.find((area) => area.id === goal.visionAreaId)?.name ?? '',
      render: (goal) => visionAreas.find((area) => area.id === goal.visionAreaId)?.name ?? '—',
    },
    {
      // V17 BL-FR-15: read-only; blockers are added on steps and tasks.
      key: 'blockers',
      label: tr('Blockers'),
      sortValue: (goal) => {
        const count = rollupFor(goalBlockers, goal.id);
        return count.blockers + count.blockedTasks;
      },
      render: (goal) => (blockerRollupText(rollupFor(goalBlockers, goal.id))
        ? <BlockerRollupLink count={rollupFor(goalBlockers, goal.id)} goalId={goal.id} />
        : '—'),
    },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (goal) => Number(goal.progressPercent),
      render: (goal) => <ProgressBar value={Number(goal.progressPercent)} />,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (goal) => renderGoalActions(goal),
    },
  ];

  const formFields = (
    <>
      <Field name="dreamId">
        {tr('Dream')}
        <FormControl fullWidth size="small" required>
          <Select SelectDisplayProps={{ 'aria-label': "Dream" }} value={dreamId} onChange={(event) => setDreamId(event.target.value)}>
            {dreams.map((dream) => <MenuItem value={String(dream.id)} key={dream.id}>{dream.title}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      <Field name="visionAreaId">
        {tr('Life area')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Life area') }} displayEmpty value={goalAreaId} onChange={(event) => setGoalAreaId(event.target.value)}>
            <MenuItem value="">{tr('Same as the dream')}</MenuItem>
            {visionAreas.map((area) => <MenuItem value={String(area.id)} key={area.id}>{area.name}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      <Field name="title">
        {tr('Title')}
        <Input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus />
      </Field>
      <Field name="priority">
        {tr('Priority')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Priority" }} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
            <MenuItem value="LOW">{tr('Low')}</MenuItem>
            <MenuItem value="MEDIUM">{tr('Medium')}</MenuItem>
            <MenuItem value="HIGH">{tr('High')}</MenuItem>
            <MenuItem value="CRITICAL">{tr('Critical')}</MenuItem>
          </Select>
        </FormControl>
      </Field>
      <Field name="letterRank">
        {tr('Rank')}
        <Input
          value={letterRank}
          onChange={(event) => setLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
          placeholder={tr('e.g. A')}
          maxLength={1}
        />
        <span className="field-hint">
          {tr('Optional. A, B, C… — assigned after listing everything, to mark which goals under this dream come first. Ties are fine; nothing enforces a unique order.')}
        </span>
      </Field>
      <Field name="status">
        {tr('Status')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Status" }} value={status} onChange={(event) => setStatus(event.target.value as WorkStatus)}>
            <MenuItem value="NOT_STARTED">{tr('Not Started')}</MenuItem>
            <MenuItem value="IN_PROGRESS">{tr('In Progress')}</MenuItem>
            <MenuItem value="WAITING">{tr('Waiting')}</MenuItem>
            <MenuItem value="BLOCKED">{tr('Blocked')}</MenuItem>
            <MenuItem value="PAUSED">{tr('Paused')}</MenuItem>
            <MenuItem value="COMPLETED">{tr('Completed')}</MenuItem>
          </Select>
        </FormControl>
      </Field>
      <Field name="startDate">
        {tr('Start Date')}
        <Input type="date" value={startDate} max={targetDate || undefined}
          onChange={(event) => setStartDate(event.target.value)} />
      </Field>
      <Field name="targetDate">
        {tr('Target Date')}
        <Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
      </Field>
      {/* V17 BL-FR-12, BL-FR-13: the goal is the result only. */}
      <OutcomeOnlyHint level="goal" texts={[title, description, successCriteria]}
        recordKey={crud.editingId != null ? `goal-${crud.editingId}` : undefined} />
      <Field name="successCriteria" className="field-full">
        {tr("How you'll know it's done")}
        <Textarea value={successCriteria} onChange={(event) => setSuccessCriteria(event.target.value)} />
      </Field>
      <label className="field-full">
        <span className="inline-meta">
          <Checkbox checked={moonshot} onChange={(event) => setMoonshot(event.target.checked)} />
          {tr('Moonshot goal')}
        </span>
      </label>
      {moonshot && (
        <Field name="moonshotVision" className="field-full">
          {tr('Moonshot vision')}
          <Textarea value={moonshotVision} onChange={(event) => setMoonshotVision(event.target.value)} />
          <span className="field-hint">
            {tr('If resources were no limit, what would the ideal result look like? Aim beyond what feels achievable — this is aspirational only and never changes the goal\'s progress or completion.')}
          </span>
        </Field>
      )}
      <Field name="scheduleMode" className="field-full">
        {tr('Target date scheduling')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': 'Target date scheduling' }} value={scheduleMode} onChange={(event) => setScheduleMode(event.target.value as ScheduleMode)}>
            <MenuItem value="BOTTOM_UP">{scheduleModeLabels.BOTTOM_UP}</MenuItem>
            <MenuItem value="TOP_DOWN_FIXED">{scheduleModeLabels.TOP_DOWN_FIXED}</MenuItem>
          </Select>
        </FormControl>
        <span className="field-hint">
          {scheduleMode === 'BOTTOM_UP'
            ? "This goal's target date must be on or after its steps' target dates — set from the bottom up."
            : tr('A real external deadline that cannot move. Steps running past it are flagged, not blocked.')}
        </span>
      </Field>
      <Field name="description" className="field-full">
        Description
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
    </>
  );

  return (
    <PageSection
      title={tr('Goals')}
      subtitle={tr('Define specific results for each dream.')}
      createAction={{ label: tr('Create goal'), onClick: openCreateGoal, disabled: dreams.length === 0 }}
      phoneCompact
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Create goal')}
        editTitle="Edit Goal"
        form={crud.form}
        disabled={dreams.length === 0}
        autoOpenCreate={autoOpenCreate}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </CrudModalForm>
      {synergyGoal && token && (
        <GoalSynergyDialog goal={synergyGoal} goals={crud.items} token={token} onClose={() => setSynergyGoal(null)} />
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <SummaryStrip
        chips={[
          { key: 'total', label: crud.items.length === 1 ? 'goal' : 'goals', count: crud.items.length },
          { key: 'overdue', label: 'overdue', count: crud.items.filter((goal) => isOverdue(goal.targetDate, goal.status)).length, tone: 'critical', active: filterOverdueOnly, onClick: () => setFilterOverdueOnly(!filterOverdueOnly) },
          { key: 'blocked', label: 'blocked', count: crud.items.filter((goal) => goal.status === 'BLOCKED').length, tone: 'warning', active: filterStatus === 'BLOCKED', onClick: () => setFilterStatus(filterStatus === 'BLOCKED' ? '' : 'BLOCKED') },
          { key: 'completed', label: 'completed', count: crud.items.filter((goal) => goal.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => setFilterStatus(filterStatus === 'COMPLETED' ? '' : 'COMPLETED') },
        ]}
      />
      <FilterPanel activeCount={[searchTerm, filterVisionAreaId, filterDreamId, filterStatus, filterPriority, filterLetterRank, filterOverdueOnly, filterMoonshotOnly, filterTargetFrom, filterTargetTo].filter(Boolean).length}>
        <SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel="goals" />
        <FilterSelect
          label={tr('Vision Area')}
          value={filterVisionAreaId}
          onChange={setFilterVisionAreaId}
          options={optionsFromEntities(visionAreas, (area) => area.name)}
        />
        <FilterSelect
          label={tr('Dream')}
          value={filterDreamId}
          onChange={setFilterDreamId}
          options={optionsFromEntities(dreams, (dream) => dream.title)}
        />
        <FilterSelect
          label={tr('Status')}
          value={filterStatus}
          onChange={setFilterStatus}
          options={statusOptions.map((option) => ({ value: option.value, label: option.label }))}
        />
        <FilterSelect
          label={tr('Priority')}
          value={filterPriority}
          onChange={setFilterPriority}
          options={optionsFromLabels(priorityLabels)}
        />
        {letterRankOptions.length > 0 && (
          <FilterSelect
            label={tr('Rank')}
            value={filterLetterRank}
            onChange={setFilterLetterRank}
            options={letterRankOptions}
          />
        )}
        <label>
          {tr('Target from')}
          <Input type="date" value={filterTargetFrom} onChange={(event) => setFilterTargetFrom(event.target.value)} />
        </label>
        <label>
          {tr('Target to')}
          <Input type="date" value={filterTargetTo} onChange={(event) => setFilterTargetTo(event.target.value)} />
        </label>
        <label className="checkbox-field">
          <Checkbox checked={filterOverdueOnly} onChange={(event) => setFilterOverdueOnly(event.target.checked)} />
          {tr('Overdue only')}
        </label>
        <label className="checkbox-field">
          <Checkbox checked={filterMoonshotOnly} onChange={(event) => setFilterMoonshotOnly(event.target.checked)} />
          {tr('Moonshots only')}
        </label>
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      <div className="view-toggle-row">
        <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Goal view')} />
      </div>
      {crud.items.length > 0 && dreams.length > 0 && (
        <QuickAddRow
          parentLabel={tr('Dream')}
          parents={dreams.map((dream) => ({ value: String(dream.id), label: dream.title }))}
          parentValue={quickAddParentId}
          onParentChange={handleQuickParentChange}
          placeholder={tr('New goal title — Enter to add')}
          onAdd={handleQuickAdd}
        />
      )}
      {!crud.loading && crud.items.length === 0 ? (
        <EmptyState
          headline={tr('No goals yet')}
          icon={GoalsIcon}
          action={
            dreams.length === 0 ? (
              <Button type="button" variant="secondary" onClick={() => navigate('/dreams?create=dream')}>{tr('Create a dream first')}</Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Create your first goal')}</Button>
            )
          }
        >
          {tr('Goals are the major results that make a dream real. Each goal breaks down into steps and tasks.')}
        </EmptyState>
      ) : null}
      {crud.items.length > 0 && viewMode === 'board' && (
        <StatusBoard
          boardKey="goals"
          items={filteredGoals}
          columns={statusOptions}
          statusOf={(goal) => goal.status}
          entityLabel="goals"
          onMove={(goal, nextStatus) => void handleMove(goal, nextStatus)}
          cardClassName={(goal) => (isOverdue(goal.targetDate, goal.status) ? 'list-card--overdue' : '')}
          renderCard={(goal) => (
            <>
              <strong>
                {goal.moonshot && (
                  <Tooltip title={goal.moonshotVision || tr('Moonshot goal')} arrow>
                    <Box component="span" sx={{ display: 'inline-flex', color: moonshotViolet, mr: 0.75, verticalAlign: 'middle' }} role="img" aria-label={tr('Moonshot goal')}>
                      <Rocket size={ICON_SIZE.control} />
                    </Box>
                  </Tooltip>
                )}
                {goal.scheduleOverrun && (
                  <Tooltip title={goal.scheduleOverrunDetail || tr('A step runs past this goal\'s fixed target date.')} arrow>
                    <Box component="span" sx={{ display: 'inline-flex', color: 'var(--palette-warning-dark)', mr: 0.75, verticalAlign: 'middle' }} role="img" aria-label={tr('Schedule overrun')}>
                      <TriangleAlert size={ICON_SIZE.control} />
                    </Box>
                  </Tooltip>
                )}
                {goal.title}
              </strong>
              <p><RecordCode code={goal.code} /> · {tr('{done} of {total} steps', { done: stepsDone.get(goal.id) ?? 0, total: stepCounts.get(goal.id) ?? 0 })}{goal.targetDate ? <> {tr('· Target')} <RelativeDate date={goal.targetDate} completed={goal.status === 'COMPLETED'} /></> : ''}</p>
              <div className="inline-meta">
                <PriorityBadge priority={goal.priority} />
                <span>{goal.progressPercent}%</span>
              </div>
              <ProgressBar value={Number(goal.progressPercent)} />
            </>
          )}
          cardActions={(goal) => renderGoalActions(goal)}
        />
      )}
      {crud.items.length > 0 && viewMode === 'list' && (
      <Card className="wide-title-table">
        <CardContent>
          <DataTable
            mobileCard={goalMobileCard}
            storageKey="goals"
            rows={filteredGoals}
            columns={columns}
            emptyMessage={tr('No goals match these filters.')}
            defaultSortKey="position"
            defaultSortDirection="asc"
            reorder={{ columnKey: 'position', onReorder: (draggedId, targetId) => void handleReorderGoals(draggedId, targetId) }}
            pageResetKey={`${searchTerm}|${filterVisionAreaId}|${filterDreamId}|${filterStatus}|${filterPriority}|${filterLetterRank}|${filterOverdueOnly}|${filterMoonshotOnly}|${filterTargetFrom}|${filterTargetTo}`}
            rowClassName={(goal) => (goal.archived ? 'row-archived' : isOverdue(goal.targetDate, goal.status) ? 'row-overdue' : '')}
            selection={{
              selectedIds,
              onChange: setSelectedIds,
              rowLabel: (goal) => goal.title,
              actions: (
                <>
                  <label>
                    {tr('Set status')}
                    <FormControl fullWidth size="small">
                      <Select SelectDisplayProps={{ 'aria-label': "Set status" }} value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as WorkStatus)}>
                        {statusOptions.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </label>
                  <Button type="button" variant="secondary" onClick={() => void handleBulkApply()} disabled={bulkApplying}>
                    {bulkApplying ? tr('Applying...') : tr('Apply')}
                  </Button>
                  <label>
                    {tr('Set priority')}
                    <FormControl fullWidth size="small">
                      <Select SelectDisplayProps={{ 'aria-label': 'Set priority' }} value={bulkPriority} onChange={(event) => setBulkPriority(event.target.value as Priority)}>
                        <MenuItem value="LOW">{tr('Low')}</MenuItem>
                        <MenuItem value="MEDIUM">{tr('Medium')}</MenuItem>
                        <MenuItem value="HIGH">{tr('High')}</MenuItem>
                        <MenuItem value="CRITICAL">{tr('Critical')}</MenuItem>
                      </Select>
                    </FormControl>
                  </label>
                  <Button type="button" variant="secondary" onClick={() => void handleBulkPriority()} disabled={bulkApplying}>{tr('Apply')}</Button>
                  <BulkArchiveAction
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    items={crud.items}
                    entityLabel={tr('goal(s)')}
                    onArchive={crud.archiveMany}
                    onRestore={crud.restoreMany}
                    onDeletePermanently={crud.permanentlyDeleteMany}
                  />
                </>
              ),
            }}
          />
        </CardContent>
      </Card>
      )}
      {recordDrawer.drawer}
      {statusSheet.sheet}
    </PageSection>
  );
}

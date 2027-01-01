import { useGo } from '../components/in-place/useGo';
import { ProgressCell, useListDensity, ViewButton } from '../components/planning/ListCells';
import { PlanCard } from '../components/planning/PlanCard';
import { PlanningLook } from '../components/planning/PlanningLook';
import { planColumnHead } from '../components/planning/columnHead';
import { useColumnCreate } from '../components/planning/useColumnCreate';
import { useThemeSettings } from '../context/ThemeModeContext';
import { usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useState } from 'react';
import { isInView, offered } from '../utils/visibility';
import { RecordCode } from '../components/common/RecordCode';
import { listObstacles } from '../api/obstacleApi';
import { listTasks } from '../api/taskApi';
import { BlockerRollupLink, blockerRollupText } from '../components/coaching/BlockerRollupLink';
import { archiveQuestion, deleteManyDetail, deleteQuestion } from '../utils/archiveTexts';
import { computeBlockerRollup, rollupFor, type BlockerCount } from '../utils/blockerRollup';
import { useNavigate, } from 'react-router';
import { Rocket, TriangleAlert } from 'lucide-react';
import { GoalsIcon } from '../components/common/concept-icons';
import { listDreams } from '../api/dreamApi';
import { listSteps } from '../api/stepApi';
import { archiveGoal, permanentlyDeleteGoal, createGoal, listGoals, reorderGoals, updateGoal } from '../api/goalApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Tooltip from '@mui/material/Tooltip';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useHiddenColumns } from '../components/common/useHiddenColumns';
import { useBulkChange } from '../hooks/useBulkChange';
import { usePhoneSelect } from '../hooks/usePhoneSelect';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable, type DataTableColumn, type RowTools } from '../components/common/DataTable';
import { bySortOrder, orderWithin, saveMove, type Reordered } from '../utils/reorder';
import { PhoneCard } from '../components/common/PhoneCard';
import { StatusMenuButton } from '../components/common/StatusMenuButton';
import { useRowChange, type RowChangeConfig } from '../hooks/useRowChange';
import { DateCell, Phase, RowNoteLine, ValueCell } from '../components/common/RowValue';
import { PhoneStatusChip, usePhoneStatusSheet } from '../components/vision-map/tree/PhoneControls';
import { EmptyState } from '../components/common/EmptyState';
import { GoalFormFields, goalFormValues, NEW_GOAL } from '../components/forms/GoalFormFields';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { QuickAddRow } from '../components/common/QuickAddRow';
import { RelativeDate } from '../components/common/RelativeDate';
import { ProgressBar } from '../components/common/ProgressBar';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { StreamlineChip } from '../components/streamline/StreamlineChip';
import { useLatestStreamline } from '../hooks/useLatestStreamline';
import { GoalSynergyDialog } from '../components/common/GoalSynergyDialog';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useParentFirst, type ParentsState } from '../hooks/useParentFirst';
import { ParentFirstDialog, parentFirstLabel } from '../components/common/ParentFirstDialog';
import { useFormStore } from '../hooks/useFormValues';
import { FormWithValues } from '../components/common/FormWithValues';
import { useStoredState } from '../hooks/useStoredState';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import type { Dream, Goal, GoalRequest, VisionArea, WorkStatus } from '../types/vision';
import { useListAddress } from '../hooks/useListAddress';
import { moonshotViolet } from '../theme';
import { nudgeContributionForGoal } from '../utils/contributionNudge';
import { priorityLabels, workStatusLabels } from '../utils/enumLabels';
import { isOverdue } from '../utils/overdue';
import { idOf, isDate, isFlag, isLetter, oneOf } from '../utils/listFilters';
import { matchesSearch } from '../utils/search';
import { priorityRank, workStatusRank, letterRankFilterOptions } from '../utils/sortRank';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { failureText, fieldFailure } from '../utils/formErrors';
import { ICON_SIZE } from '../design/sizes';

const statusOptions: { value: WorkStatus; label: string }[] = [
  { value: 'NOT_STARTED', label: tr('Not started') },
  { value: 'IN_PROGRESS', label: tr('In progress') },
  { value: 'WAITING', label: tr('Waiting') },
  { value: 'BLOCKED', label: tr('Blocked') },
  { value: 'PAUSED', label: tr('Paused') },
  { value: 'COMPLETED', label: tr('Completed') },
];

export function GoalsPage() {
  const { token } = useAuth();
  const latestStreamline = useLatestStreamline(token);
  const navigate = useNavigate();
  const go = useGo();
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
    planKind: 'GOAL',
  });
  // BRD 41 §5.1: the record detail opens as a drawer over this list (?open=<id>).
  const recordDrawer = useRecordDrawer('goal', () => void crud.reload());
  const statusSheet = usePhoneStatusSheet();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [parents, setParents] = useState<ParentsState>('loading');
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  // Count of live steps per goal, for the Steps column.
  const [goalBlockers, setGoalBlockers] = useState<Map<number, BlockerCount>>(new Map());
  const [stepCounts, setStepCounts] = useState<Map<number, number>>(new Map());
  // V66 (GS-FR-05): completed steps per goal, for "x of y steps".
  const [stepsDone, setStepsDone] = useState<Map<number, number>>(new Map());
  // V99: the fields live in GoalFormFields; the values stay here.
  // In a store: this page with its whole list is not drawn again for each letter.
  const formStore = useFormStore(NEW_GOAL);
  const { change: changeForm, replace: setForm } = formStore;
  // In the address, not component state: the dashboard links straight into a
  // filtered view, and a filtered list stays shareable and bookmarkable.
  // The target-date range (BRD C-6) is inclusive on both ends; either bound may be
  // empty. Goals without a target date drop out while a bound is set.
  const list = useListAddress({
    visionAreaId: idOf(visionAreas), dreamId: idOf(dreams), status: oneOf(statusOptions.map((option) => option.value)), priority: oneOf(priorityLabels), letterRank: isLetter,
    targetFrom: isDate, targetTo: isDate, overdue: isFlag, moonshot: isFlag, noTarget: isFlag,
  });
  const {
    visionAreaId: filterVisionAreaId, dreamId: filterDreamId, status: filterStatus, priority: filterPriority, letterRank: filterLetterRank,
    targetFrom: filterTargetFrom, targetTo: filterTargetTo, overdue: filterOverdueOnly, moonshot: filterMoonshotOnly, noTarget: filterNoTargetOnly,
  } = list.filters;
  const [quickParentId, setQuickParentId] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  // V103 (R-5): a goal with open steps asks before it is completed.
  const [completeAsk, setCompleteAsk] = useState<Goal | null>(null);
  // FR-35: the goal whose synergy links are open in the dialog, if any.
  const [synergyGoal, setSynergyGoal] = useState<Goal | null>(null);
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-goals', 'list');
  const phoneSelect = usePhoneSelect();
  const { className: densityClass, choice: densityChoice } = useListDensity('goals', useThemeSettings().settings.density === 'compact');
  // V145 (FR-145-07): a column's + sets the first status of this one form.
  const columnCreate = useColumnCreate<typeof NEW_GOAL>(changeForm, NEW_GOAL.status);
  const [searchParams, setSearchParams] = usePageParams();
  const { showToast } = useToast();

  // V99 (FR-99-20): Create is never off; what is missing is made first, then the form opens.
  const parentFirst = useParentFirst('goal', parents === 'known' ? { dream: dreams.length } : {});

  // Arrived from a dream's "Add goal" shortcut: pre-select that dream and open
  // the create form. The create params are then stripped so a refresh or back
  // doesn't reopen an empty form. Runs once on mount.
  useEffect(() => {
    if (searchParams.get('create') !== 'goal') {
      return;
    }
    const parent = searchParams.get('parent');
    if (parent) {
      changeForm({ dreamId: parent });
    }
    setAutoOpenCreate(true);
    const next = new URLSearchParams(searchParams);
    next.delete('create');
    next.delete('parent');
    next.delete('then');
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
      setForm((current) => ({ ...current, dreamId: current.dreamId || String(dreamData.find(isInView)?.id ?? '') }));
      setQuickParentId((current) => current || String(dreamData.find(isInView)?.id ?? ''));
    }).then(() => setParents('known'), () => setParents('failed'));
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

  const draft = {
    name: 'goal', id: crud.editingId, open: createOpen || crud.editingId !== null,
    counts: ({ dreamId: _filledIn, ...typed }: typeof NEW_GOAL) => typed,
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const form = formStore.get();
    if (!form.dreamId) {
      crud.form.setFailure(fieldFailure({ dreamId: tr('Choose one from the list.') }));
      return false;
    }
    // FR-59.4: captured before the save so we know whether this is actually
    // a transition INTO Completed, not just "is Completed."
    const editingId = crud.editingId;
    const previousStatus = editingId != null ? crud.items.find((item) => item.id === editingId)?.status : undefined;
    const success = await crud.save({
      ...form,
      dreamId: Number(form.dreamId),
      letterRank: form.letterRank || undefined,
      startDate: form.startDate || null,
      targetDate: form.targetDate || undefined,
      moonshotVision: form.moonshot ? form.moonshotVision : undefined,
      visionAreaId: form.visionAreaId ? Number(form.visionAreaId) : undefined,
    });
    if (success) {
      columnCreate.saved();
      // The next one starts with the same dream, date and priority; the fields behind More details start again.
      setForm((current) => ({ ...NEW_GOAL, dreamId: current.dreamId, ...(editingId == null && { targetDate: current.targetDate, priority: current.priority }) }));
      if (token && editingId != null && previousStatus !== 'COMPLETED' && form.status === 'COMPLETED') {
        void nudgeContributionForGoal({ token, goalId: editingId, showToast, navigate: go });
      }
    }
    return success;
  }

  function startEdit(goal: Goal) {
    crud.startEdit(goal.id);
    setForm(goalFormValues(goal));
  }

  function cancelEdit() {
    crud.cancelEdit();
    setForm((current) => ({ ...NEW_GOAL, dreamId: current.dreamId }));
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are the dragged goal's own dream's non-archived goals, ordered by
  // current position. Dropping onto a goal from a different dream is a
  // no-op — reordering only makes sense within the same parent.
  const order = orderWithin(crud.items, (goal) => goal.dreamId, bySortOrder);
  async function handleReorderGoals(draggedId: number, targetId: number): Promise<Reordered | false> {
    const parentId = crud.items.find((item) => item.id === draggedId)?.dreamId;
    if (!token || parentId === undefined) {
      return false;
    }
    return saveMove(order.siblings(draggedId), draggedId, targetId, async (ids) => {
      try {
        await reorderGoals(token, parentId, ids);
        await crud.reload();
        return true;
      } catch (reorderError) {
        crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder goals.'));
        return false;
      }
    });
  }

  const filteredGoals = crud.items.filter((goal) => {
    if (!crud.isShown(goal)) return false;
    if (filterDreamId && String(goal.dreamId) !== filterDreamId) {
      return false;
    }
    if (filterVisionAreaId) {
      const dream = dreams.find((item) => item.id === goal.dreamId);
      if (String(dream?.visionAreaId ?? '') !== filterVisionAreaId) {
        return false;
      }
    }
    // V100 (FR-100-24): a row changed here stays until the list is loaded again.
    const { status: statusLoaded } = crud.asLoaded(goal);
    if (filterStatus && statusLoaded !== filterStatus) {
      return false;
    }
    if (filterPriority && crud.asLoaded(goal).priority !== filterPriority) {
      return false;
    }
    if (filterLetterRank && goal.letterRank !== filterLetterRank) {
      return false;
    }
    const { targetDate: targetLoaded } = crud.asLoaded(goal);
    if (filterOverdueOnly && !isOverdue(targetLoaded, statusLoaded)) {
      return false;
    }
    if (filterMoonshotOnly && !goal.moonshot) {
      return false;
    }
    // V125 (FR-125-37): goals still open that the report cannot check against time.
    if (filterNoTargetOnly && (targetLoaded || goal.status === 'COMPLETED')) {
      return false;
    }
    // Target-date range: string compare is safe because targetDate is ISO yyyy-MM-dd.
    if (filterTargetFrom && (!targetLoaded || targetLoaded < filterTargetFrom)) {
      return false;
    }
    if (filterTargetTo && (!targetLoaded || targetLoaded > filterTargetTo)) {
      return false;
    }
    if (!matchesSearch(list.search, goal.code, goal.title, goal.description, goal.successCriteria)) {
      return false;
    }
    return true;
  });

  // FR-57.4-style: only letters actually in use are offered, so the dropdown
  // doesn't show 26 mostly-empty options.

  // Same idea as the quick-add row below: an active dream filter is a strong
  // hint of which dream the next goal belongs under.
  function changeCreateOpen(open: boolean) {
    setCreateOpen(open);
    if (!open) columnCreate.takeBack();
  }

  function openCreateGoal(status?: WorkStatus) {
    if (status) columnCreate.give(status);
    if (filterDreamId) {
      changeForm({ dreamId: filterDreamId });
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
      list.setFilters({ dreamId: value });
    }
  }

  async function handleQuickAdd(title: string, _dueDate: string | undefined, saveNumber: string) {
    if (!token || !quickAddParentId) {
      return false;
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
      }, saveNumber);
      await crud.reload();
      return true;
    } catch (addError) {
      crud.setError(failureText(addError, tr('Unable to add goal.')));
      return false;
    }
  }

  // Board drag/dropdown move, using the goal status PATCH endpoint.
  async function handleMove(goal: Goal, nextStatus: WorkStatus) {
    if (!token || goal.status === nextStatus) {
      return;
    }
    if (nextStatus === 'COMPLETED' && openSteps(goal) > 0) {
      setCompleteAsk(goal);
      return;
    }
    await move(goal, nextStatus);
  }

  function openSteps(goal: Goal) {
    return (stepCounts.get(goal.id) ?? 0) - (stepsDone.get(goal.id) ?? 0);
  }

  async function move(goal: Goal, nextStatus: WorkStatus) {
    const result = await inRow.change(goal.id, 'STATUS', nextStatus, {
      answers: nextStatus === 'COMPLETED' ? { confirmed: true } : undefined,
    });
    if (result?.saved && nextStatus === 'COMPLETED') {
      void nudgeContributionForGoal({ token: token!, goalId: goal.id, showToast, navigate: go });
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
        visibility={{ kind: 'GOAL', record: goal, onChanged: () => crud.reload() }}
        onEdit={() => startEdit(goal)}
        onArchive={() => crud.archive(goal.id)}
        onRestore={() => crud.restore(goal.id)}
        onDeletePermanently={() => crud.permanentlyDelete(goal.id)}
        confirmDelete={() => deleteQuestion(token ?? '', 'GOAL', goal)}
        archived={goal.archived}
        confirmArchive={() => archiveQuestion(token ?? '', 'GOAL', goal)}
        extraActions={[
          { label: tr('View steps'), onClick: () => navigate(`/steps?goalId=${goal.id}`) },
          { label: tr('Add step'), onClick: () => go(`/steps?create=step&parent=${goal.id}`) },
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
  function goalMobileCard(goal: Goal, tools: RowTools) {
    const done = goal.status === 'COMPLETED';
    return (
      <PhoneCard
        title={goal.title}
        done={done}
        onOpen={() => recordDrawer.open(goal.id)}
        path={goalCrumbs(goal).slice(1).map((crumb) => crumb.label).join(' › ')}
        menu={renderGoalActions(goal, tools.moveActions)}
        status={goal.archived ? <StatusBadge status={goal.status} /> : (
          <PhoneStatusChip value={goal.status} dreamRow={false} title={goal.title}
            onOpen={() => statusSheet.open({ title: goal.title, value: goal.status, dreamRow: false }, { onStatus: (next) => void handleMove(goal, next as WorkStatus) })} />
        )}
        progress={Number(goal.progressPercent)}
        meta={(
          <>
            {tr('Target')} {targetCell(goal)}
            {goal.moonshot && <> · {tr('Moonshot goal')}</>}
            {goal.scheduleOverrun && <> · {tr('Schedule overrun')}</>}
            {(goal.priority === 'HIGH' || goal.priority === 'CRITICAL') && <> · {priorityCell(goal)}</>}
          </>
        )}
      >
        <StreamlineChip review={latestStreamline.byGoal.get(goal.id)} />
        {noteLine(goal.id)}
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
      render: (goal, tools) => (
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
          {!tools.shared && <Breadcrumbs crumbs={goalCrumbs(goal)} />}
        </>
      ),
    },
    {
      // V78 (FR-78-12): the date says "overdue" in words, so the row needs no colour wash.
      key: 'targetDate',
      label: tr('Target'),
      className: 'date-col',
      sortValue: (goal) => crud.asLoaded(goal).targetDate ?? '',
      render: targetCell,
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (goal) => priorityRank(crud.asLoaded(goal).priority),
      render: priorityCell,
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
      sortValue: (goal) => workStatusRank(crud.asLoaded(goal).status),
      render: (goal) => (goal.archived ? <StatusBadge status={goal.status} /> : (
        <span className="row-value">
          <StatusMenuButton status={inRow.shown(goal.id, 'STATUS', goal.status)} title={goal.title} onStatus={(next) => void handleMove(goal, next)} />
          <Phase phase={inRow.phase(goal.id, 'STATUS')} />
        </span>
      )),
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
      render: (goal) => <ProgressCell value={Number(goal.progressPercent)} />,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (goal, tools) => (
        <span className="planning-row-tools">
          <ViewButton label={tr('View goal')} onClick={() => recordDrawer.open(goal.id)} />
          {renderGoalActions(goal, tools.moveActions)}
        </span>
      ),
    },
  ];
  const hiddenColumns = useHiddenColumns('goals', columns, densityChoice);

  // V103: the bar and the values in the row save through the same calls.
  const changes: RowChangeConfig = {
    token,
    kind: 'GOAL',
    recordOf: (id) => {
      const goal = crud.items.find((item) => item.id === id);
      return goal && {
        code: goal.code, title: goal.title, archived: goal.archived, completed: goal.status === 'COMPLETED',
        values: { STATUS: goal.status, PRIORITY: goal.priority, DATE: goal.targetDate ?? null }, openSteps: openSteps(goal),
      };
    },
    statuses: statusOptions,
    level: { field: 'PRIORITY', options: optionsFromLabels(priorityLabels) },
    onSaved: (result) => {
      if (result.record) crud.replace(result.record as Goal);
    },
    openRecord: (id) => recordDrawer.open(id),
  };
  const bulk = useBulkChange({
    ...changes, date: { optional: true }, selectedIds, onSelectionChange: setSelectedIds,
    visibleIds: filteredGoals.map((goal) => goal.id), ready: !crud.loading,
  });
  const inRow = useRowChange(changes);
  const noteLine = (id: number) => inRow.note(id) && <RowNoteLine note={inRow.note(id)} onClose={() => inRow.dismiss(id)} />;

  function priorityCell(goal: Goal) {
    return (
      <ValueCell row={inRow} id={goal.id} field="PRIORITY" label={tr('Priority')} title={goal.title} value={goal.priority}
        options={optionsFromLabels(priorityLabels)} locked={goal.archived || goal.status === 'COMPLETED'}
        badge={(value) => <PriorityBadge priority={value} />} />
    );
  }
  function targetCell(goal: Goal) {
    return (
      <DateCell row={inRow} id={goal.id} label={tr('Target date')} title={goal.title} date={goal.targetDate} optional
        completed={goal.status === 'COMPLETED'} archived={goal.archived}
        priority={{ value: goal.priority, options: optionsFromLabels(priorityLabels) }} />
    );
  }

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    <PlanningLook>
    <PageSection
      title={tr('Goals')}
      subtitle={tr('Define specific results for each dream.')}
      createAction={{ label: tr('Create goal'), onClick: () => openCreateGoal() }}
      phoneCompact
      summary={(
        <SummaryStrip
          chips={[
            { key: 'total', icon: GoalsIcon, label: crud.items.length === 1 ? 'Goal' : 'Goals', count: crud.items.length },
            { key: 'overdue', icon: SUMMARY_ICONS.overdue, label: 'Overdue', count: crud.items.filter((goal) => isOverdue(goal.targetDate, goal.status)).length, tone: 'critical', active: Boolean(filterOverdueOnly), onClick: () => list.toggleFilter('overdue') },
            { key: 'blocked', icon: SUMMARY_ICONS.blocked, label: 'Blocked', count: crud.items.filter((goal) => goal.status === 'BLOCKED').length, tone: 'blocked', active: filterStatus === 'BLOCKED', onClick: () => list.toggleFilter('status', 'BLOCKED') },
            { key: 'completed', icon: SUMMARY_ICONS.completed, label: 'Completed', count: crud.items.filter((goal) => goal.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => list.toggleFilter('status', 'COMPLETED') },
          ]}
        />
      )}
    >
      <FormWithValues store={formStore} draft={draft}>
        {(form, unsaved) => (
          <CrudModalForm
            editing={crud.editingId !== null}
            createLabel={tr('Create goal')}
            editTitle={tr('Edit Goal')}
            form={crud.form}
            autoOpenCreate={autoOpenCreate}
            creating={createOpen && parents !== 'loading' && !parentFirst.missing}
            onCreatingChange={changeCreateOpen}
            onCreated={parentFirst.comeBack}
            onCancelCreate={parentFirst.forget}
            hideTrigger
            onSubmit={handleSubmit}
            onCancelEdit={cancelEdit}
            draft={unsaved}
          >
            <GoalFormFields values={form} change={changeForm} dreams={dreams} visionAreas={visionAreas} editingId={crud.editingId} />
          </CrudModalForm>
        )}
      </FormWithValues>
      {createOpen && parentFirst.missing && (
        <ParentFirstDialog wanted="goal" missing={parentFirst.missing} onGo={parentFirst.goToMissing} onClose={() => {
          changeCreateOpen(false);
          parentFirst.forget();
        }} />
      )}
      {synergyGoal && token && (
        <GoalSynergyDialog goal={synergyGoal} goals={crud.items} token={token} onClose={() => setSynergyGoal(null)} />
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <ListToolbar list={list} select={viewMode === 'list' ? phoneSelect : undefined} entityLabel="goals" results={filteredGoals.length} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        hidden={crud.hiddenFilter}
        filters={[
          { key: 'visionAreaId', label: tr('Vision Area'), kind: 'choice', options: optionsFromEntities(visionAreas, (area) => area.name) },
          { key: 'dreamId', label: tr('Dream'), kind: 'choice', options: optionsFromEntities(dreams, (dream) => dream.title) },
          { key: 'status', label: tr('Status'), kind: 'choice', options: statusOptions },
          { key: 'priority', label: tr('Priority'), kind: 'choice', options: optionsFromLabels(priorityLabels) },
          { key: 'letterRank', label: tr('Rank'), kind: 'choice', options: letterRankFilterOptions(crud.items) },
          { key: 'targetFrom', label: tr('Target from'), kind: 'date' },
          { key: 'targetTo', label: tr('Target to'), kind: 'date' },
          { key: 'overdue', label: tr('Overdue only'), kind: 'flag' },
          { key: 'noTarget', label: tr('Open, no target date'), kind: 'flag' },
          { key: 'moonshot', label: tr('Moonshots only'), kind: 'flag' },
        ]}
        view={(
          <>
            <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Goal view')} icons />
            {viewMode === 'list' && hiddenColumns.chooser}
          </>
        )}
      />
      {crud.items.length > 0 && dreams.length > 0 && (
        <QuickAddRow
          parentLabel={tr('Dream')}
          parents={offered(dreams, quickAddParentId).map((dream) => ({ value: String(dream.id), label: dream.title }))}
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
            parentFirst.missing ? (
              <Button type="button" variant="secondary" onClick={parentFirst.goToMissing}>{parentFirstLabel(parentFirst.missing)}</Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Create your first goal')}</Button>
            )
          }
        >
          {tr('Goals are the major results that make a dream real. Each goal breaks down into steps and tasks.')}
        </EmptyState>
      ) : null}
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {crud.items.length > 0 && viewMode === 'board' && (
        <StatusBoard
          movesHaveMessage
          boardKey="goals"
          items={filteredGoals}
          columns={statusOptions}
          statusOf={(goal) => goal.status}
          entityLabel="goals"
          onMove={(goal, nextStatus) => handleMove(goal, nextStatus)}
          cardClassName={(goal) => (isOverdue(goal.targetDate, goal.status) ? 'list-card--overdue' : '')}
          className="task-board"
          cardPlacesActions
          columnHead={(status) => planColumnHead(status, {
            label: tr('Create goal in {status}', { status: statusOptions.find((option) => option.value === status)!.label }),
            open: () => openCreateGoal(status),
          })}
          renderCard={(goal, parts) => (
            <PlanCard
              code={goal.code}
              priority={priorityCell(goal)}
              menu={parts.menu}
              title={(
                <>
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
                </>
              )}
              context={[
                dreams.find((dream) => dream.id === goal.dreamId)?.title,
                tr('{done} of {total} steps', { done: stepsDone.get(goal.id) ?? 0, total: stepCounts.get(goal.id) ?? 0 }),
              ].filter(Boolean).join(' · ')}
              date={targetCell(goal)}
              progress={Number(goal.progressPercent)}
              status={parts.status}
              view={{ label: tr('View goal'), onClick: () => recordDrawer.open(goal.id) }}
            >
              {noteLine(goal.id)}
            </PlanCard>
          )}
          cardActions={(goal) => renderGoalActions(goal)}
        />
      )}
      {crud.items.length > 0 && viewMode === 'list' && (
      <Card className={`wide-title-table ${densityClass}`}>
        <CardContent>
          <DataTable
            mobileCard={goalMobileCard}
            storageKey="goals"
              hiddenColumns={hiddenColumns.hidden}
            rows={filteredGoals}
            columns={columns}
            emptyMessage={!crud.hiddenFilter.shown && crud.hiddenFilter.count > 0 ? tr('Everything here is hidden. Turn on Show hidden to see it.') : tr('No goals match these filters.')}
            defaultSortKey="position"
            defaultSortDirection="asc"
            shared={{
              // The dream fixes the area; a goal with part of its path missing keeps what it has.
              keyOf: (goal) => (goalCrumbs(goal).length === 2 ? String(goal.dreamId) : ''),
              render: (goal) => <Breadcrumbs crumbs={goalCrumbs(goal)} />,
            }}
            reorder={{ columnKey: 'position', onReorder: handleReorderGoals, canDrag: order.canDrag, canDrop: order.canDrop }}
            address={list.table}
            rowNote={(goal) => noteLine(goal.id)}
            rowClassName={(goal) => (goal.archived ? 'row-archived' : isOverdue(goal.targetDate, goal.status) ? 'row-overdue' : '')}
            selection={{
              selectedIds,
              phone: phoneSelect.on,
              onChange: setSelectedIds,
              rowLabel: (goal) => goal.title,
              actions: (
                <>
                  {bulk.menus}
                  <BulkArchiveAction
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    items={crud.items}
                    entityLabel={tr('goals')} singularLabel={tr('goal')}
                    onArchive={crud.archiveMany}
                    onRestore={crud.restoreMany}
                    restoreDirectly
                    deleteDetail={(ids) => deleteManyDetail(token ?? '', ids.map((id) => ({ kind: 'GOAL', id })))}
                    onDeletePermanently={crud.permanentlyDeleteMany}
                  />
                </>
              ),
            }}
          />
        </CardContent>
      </Card>
      )}
      {bulk.dialogs}
      {inRow.dialogs}
      {completeAsk && (
        <ConfirmDialog title={tr('Complete "{title}"?', { title: completeAsk.title })}
          message={tr('{count} steps are still open.', { count: openSteps(completeAsk) })} confirmLabel={tr('Complete anyway')}
          onClose={() => setCompleteAsk(null)}
          onConfirm={() => {
            void move(completeAsk, 'COMPLETED');
            setCompleteAsk(null);
          }} />
      )}
      {recordDrawer.drawer}
      {statusSheet.sheet}
    </PageSection>
    </PlanningLook>
  );
}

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
import { RelativeDate } from '../components/common/RelativeDate';
import { StepsIcon } from '../components/common/concept-icons';
import { Link, useNavigate, } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { archiveIdealPartnerProfile, createIdealPartnerProfile, listIdealPartnerProfiles, updateIdealPartnerProfile } from '../api/idealPartnerProfileApi';
import { archiveStep, permanentlyDeleteStep, createStep, listSteps, reorderSteps, updateStep } from '../api/stepApi';
import { getWorkStyleProfile } from '../api/workStyleProfileApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { useHiddenColumns } from '../components/common/useHiddenColumns';
import { useBulkChange } from '../hooks/useBulkChange';
import { usePhoneSelect } from '../hooks/usePhoneSelect';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { Modal } from '../components/common/Modal';
import { DataTable, type DataTableColumn, type RowTools } from '../components/common/DataTable';
import { orderWithin, saveMove, type Reordered } from '../utils/reorder';
import { PhoneCard } from '../components/common/PhoneCard';
import { StatusMenuButton } from '../components/common/StatusMenuButton';
import { useRowChange, type RowChangeConfig } from '../hooks/useRowChange';
import { DateCell, Phase, RowNoteLine, ValueCell } from '../components/common/RowValue';
import { PhoneStatusChip, usePhoneStatusSheet } from '../components/vision-map/tree/PhoneControls';
import { EmptyState } from '../components/common/EmptyState';
import { NEW_STEP, StepFormFields, stepFormValues, type StepFormValues } from '../components/forms/StepFormFields';
import { FormError } from '../components/common/FormError';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { QuickAddRow } from '../components/common/QuickAddRow';
import { ProgressBar } from '../components/common/ProgressBar';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { StreamlineChip } from '../components/streamline/StreamlineChip';
import { useLatestStreamline } from '../hooks/useLatestStreamline';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { StatusBoard } from '../components/common/StatusBoard';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import Chip from '@mui/material/Chip';
import { StepPathDialog } from '../components/growth/StepPathDialog';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useParentFirst, type ParentsState } from '../hooks/useParentFirst';
import { ParentFirstDialog, parentFirstLabel } from '../components/common/ParentFirstDialog';
import { useFormStore } from '../hooks/useFormValues';
import { FormWithValues } from '../components/common/FormWithValues';
import { useDialogAction } from '../hooks/useDialogAction';
import { useStoredState } from '../hooks/useStoredState';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import type { Dream, Goal, IdealPartnerProfile, TaskItem, VisionArea, VisionStep, VisionStepRequest, WorkStatus, WorkStyleArchetype } from '../types/vision';
import { priorityLabels, workStatusLabels } from '../utils/enumLabels';
import { useListAddress } from '../hooks/useListAddress';
import { archiveQuestion, deleteManyDetail, deleteQuestion } from '../utils/archiveTexts';
import { GapStepDialog } from '../components/coaching/GapStepDialog';
import { isOverdue } from '../utils/overdue';
import { idOf, isFlag, oneOf } from '../utils/listFilters';
import { matchesSearch } from '../utils/search';
import { priorityRank, workStatusRank } from '../utils/sortRank';
import { ARCHETYPE_GUIDANCE, getComplementarySuggestion, workStyleArchetypeLabels } from '../utils/workStyleAssessment';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { failureText, askServer, fieldFailure, toFailure } from '../utils/formErrors';
import { countOf } from '../utils/plural';

export function StepsPage() {
  const { token, user } = useAuth();
  const latestStreamline = useLatestStreamline(token);
  const navigate = useNavigate();
  const go = useGo();
  const crud = useCrudEntity<VisionStep, VisionStepRequest>({
    token,
    entityLabel: 'steps',
    list: listSteps,
    create: createStep,
    update: updateStep,
    archive: archiveStep,
    permanentlyDelete: permanentlyDeleteStep,
    planKind: 'STEP',
  });
  // BRD 41 §5.1: the record detail opens as a drawer over this list (?open=<id>).
  const recordDrawer = useRecordDrawer('step', () => void crud.reload());
  const statusSheet = usePhoneStatusSheet();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [quickParentId, setQuickParentId] = useState('');
  // V99: the fields live in StepFormFields; the values stay here.
  // In a store: this page with its whole list is not drawn again for each letter.
  const formStore = useFormStore<StepFormValues>({ ...NEW_STEP, owner: user?.fullName ?? '' });
  const { change: changeForm, replace: setForm } = formStore;
  // V17 BL-FR-19: the step whose gap is being turned into a "find help" step.
  const [gapSourceStep, setGapSourceStep] = useState<VisionStep | null>(null);
  // V66 (GS-FR-06): the step whose backup path is being written.
  const [pathStep, setPathStep] = useState<VisionStep | null>(null);
  // V17 BL-FR-21: a "find help" step being archived, which created a partner.
  const [archiveAsk, setArchiveAsk] = useState<VisionStep | null>(null);
  const archiveAction = useDialogAction({ keepsText: false });
  // In the URL, not component state: the dashboard links straight into a
  // filtered view, and a filtered list stays shareable and bookmarkable.
  const list = useListAddress({
    visionAreaId: idOf(visionAreas), goalId: idOf(goals), status: oneOf(workStatusLabels), priority: oneOf(priorityLabels), overdue: isFlag,
    // The dashboard's "complex steps with no tasks" finding lands here.
    complex: isFlag,
  });
  const {
    visionAreaId: filterVisionAreaId, goalId: filterGoalId, status: filterStatus, priority: filterPriority, overdue: filterOverdueOnly,
    complex: filterComplexOnly,
  } = list.filters;
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchParams, setSearchParams] = usePageParams();
  const [autoOpenCreate, setAutoOpenCreate] = useState(false);
  const [parents, setParents] = useState<ParentsState>('loading');
  const [createOpen, setCreateOpen] = useState(false);
  const { className: densityClass, choice: densityChoice } = useListDensity('steps', useThemeSettings().settings.density === 'compact');
  // V145 (FR-145-07): a column's + sets the first status of this one form.
  const columnCreate = useColumnCreate<StepFormValues>(changeForm, NEW_STEP.status);
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-steps', 'list');
  const phoneSelect = usePhoneSelect();
  // Ideal partner profiles (FR-15.1): one per step, edited in a small modal.
  const [profiles, setProfiles] = useState<IdealPartnerProfile[]>([]);
  const [profileStep, setProfileStep] = useState<VisionStep | null>(null);
  const [profileExperience, setProfileExperience] = useState('');
  const [profileTraits, setProfileTraits] = useState('');
  const [profileMotivation, setProfileMotivation] = useState('');
  const [profileOffer, setProfileOffer] = useState('');
  const profileAction = useDialogAction();
  const profileSaving = profileAction.running;
  // FR-49.4: the current user's own dominant archetype, used only to derive
  // a complementary-partner suggestion in the Ideal Partner Profile modal.
  const [myWorkStyleDominant, setMyWorkStyleDominant] = useState<WorkStyleArchetype | null>(null);

  // V99 (FR-99-20): Create is never off; what is missing is made first, then the form opens.
  const parentFirst = useParentFirst('step', parents === 'known' ? { dream: dreams.length, goal: goals.length } : {});

  // Arrived from a goal's "Add step" shortcut: pre-select that goal and open the
  // create form, then strip the params so a refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'step') {
      return;
    }
    const parent = searchParams.get('parent');
    if (parent) {
      changeForm({ goalId: parent });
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
    void Promise.all([listGoals(token), listTasks(token), listDreams(token), listVisionAreas(token)]).then(
      ([goalData, taskData, dreamData, areaData]) => {
        setGoals(goalData);
        setTasks(taskData);
        setDreams(dreamData);
        setVisionAreas(areaData);
        setForm((current) => ({ ...current, goalId: current.goalId || String(goalData.find(isInView)?.id ?? '') }));
        setQuickParentId((current) => current || String(goalData.find(isInView)?.id ?? ''));
      },
    ).then(() => setParents('known'), () => setParents('failed'));
    void listIdealPartnerProfiles(token).then(setProfiles);
    void getWorkStyleProfile(token).then((profile) => setMyWorkStyleDominant(profile.dominant));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const profileByStepId = new Map(profiles.map((profile) => [profile.stepId, profile]));

  function openProfileEditor(step: VisionStep) {
    const existing = profileByStepId.get(step.id);
    setProfileExperience(existing?.requiredExperience ?? '');
    setProfileTraits(existing?.characterTraits ?? '');
    setProfileMotivation(existing?.motivation ?? '');
    setProfileOffer(existing?.offerInReturn ?? '');
    setProfileStep(step);
  }

  function closeProfile() {
    profileAction.close();
    setProfileStep(null);
  }

  async function handleProfileSave() {
    if (!token || !profileStep) {
      return;
    }
    const request = {
      stepId: profileStep.id,
      requiredExperience: profileExperience,
      characterTraits: profileTraits,
      motivation: profileMotivation,
      offerInReturn: profileOffer,
    };
    const existing = profileByStepId.get(profileStep.id);
    if (await profileAction.run(() => (existing
      ? updateIdealPartnerProfile(token, existing.id, request)
      : createIdealPartnerProfile(token, request)), tr('Unable to save the ideal partner profile.'))) {
      setProfileStep(null);
      await reloadProfiles();
    }
  }

  async function handleProfileArchive() {
    const existing = profileStep && profileByStepId.get(profileStep.id);
    if (!token || !existing) {
      closeProfile();
      return;
    }
    if (await profileAction.run(() => archiveIdealPartnerProfile(token, existing.id), tr('Unable to remove the ideal partner profile.'))) {
      setProfileStep(null);
      await reloadProfiles();
    }
  }

  /** V94 (FR-94-05): saved is saved, so a list that cannot load again is the page's own error. */
  async function reloadProfiles() {
    try {
      setProfiles(await listIdealPartnerProfiles(token ?? ''));
    } catch (error) {
      crud.setError(toFailure(error, tr('Unable to load the ideal partner profiles.'), { keepsText: false }).message);
    }
  }

  const draft = {
    name: 'step', id: crud.editingId, open: createOpen || crud.editingId !== null,
    counts: ({ goalId: _filledIn, ...typed }: StepFormValues) => typed,
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const form = formStore.get();
    if (!form.goalId) {
      crud.form.setFailure(fieldFailure({ goalId: tr('Choose one from the list.') }));
      return false;
    }
    const wasCreating = crud.editingId === null;
    const success = await crud.save({
      ...form,
      goalId: Number(form.goalId),
      owner: form.owner.trim(),
      startDate: form.startDate || null,
      targetDate: form.targetDate || undefined,
    });
    if (success) {
      columnCreate.saved();
      // The next one starts with the same goal, owner, date and priority; the fields behind More details start again.
      setForm((current) => ({
        ...NEW_STEP, goalId: current.goalId, owner: user?.fullName ?? '', sequenceNumber: current.sequenceNumber + (wasCreating ? 1 : 0),
        ...(wasCreating && { owner: current.owner, targetDate: current.targetDate, priority: current.priority }),
      }));
    }
    return success;
  }

  function startEdit(step: VisionStep) {
    crud.startEdit(step.id);
    setForm(stepFormValues(step));
  }

  function cancelEdit() {
    crud.cancelEdit();
    setForm((current) => ({ ...NEW_STEP, goalId: current.goalId, owner: user?.fullName ?? '', sequenceNumber: current.sequenceNumber }));
  }

  // V17 BL-FR-21: archiving a "find help" step that created a partner asks
  // whether that partner goes too.
  async function archiveStepAnswer(step: VisionStep, removePartner: boolean) {
    if (!token) {
      return;
    }
    if (await archiveAction.run(() => askServer(() => archiveStep(token, step.id, removePartner), tr('Unable to archive step.'),
      { onGone: () => void crud.reload() }), tr('Unable to archive step.'))) {
      setArchiveAsk(null);
      // V102 (FR-102-26): Undo brings the partner back too.
      crud.announceArchived(step.id);
      await crud.reload();
    }
  }

  // Same idea as the quick-add row below: an active goal filter is a strong
  // hint of which goal the next step belongs under.
  function changeCreateOpen(open: boolean) {
    setCreateOpen(open);
    if (!open) columnCreate.takeBack();
  }

  function openCreateStep(status?: WorkStatus) {
    if (status) columnCreate.give(status);
    if (filterGoalId) {
      changeForm({ goalId: filterGoalId });
    }
    setCreateOpen(true);
  }

  // FR-22.1 quick-add: sequence number continues from the goal's last step;
  // defaults keep BR-16 satisfied. An active goal filter takes over as the
  // parent so the row creates under the goal it displays and the new step
  // stays visible in the filtered list.
  const quickAddParentId = filterGoalId || quickParentId;

  function handleQuickParentChange(value: string) {
    setQuickParentId(value);
    if (filterGoalId) {
      list.setFilters({ goalId: value });
    }
  }

  async function handleQuickAdd(title: string, dueDate: string | undefined, saveNumber: string) {
    if (!token || !quickAddParentId || !user) {
      return false;
    }
    const goalSteps = crud.items.filter((step) => String(step.goalId) === quickAddParentId);
    const nextSequence = goalSteps.reduce((max, step) => Math.max(max, step.sequenceNumber), 0) + 1;
    try {
      await createStep(token, {
        goalId: Number(quickAddParentId),
        title,
        owner: user.fullName,
        sequenceNumber: nextSequence,
        complex: false,
        priority: 'MEDIUM',
        startDate: null,
        targetDate: dueDate,
        status: 'NOT_STARTED',
      }, saveNumber);
      await crud.reload();
      return true;
    } catch (addError) {
      crud.setError(failureText(addError, tr('Unable to add step.')));
      return false;
    }
  }

  // Board drag/dropdown move.
  async function handleMove(step: VisionStep, nextStatus: WorkStatus) {
    await inRow.change(step.id, 'STATUS', nextStatus);
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are the dragged step's own goal's non-archived steps, ordered by
  // sequenceNumber — Step reuses that existing field rather than gaining a
  // second order column. Dropping onto a step from a different goal is a
  // no-op — reordering only makes sense within the same parent.
  const order = orderWithin(crud.items, (step) => step.goalId, (left, right) => left.sequenceNumber - right.sequenceNumber);
  async function handleReorderSteps(draggedId: number, targetId: number): Promise<Reordered | false> {
    const parentId = crud.items.find((item) => item.id === draggedId)?.goalId;
    if (!token || parentId === undefined) {
      return false;
    }
    return saveMove(order.siblings(draggedId), draggedId, targetId, async (ids) => {
      try {
        await reorderSteps(token, parentId, ids);
        await crud.reload();
        return true;
      } catch (reorderError) {
        crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder steps.'));
        return false;
      }
    });
  }

  const dreamById = new Map(dreams.map((dream) => [dream.id, dream]));
  const goalsForFilter = filterVisionAreaId
    ? goals.filter((goal) => String(dreamById.get(goal.dreamId)?.visionAreaId ?? '') === filterVisionAreaId)
    : goals;

  const filteredSteps = crud.items.filter((step) => {
    if (!crud.isShown(step)) return false;
    if (filterGoalId && String(step.goalId) !== filterGoalId) {
      return false;
    }
    if (filterVisionAreaId) {
      const goal = goals.find((item) => item.id === step.goalId);
      const dream = goal ? dreamById.get(goal.dreamId) : undefined;
      if (String(dream?.visionAreaId ?? '') !== filterVisionAreaId) {
        return false;
      }
    }
    // V100 (FR-100-24): a row changed here stays until the list is loaded again.
    const { status: statusLoaded } = crud.asLoaded(step);
    if (filterStatus && statusLoaded !== filterStatus) {
      return false;
    }
    if (filterPriority && crud.asLoaded(step).priority !== filterPriority) {
      return false;
    }
    if (filterOverdueOnly && !isOverdue(crud.asLoaded(step).targetDate, statusLoaded)) {
      return false;
    }
    if (filterComplexOnly && !step.complex) {
      return false;
    }
    if (!matchesSearch(list.search, step.code, step.title, step.description)) {
      return false;
    }
    return true;
  });

  // V103: the bar and the values in the row save through the same calls.
  const changes: RowChangeConfig = {
    token,
    kind: 'STEP',
    recordOf: (id) => {
      const step = crud.items.find((item) => item.id === id);
      return step && {
        code: step.code, title: step.title, archived: step.archived, completed: step.status === 'COMPLETED',
        values: { STATUS: step.status, PRIORITY: step.priority, DATE: step.targetDate ?? null },
      };
    },
    statuses: optionsFromLabels(workStatusLabels),
    level: { field: 'PRIORITY', options: optionsFromLabels(priorityLabels) },
    onSaved: (result) => {
      if (result.record) crud.replace(result.record as VisionStep);
      for (const related of result.related ?? []) {
        if (related.kind === 'GOAL') setGoals((current) => current.map((goal) => (goal.id === related.id ? related.record as Goal : goal)));
      }
    },
    openRecord: (id) => recordDrawer.open(id),
  };
  const bulk = useBulkChange({
    ...changes, date: { optional: true }, selectedIds, onSelectionChange: setSelectedIds,
    visibleIds: filteredSteps.map((step) => step.id), ready: !crud.loading,
  });
  const inRow = useRowChange(changes);
  const noteLine = (id: number) => inRow.note(id) && <RowNoteLine note={inRow.note(id)} onClose={() => inRow.dismiss(id)} />;

  function priorityCell(step: VisionStep) {
    return (
      <ValueCell row={inRow} id={step.id} field="PRIORITY" label={tr('Priority')} title={step.title} value={step.priority}
        options={optionsFromLabels(priorityLabels)} locked={step.archived || step.status === 'COMPLETED'}
        badge={(value) => <PriorityBadge priority={value} />} />
    );
  }
  function targetCell(step: VisionStep) {
    return (
      <DateCell row={inRow} id={step.id} label={tr('Target date')} title={step.title} date={step.targetDate} optional
        completed={step.status === 'COMPLETED'} archived={step.archived}
        priority={{ value: step.priority, options: optionsFromLabels(priorityLabels) }} />
    );
  }

  function taskCountFor(step: VisionStep) {
    return tasks.filter((task) => task.stepId === step.id).length;
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderStepActions(step: VisionStep, more: { label: string; onClick: () => void }[] = []) {
    return (
      <RowActionsMenu
        visibility={{ kind: 'STEP', record: step, onChanged: () => crud.reload() }}
        onEdit={() => startEdit(step)}
        onArchive={() => (step.createdPartnerId ? Promise.resolve(setArchiveAsk(step)) : crud.archive(step.id))}
        onRestore={() => crud.restore(step.id)}
        onDeletePermanently={() => crud.permanentlyDelete(step.id)}
        confirmDelete={() => deleteQuestion(token ?? '', 'STEP', step)}
        archived={step.archived}
        confirmArchive={() => archiveQuestion(token ?? '', 'STEP', step)}
        extraActions={[
          { label: tr('View tasks'), onClick: () => navigate(`/tasks?stepId=${step.id}`) },
          { label: tr('Add task'), onClick: () => go(`/tasks?create=task&parent=${step.id}`) },
          ...(!step.archived ? [{ label: tr('Backup path and week'), onClick: () => setPathStep(step) }] : []),
          // V27 SR-FR-11: trim this step's tasks.
          ...(!step.archived ? [{ label: tr('Streamline'), onClick: () => navigate(`/streamline/new?stepId=${step.id}&from=PLAN`) }] : []),
          ...(!step.archived && step.resources?.trim()
            ? [{ label: tr('Turn this gap into a step'), onClick: () => setGapSourceStep(step) }]
            : []),
          ...(step.complex
            ? [{
                label: profileByStepId.has(step.id) ? tr('Edit ideal partner profile') : tr('Define ideal partner profile'),
                onClick: () => openProfileEditor(step),
              }]
            : []),
          ...more,
        ]}
        label={tr('Step actions')}
      />
    );
  }

  /** V86 (FR-86-01 to FR-86-05): the step's phone card. */
  function stepMobileCard(step: VisionStep, tools: RowTools) {
    const crumbs = stepCrumbs(step);
    const done = step.status === 'COMPLETED';
    return (
      <PhoneCard
        title={step.title}
        done={done}
        onOpen={() => recordDrawer.open(step.id)}
        path={crumbs.slice(1).map((crumb) => crumb.label).join(' › ')}
        menu={renderStepActions(step, tools.moveActions)}
        status={step.archived ? <StatusBadge status={step.status} /> : (
          <PhoneStatusChip value={step.status} dreamRow={false} title={step.title}
            onOpen={() => statusSheet.open({ title: step.title, value: step.status, dreamRow: false }, { onStatus: (next) => void handleMove(step, next as WorkStatus) })} />
        )}
        progress={Number(step.progressPercent)}
        meta={(
          <>
            {tr('Target')} {targetCell(step)}
            {' · '}{tr('{count} tasks', { count: taskCountFor(step) })}
            {(step.priority === 'HIGH' || step.priority === 'CRITICAL') && <> · {priorityCell(step)}</>}
          </>
        )}
      >
        <StreamlineChip review={latestStreamline.byStep.get(step.id)} />
        {/* The backup path is in ⋮ (Backup path and week), so the card stays short. */}
        {step.activePath === 'BACKUP' && <p className="phone-card-meta">{tr('On the backup path')}</p>}
        {step.complex && taskCountFor(step) === 0 && (
          <Link className="phone-card-nudge" to={`/tasks?stepId=${step.id}`}>{tr('Break this into tasks →')}</Link>
        )}
        {noteLine(step.id)}
      </PhoneCard>
    );
  }

  // FR-23.1: each step row shows its ancestry, every segment navigable.
  function stepCrumbs(step: VisionStep) {
    const goal = goals.find((item) => item.id === step.goalId);
    const dream = dreams.find((item) => item.id === goal?.dreamId);
    const area = visionAreas.find((item) => item.id === dream?.visionAreaId);
    return [
      area && { label: area.name, to: `/dreams?visionAreaId=${area.id}` },
      dream && { label: dream.title, to: `/dreams/${dream.id}` },
      goal && { label: goal.title, to: `/goals?dreamId=${goal.dreamId}` },
    ].filter(Boolean) as { label: string; to: string }[];
  }

  const columns: DataTableColumn<VisionStep>[] = [
    { key: 'code', label: tr('Code'), sortValue: (step) => step.code, sx: { fontSize: 'var(--font-caption)', color: 'var(--text-label)' }, render: (step) => <RecordCode code={step.code} /> },
    {
      key: 'title',
      label: tr('Step'),
      sortValue: (step) => step.title,
      className: 'title-col',
      sx: { fontWeight: 500 },
      render: (step, tools) => (
        <>
          <button type="button" className="record-open" onClick={() => recordDrawer.open(step.id)}>{step.title}</button>
          {/* V27: the latest Streamline review of this step. */}
          <StreamlineChip review={latestStreamline.byStep.get(step.id)} />
          {/* V66 (GS-FR-07, BR-07): an open step with no backup path saves, and says so. */}
          {!step.archived && step.status !== 'COMPLETED' && !step.backupPath?.trim() && (
            // V78 (NFR-78-01): the words keep the normal text colour; the border alone carries the warning.
            <Chip size="small" variant="outlined" color="warning" label={tr('Add a backup path')} onClick={() => setPathStep(step)}
              sx={{ ml: 1, color: 'text.primary' }} />
          )}
          {step.activePath === 'BACKUP' && <Chip size="small" label={tr('On the backup path')} sx={{ ml: 1 }} />}
          {!tools.shared && <Breadcrumbs crumbs={stepCrumbs(step)} />}
          {step.coversStepCode && (
            <p className="field-hint">{tr('Created to cover a gap in {code}', { code: step.coversStepCode })}</p>
          )}
          {step.complex && taskCountFor(step) === 0 && (
            <div className="coaching-panel step-needs-tasks">
              <strong>{tr('Complex step, no tasks yet')}</strong>
              <p>{tr('Break this into executable tasks so it can actually move forward.')}</p>
              <Link to={`/tasks?stepId=${step.id}`}>{tr('Break this into tasks →')}</Link>
            </div>
          )}
        </>
      ),
    },
    {
      key: 'sequenceNumber',
      label: tr('Seq'),
      sortValue: (step) => step.sequenceNumber,
      render: (step) => step.sequenceNumber,
    },
    {
      // V78 (FR-78-12): the date says "overdue" in words, so the row needs no colour wash.
      key: 'targetDate',
      label: tr('Target'),
      className: 'date-col',
      sortValue: (step) => crud.asLoaded(step).targetDate ?? '',
      render: targetCell,
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (step) => priorityRank(crud.asLoaded(step).priority),
      render: priorityCell,
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (step) => workStatusRank(crud.asLoaded(step).status),
      render: (step) => (step.archived ? <StatusBadge status={step.status} /> : (
        <span className="row-value">
          <StatusMenuButton status={inRow.shown(step.id, 'STATUS', step.status)} title={step.title} onStatus={(next) => void handleMove(step, next)} />
          <Phase phase={inRow.phase(step.id, 'STATUS')} />
        </span>
      )),
    },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (step) => Number(step.progressPercent),
      render: (step) => <ProgressCell value={Number(step.progressPercent)} />,
    },
    {
      key: 'taskCount',
      label: tr('Tasks'),
      sortValue: (step) => taskCountFor(step),
      render: (step) => taskCountFor(step),
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (step, tools) => (
        <span className="planning-row-tools">
          <ViewButton label={tr('View step')} onClick={() => recordDrawer.open(step.id)} />
          {renderStepActions(step, tools.moveActions)}
        </span>
      ),
    },
  ];
  const hiddenColumns = useHiddenColumns('steps', columns, densityChoice);

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    <PlanningLook>
    <PageSection
      title={tr('Steps')}
      subtitle={tr('Break goals into ordered action stages.')}
      createAction={{ label: tr('Create step'), onClick: () => openCreateStep() }}
      phoneCompact
      summary={(
        <SummaryStrip
          chips={[
            { key: 'total', icon: StepsIcon, label: crud.items.length === 1 ? 'Step' : 'Steps', count: crud.items.length },
            { key: 'needs-tasks', icon: SUMMARY_ICONS.noTasks, label: 'Complex without tasks', count: crud.items.filter((step) => step.complex && taskCountFor(step) === 0 && step.status !== 'COMPLETED').length, tone: 'warning', active: Boolean(filterComplexOnly), onClick: () => list.toggleFilter('complex') },
            { key: 'blocked', icon: SUMMARY_ICONS.blocked, label: 'Blocked', count: crud.items.filter((step) => step.status === 'BLOCKED').length, tone: 'blocked', active: filterStatus === 'BLOCKED', onClick: () => list.toggleFilter('status', 'BLOCKED') },
            { key: 'completed', icon: SUMMARY_ICONS.completed, label: 'Completed', count: crud.items.filter((step) => step.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => list.toggleFilter('status', 'COMPLETED') },
          ]}
        />
      )}
    >
      <FormWithValues store={formStore} draft={draft}>
        {(form, unsaved) => (
          <CrudModalForm
            editing={crud.editingId !== null}
            createLabel={tr('Create step')}
            editTitle={tr('Edit Step')}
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
            <StepFormFields values={form} change={changeForm} goals={goals} />
          </CrudModalForm>
        )}
      </FormWithValues>
      {createOpen && parentFirst.missing && (
        <ParentFirstDialog wanted="step" missing={parentFirst.missing} onGo={parentFirst.goToMissing} onClose={() => {
          changeCreateOpen(false);
          parentFirst.forget();
        }} />
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <ListToolbar list={list} select={viewMode === 'list' ? phoneSelect : undefined} entityLabel="steps" results={filteredSteps.length} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        hidden={crud.hiddenFilter}
        filters={[
          { key: 'visionAreaId', label: tr('Vision Area'), kind: 'choice', options: optionsFromEntities(visionAreas, (area) => area.name), clears: ['goalId'] },
          { key: 'goalId', label: tr('Goal'), kind: 'choice', options: optionsFromEntities(goalsForFilter, (goal) => goal.title) },
          { key: 'status', label: tr('Status'), kind: 'choice', options: optionsFromLabels(workStatusLabels) },
          { key: 'priority', label: tr('Priority'), kind: 'choice', options: optionsFromLabels(priorityLabels) },
          { key: 'overdue', label: tr('Overdue only'), kind: 'flag' },
          { key: 'complex', label: tr('Complex only'), kind: 'flag' },
        ]}
        view={(
          <>
            <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Step view')} icons />
            {viewMode === 'list' && hiddenColumns.chooser}
          </>
        )}
      />
      {crud.items.length > 0 && goals.length > 0 && (
        <QuickAddRow
          parentLabel={tr('Goal')}
          parents={offered(goals, quickAddParentId).map((goal) => ({ value: String(goal.id), label: goal.title }))}
          parentValue={quickAddParentId}
          onParentChange={handleQuickParentChange}
          placeholder={tr('New step title — Enter to add')}
          withDueDate
          onAdd={handleQuickAdd}
        />
      )}
      {!crud.loading && crud.items.length === 0 ? (
        <EmptyState
          headline={tr('No steps yet')}
          icon={StepsIcon}
          action={
            parentFirst.missing ? (
              <Button type="button" variant="secondary" onClick={parentFirst.goToMissing}>{parentFirstLabel(parentFirst.missing)}</Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Create your first step')}</Button>
            )
          }
        >
          {tr('Steps are the action stages of a goal. Mark a step complex to break it into tasks.')}
        </EmptyState>
      ) : null}
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {crud.items.length > 0 && viewMode === 'board' && (
        <StatusBoard
          movesHaveMessage
          boardKey="steps"
          items={filteredSteps}
          columns={Object.entries(workStatusLabels).map(([value, label]) => ({ value: value as WorkStatus, label }))}
          statusOf={(step) => step.status}
          entityLabel="steps"
          onMove={(step, nextStatus) => handleMove(step, nextStatus)}
          cardClassName={(step) => (isOverdue(step.targetDate, step.status) ? 'list-card--overdue' : '')}
          className="task-board"
          cardPlacesActions
          columnHead={(status) => planColumnHead(status, {
            label: tr('Create step in {status}', { status: tr(workStatusLabels[status]) }),
            open: () => openCreateStep(status),
          })}
          renderCard={(step, parts) => (
            <PlanCard
              code={step.code}
              priority={priorityCell(step)}
              menu={parts.menu}
              title={step.title}
              context={[
                goals.find((goal) => goal.id === step.goalId)?.title,
                `${tr('Seq')} ${step.sequenceNumber}`,
                countOf('tasks', taskCountFor(step)),
              ].filter(Boolean).join(' · ')}
              date={targetCell(step)}
              progress={Number(step.progressPercent)}
              status={parts.status}
              view={{ label: tr('View step'), onClick: () => recordDrawer.open(step.id) }}
            >
              {step.complex && <p className="board-card-marks">{tr('Complex')}</p>}
              {step.complex && taskCountFor(step) === 0 && (
                <p className="board-card-marks"><Link to={`/tasks?stepId=${step.id}`}>{tr('Break this into tasks →')}</Link></p>
              )}
              {noteLine(step.id)}
            </PlanCard>
          )}
          cardActions={(step) => renderStepActions(step)}
        />
      )}
      {crud.items.length > 0 && viewMode === 'list' && (
      <Card className={`wide-title-table ${densityClass}`}>
        <CardContent>
          <DataTable
            mobileCard={stepMobileCard}
            storageKey="steps"
              hiddenColumns={hiddenColumns.hidden}
            rows={filteredSteps}
            columns={columns}
            emptyMessage={!crud.hiddenFilter.shown && crud.hiddenFilter.count > 0 ? tr('Everything here is hidden. Turn on Show hidden to see it.') : tr('No steps match these filters.')}
            defaultSortKey="sequenceNumber"
            defaultSortDirection="asc"
            shared={{
              // The goal fixes the dream and the area; a step with part of its path missing keeps what it has.
              keyOf: (step) => (stepCrumbs(step).length === 3 ? String(step.goalId) : ''),
              render: (step) => <Breadcrumbs crumbs={stepCrumbs(step)} />,
            }}
            reorder={{ columnKey: 'sequenceNumber', onReorder: handleReorderSteps, canDrag: order.canDrag, canDrop: order.canDrop }}
            address={list.table}
            rowNote={(step) => noteLine(step.id)}
            rowClassName={(step) => (step.archived ? 'row-archived' : isOverdue(step.targetDate, step.status) ? 'row-overdue' : '')}
            selection={{
              selectedIds,
              phone: phoneSelect.on,
              onChange: setSelectedIds,
              rowLabel: (step) => step.title,
              actions: (
                <>
                  {bulk.menus}
                  <BulkArchiveAction
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    items={crud.items}
                    entityLabel={tr('steps')} singularLabel={tr('step')}
                    onArchive={crud.archiveMany}
                    onRestore={crud.restoreMany}
                    restoreDirectly
                    deleteDetail={(ids) => deleteManyDetail(token ?? '', ids.map((id) => ({ kind: 'STEP', id })))}
                    onDeletePermanently={crud.permanentlyDeleteMany}
                  />
                </>
              ),
            }}
          />
        </CardContent>
      </Card>
      )}
      {pathStep && token && (
        <StepPathDialog token={token} step={pathStep} onSaved={() => void crud.reload()} onClose={() => setPathStep(null)} />
      )}
      {gapSourceStep && token && (
        <GapStepDialog
          token={token}
          source={{ kind: 'step', step: gapSourceStep }}
          goals={goals}
          ownerName={user?.fullName ?? ''}
          onClose={() => setGapSourceStep(null)}
          onSaved={() => {
            setGapSourceStep(null);
            void crud.reload();
          }}
        />
      )}
      {archiveAsk && (
        <Modal title={tr('Archive "{title}"?', { title: archiveAsk.title })} locked={archiveAction.locked}
          onClose={() => { archiveAction.close(); setArchiveAsk(null); }}>
          <div className="stack-list">
            <p>{tr('This step created a partner to contact. Archive that partner too?')}</p>
            <FormError failure={archiveAction.failure} slow={archiveAction.slow} />
            <div className="row-actions dialog-actions">
              <Button type="button" disabled={archiveAction.running} onClick={() => void archiveStepAnswer(archiveAsk, true)}>{tr('Archive step and partner')}</Button>
              <Button type="button" variant="secondary" disabled={archiveAction.running} onClick={() => void archiveStepAnswer(archiveAsk, false)}>{tr('Archive the step only')}</Button>
            </div>
          </div>
        </Modal>
      )}
      {profileStep && (
        <Modal title={tr('Ideal partner for: {title}', { title: profileStep.title })} onClose={closeProfile} locked={profileAction.locked}>
          <div className="stack-list">
            <p className="field-hint">
              {tr('Describe the person this step needs before looking for them — it turns recruiting from "who do I know?" into "who fits this?".')}
            </p>
            {myWorkStyleDominant && (() => {
              const suggestion = getComplementarySuggestion(myWorkStyleDominant);
              if (!suggestion || suggestion.length === 0) {
                return null;
              }
              return (
                <div className="coaching-panel">
                  <strong>{tr('Complementary work style')}</strong>
                  <p>
                    {tr('Your own work style leans {style} ({blindSpot}). A partner leaning {partners} tends to cover that gap well.', {
                      style: workStyleArchetypeLabels[myWorkStyleDominant],
                      blindSpot: ARCHETYPE_GUIDANCE[myWorkStyleDominant].blindSpot,
                      partners: suggestion.map((archetype) => workStyleArchetypeLabels[archetype]).join(tr(' or ')),
                    })}
                  </p>
                </div>
              );
            })()}
            <label>
              {tr('Required experience')}
              <Textarea value={profileExperience} onChange={(event) => setProfileExperience(event.target.value)} />
            </label>
            <label>
              {tr('Character traits')}
              <Textarea value={profileTraits} onChange={(event) => setProfileTraits(event.target.value)} />
            </label>
            <label>
              {tr('What would motivate them')}
              <Textarea value={profileMotivation} onChange={(event) => setProfileMotivation(event.target.value)} />
            </label>
            <label>
              {tr('What you can offer in return')}
              <Textarea value={profileOffer} onChange={(event) => setProfileOffer(event.target.value)} />
            </label>
            <FormError failure={profileAction.failure} slow={profileAction.slow} />
            <div className="row-actions dialog-actions">
              <Button type="button" onClick={() => void handleProfileSave()} disabled={profileSaving}>
                {profileSaving ? tr('Saving...') : tr('Save profile')}
              </Button>
              {profileByStepId.has(profileStep.id) && (
                <Button type="button" variant="secondary" onClick={() => void handleProfileArchive()} disabled={profileSaving}>
                  {tr('Remove profile')}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}
      {bulk.dialogs}
      {inRow.dialogs}
      {recordDrawer.drawer}
      {statusSheet.sheet}
    </PageSection>
    </PlanningLook>
  );
}

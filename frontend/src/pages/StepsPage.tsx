import { FormEvent, useEffect, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import { RelativeDate } from '../components/common/RelativeDate';
import { StepsIcon } from '../components/common/concept-icons';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { archiveIdealPartnerProfile, createIdealPartnerProfile, listIdealPartnerProfiles, updateIdealPartnerProfile } from '../api/idealPartnerProfileApi';
import { archiveStep, permanentlyDeleteStep, createStep, getStepArchiveImpact, listSteps, reorderSteps, restoreStep, updateStep, updateStepStatus } from '../api/stepApi';
import { getWorkStyleProfile } from '../api/workStyleProfileApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { Modal } from '../components/common/Modal';
import { DataTable, type DataTableColumn, type PhoneCardTools } from '../components/common/DataTable';
import { PhoneCard } from '../components/common/PhoneCard';
import { PhoneStatusChip, usePhoneStatusSheet } from '../components/vision-map/tree/PhoneControls';
import { EmptyState } from '../components/common/EmptyState';
import { FilterPanel } from '../components/common/FilterPanel';
import { Field } from '../components/common/Field';
import { FormError } from '../components/common/FormError';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { QuickAddRow } from '../components/common/QuickAddRow';
import { ProgressBar } from '../components/common/ProgressBar';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { StreamlineChip } from '../components/streamline/StreamlineChip';
import { useLatestStreamline } from '../hooks/useLatestStreamline';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { useAuth } from '../context/AuthContext';
import Chip from '@mui/material/Chip';
import { StepPathDialog } from '../components/growth/StepPathDialog';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useDialogAction } from '../hooks/useDialogAction';
import { useStoredState } from '../hooks/useStoredState';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { useUrlFilter, useUrlFilterBatch, useUrlFlag } from '../hooks/useUrlFilter';
import type { Dream, Goal, IdealPartnerProfile, ObstacleType, Priority, TaskItem, VisionArea, VisionStep, VisionStepRequest, WorkStatus, WorkStyleArchetype } from '../types/vision';
import { obstacleTypeLabels, priorityLabels, workStatusLabels } from '../utils/enumLabels';
import { GAP_KINDS } from '../utils/gapStep';
import { suggestPartnerFor } from '../utils/partnerSuggestion';
import { GapStepDialog } from '../components/coaching/GapStepDialog';
import { isOverdue } from '../utils/overdue';
import { matchesSearch } from '../utils/search';
import { priorityRank, workStatusRank } from '../utils/sortRank';
import { ARCHETYPE_GUIDANCE, getComplementarySuggestion, workStyleArchetypeLabels } from '../utils/workStyleAssessment';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { askServer, fieldFailure, toFailure } from '../utils/formErrors';

export function StepsPage() {
  const { token, user } = useAuth();
  const latestStreamline = useLatestStreamline(token);
  const navigate = useNavigate();
  const crud = useCrudEntity<VisionStep, VisionStepRequest>({
    token,
    entityLabel: 'steps',
    list: listSteps,
    create: createStep,
    update: updateStep,
    archive: archiveStep,
    permanentlyDelete: permanentlyDeleteStep,
    restore: restoreStep,
  });
  // BRD 41 §5.1: the record detail opens as a drawer over this list (?open=<id>).
  const recordDrawer = useRecordDrawer('step', () => void crud.reload());
  const statusSheet = usePhoneStatusSheet();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [goalId, setGoalId] = useState('');
  const [quickParentId, setQuickParentId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState(user?.fullName ?? '');
  const [sequenceNumber, setSequenceNumber] = useState(1);
  const [complex, setComplex] = useState(false);
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [targetDate, setTargetDate] = useState('');
  // V72.1 (FR-72.1-35): optional start date.
  const [startDate, setStartDate] = useState('');
  const [status, setStatus] = useState<WorkStatus>('NOT_STARTED');
  const [resources, setResources] = useState('');
  // V17 BL-FR-18: the kind of gap the resources text describes.
  const [gapKind, setGapKind] = useState<ObstacleType | ''>('');
  // V17 BL-FR-19: the step whose gap is being turned into a "find help" step.
  const [gapSourceStep, setGapSourceStep] = useState<VisionStep | null>(null);
  // V66 (GS-FR-06): the step whose backup path is being written.
  const [pathStep, setPathStep] = useState<VisionStep | null>(null);
  // V17 BL-FR-21: a "find help" step being archived, which created a partner.
  const [archiveAsk, setArchiveAsk] = useState<VisionStep | null>(null);
  const archiveAction = useDialogAction({ keepsText: false });
  // In the URL, not component state: the dashboard links straight into a
  // filtered view, and a filtered list stays shareable and bookmarkable.
  const [filterVisionAreaId] = useUrlFilter('visionAreaId');
  const [filterGoalId, setFilterGoalId] = useUrlFilter('goalId');
  // One navigation for multi-key changes — chained setters undo each other.
  const setFilterBatch = useUrlFilterBatch();
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterPriority, setFilterPriority] = useUrlFilter('priority');
  const [filterOverdueOnly, setFilterOverdueOnly] = useUrlFlag('overdue');
  // The dashboard's "complex steps with no tasks" finding lands here.
  const [filterComplexOnly, setFilterComplexOnly] = useUrlFlag('complex');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [autoOpenCreate, setAutoOpenCreate] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-steps', 'list');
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

  // Arrived from a goal's "Add step" shortcut: pre-select that goal and open the
  // create form, then strip the params so a refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'step') {
      return;
    }
    const parent = searchParams.get('parent');
    if (parent) {
      setGoalId(parent);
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
    void Promise.all([listGoals(token), listTasks(token), listDreams(token), listVisionAreas(token)]).then(
      ([goalData, taskData, dreamData, areaData]) => {
        setGoals(goalData);
        setTasks(taskData);
        setDreams(dreamData);
        setVisionAreas(areaData);
        setGoalId((current) => current || String(goalData[0]?.id ?? ''));
        setQuickParentId((current) => current || String(goalData[0]?.id ?? ''));
      },
    );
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!goalId) {
      crud.form.setFailure(fieldFailure({ goalId: tr('Choose one from the list.') }));
      return false;
    }
    const wasCreating = crud.editingId === null;
    const success = await crud.save({
      goalId: Number(goalId),
      title,
      description,
      owner: owner.trim(),
      sequenceNumber,
      complex,
      priority,
      startDate: startDate || null,
      targetDate,
      status,
      resources,
      gapKind,
    });
    if (success) {
      setTitle('');
      setDescription('');
      setResources('');
      setGapKind('');
      if (wasCreating) {
        setSequenceNumber(sequenceNumber + 1);
      }
    }
    return success;
  }

  function startEdit(step: VisionStep) {
    crud.startEdit(step.id);
    setGoalId(String(step.goalId));
    setTitle(step.title);
    setDescription(step.description ?? '');
    setOwner(step.owner);
    setSequenceNumber(step.sequenceNumber);
    setComplex(step.complex);
    setPriority(step.priority);
    setTargetDate(step.targetDate ?? '');
    setStartDate(step.startDate ?? '');
    setStatus(step.status);
    setResources(step.resources ?? '');
    setGapKind(step.gapKind ?? '');
  }

  function cancelEdit() {
    crud.cancelEdit();
    setTitle('');
    setDescription('');
    setComplex(false);
    setPriority('HIGH');
    setTargetDate('');
    setStartDate('');
    setStatus('NOT_STARTED');
    setResources('');
    setGapKind('');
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
      await crud.reload();
    }
  }

  // Same idea as the quick-add row below: an active goal filter is a strong
  // hint of which goal the next step belongs under.
  function openCreateStep() {
    if (filterGoalId) {
      setGoalId(filterGoalId);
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
      setFilterGoalId(value);
    }
  }

  async function handleQuickAdd(title: string, dueDate?: string) {
    if (!token || !quickAddParentId || !user) {
      return;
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
      });
      await crud.reload();
    } catch (addError) {
      crud.setError(addError instanceof Error ? addError.message : tr('Unable to add step.'));
    }
  }

  // Board drag/dropdown move.
  async function handleMove(step: VisionStep, nextStatus: WorkStatus) {
    if (!token || step.status === nextStatus) {
      return;
    }
    try {
      await updateStepStatus(token, step.id, nextStatus);
      await crud.reload();
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update step status.'));
    }
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are the dragged step's own goal's non-archived steps, ordered by
  // sequenceNumber — Step reuses that existing field rather than gaining a
  // second order column. Dropping onto a step from a different goal is a
  // no-op — reordering only makes sense within the same parent.
  async function handleReorderSteps(draggedId: number, targetId: number) {
    const dragged = crud.items.find((item) => item.id === draggedId);
    const target = crud.items.find((item) => item.id === targetId);
    if (!token || !dragged || !target || dragged.goalId !== target.goalId) {
      return;
    }
    const orderedIds = crud.items
      .filter((item) => item.goalId === dragged.goalId && !item.archived)
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber || a.id - b.id)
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
      await reorderSteps(token, dragged.goalId, nextOrder);
      await crud.reload();
    } catch (reorderError) {
      crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder steps.'));
    }
  }

  async function archiveImpactMessage(step: VisionStep) {
    if (!token) {
      return 'Archive this step?';
    }
    const impact = await getStepArchiveImpact(token, step.id);
    return tr('Archiving "{title}" also archives {tasks} task(s). Everything can be restored later with "Show archived".', { title: step.title, tasks: impact.tasks });
  }

  const dreamById = new Map(dreams.map((dream) => [dream.id, dream]));
  const goalsForFilter = filterVisionAreaId
    ? goals.filter((goal) => String(dreamById.get(goal.dreamId)?.visionAreaId ?? '') === filterVisionAreaId)
    : goals;

  const filteredSteps = crud.items.filter((step) => {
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
    if (filterStatus && step.status !== filterStatus) {
      return false;
    }
    if (filterPriority && step.priority !== filterPriority) {
      return false;
    }
    if (filterOverdueOnly && !isOverdue(step.targetDate, step.status)) {
      return false;
    }
    if (filterComplexOnly && !step.complex) {
      return false;
    }
    if (!matchesSearch(searchTerm, step.code, step.title, step.description)) {
      return false;
    }
    return true;
  });

  function taskCountFor(step: VisionStep) {
    return tasks.filter((task) => task.stepId === step.id).length;
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderStepActions(step: VisionStep, more: { label: string; onClick: () => void }[] = []) {
    return (
      <RowActionsMenu
        onEdit={() => startEdit(step)}
        onArchive={() => (step.createdPartnerId ? Promise.resolve(setArchiveAsk(step)) : crud.archive(step.id))}
        onRestore={() => void crud.restore(step.id)}
        onDeletePermanently={() => crud.permanentlyDelete(step.id)}
        archived={step.archived}
        confirmArchive={step.createdPartnerId ? undefined : () => archiveImpactMessage(step)}
        extraActions={[
          { label: tr('View tasks'), onClick: () => navigate(`/tasks?stepId=${step.id}`) },
          { label: tr('Add task'), onClick: () => navigate(`/tasks?create=task&parent=${step.id}`) },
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
  function stepMobileCard(step: VisionStep, tools: PhoneCardTools) {
    const crumbs = stepCrumbs(step);
    const done = step.status === 'COMPLETED';
    return (
      <PhoneCard
        title={step.title}
        done={done}
        onOpen={() => recordDrawer.open(step.id)}
        path={crumbs.slice(1).map((crumb) => crumb.label).join(' › ')}
        menu={renderStepActions(step, step.archived ? [] : tools.moveActions)}
        status={step.archived ? <StatusBadge status={step.status} /> : (
          <PhoneStatusChip value={step.status} dreamRow={false} title={step.title}
            onOpen={() => statusSheet.open({ title: step.title, value: step.status, dreamRow: false }, { onStatus: (next) => void handleMove(step, next as WorkStatus) })} />
        )}
        progress={Number(step.progressPercent)}
        meta={(
          <>
            {tr('Target')} <RelativeDate date={step.targetDate ?? undefined} completed={done} />
            {' · '}{tr('{count} tasks', { count: taskCountFor(step) })}
            {(step.priority === 'HIGH' || step.priority === 'CRITICAL') && <> · <PriorityBadge priority={step.priority} /></>}
          </>
        )}
      >
        <StreamlineChip review={latestStreamline.byStep.get(step.id)} />
        {/* The backup path is in ⋮ (Backup path and week), so the card stays short. */}
        {step.activePath === 'BACKUP' && <p className="phone-card-meta">{tr('On the backup path')}</p>}
        {step.complex && taskCountFor(step) === 0 && (
          <Link className="phone-card-nudge" to={`/tasks?stepId=${step.id}`}>{tr('Break this into tasks →')}</Link>
        )}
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
      render: (step) => (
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
          {step.activePath === 'BACKUP' && <Chip size="small" color="info" label={tr('On the backup path')} sx={{ ml: 1 }} />}
          <Breadcrumbs crumbs={stepCrumbs(step)} />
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
      sortValue: (step) => step.targetDate ?? '',
      render: (step) => <RelativeDate date={step.targetDate ?? undefined} completed={step.status === 'COMPLETED'} />,
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (step) => priorityRank(step.priority),
      render: (step) => <PriorityBadge priority={step.priority} />,
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (step) => workStatusRank(step.status),
      render: (step) => <StatusBadge status={step.status} />,
    },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (step) => Number(step.progressPercent),
      render: (step) => <ProgressBar value={Number(step.progressPercent)} />,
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
      render: (step) => renderStepActions(step),
    },
  ];

  const formFields = (
    <>
      <Field name="goalId">
        {tr('Goal')}
        <FormControl fullWidth size="small" required>
          <Select SelectDisplayProps={{ 'aria-label': "Goal" }} value={goalId} onChange={(event) => setGoalId(event.target.value)}>
            {goals.map((goal) => <MenuItem value={String(goal.id)} key={goal.id}>{goal.title}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      <Field name="title">
        {tr('Title')}
        <Input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus />
      </Field>
      <Field name="sequenceNumber">
        Sequence
        <Input type="number" min="0" value={sequenceNumber} onChange={(event) => setSequenceNumber(Number(event.target.value))} required />
      </Field>
      <Field name="owner">
        {tr('Owner')}
        <Input value={owner} onChange={(event) => setOwner(event.target.value)} required />
      </Field>
      <Field name="startDate">
        {tr('Start Date')}
        <Input type="date" value={startDate} max={targetDate || undefined}
          onChange={(event) => setStartDate(event.target.value)} />
      </Field>
      <Field name="targetDate">
        {tr('Target Date')}
        <Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} required />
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
      <label className="field-full">
        <span className="inline-meta">
          <Checkbox checked={complex} onChange={(event) => setComplex(event.target.checked)} />
          {tr('Complex step')}
        </span>
      </label>
      <Field name="description" className="field-full">
        Description
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <Field name="resources" className="field-full">
        {tr('What is missing, and who or what could supply it?')}
        <Textarea
          value={resources}
          placeholder={tr('Money, tools, skills, information, and who could help')}
          onChange={(event) => setResources(event.target.value)}
        />
        <span className="field-hint">{tr("Skill, money, time or knowledge you don't have yet.")}</span>
      </Field>
      <Field name="gapKind">
        {tr('Kind of gap')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Kind of gap') }} value={gapKind} displayEmpty
            onChange={(event) => setGapKind(event.target.value as ObstacleType | '')}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {GAP_KINDS.map((kind) => <MenuItem value={kind} key={kind}>{obstacleTypeLabels[kind]}</MenuItem>)}
          </Select>
        </FormControl>
        {gapKind && suggestPartnerFor(gapKind) && (
          <span className="field-hint">{tr('Suggested helper: {helper}', { helper: suggestPartnerFor(gapKind)?.label ?? '' })}</span>
        )}
      </Field>
    </>
  );

  return (
    <PageSection
      title={tr('Steps')}
      subtitle={tr('Break goals into ordered action stages.')}
      createAction={{ label: tr('Create step'), onClick: openCreateStep, disabled: goals.length === 0 }}
      phoneCompact
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Create step')}
        editTitle="Edit Step"
        form={crud.form}
        disabled={goals.length === 0}
        autoOpenCreate={autoOpenCreate}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </CrudModalForm>
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <SummaryStrip
        chips={[
          { key: 'total', label: crud.items.length === 1 ? 'step' : 'steps', count: crud.items.length },
          { key: 'needs-tasks', label: tr('complex without tasks'), count: crud.items.filter((step) => step.complex && taskCountFor(step) === 0 && step.status !== 'COMPLETED').length, tone: 'warning', active: filterComplexOnly, onClick: () => setFilterComplexOnly(!filterComplexOnly) },
          { key: 'blocked', label: 'blocked', count: crud.items.filter((step) => step.status === 'BLOCKED').length, tone: 'warning', active: filterStatus === 'BLOCKED', onClick: () => setFilterStatus(filterStatus === 'BLOCKED' ? '' : 'BLOCKED') },
          { key: 'completed', label: 'completed', count: crud.items.filter((step) => step.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => setFilterStatus(filterStatus === 'COMPLETED' ? '' : 'COMPLETED') },
        ]}
      />
      <FilterPanel activeCount={[searchTerm, filterVisionAreaId, filterGoalId, filterStatus, filterPriority, filterOverdueOnly, filterComplexOnly].filter(Boolean).length}>
        <SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel="steps" />
        <FilterSelect
          label={tr('Vision Area')}
          value={filterVisionAreaId}
          onChange={(value) => setFilterBatch({ visionAreaId: value, goalId: '' })}
          options={optionsFromEntities(visionAreas, (area) => area.name)}
        />
        <FilterSelect
          label={tr('Goal')}
          value={filterGoalId}
          onChange={setFilterGoalId}
          options={optionsFromEntities(goalsForFilter, (goal) => goal.title)}
        />
        <FilterSelect
          label={tr('Status')}
          value={filterStatus}
          onChange={setFilterStatus}
          options={optionsFromLabels(workStatusLabels)}
        />
        <FilterSelect
          label={tr('Priority')}
          value={filterPriority}
          onChange={setFilterPriority}
          options={optionsFromLabels(priorityLabels)}
        />
        <label className="checkbox-field">
          <Checkbox checked={filterOverdueOnly} onChange={(event) => setFilterOverdueOnly(event.target.checked)} />
          {tr('Overdue only')}
        </label>
        <label className="checkbox-field">
          <Checkbox checked={filterComplexOnly} onChange={(event) => setFilterComplexOnly(event.target.checked)} />
          {tr('Complex only')}
        </label>
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      <div className="view-toggle-row">
        <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Step view')} />
      </div>
      {crud.items.length > 0 && goals.length > 0 && (
        <QuickAddRow
          parentLabel={tr('Goal')}
          parents={goals.map((goal) => ({ value: String(goal.id), label: goal.title }))}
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
            goals.length === 0 ? (
              <Button type="button" variant="secondary" onClick={() => navigate('/goals?create=goal')}>{tr('Create a goal first')}</Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Create your first step')}</Button>
            )
          }
        >
          {tr('Steps are the action stages of a goal. Mark a step complex to break it into tasks.')}
        </EmptyState>
      ) : null}
      {crud.items.length > 0 && viewMode === 'board' && (
        <StatusBoard
          boardKey="steps"
          items={filteredSteps}
          columns={Object.entries(workStatusLabels).map(([value, label]) => ({ value: value as WorkStatus, label }))}
          statusOf={(step) => step.status}
          entityLabel="steps"
          onMove={(step, nextStatus) => void handleMove(step, nextStatus)}
          cardClassName={(step) => (isOverdue(step.targetDate, step.status) ? 'list-card--overdue' : '')}
          renderCard={(step) => (
            <>
              <strong>{step.title}</strong>
              <p><RecordCode code={step.code} /> · Seq {step.sequenceNumber} · {taskCountFor(step)} task(s)</p>
              {step.targetDate && <p>{tr('Target')} <RelativeDate date={step.targetDate} completed={step.status === 'COMPLETED'} /></p>}
              <div className="inline-meta">
                <PriorityBadge priority={step.priority} />
                {step.complex && <span>{tr('Complex')}</span>}
                <span>{step.progressPercent}%</span>
              </div>
              <ProgressBar value={Number(step.progressPercent)} />
              {step.complex && taskCountFor(step) === 0 && (
                <p><Link to={`/tasks?stepId=${step.id}`}>{tr('Break this into tasks →')}</Link></p>
              )}
            </>
          )}
          cardActions={(step) => renderStepActions(step)}
        />
      )}
      {crud.items.length > 0 && viewMode === 'list' && (
      <Card className="wide-title-table">
        <CardContent>
          <DataTable
            mobileCard={stepMobileCard}
            storageKey="steps"
            rows={filteredSteps}
            columns={columns}
            emptyMessage={tr('No steps match these filters.')}
            defaultSortKey="sequenceNumber"
            defaultSortDirection="asc"
            reorder={{ columnKey: 'sequenceNumber', onReorder: (draggedId, targetId) => void handleReorderSteps(draggedId, targetId) }}
            pageResetKey={`${searchTerm}|${filterVisionAreaId}|${filterGoalId}|${filterStatus}|${filterPriority}|${filterOverdueOnly}`}
            rowClassName={(step) => (step.archived ? 'row-archived' : isOverdue(step.targetDate, step.status) ? 'row-overdue' : '')}
            selection={{
              selectedIds,
              onChange: setSelectedIds,
              rowLabel: (step) => step.title,
              actions: (
                <BulkArchiveAction
                  selectedIds={selectedIds}
                  onSelectionChange={setSelectedIds}
                  items={crud.items}
                  entityLabel={tr('step(s)')}
                  onArchive={crud.archiveMany}
                  onRestore={crud.restoreMany}
                  onDeletePermanently={crud.permanentlyDeleteMany}
                />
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
            <div className="row-actions">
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
            <div className="row-actions">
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
      {recordDrawer.drawer}
      {statusSheet.sheet}
    </PageSection>
  );
}

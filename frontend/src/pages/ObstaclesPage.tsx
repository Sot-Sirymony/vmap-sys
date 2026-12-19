import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { followUpsBySource } from '../components/follow-ups/FollowUpHistory';
import { useFollowUps } from '../hooks/useFollowUps';
import { HelpWithThis, PageAssistantProvider, type PageFormSource } from '../components/ai/page-assistant/PageAssistant';
import { BlockedTasksCard, ObstaclePriorityCard } from '../components/obstacles/ObstacleListHelpers';
import { ObstacleFormFields } from '../components/obstacles/ObstacleFormFields';
import { ObstacleCard, OPTIONAL_OBSTACLE_COLUMNS, hasNoNextAction, helperSummary, obstacleColumns } from '../components/obstacles/obstacleTable';
import { useObstacleForm, OBSTACLE_STATUSES } from '../components/obstacles/useObstacleForm';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import {
  archiveObstacle, permanentlyDeleteObstacle, createObstacle, listObstacles, listRelatedObstacles, releaseExpectation,
  restoreObstacle, updateObstacle,
} from '../api/obstacleApi';
import { listHelpers } from '../api/helperApi';
import { listPartners } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { ColumnsChooser } from '../components/common/ColumnsChooser';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { DataTable } from '../components/common/DataTable';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { JourneyHeader } from '../components/support/JourneyHeader';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { useAuth } from '../context/AuthContext';
import { GetHelpDialog } from '../components/obstacles/GetHelpDialog';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { useConvertToNextAction } from '../hooks/useConvertToNextAction';
import { useStoredState } from '../hooks/useStoredState';
import { suggestForObstacle } from '../utils/nextActionSuggestion';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useNavigate, useSearchParams } from 'react-router';
import { useUrlFilter } from '../hooks/useUrlFilter';
import type { BlockedTask, Dream, Goal, Helper, Obstacle, ObstacleRequest, ObstacleStatus, Partner, TaskItem, VisionStep } from '../types/vision';
import { whoCouldHelp } from '../utils/helperCategories';
import { obstacleStatusLabels, obstacleTypeLabels, severityLabels } from '../utils/enumLabels';
import { matchesSearch } from '../utils/search';
import { canTurnIntoStep, needsPlacing } from '../utils/obstaclePlacement';
import { severityRank, letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';
import { GapStepDialog } from '../components/coaching/GapStepDialog';
import { tr } from '../i18n/translate';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { useSessionDraft } from '../hooks/useSessionDraft';
import type { ObstacleTextField } from '../components/obstacles/useObstacleForm';

export { hasNoNextAction, helperSummary };

export function ObstaclesPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const lastCreated = useRef<Obstacle | null>(null);
  const [offerHelp, setOfferHelp] = useState<Obstacle | null>(null);
  const crud = useCrudEntity<Obstacle, ObstacleRequest>({
    token,
    entityLabel: 'obstacles',
    list: listObstacles,
    // FR-70-04: keep the new obstacle, so the page can offer help with it.
    create: async (token: string, request: ObstacleRequest) => {
      const created = await createObstacle(token, request);
      lastCreated.current = created;
      return created;
    },
    update: updateObstacle,
    archive: archiveObstacle,
    permanentlyDelete: permanentlyDeleteObstacle,
    restore: restoreObstacle,
    archiveMessage: 'Archived.',
    undoableArchive: true,
  });
  const form = useObstacleForm();
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  // V17 BL-FR-20: the obstacle being turned into a "find help" step.
  const [convertObstacle, setConvertObstacle] = useState<Obstacle | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  // V38 (D-38-3): the user's active helpers. V38.12: a new person helper can stand for one of the partners.
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  // FR-36.2: the user's own resolved obstacles of the same type, so a prior root cause is at hand.
  const [relatedObstacles, setRelatedObstacles] = useState<Obstacle[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  // V39 (D-39-2): the Get help dialog, empty from the header or on one open obstacle.
  const [getHelp, setGetHelp] = useState<{ obstacle: Obstacle | null } | null>(null);
  // V42 (D-42-5): the obstacle getting a follow-up task or step of its own.
  const [actingObstacle, setActingObstacle] = useState<{ obstacle: Obstacle; kind: 'TASK' | 'STEP' } | null>(null);
  const [releasing, setReleasing] = useState(false);
  // V44 (FR-05): every action each obstacle has had, from one request. V44 (FR-01, FR-08): convert with Undo.
  const followUps = useFollowUps(token);
  const actionsBySource = followUpsBySource(followUps.all);
  const convert = useConvertToNextAction(token, async () => {
    await crud.reload();
    await followUps.reload();
  });
  const [searchParams, setSearchParams] = useSearchParams();
  // V48 (FR-48-15): the extra columns, remembered in this browser.
  const [shownColumns, setShownColumns] = useStoredState<string[]>('vms.obstacles.columns', []);
  // V48 (FR-48-04): obstacles (and the story's other records) open in the record drawer.
  const drawer = useSupportDrawer({
    onEdit: (kind, id) => {
      const target = kind === 'obstacle' ? crud.items.find((item) => item.id === id) : undefined;
      if (target) {
        startEdit(target);
      }
      return Boolean(target);
    },
    onChanged: () => void crud.reload(),
    extraActions: (kind, id) => {
      const target = kind === 'obstacle' ? crud.items.find((item) => item.id === id) : undefined;
      return target && isOpenObstacle(target)
        ? <Button variant="secondary" onClick={() => { drawer.close(); setGetHelp({ obstacle: target }); }}>{tr('Get help')}</Button>
        : null;
    },
  });

  // Opened by the command palette / 'n' shortcut (FR-29); the params are stripped so a refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'obstacle') {
      return;
    }
    setCreateOpen(true);
    // V17 BL-FR-28: "Add an obstacle on this task" opens the form on that task, with the blocker reason as its title.
    const fromTask = searchParams.get('taskId');
    if (fromTask) {
      form.set('relatedTaskId')(fromTask);
      form.set('relatedStepId')(searchParams.get('stepId') ?? '');
      form.set('title')(searchParams.get('title') ?? '');
    }
    stripParams(['create', 'taskId', 'stepId', 'title']);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // V38 (D-38-8): ?edit={id} opens an obstacle (Helpers page, drawer); V44 (FR-30): ?act={id} adds its next action;
  // V48 (FR-48-01): ?getHelp=new or ={id} opens Get help from another page. Each param is stripped once used.
  const editParam = searchParams.get('edit');
  const actParam = searchParams.get('act');
  const getHelpParam = searchParams.get('getHelp');
  useEffect(() => {
    if (getHelpParam === 'new') {
      setGetHelp({ obstacle: null });
      stripParams(['getHelp']);
      return;
    }
    const find = (param: string | null) => (param ? crud.items.find((item) => String(item.id) === param) : undefined);
    const editing = find(editParam);
    if (editing) {
      startEdit(editing);
      stripParams(['edit']);
    }
    const acting = find(actParam);
    if (acting) {
      setActingObstacle({ obstacle: acting, kind: 'TASK' });
      stripParams(['act']);
    }
    const helping = find(getHelpParam);
    if (helping) {
      setGetHelp({ obstacle: helping });
      stripParams(['getHelp']);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, actParam, getHelpParam, crud.items]);

  function stripParams(keys: string[]) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      keys.forEach((key) => next.delete(key));
      return next;
    }, { replace: true });
  }

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  // In the URL, so the dashboard links straight into a filtered view and a filtered list stays shareable.
  const [filterObstacleType, setFilterObstacleType] = useUrlFilter('type');
  const [filterSeverity, setFilterSeverity] = useUrlFilter('severity');
  const [filterLetterRank, setFilterLetterRank] = useUrlFilter('letterRank');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterDreamId, setFilterDreamId] = useUrlFilter('dreamId');
  // V17 BL-FR-15: a goal's blocker count links here filtered to that goal.
  const [filterGoalId, setFilterGoalId] = useUrlFilter('goalId');
  // V17 BL-FR-05: "unplaced" shows the obstacles that still need a step (BL-FR-07 links straight to it).
  const [filterPlacement, setFilterPlacement] = useUrlFilter('placement');
  // V44 (FR-33): only obstacles nothing is acting on yet (?nextAction=none).
  const [filterNextAction, setFilterNextAction] = useUrlFilter('nextAction');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void Promise.all([listDreams(token), listGoals(token), listSteps(token), listTasks(token), listHelpers(token, { size: 500 })]).then(
      ([dreamData, goalData, stepData, taskData, helperPage]) => {
        setDreams(dreamData);
        setGoals(goalData);
        setSteps(stepData);
        setTasks(taskData);
        setHelpers(helperPage.content);
      },
    );
    // The partners are a help for new person helpers, not the page: a failure leaves the list empty.
    listPartners(token, 0, 500).then((page) => setPartners(page.content)).catch(() => setPartners([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // V71 (FR-71-18): the obstacle's text survives a reload in this tab. The private note never goes into it.
  const draftText = useMemo(() => {
    const { conflictPrivateNote: _privateNote, ...rest } = form.text;
    return rest;
  }, [form.text]);
  const obstacleDraft = useSessionDraft((createOpen || crud.editingId !== null) ? `obstacle:${crud.editingId ?? 'new'}` : null,
    draftText, (draft) => !draft.title.trim() && !draft.description.trim() && !draft.solution.trim());

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const success = await crud.save(form.toRequest());
    if (success) {
      obstacleDraft.clear();
      form.clearAfterSave();
    }
    return success;
  }

  function startEdit(obstacle: Obstacle) {
    crud.startEdit(obstacle.id);
    form.load(obstacle);
  }

  function cancelEdit() {
    obstacleDraft.clear();
    crud.cancelEdit();
    form.reset();
  }

  // FR-61.2: idempotent on the server, but the button still disables itself mid-flight.
  async function handleReleaseExpectation() {
    if (!token || crud.editingId === null) {
      return;
    }
    setReleasing(true);
    try {
      const updated = await releaseExpectation(token, crud.editingId);
      form.setExpectationReleasedAt(updated.expectationReleasedAt ?? null);
    } catch (releaseError) {
      crud.setError(releaseError instanceof Error ? releaseError.message : tr('Unable to release this expectation.'));
    } finally {
      setReleasing(false);
    }
  }

  // FR-60.2: a shortcut, not an automation — opens the Task board's create form pre-filled.
  function handleTurnCriticismIntoTask() {
    const params = new URLSearchParams({ create: 'task', title: form.text.criticismSubstance });
    if (form.text.relatedStepId) {
      params.set('parent', form.text.relatedStepId);
    }
    navigate(`/tasks?${params.toString()}`);
  }

  // FR-36.2: keep the resurfaced list in step with what's being edited or typed.
  useEffect(() => {
    if (!token) {
      setRelatedObstacles([]);
      return;
    }
    if (crud.editingId != null) {
      listRelatedObstacles(token, crud.editingId).then(setRelatedObstacles).catch(() => setRelatedObstacles([]));
    } else {
      setRelatedObstacles(crud.items.filter((item) => item.obstacleType === form.obstacleType && item.status === 'RESOLVED' && !item.archived));
    }
  }, [token, crud.editingId, form.obstacleType, crud.items]);

  // Board drag/dropdown move: there is no status PATCH endpoint for obstacles, so the move sends a full update.
  async function handleMove(obstacle: Obstacle, nextStatus: ObstacleStatus) {
    if (!token || obstacle.status === nextStatus) {
      return;
    }
    try {
      const moved = requestFrom(obstacle);
      await updateObstacle(token, obstacle.id, { ...moved, status: nextStatus });
      await crud.reload();
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update obstacle status.'));
    }
  }

  // Shared by the table's action column, the board's cards and the phone cards.
  function renderObstacleActions(obstacle: Obstacle) {
    const open = !obstacle.archived && isOpenObstacle(obstacle);
    return (
      <>
      {/* FR-70-11: Get help in words on every open obstacle. */}
      {open && <Button type="button" variant="secondary" onClick={() => setGetHelp({ obstacle })}>{tr('Get help')}</Button>}
      <HelpWithThis compact area="item" itemId={obstacle.id} title={obstacle.title} />
      <RowActionsMenu
        onEdit={() => startEdit(obstacle)}
        extraActions={[
          // V42 (D-42-5): a next action for the obstacle itself, one open at a time.
          ...(open && !actionIsOpen(obstacle.action)
            ? [
                { label: tr('Add next action as a task'), onClick: () => setActingObstacle({ obstacle, kind: 'TASK' }) },
                { label: tr('Add next action as a step'), onClick: () => setActingObstacle({ obstacle, kind: 'STEP' }) },
              ] : []),
          // V17 BL-FR-05 and BL-FR-20.
          ...(needsPlacing(obstacle) ? [{ label: tr('Move to a step'), onClick: () => startEdit(obstacle) }] : []),
          ...(canTurnIntoStep(obstacle) ? [{ label: tr('Turn into a step'), onClick: () => setConvertObstacle(obstacle) }] : []),
        ]}
        onArchive={() => void crud.archive(obstacle.id)}
        onRestore={() => void crud.restore(obstacle.id)}
        onDeletePermanently={() => void crud.permanentlyDelete(obstacle.id)}
        archived={obstacle.archived}
        label={tr('Obstacle actions')}
      />
      </>
    );
  }

  const filteredObstacles = crud.items.filter((obstacle) => {
    const checks: [string, boolean][] = [
      [filterObstacleType, obstacle.obstacleType === filterObstacleType],
      [filterNextAction === 'none' ? 'none' : '', hasNoNextAction(obstacle)],
      [filterSeverity, obstacle.severity === filterSeverity],
      [filterLetterRank, obstacle.letterRank === filterLetterRank],
      [filterStatus, obstacle.status === filterStatus],
      [filterDreamId, String(obstacle.relatedDreamId ?? '') === filterDreamId],
      [filterGoalId, String(obstacle.relatedGoalId ?? '') === filterGoalId],
      [filterPlacement === 'unplaced' ? 'unplaced' : '', needsPlacing(obstacle)],
    ];
    return checks.every(([active, passes]) => !active || passes)
      && matchesSearch(searchTerm, obstacle.title, obstacle.description, obstacle.solution, obstacleTypeLabels[obstacle.obstacleType]);
  })
    // The most severe first, whether or not the Severity column is shown.
    .sort((left, right) => severityRank(right.severity) - severityRank(left.severity));

  const hasFilters = Boolean(
    searchTerm || filterObstacleType || filterSeverity || filterLetterRank || filterStatus || filterDreamId || filterGoalId || filterPlacement,
  );
  const unplacedCount = crud.items.filter(needsPlacing).length;
  // FR-57.4-style: only letters actually in use are offered.
  const letterRankOptions = letterRankFilterOptions(crud.items);
  const openInDrawer = (obstacle: Obstacle) => drawer.open('obstacle', obstacle.id);
  // FR-70-10: an open obstacle with no helpers points to the helpers already kept for its kind.
  const fitsFor = (obstacle: Obstacle) => (isOpenObstacle(obstacle) && !obstacle.archived
    ? helpers.filter((helper) => !helper.archived && helper.category === obstacle.obstacleType).length : 0);
  const columns = obstacleColumns({ steps, tasks, actionsBySource, shown: shownColumns, onOpen: openInDrawer, renderActions: renderObstacleActions,
    fitsFor, onFindHelp: (obstacle) => setGetHelp({ obstacle }) });

  // V15 (AH-FR-05, AH-FR-06): while the form is open, the assistant reads it as typed and a card fills one field.
  const formOpen = createOpen || crud.editingId !== null;
  const formSource: PageFormSource | null = formOpen ? { itemId: crud.editingId, read: form.read, apply: form.apply } : null;
  const formTopic = formOpen ? { area: 'form', itemId: crud.editingId, title: form.text.title || tr('New obstacle') } : null;

  // V15 (AH-FR-39): opens the create form filled from a Blocked task and its blocker reason.
  function makeObstacleFromTask(task: BlockedTask) {
    crud.cancelEdit();
    form.fillFromTask(task);
    setCreateOpen(true);
  }

  return (
    // V15 (AH-FR-01): the page assistant on the Obstacles page.
    <PageAssistantProvider page="OBSTACLES" form={formSource} current={formTopic}>
    <PageSection
      title={tr('Obstacles')}
      subtitle={tr('Track blockers and the support needed to resolve them.')}
      // FR-70-03 (D-70-1): one primary add; Get help stays in the journey header.
      actions={<Button type="button" onClick={() => { setOfferHelp(null); setCreateOpen(true); }}>{tr('Add obstacle')}</Button>}
    >
      <JourneyHeader page="obstacles" token={token} onGetHelp={() => setGetHelp({ obstacle: null })} reloadKey={crud.items} />
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Add obstacle')}
        createTitle={tr('Add obstacle')}
        editTitle={tr('Edit obstacle')}
        saving={crud.saving}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCreated={(keptOpen) => setOfferHelp(keptOpen ? null : lastCreated.current)}
        onCancelEdit={cancelEdit}
      >
        {obstacleDraft.offer && (
          <DraftRestoreBar
            onRestore={() => {
              const draft = obstacleDraft.restore();
              if (!draft) return;
              (Object.entries(draft) as [ObstacleTextField, string][]).forEach(([field, value]) => form.set(field)(value));
            }}
            onDiscard={obstacleDraft.discard} />
        )}
        <ObstacleFormFields
          key={crud.editingId ?? 'new'}
          form={form} token={token} editingId={crud.editingId}
          editing={crud.editingId === null ? undefined : crud.items.find((item) => item.id === crud.editingId)}
          ownerName={user?.fullName ?? ''} dreams={dreams} goals={goals} steps={steps} tasks={tasks} helpers={helpers} partners={partners}
          relatedObstacles={relatedObstacles} releasing={releasing} onRelease={() => void handleReleaseExpectation()}
          onTurnCriticismIntoTask={handleTurnCriticismIntoTask}
          onHelperCreated={(helper) => setHelpers((current) => [...current, helper])}
          onActionCreated={() => void crud.reload()}
        />
      </CrudModalForm>
      {offerHelp && (
        // FR-70-04 (D-70-1): after adding, offer the rest of Get help for this obstacle.
        <Alert severity="success" role="status" className="offer-help"
          action={(
            <Stack direction="row" spacing={1}>
              <Button type="button" onClick={() => { setGetHelp({ obstacle: offerHelp }); setOfferHelp(null); }}>{tr('Find who can help')}</Button>
              <Button type="button" variant="secondary" onClick={() => setOfferHelp(null)}>{tr('Not now')}</Button>
            </Stack>
          )}>
          {tr('Added "{title}". Who or what could help with it?', { title: offerHelp.title })}
        </Alert>
      )}
      {crud.loading && <Loading variant="table" />}
      {crud.error && <ErrorMessage message={crud.error} onRetry={() => void crud.reload()} />}
      <SummaryStrip
        chips={[
          { key: 'total', label: crud.items.length === 1 ? 'obstacle' : 'obstacles', count: crud.items.length },
          { key: 'open', label: 'open', count: crud.items.filter((obstacle) => obstacle.status === 'OPEN').length, tone: 'warning', active: filterStatus === 'OPEN', onClick: () => setFilterStatus(filterStatus === 'OPEN' ? '' : 'OPEN') },
          { key: 'critical', label: 'critical', count: crud.items.filter((obstacle) => obstacle.severity === 'CRITICAL').length, tone: 'critical', active: filterSeverity === 'CRITICAL', onClick: () => setFilterSeverity(filterSeverity === 'CRITICAL' ? '' : 'CRITICAL') },
          { key: 'unplaced', label: 'not on a step yet', count: unplacedCount, tone: 'warning', active: filterPlacement === 'unplaced', onClick: () => setFilterPlacement(filterPlacement === 'unplaced' ? '' : 'unplaced') },
          { key: 'resolved', label: 'resolved', count: crud.items.filter((obstacle) => obstacle.status === 'RESOLVED').length, tone: 'positive', active: filterStatus === 'RESOLVED', onClick: () => setFilterStatus(filterStatus === 'RESOLVED' ? '' : 'RESOLVED') },
        ]}
      />
      {unplacedCount > 0 && filterPlacement !== 'unplaced' && (
        // V17 BL-FR-05: blockers belong on a step or task, where they can be acted on.
        <div className="coaching-panel placement-banner" role="status">
          <span>
            {unplacedCount === 1
              ? tr('1 blocker is not on a step yet. Put it on the step it holds up, so you can act on it.')
              : tr('{count} blockers are not on a step yet. Put each on the step it holds up, so you can act on it.', { count: unplacedCount })}
          </span>
          <Button type="button" variant="secondary" onClick={() => setFilterPlacement('unplaced')}>{tr('Show them')}</Button>
        </div>
      )}
      {/* FR-70-06: search in view; the other filters behind "Filters". */}
      <FilterPanel activeCount={[filterObstacleType, filterSeverity, filterLetterRank, filterStatus, filterDreamId, filterGoalId, filterPlacement, filterNextAction].filter(Boolean).length + (crud.showArchived ? 1 : 0)}
        lead={<SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel="obstacles" />}>
        <FilterSelect label={tr('Kind')} value={filterObstacleType} onChange={setFilterObstacleType} options={optionsFromLabels(obstacleTypeLabels)} />
        <FilterSelect label={tr('Severity')} value={filterSeverity} onChange={setFilterSeverity} options={optionsFromLabels(severityLabels)} />
        {letterRankOptions.length > 0 && (
          <FilterSelect label={tr('Rank')} value={filterLetterRank} onChange={setFilterLetterRank} options={letterRankOptions} />
        )}
        <FilterSelect label={tr('Status')} value={filterStatus} onChange={setFilterStatus} options={optionsFromLabels(obstacleStatusLabels)} />
        <FilterSelect label={tr('Dream')} value={filterDreamId} onChange={setFilterDreamId} options={optionsFromEntities(dreams, (dream) => dream.title)} />
        <FilterSelect label={tr('Goal')} value={filterGoalId} onChange={setFilterGoalId} options={optionsFromEntities(goals, (goal) => goal.title)} />
        <FilterSelect label={tr('Next action')} value={filterNextAction} onChange={setFilterNextAction}
          options={[{ value: 'none', label: tr('No next action') }]} />
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      {token && <BlockedTasksCard token={token} reloadKey={crud.items.length} onMakeObstacle={makeObstacleFromTask} />}
      {token && <ObstaclePriorityCard token={token} />}
      <div className="view-toggle-row">
        <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Obstacle view')} />
        {viewMode === 'list' && <ColumnsChooser options={OPTIONAL_OBSTACLE_COLUMNS} shown={shownColumns} onChange={setShownColumns} />}
        <HelpWithThis area="list" label={tr('your obstacles')} />
      </div>
      {viewMode === 'board' && (
        <StatusBoard
          items={filteredObstacles}
          columns={OBSTACLE_STATUSES.map((value) => ({ value, label: obstacleStatusLabels[value] }))}
          statusOf={(obstacle) => obstacle.status}
          entityLabel="obstacles"
          onMove={(obstacle, nextStatus) => void handleMove(obstacle, nextStatus)}
          renderCard={(obstacle) => (
            <>
              <strong>{obstacle.title}</strong>
              <p>{obstacleTypeLabels[obstacle.obstacleType]} · {tr('Who could help: {partner}', { partner: whoCouldHelp(obstacle.obstacleType) })}</p>
              {helperSummary(obstacle) && <p>{tr('Helpers')}: {helperSummary(obstacle)}</p>}
              {obstacle.action && <p><HelperActionSummary action={obstacle.action} /></p>}
              {hasNoNextAction(obstacle) && <p><span className="no-next-action">{tr('No next action')}</span></p>}
              <div className="inline-meta"><StatusBadge status={obstacle.severity} /></div>
            </>
          )}
          cardActions={(obstacle) => renderObstacleActions(obstacle)}
        />
      )}
      {viewMode === 'list' && (
      <Card>
        <CardContent>
        <DataTable
          rows={filteredObstacles}
          columns={columns}
          // V48 (FR-48-17): an empty list says what to do next.
          emptyMessage={hasFilters ? tr('No obstacles match these filters.') : tr('Nothing in your way right now. When something blocks a step, use Get help.')}
          mobileCard={(obstacle) => (
            <ObstacleCard obstacle={obstacle} followUps={actionsBySource.get(`OBSTACLE:${obstacle.id}`) ?? []} onOpen={openInDrawer}
              actions={renderObstacleActions(obstacle)} />
          )}
          pageResetKey={`${searchTerm}|${filterObstacleType}|${filterSeverity}|${filterLetterRank}|${filterStatus}|${filterDreamId}|${filterGoalId}|${filterPlacement}`}
          rowClassName={(obstacle) => (obstacle.archived ? 'row-archived' : '')}
          selection={{
            selectedIds,
            onChange: setSelectedIds,
            rowLabel: (obstacle) => obstacle.title,
            actions: (
              <BulkArchiveAction
                selectedIds={selectedIds}
                items={crud.items}
                entityLabel={tr('obstacle(s)')}
                onArchive={async (ids) => { await crud.archiveMany(ids); setSelectedIds(new Set()); }}
                onRestore={async (ids) => { await crud.restoreMany(ids); setSelectedIds(new Set()); }}
                onDeletePermanently={async (ids) => { await crud.permanentlyDeleteMany(ids); setSelectedIds(new Set()); }}
              />
            ),
          }}
        />
        </CardContent>
      </Card>
      )}
      {drawer.drawer}
      {convertObstacle && token && (
        <GapStepDialog
          token={token}
          source={{ kind: 'obstacle', obstacle: convertObstacle, anchorStep: steps.find((step) => step.id === convertObstacle.relatedStepId && !step.archived) }}
          goals={goals}
          ownerName={user?.fullName ?? ''}
          onClose={() => setConvertObstacle(null)}
          onSaved={() => {
            setConvertObstacle(null);
            void crud.reload();
            void listSteps(token).then(setSteps);
          }}
        />
      )}
      {actingObstacle && token && (
        <ActionDialog
          heading={tr('Next action for {title}', { title: actingObstacle.obstacle.title })}
          kind={actingObstacle.kind}
          initialTitle={suggestForObstacle(actingObstacle.obstacle, goals.find((goal) => goal.id === actingObstacle.obstacle.relatedGoalId)?.title).title}
          initialDate={suggestForObstacle(actingObstacle.obstacle).dueDate}
          allowChecklist
          defaultOwner={user?.fullName ?? ''}
          defaultPriority={actingObstacle.obstacle.severity === 'CRITICAL' ? 'CRITICAL' : actingObstacle.obstacle.severity === 'HIGH' ? 'HIGH' : 'MEDIUM'}
          places={{
            goals, steps,
            defaultStepId: actingObstacle.obstacle.relatedTaskId
              ? tasks.find((task) => task.id === actingObstacle.obstacle.relatedTaskId)?.stepId ?? null
              : actingObstacle.obstacle.relatedStepId ?? null,
            defaultGoalId: actingObstacle.obstacle.relatedGoalId ?? null,
          }}
          stepHint={tr('A step of its own, in the same goal, just before the step this obstacle blocks.')}
          followText={tr('The obstacle moves to In progress. When the action is done, you decide whether the obstacle is resolved.')}
          onClose={() => setActingObstacle(null)}
          submit={async (request) => {
            await convert({ ...request, sourceType: 'OBSTACLE', sourceId: actingObstacle.obstacle.id }, actingObstacle.obstacle.title);
            setActingObstacle(null);
          }}
        />
      )}
      {getHelp && token && (
        <GetHelpDialog token={token} obstacle={getHelp.obstacle} defaultOwner={user?.fullName ?? ''}
          onClose={() => setGetHelp(null)}
          onChanged={() => {
            void crud.reload();
            void listHelpers(token, { size: 500 }).then((page) => setHelpers(page.content));
          }} />
      )}
    </PageSection>
    </PageAssistantProvider>
  );
}

function isOpenObstacle(obstacle: Obstacle): boolean {
  return obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS';
}

/** The full update a board move sends, built from the loaded obstacle (there is no status PATCH for obstacles). */
function requestFrom(obstacle: Obstacle): ObstacleRequest {
  return {
    relatedDreamId: obstacle.relatedDreamId,
    relatedGoalId: obstacle.relatedGoalId,
    relatedStepId: obstacle.relatedStepId,
    relatedTaskId: obstacle.relatedTaskId,
    title: obstacle.title,
    description: obstacle.description,
    obstacleType: obstacle.obstacleType,
    severity: obstacle.severity,
    letterRank: obstacle.letterRank ?? undefined,
    solution: obstacle.solution,
    rootCause: obstacle.rootCause,
    creativeAlternatives: obstacle.creativeAlternatives,
    conflictIncident: obstacle.conflictIncident,
    conflictCost: obstacle.conflictCost,
    conflictOtherPerspective: obstacle.conflictOtherPerspective,
    conflictLesson: obstacle.conflictLesson,
    conflictPrivateNote: obstacle.conflictPrivateNote,
    conflictNextAction: obstacle.conflictNextAction,
    conflictExpectation: obstacle.conflictExpectation,
    conflictExpectationAgreed: obstacle.conflictExpectationAgreed ?? undefined,
    conflictNoCharacterAttacks: obstacle.conflictNoCharacterAttacks ?? undefined,
    conflictStayedOnIncident: obstacle.conflictStayedOnIncident ?? undefined,
    conflictNoThreatsOrSarcasm: obstacle.conflictNoThreatsOrSarcasm ?? undefined,
    conflictDefinedWinWin: obstacle.conflictDefinedWinWin ?? undefined,
    criticismOverstated: obstacle.criticismOverstated,
    criticismDelivery: obstacle.criticismDelivery,
    criticismSubstance: obstacle.criticismSubstance,
    status: obstacle.status,
  };
}

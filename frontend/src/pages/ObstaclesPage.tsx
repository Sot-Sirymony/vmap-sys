import { FormEvent, useEffect, useState } from 'react';
import { FollowUpHistoryButton, followUpsBySource } from '../components/follow-ups/FollowUpHistory';
import { useFollowUps } from '../hooks/useFollowUps';
import { HelpWithThis, PageAssistantProvider, PageHelpButton, type PageFormSource } from '../components/ai/page-assistant/PageAssistant';
import { ObstacleHelpers } from '../components/obstacles/ObstacleHelpers';
import { MAX_HELPERS, ObstacleHelperPicker, linkFor } from '../components/obstacles/ObstacleHelperPicker';
import { ConflictHelp } from '../components/obstacles/ConflictHelp';
import { BlockedTasksCard, ObstaclePriorityCard } from '../components/obstacles/ObstacleListHelpers';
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
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ListSubheader from '@mui/material/ListSubheader';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { useAuth } from '../context/AuthContext';
import { GetHelpDialog } from '../components/obstacles/GetHelpDialog';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { useConvertToNextAction } from '../hooks/useConvertToNextAction';
import { suggestForObstacle } from '../utils/nextActionSuggestion';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import Link from '@mui/material/Link';
import { useUrlFilter } from '../hooks/useUrlFilter';
import type { BlockedTask, Dream, ExpectationAgreement, Goal, Helper, Obstacle, ObstacleHelperLink, ObstacleRequest, ObstacleStatus, ObstacleType, Partner, Severity, TaskItem, VisionStep } from '../types/vision';
import { suggestPartnerFor } from '../utils/partnerSuggestion';
import { whoCouldHelp } from '../utils/helperCategories';
import {
  CONFLICT_CHECKLIST_QUESTIONS, EMPTY_CONFLICT_CHECKLIST_ANSWERS, isConflictChecklistComplete, obstacleStatusLabels,
  obstacleTypeLabels, priorityLabels, severityLabels, type ConflictChecklistKey,
} from '../utils/enumLabels';
import { matchesSearch } from '../utils/search';
import { canTurnIntoStep, groupStepsForPicker, needsPlacing, placementOf, placementText, stepContext } from '../utils/obstaclePlacement';
import { severityRank, letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';
import { GapStepDialog } from '../components/coaching/GapStepDialog';
import { tr } from '../i18n/translate';

const obstacleTypes: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'MOTIVATION', 'PARTNER', 'SYSTEM', 'DECISION', 'OTHER'];
const severities: Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const statuses: ObstacleStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'ACCEPTED'];

export function ObstaclesPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const crud = useCrudEntity<Obstacle, ObstacleRequest>({
    token,
    entityLabel: 'obstacles',
    list: listObstacles,
    create: createObstacle,
    update: updateObstacle,
    archive: archiveObstacle,
    permanentlyDelete: permanentlyDeleteObstacle,
    restore: restoreObstacle,
    archiveMessage: 'Archived.',
    undoableArchive: true,
  });
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  // V17 BL-FR-20: the obstacle being turned into a "find help" step.
  const [convertObstacle, setConvertObstacle] = useState<Obstacle | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  // V38 (D-38-3): the user's active helpers, and the ones chosen for the obstacle in the form.
  const [helpers, setHelpers] = useState<Helper[]>([]);
  // V38.12: a new person helper can stand for one of these.
  const [partners, setPartners] = useState<Partner[]>([]);
  const [helperLinks, setHelperLinks] = useState<ObstacleHelperLink[]>([]);
  const [relatedDreamId, setRelatedDreamId] = useState('');
  const [relatedGoalId, setRelatedGoalId] = useState('');
  const [relatedStepId, setRelatedStepId] = useState('');
  const [relatedTaskId, setRelatedTaskId] = useState('');
  // FR-36.2: the user's own already-resolved obstacles of the same type,
  // resurfaced so a prior root cause is at hand. On edit we ask the server
  // (the tested /related endpoint); on create there's no id yet, so we derive
  // from the loaded list by the currently-selected type — either way live.
  const [relatedObstacles, setRelatedObstacles] = useState<Obstacle[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  // V39 (D-39-2): the Get help dialog, empty from the header or on one open obstacle.
  const [getHelp, setGetHelp] = useState<{ obstacle: Obstacle | null } | null>(null);
  // V42 (D-42-5): the obstacle getting a follow-up task or step of its own.
  const [actingObstacle, setActingObstacle] = useState<{ obstacle: Obstacle; kind: 'TASK' | 'STEP' } | null>(null);
  // V44 (FR-01, FR-08): convert with Undo.
  // V44 (FR-05): every action each obstacle has had, from one request.
  const followUps = useFollowUps(token);
  const actionsBySource = followUpsBySource(followUps.all);
  const convert = useConvertToNextAction(token, async () => {
    await crud.reload();
    await followUps.reload();
  });
  const [searchParams, setSearchParams] = useSearchParams();

  // Opened by the command palette / 'n' shortcut (FR-29); param stripped so
  // refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'obstacle') {
      return;
    }
    setCreateOpen(true);
    // V17 BL-FR-28: "Add an obstacle on this task" opens the form on that task,
    // with the blocker reason as its title.
    const fromTask = searchParams.get('taskId');
    if (fromTask) {
      setRelatedTaskId(fromTask);
      setRelatedStepId(searchParams.get('stepId') ?? '');
      setTitle(searchParams.get('title') ?? '');
    }
    const next = new URLSearchParams(searchParams);
    for (const key of ['create', 'taskId', 'stepId', 'title']) {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // V38 (D-38-8): a Helpers page opens an obstacle with ?edit={id}; the param is
  // stripped once the obstacle is open, so a refresh doesn't reopen it.
  const editParam = searchParams.get('edit');
  useEffect(() => {
    if (!editParam) {
      return;
    }
    const target = crud.items.find((item) => String(item.id) === editParam);
    if (!target) {
      return;
    }
    startEdit(target);
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, crud.items]);

  // V44 (FR-30): "Add next action" from the resolve prompt opens ?act={id}.
  const actParam = searchParams.get('act');
  useEffect(() => {
    if (!actParam) {
      return;
    }
    const target = crud.items.find((item) => String(item.id) === actParam);
    if (!target) {
      return;
    }
    setActingObstacle({ obstacle: target, kind: 'TASK' });
    const next = new URLSearchParams(searchParams);
    next.delete('act');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actParam, crud.items]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [solution, setSolution] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [creativeAlternatives, setCreativeAlternatives] = useState('');
  const [conflictIncident, setConflictIncident] = useState('');
  const [conflictCost, setConflictCost] = useState('');
  const [conflictOtherPerspective, setConflictOtherPerspective] = useState('');
  const [conflictLesson, setConflictLesson] = useState('');
  const [conflictPrivateNote, setConflictPrivateNote] = useState('');
  const [conflictNextAction, setConflictNextAction] = useState('');
  const [conflictExpectation, setConflictExpectation] = useState('');
  const [conflictExpectationAgreed, setConflictExpectationAgreed] = useState<ExpectationAgreement | ''>('');
  // FR-61.2: null until "Release this expectation" has been used for the
  // obstacle being edited — that's when the timestamp note replaces the
  // action button; once set, it never re-fires.
  const [editingExpectationReleasedAt, setEditingExpectationReleasedAt] = useState<string | null>(null);
  const [releasingExpectation, setReleasingExpectation] = useState(false);
  const [conflictChecklistAnswers, setConflictChecklistAnswers] = useState<Record<ConflictChecklistKey, boolean | null>>(
    EMPTY_CONFLICT_CHECKLIST_ANSWERS,
  );
  const [criticismOverstated, setCriticismOverstated] = useState('');
  const [criticismDelivery, setCriticismDelivery] = useState('');
  const [criticismSubstance, setCriticismSubstance] = useState('');
  const [obstacleType, setObstacleType] = useState<ObstacleType>('KNOWLEDGE');
  const [severity, setSeverity] = useState<Severity>('MEDIUM');
  const [letterRank, setLetterRank] = useState('');
  const [status, setStatus] = useState<ObstacleStatus>('OPEN');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  // In the URL, not component state: the dashboard's "Top obstacles" chart
  // links straight into a type-filtered view, and a filtered list stays
  // shareable and bookmarkable.
  const [filterObstacleType, setFilterObstacleType] = useUrlFilter('type');
  const [filterSeverity, setFilterSeverity] = useUrlFilter('severity');
  const [filterLetterRank, setFilterLetterRank] = useUrlFilter('letterRank');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterDreamId, setFilterDreamId] = useUrlFilter('dreamId');
  // V17 BL-FR-15: a goal's blocker count links here filtered to that goal.
  const [filterGoalId, setFilterGoalId] = useUrlFilter('goalId');
  // V17 BL-FR-05: "unplaced" shows the obstacles that still need a step. In the
  // URL so the dashboard attention item (BL-FR-07) can link straight to it.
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // V17 BL-FR-02: with a step or task the server works out the goal and dream.
    // Without one (an exempt partner conflict, or an older obstacle left as it
    // was) the stored dream and goal are sent back unchanged (BL-FR-06).
    const anchored = Boolean(relatedStepId || relatedTaskId);
    const success = await crud.save({
      relatedDreamId: anchored ? undefined : optionalNumber(relatedDreamId),
      relatedGoalId: anchored ? undefined : optionalNumber(relatedGoalId),
      relatedStepId: optionalNumber(relatedStepId),
      relatedTaskId: optionalNumber(relatedTaskId),
      title,
      description,
      obstacleType,
      severity,
      letterRank: letterRank || undefined,
      solution,
      rootCause,
      creativeAlternatives,
      conflictIncident,
      conflictCost,
      conflictOtherPerspective,
      conflictLesson,
      conflictPrivateNote,
      conflictNextAction,
      conflictExpectation,
      conflictExpectationAgreed: conflictExpectationAgreed || undefined,
      conflictNoCharacterAttacks: conflictChecklistAnswers.conflictNoCharacterAttacks ?? undefined,
      conflictStayedOnIncident: conflictChecklistAnswers.conflictStayedOnIncident ?? undefined,
      conflictNoThreatsOrSarcasm: conflictChecklistAnswers.conflictNoThreatsOrSarcasm ?? undefined,
      conflictDefinedWinWin: conflictChecklistAnswers.conflictDefinedWinWin ?? undefined,
      criticismOverstated,
      criticismDelivery,
      criticismSubstance,
      helpers: helperLinks.map((link) => ({ helperId: link.helperId, helpStatus: link.helpStatus, note: link.note?.trim() || null })),
      status,
    });
    if (success) {
      setHelperLinks([]);
      setTitle('');
      setDescription('');
      setLetterRank('');
      setSolution('');
      setRootCause('');
      setCreativeAlternatives('');
      setConflictIncident('');
      setConflictCost('');
      setConflictOtherPerspective('');
      setConflictLesson('');
      setConflictPrivateNote('');
      setConflictNextAction('');
      setConflictExpectation('');
      setConflictExpectationAgreed('');
      setEditingExpectationReleasedAt(null);
      setConflictChecklistAnswers(EMPTY_CONFLICT_CHECKLIST_ANSWERS);
      setCriticismOverstated('');
      setCriticismDelivery('');
      setCriticismSubstance('');
    }
    return success;
  }

  function startEdit(obstacle: Obstacle) {
    crud.startEdit(obstacle.id);
    setRelatedDreamId(obstacle.relatedDreamId ? String(obstacle.relatedDreamId) : '');
    setRelatedGoalId(obstacle.relatedGoalId ? String(obstacle.relatedGoalId) : '');
    setRelatedStepId(obstacle.relatedStepId ? String(obstacle.relatedStepId) : '');
    setRelatedTaskId(obstacle.relatedTaskId ? String(obstacle.relatedTaskId) : '');
    setHelperLinks(obstacle.helpers ?? []);
    setTitle(obstacle.title);
    setDescription(obstacle.description ?? '');
    setSolution(obstacle.solution ?? '');
    setRootCause(obstacle.rootCause ?? '');
    setCreativeAlternatives(obstacle.creativeAlternatives ?? '');
    setConflictIncident(obstacle.conflictIncident ?? '');
    setConflictCost(obstacle.conflictCost ?? '');
    setConflictOtherPerspective(obstacle.conflictOtherPerspective ?? '');
    setConflictLesson(obstacle.conflictLesson ?? '');
    setConflictPrivateNote(obstacle.conflictPrivateNote ?? '');
    setConflictNextAction(obstacle.conflictNextAction ?? '');
    setConflictExpectation(obstacle.conflictExpectation ?? '');
    setConflictExpectationAgreed(obstacle.conflictExpectationAgreed ?? '');
    setEditingExpectationReleasedAt(obstacle.expectationReleasedAt ?? null);
    setConflictChecklistAnswers({
      conflictNoCharacterAttacks: obstacle.conflictNoCharacterAttacks ?? null,
      conflictStayedOnIncident: obstacle.conflictStayedOnIncident ?? null,
      conflictNoThreatsOrSarcasm: obstacle.conflictNoThreatsOrSarcasm ?? null,
      conflictDefinedWinWin: obstacle.conflictDefinedWinWin ?? null,
    });
    setCriticismOverstated(obstacle.criticismOverstated ?? '');
    setCriticismDelivery(obstacle.criticismDelivery ?? '');
    setCriticismSubstance(obstacle.criticismSubstance ?? '');
    setObstacleType(obstacle.obstacleType);
    setSeverity(obstacle.severity);
    setLetterRank(obstacle.letterRank ?? '');
    setStatus(obstacle.status);
  }

  function cancelEdit() {
    crud.cancelEdit();
    setRelatedDreamId('');
    setRelatedGoalId('');
    setRelatedStepId('');
    setRelatedTaskId('');
    setHelperLinks([]);
    setTitle('');
    setDescription('');
    setSolution('');
    setRootCause('');
    setCreativeAlternatives('');
    setConflictIncident('');
    setConflictCost('');
    setConflictOtherPerspective('');
    setConflictLesson('');
    setConflictPrivateNote('');
    setConflictNextAction('');
    setConflictExpectation('');
    setConflictExpectationAgreed('');
    setEditingExpectationReleasedAt(null);
    setConflictChecklistAnswers(EMPTY_CONFLICT_CHECKLIST_ANSWERS);
    setCriticismOverstated('');
    setCriticismDelivery('');
    setCriticismSubstance('');
    setObstacleType('KNOWLEDGE');
    setSeverity('MEDIUM');
    setLetterRank('');
    setStatus('OPEN');
  }

  // FR-61.2: idempotent on the server, but the button still disables itself
  // mid-flight so a double-click can't fire two overlapping requests.
  async function handleReleaseExpectation() {
    if (!token || crud.editingId === null) {
      return;
    }
    setReleasingExpectation(true);
    try {
      const updated = await releaseExpectation(token, crud.editingId);
      setEditingExpectationReleasedAt(updated.expectationReleasedAt ?? null);
    } catch (releaseError) {
      crud.setError(releaseError instanceof Error ? releaseError.message : tr('Unable to release this expectation.'));
    } finally {
      setReleasingExpectation(false);
    }
  }

  // FR-60.2: a shortcut, not an automation — opens the Task board's create
  // form pre-filled, but nothing is created until the user submits it there.
  // With no linked Step, the form's own step selector asks the user to pick
  // one (FR-60.2's "asks the user to pick one first").
  function handleTurnCriticismIntoTask() {
    const params = new URLSearchParams({ create: 'task', title: criticismSubstance });
    if (relatedStepId) {
      params.set('parent', relatedStepId);
    }
    navigate(`/tasks?${params.toString()}`);
  }

  // FR-36.2: keep the resurfaced list in step with what's being edited/typed.
  useEffect(() => {
    if (!token) {
      setRelatedObstacles([]);
      return;
    }
    if (crud.editingId != null) {
      listRelatedObstacles(token, crud.editingId).then(setRelatedObstacles).catch(() => setRelatedObstacles([]));
    } else {
      setRelatedObstacles(
        crud.items.filter((item) => item.obstacleType === obstacleType && item.status === 'RESOLVED' && !item.archived),
      );
    }
  }, [token, crud.editingId, obstacleType, crud.items]);

  const partnerSuggestion = suggestPartnerFor(obstacleType);

  // Board drag/dropdown move. There is no status PATCH endpoint for obstacles,
  // so the move sends a full update built from the loaded entity.
  async function handleMove(obstacle: Obstacle, nextStatus: ObstacleStatus) {
    if (!token || obstacle.status === nextStatus) {
      return;
    }
    try {
      await updateObstacle(token, obstacle.id, {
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
        status: nextStatus,
      });
      await crud.reload();
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update obstacle status.'));
    }
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderObstacleActions(obstacle: Obstacle) {
    return (
      <>
      <HelpWithThis compact area="item" itemId={obstacle.id} title={obstacle.title} />
      <RowActionsMenu
        onEdit={() => startEdit(obstacle)}
        // V17 BL-FR-05: opens the form at "Where is this blocker?".
        // V17 BL-FR-20: every open, non-exempt obstacle can become a "find help" step.
        extraActions={[
          ...(!obstacle.archived && (obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS')
            ? [{ label: tr('Get help'), onClick: () => setGetHelp({ obstacle }) }] : []),
          // V42 (D-42-5): a next action for the obstacle itself, one open at a time.
          ...(!obstacle.archived && (obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS') && !actionIsOpen(obstacle.action)
            ? [
                { label: tr('Add next action as a task'), onClick: () => setActingObstacle({ obstacle, kind: 'TASK' }) },
                { label: tr('Add next action as a step'), onClick: () => setActingObstacle({ obstacle, kind: 'STEP' }) },
              ] : []),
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
    if (filterObstacleType && obstacle.obstacleType !== filterObstacleType) {
      return false;
    }
    if (filterNextAction === 'none' && !hasNoNextAction(obstacle)) {
      return false;
    }
    if (filterSeverity && obstacle.severity !== filterSeverity) {
      return false;
    }
    if (filterLetterRank && obstacle.letterRank !== filterLetterRank) {
      return false;
    }
    if (filterStatus && obstacle.status !== filterStatus) {
      return false;
    }
    if (filterDreamId && String(obstacle.relatedDreamId ?? '') !== filterDreamId) {
      return false;
    }
    if (filterGoalId && String(obstacle.relatedGoalId ?? '') !== filterGoalId) {
      return false;
    }
    if (filterPlacement === 'unplaced' && !needsPlacing(obstacle)) {
      return false;
    }
    return matchesSearch(
      searchTerm,
      obstacle.title,
      obstacle.description,
      obstacle.solution,
      obstacleTypeLabels[obstacle.obstacleType],
    );
  });

  const hasFilters = Boolean(
    searchTerm || filterObstacleType || filterSeverity || filterLetterRank || filterStatus || filterDreamId || filterGoalId || filterPlacement,
  );
  const unplacedCount = crud.items.filter(needsPlacing).length;

  // FR-57.4-style: only letters actually in use are offered, so the dropdown
  // doesn't show 26 mostly-empty options.
  const letterRankOptions = letterRankFilterOptions(crud.items);

  const columns: DataTableColumn<Obstacle>[] = [
    { key: 'title', label: tr('Title'), sortValue: (obstacle) => obstacle.title, sx: { fontWeight: 500 }, render: (obstacle) => obstacle.title },
    {
      key: 'obstacleType',
      label: tr('Type'),
      sortValue: (obstacle) => obstacleTypeLabels[obstacle.obstacleType],
      render: (obstacle) => obstacleTypeLabels[obstacle.obstacleType],
    },
    {
      // V17 BL-FR-05: where the blocker sits; "Not on a step yet" stands out.
      key: 'placement',
      label: tr('Placed on'),
      sortValue: (obstacle) => placementText(obstacle, steps, tasks),
      render: (obstacle) => (needsPlacing(obstacle)
        ? <span className="placement-missing">{obstacle.anchorArchived ? tr('Its step was archived') : tr('Not on a step yet')}</span>
        : placementText(obstacle, steps, tasks)),
    },
    {
      key: 'suggestedPartner',
      label: tr('Who could help'),
      sortValue: (obstacle) => whoCouldHelp(obstacle.obstacleType),
      render: (obstacle) => whoCouldHelp(obstacle.obstacleType),
    },
    {
      // V38 (OH-FR-13): how many helpers, and how many are helping or done.
      // V38.3: the count opens the Helpers page with just this obstacle's helpers; 0 stays plain.
      key: 'helpers',
      label: tr('Helpers'),
      sortValue: (obstacle) => obstacle.helpers?.length ?? 0,
      render: (obstacle) => <HelperCountLink obstacle={obstacle} />,
    },
    {
      // V42 (D-42-5): the obstacle's own follow-up action.
      key: 'nextAction',
      label: tr('Next action'),
      sortValue: (obstacle) => obstacle.action?.title ?? '',
      // V44 (FR-33): an open obstacle nothing is acting on says so.
      render: (obstacle) => (
        <>
          {obstacle.action && actionIsOpen(obstacle.action) ? <HelperActionSummary action={obstacle.action} />
            : hasNoNextAction(obstacle) ? <span className="no-next-action">{tr('No next action')}</span>
            : obstacle.action ? <HelperActionSummary action={obstacle.action} /> : '—'}
          <FollowUpHistoryButton followUps={actionsBySource.get(`OBSTACLE:${obstacle.id}`) ?? []} sourceName={obstacle.title} />
        </>
      ),
    },
    {
      key: 'severity',
      label: tr('Severity'),
      sortValue: (obstacle) => severityRank(obstacle.severity),
      render: (obstacle) => <StatusBadge status={obstacle.severity} />,
    },
    {
      key: 'letterRank',
      label: tr('Rank'),
      sortValue: (obstacle) => obstacle.letterRank ?? '',
      render: (obstacle) => obstacle.letterRank ?? '—',
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (obstacle) => obstacle.status,
      render: (obstacle) => <StatusBadge status={obstacle.status} />,
    },
    {
      key: 'solution',
      label: tr('Solution'),
      sortValue: (obstacle) => obstacle.solution,
      render: (obstacle) => obstacle.solution || '-',
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (obstacle) => renderObstacleActions(obstacle),
    },
  ];

  // FR-32.4/BR-26: live count for the "at least three" hint, one per line.
  const alternativeCount = creativeAlternatives.split('\n').filter((line) => line.trim().length > 0).length;

  // V15 (AH-FR-05, AH-FR-06): while the form is open, the assistant reads it as typed and a card fills one field.
  // The private "your own reaction" note is never read here (section B, AH-FR-40).
  const formOpen = createOpen || crud.editingId !== null;
  const readForm = () => ({
    title, description, obstacleType, severity, status, solution, rootCause, creativeAlternatives,
    conflictIncident, conflictCost, conflictOtherPerspective, conflictLesson, conflictNextAction, conflictExpectation,
    criticismOverstated, criticismDelivery, criticismSubstance,
    relatedDreamId, relatedGoalId, relatedStepId, relatedTaskId, helperCount: String(helperLinks.length),
  });
  const applyField = (field: string, value: string) => {
    const setters: Record<string, (next: string) => void> = {
      title: setTitle, description: setDescription, solution: setSolution, rootCause: setRootCause,
      creativeAlternatives: setCreativeAlternatives, criticismSubstance: setCriticismSubstance,
      conflictOtherPerspective: setConflictOtherPerspective, conflictNextAction: setConflictNextAction,
    };
    if (field === 'obstacleType' && (obstacleTypes as string[]).includes(value)) {
      setObstacleType(value as ObstacleType);
    } else if (field === 'severity' && (severities as string[]).includes(value)) {
      setSeverity(value as Severity);
    } else {
      setters[field]?.(value);
    }
  };
  const formSource: PageFormSource | null = formOpen ? {
    itemId: crud.editingId,
    read: readForm,
    apply: applyField,
  } : null;
  // V15 (AH-FR-39): opens the normal create form filled from a Blocked task and its blocker reason.
  function makeObstacleFromTask(task: BlockedTask) {
    cancelEdit();
    setTitle(task.title);
    setDescription(task.blockerReason);
    setRelatedTaskId(String(task.id));
    setRelatedStepId(task.stepId ? String(task.stepId) : '');
    setRelatedGoalId(task.goalId ? String(task.goalId) : '');
    setRelatedDreamId(task.dreamId ? String(task.dreamId) : '');
    setStatus('OPEN');
    setCreateOpen(true);
  }

  const formTopic = formOpen ? { area: 'form', itemId: crud.editingId, title: title || tr('New obstacle') } : null;

  // V17 BL-FR-03: the step picker, its tasks, and what an unplaced obstacle sits on now.
  const stepGroups = groupStepsForPicker(steps, goals, dreams, optionalNumber(relatedDreamId));
  const stepTasks = tasks.filter((task) => !task.archived && String(task.stepId) === relatedStepId);
  function chooseStep(stepId: string) {
    setRelatedStepId(stepId);
    if (relatedTaskId && !tasks.some((task) => String(task.id) === relatedTaskId && String(task.stepId) === stepId)) {
      setRelatedTaskId('');
    }
  }
  const editingObstacle = crud.editingId === null ? undefined : crud.items.find((item) => item.id === crud.editingId);
  const editingUnplacedContext = editingObstacle && placementOf(editingObstacle) === 'NONE'
    ? [
      goals.find((goal) => goal.id === editingObstacle.relatedGoalId)?.title,
      dreams.find((dream) => dream.id === editingObstacle.relatedDreamId)?.title,
    ].filter(Boolean).join(' · ')
    : '';

  const formFields = (
    <>
      <div className="field-full">
        <HelpWithThis area="form" itemId={crud.editingId} title={title || tr('New obstacle')} />
      </div>
      {token && (
        // V15 Phase 2 (AH-FR-31 to AH-FR-37): helpers that fill this form or open another normal form.
        <ObstacleHelpers token={token} obstacleId={crud.editingId} obstacleType={obstacleType} read={readForm} apply={applyField}
          chosenHelperIds={helperLinks.map((link) => link.helperId)} helpersFull={helperLinks.length >= MAX_HELPERS}
          onAddHelper={(helper) => setHelperLinks((current) => (current.length >= MAX_HELPERS || current.some((link) => link.helperId === helper.id)
            ? current : [...current, linkFor({ ...helper, partnerId: 'partnerId' in helper ? helper.partnerId : null, archived: false })]))}
          onHelperCreated={(helper) => setHelpers((current) => [...current, helper])} />
      )}
      <label>
        {tr('Title')}
        <Input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus />
      </label>
      <label>
        {tr('Type')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Type" }} value={obstacleType} onChange={(event) => setObstacleType(event.target.value as ObstacleType)}>
            {obstacleTypes.map((value) => <MenuItem value={value} key={value}>{obstacleTypeLabels[value]}</MenuItem>)}
          </Select>
        </FormControl>
        {partnerSuggestion && <span className="field-hint">{tr('Suggested support: {partner}', { partner: partnerSuggestion.label })}</span>}
      </label>
      <label>
        {tr('Severity')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Severity" }} value={severity} onChange={(event) => setSeverity(event.target.value as Severity)}>
            {severities.map((value) => <MenuItem value={value} key={value}>{priorityLabels[value]}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Rank')}
        <Input
          value={letterRank}
          onChange={(event) => setLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
          placeholder={tr('e.g. A')}
          maxLength={1}
        />
        <span className="field-hint">
          Optional. A, B, C… — assigned after listing everything. Ties are fine; nothing enforces a unique order.
        </span>
      </label>
      <label>
        {tr('Status')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Status" }} value={status} onChange={(event) => setStatus(event.target.value as ObstacleStatus)}>
            {statuses.map((value) => <MenuItem value={value} key={value}>{obstacleStatusLabels[value]}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      {/* V17 BL-FR-03: one "Where is this blocker?" picker. The goal and dream follow from the step. */}
      <label>
        {tr('Where is this blocker?')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Where is this blocker?') }} displayEmpty value={relatedStepId}
            onChange={(event) => chooseStep(event.target.value)}>
            <MenuItem value="">{tr('Choose a step')}</MenuItem>
            {stepGroups.flatMap((group) => [
              <ListSubheader key={`group-${group.key}`}>{group.label}</ListSubheader>,
              ...group.steps.map((step) => <MenuItem value={String(step.id)} key={step.id}>{step.title}</MenuItem>),
            ])}
          </Select>
        </FormControl>
        <span className="field-hint">
          {relatedStepId
            ? stepContext(Number(relatedStepId), steps, goals, dreams)
            : tr('Put it on the step it holds up. Dreams and goals describe the outcome; blockers live in the steps.')}
        </span>
        {stepGroups.length === 0 && (
          // V17 BL-FR-16: with no steps yet, the first move is to add one.
          <Link component={RouterLink} to="/steps?create=step" className="field-hint">{tr('Add a step first')}</Link>
        )}
      </label>
      <label>
        {tr('Task (optional)')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Task (optional)') }} displayEmpty value={relatedTaskId}
            disabled={!relatedStepId} onChange={(event) => setRelatedTaskId(event.target.value)}>
            <MenuItem value="">{tr('The whole step')}</MenuItem>
            {stepTasks.map((task) => <MenuItem value={String(task.id)} key={task.id}>{task.title}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      {!relatedStepId && !relatedTaskId && editingUnplacedContext && (
        // BL-FR-06: an older obstacle keeps its dream or goal until it is moved.
        <p className="field-full field-hint placement-missing-hint">
          {tr('Now on: {where}. Choose a step above to move it.', { where: editingUnplacedContext })}
        </p>
      )}
      {!relatedStepId && obstacleType === 'PARTNER' && (
        // BL-FR-04: a partner conflict may stay off the steps, with a dream for context.
        <label>
          {tr('Dream (for a partner conflict)')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Dream (for a partner conflict)') }} displayEmpty value={relatedDreamId}
              onChange={(event) => { setRelatedDreamId(event.target.value); setRelatedGoalId(''); }}>
              <MenuItem value="">{tr('None')}</MenuItem>
              {dreams.map((dream) => <MenuItem value={String(dream.id)} key={dream.id}>{dream.title}</MenuItem>)}
            </Select>
          </FormControl>
          <span className="field-hint">{tr('A conflict with a person can stay off the steps once you fill in the conflict or criticism questions below.')}</span>
        </label>
      )}
      {token && (
        <ObstacleHelperPicker token={token} obstacleType={obstacleType} value={helperLinks} onChange={setHelperLinks} helpers={helpers}
          onHelperCreated={(helper) => setHelpers((current) => [...current, helper])}
          title={title} description={description} solution={solution}
          savedObstacle={crud.editingId === null ? null : crud.items.find((item) => item.id === crud.editingId) ?? null}
          defaultOwner={user?.fullName ?? ''} severity={severity}
          onActionCreated={() => void crud.reload()} partners={partners} />
      )}
      <label className="field-full">
        Description
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <label className="field-full">
        {tr('Solution')}
        <Textarea value={solution} onChange={(event) => setSolution(event.target.value)} />
      </label>
      {relatedObstacles.length > 0 && (
        <div className="field-full coaching-panel">
          <strong>
            You've resolved {relatedObstacles.length} {obstacleTypeLabels[obstacleType].toLowerCase()} obstacle
            {relatedObstacles.length === 1 ? '' : 's'} before
          </strong>
          <p>{tr('How you cracked it last time — reuse it instead of relearning it.')}</p>
          <ul>
            {relatedObstacles.slice(0, 3).map((item) => (
              <li key={item.id}>
                <span>{item.title}</span>{item.rootCause ?? ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      <label className="field-full">
        {tr('Root Cause')}
        <Textarea value={rootCause} onChange={(event) => setRootCause(event.target.value)} required={status === 'RESOLVED'} />
        <span className="field-hint">
          Why this happened, not just how you worked around it — required to mark Resolved (FR-32).
        </span>
      </label>
      <label className="field-full">
        {tr('Creative Alternatives')}
        <Textarea value={creativeAlternatives} onChange={(event) => setCreativeAlternatives(event.target.value)} required={status === 'ACCEPTED'} />
        <span className="field-hint">
          One alternative per line — at least three required to mark Accepted, so giving up isn't the first option.{' '}
          {alternativeCount} of 3 listed so far.
        </span>
      </label>
      {obstacleType === 'PARTNER' && (
        <div className="field-full diligence-checklist">
          <strong>{tr('Conflict worksheet')}</strong>
          <p>
            {tr('Optional, and never gates this obstacle\'s status — a way to work through what happened, not another required field.')}
          </p>
          <label className="field-full">
            {tr('What happened')}
            <Textarea value={conflictIncident} onChange={(event) => setConflictIncident(event.target.value)} />
          </label>
          <label className="field-full">
            {tr('What it cost')}
            <Textarea value={conflictCost} onChange={(event) => setConflictCost(event.target.value)} />
            <span className="field-hint">{tr('Time, trust, an opportunity — whatever this actually cost.')}</span>
          </label>
          <label className="field-full">
            {tr('Their likely perspective')}
            <Textarea value={conflictOtherPerspective} onChange={(event) => setConflictOtherPerspective(event.target.value)} />
          </label>
          <label className="field-full">
            {tr('What\'s worth keeping from this')}
            <Textarea value={conflictLesson} onChange={(event) => setConflictLesson(event.target.value)} />
          </label>
          <label className="field-full">
            Private note — <strong>{tr('never shared or exported')}</strong>
            <Textarea value={conflictPrivateNote} onChange={(event) => setConflictPrivateNote(event.target.value)} />
            <span className="field-hint">
              {tr('A space to work through your own reaction. This never appears in an Excel export, in any sheet (BR-43).')}
            </span>
          </label>
          <label className="field-full">
            {tr('One concrete next action')}
            <Textarea value={conflictNextAction} onChange={(event) => setConflictNextAction(event.target.value)} />
          </label>
          {token && (
            // V15 (AH-FR-40): help with the worksheet; the private reaction only when ticked.
            <ConflictHelp token={token} obstacleId={crud.editingId} read={readForm} privateNote={conflictPrivateNote} apply={applyField} />
          )}
          <label className="field-full">
            {tr('What did you expect to happen — spoken or not?')}
            <Textarea value={conflictExpectation} onChange={(event) => setConflictExpectation(event.target.value)} />
          </label>
          <label className="field-full">
            {tr('Did the other person actually agree to this expectation?')}
            <ToggleButtonGroup
              size="small"
              exclusive
              value={conflictExpectationAgreed || null}
              onChange={(_event, value: ExpectationAgreement | null) => setConflictExpectationAgreed(value ?? '')}
              aria-label={tr('Did the other person actually agree to this expectation?')}
            >
              <ToggleButton value="YES">{tr('Yes')}</ToggleButton>
              <ToggleButton value="NO">{tr('No')}</ToggleButton>
              <ToggleButton value="UNSURE">{tr('Unsure')}</ToggleButton>
            </ToggleButtonGroup>
          </label>
          <div className="field-full inline-meta">
            {editingExpectationReleasedAt ? (
              <span className="field-hint">
                {tr('Expectation released — a one-time marker, and it doesn\'t change anything else about this obstacle.')}
              </span>
            ) : (
              <Button
                type="button"
                variant="secondary"
                disabled={crud.editingId === null || releasingExpectation}
                onClick={() => void handleReleaseExpectation()}
              >
                {releasingExpectation ? tr('Releasing…') : tr('Release this expectation')}
              </Button>
            )}
          </div>
          <div className="field-full diligence-checklist">
            <strong>{tr('Before you mark this Resolved…')}</strong>
            <p>
              {tr('A "No" here never blocks anything — only leaving one unanswered does, and only for a Resolved transition.')}
            </p>
            {CONFLICT_CHECKLIST_QUESTIONS.map((question) => (
              <div className="diligence-row" key={question.key}>
                <span>{question.label}</span>
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={conflictChecklistAnswers[question.key] === null ? '' : conflictChecklistAnswers[question.key] ? 'yes' : 'no'}
                  onChange={(_event, value) => {
                    if (value === null) {
                      return;
                    }
                    setConflictChecklistAnswers((current) => ({ ...current, [question.key]: value === 'yes' }));
                  }}
                  aria-label={question.label}
                >
                  <ToggleButton value="no">{tr('No')}</ToggleButton>
                  <ToggleButton value="yes">{tr('Yes')}</ToggleButton>
                </ToggleButtonGroup>
              </div>
            ))}
            <span className="field-hint">
              {isConflictChecklistComplete(conflictChecklistAnswers)
                ? tr('All four answered — Resolved is unblocked.')
                : tr('{done} of {total} answered.', { done: CONFLICT_CHECKLIST_QUESTIONS.filter((question) => conflictChecklistAnswers[question.key] !== null).length, total: CONFLICT_CHECKLIST_QUESTIONS.length })}
            </span>
          </div>
          <strong className="field-full">{tr('Mining criticism you received')}</strong>
          <label className="field-full">
            {tr('Overstated — what was exaggerated or absolute, and can be set aside')}
            <Textarea value={criticismOverstated} onChange={(event) => setCriticismOverstated(event.target.value)} />
          </label>
          <label className="field-full">
            {tr('Delivery — what was about tone or timing, not substance')}
            <Textarea value={criticismDelivery} onChange={(event) => setCriticismDelivery(event.target.value)} />
          </label>
          <label className="field-full">
            {tr('Substance — the one actionable truth worth keeping, if any')}
            <Textarea value={criticismSubstance} onChange={(event) => setCriticismSubstance(event.target.value)} />
            <Button
              type="button"
              variant="secondary"
              disabled={!criticismSubstance.trim()}
              onClick={handleTurnCriticismIntoTask}
            >
              {tr('Turn this into a task')}
            </Button>
          </label>
          {token && (
            // V15 (AH-FR-40): help with the worksheet; the private reaction only when ticked.
            <ConflictHelp token={token} obstacleId={crud.editingId} read={readForm} privateNote={conflictPrivateNote} apply={applyField} />
          )}
        </div>
      )}
    </>
  );

  return (
    // V15 (AH-FR-01): the page assistant on the Obstacles page.
    <PageAssistantProvider page="OBSTACLES" form={formSource} current={formTopic}>
    <PageSection
      title={tr('Obstacles')}
      subtitle={tr('Track blockers and the support needed to resolve them.')}
      actions={(
        <>
          <PageHelpButton />
          <Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Create obstacle')}</Button>
          <Button type="button" onClick={() => setGetHelp({ obstacle: null })}>{tr('Get help')}</Button>
        </>
      )}
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Create obstacle')}
        editTitle="Edit Obstacle"
        saving={crud.saving}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </CrudModalForm>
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
      <FilterPanel activeCount={[searchTerm, filterObstacleType, filterSeverity, filterLetterRank, filterStatus, filterDreamId, filterGoalId, filterPlacement, filterNextAction].filter(Boolean).length}>
        <SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel="obstacles" />
        <FilterSelect
          label={tr('Type')}
          value={filterObstacleType}
          onChange={setFilterObstacleType}
          options={optionsFromLabels(obstacleTypeLabels)}
        />
        <FilterSelect
          label={tr('Severity')}
          value={filterSeverity}
          onChange={setFilterSeverity}
          options={optionsFromLabels(severityLabels)}
        />
        {letterRankOptions.length > 0 && (
          <FilterSelect
            label={tr('Rank')}
            value={filterLetterRank}
            onChange={setFilterLetterRank}
            options={letterRankOptions}
          />
        )}
        <FilterSelect
          label={tr('Status')}
          value={filterStatus}
          onChange={setFilterStatus}
          options={optionsFromLabels(obstacleStatusLabels)}
        />
        <FilterSelect
          label={tr('Dream')}
          value={filterDreamId}
          onChange={setFilterDreamId}
          options={optionsFromEntities(dreams, (dream) => dream.title)}
        />
        <FilterSelect
          label={tr('Goal')}
          value={filterGoalId}
          onChange={setFilterGoalId}
          options={optionsFromEntities(goals, (goal) => goal.title)}
        />
        <FilterSelect
          label={tr('Next action')}
          value={filterNextAction}
          onChange={setFilterNextAction}
          options={[{ value: 'none', label: tr('No next action') }]}
        />
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      {token && <BlockedTasksCard token={token} reloadKey={crud.items.length} onMakeObstacle={makeObstacleFromTask} />}
      {token && <ObstaclePriorityCard token={token} />}
      <div className="view-toggle-row">
        <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Obstacle view')} />
        <HelpWithThis area="list" label={tr('your obstacles')} />
      </div>
      {viewMode === 'board' && (
        <StatusBoard
          items={filteredObstacles}
          columns={statuses.map((value) => ({ value, label: obstacleStatusLabels[value] }))}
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
              <div className="inline-meta">
                <StatusBadge status={obstacle.severity} />
              </div>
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
          emptyMessage={hasFilters ? tr('No obstacles match these filters.') : tr('No obstacles yet.')}
          defaultSortKey="severity"
          defaultSortDirection="desc"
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
                onArchive={async (ids) => {
                  await crud.archiveMany(ids);
                  setSelectedIds(new Set());
                }}
                onRestore={async (ids) => {
                  await crud.restoreMany(ids);
                  setSelectedIds(new Set());
                }}
                onDeletePermanently={async (ids) => {
                  await crud.permanentlyDeleteMany(ids);
                  setSelectedIds(new Set());
                }}
              />
            ),
          }}
        />
        </CardContent>
      </Card>
      )}
      {convertObstacle && token && (
        <GapStepDialog
          token={token}
          source={{
            kind: 'obstacle',
            obstacle: convertObstacle,
            anchorStep: steps.find((step) => step.id === convertObstacle.relatedStepId && !step.archived),
          }}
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

/**
 * V44 (FR-33): an open obstacle that nothing is acting on: no open action of
 * its own and none on any of its helpers.
 */
export function hasNoNextAction(obstacle: Obstacle): boolean {
  if (obstacle.archived || (obstacle.status !== 'OPEN' && obstacle.status !== 'IN_PROGRESS')) {
    return false;
  }
  return !actionIsOpen(obstacle.action) && !(obstacle.helpers ?? []).some((link) => actionIsOpen(link.action));
}

function optionalNumber(value: string) {
  return value ? Number(value) : undefined;
}

/** V38 (OH-FR-13): "3 · 1 helping · 1 done", or empty when the obstacle has no helpers. */
/** V38.3: the helper count as a link to /helpers?obstacleId=, with the helping and done counts after it. */
export function HelperCountLink({ obstacle }: Readonly<{ obstacle: Obstacle }>) {
  const count = obstacle.helpers?.length ?? 0;
  if (count === 0) {
    return <>0</>;
  }
  const rest = helperSummary(obstacle).split(' · ').slice(1);
  return (
    <>
      <Link component={RouterLink} to={`/helpers?obstacleId=${obstacle.id}`} underline="always"
        aria-label={tr('Show the {count} helpers of {title}', { count, title: obstacle.title })}>
        {count}
      </Link>
      {rest.length > 0 && ` · ${rest.join(' · ')}`}
    </>
  );
}

export function helperSummary(obstacle: Obstacle): string {
  const links = obstacle.helpers ?? [];
  if (links.length === 0) {
    return '';
  }
  const helping = links.filter((link) => link.helpStatus === 'HELPING').length;
  const done = links.filter((link) => link.helpStatus === 'DONE').length;
  return [String(links.length), helping > 0 ? tr('{count} helping', { count: helping }) : '', done > 0 ? tr('{count} done', { count: done }) : '']
    .filter(Boolean).join(' · ');
}

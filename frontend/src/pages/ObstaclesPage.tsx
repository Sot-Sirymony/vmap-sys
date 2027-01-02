import { useRecordsChanged } from '../components/in-place/recordsChanged';
import { Modal } from '../components/common/Modal';
import { useFormLayer, usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { followUpsBySource } from '../components/follow-ups/FollowUpHistory';
import { useFollowUps } from '../hooks/useFollowUps';
import { HelpWithThis, PageAssistantProvider, type PageFormSource } from '../components/ai/page-assistant/PageAssistant';
import { ObstacleNotices, ObstaclePriorityCard } from '../components/obstacles/ObstacleListHelpers';
import { ObstacleFormFields } from '../components/obstacles/ObstacleFormFields';
import { ObstacleCard, OPTIONAL_OBSTACLE_COLUMNS, hasNoNextAction, helperSummary, obstacleColumns } from '../components/obstacles/obstacleTable';
import { useObstacleForm, OBSTACLE_STATUSES } from '../components/obstacles/useObstacleForm';
import { AskForHelpDialog, type AskMode } from '../components/obstacles/AskForHelpDialog';
import { CloseObstacleDialog } from '../components/obstacles/CloseObstacleDialog';
import { useAnswerDialog } from '../components/support/useAnswerDialog';
import { ObstacleNextStepAction } from '../components/obstacles/ObstacleNextStepAction';
import { ObstacleQuickAdd } from '../components/obstacles/ObstacleQuickAdd';
import { obstacleRequestFrom } from '../components/obstacles/obstacleRequest';
import { useToast } from '../context/ToastContext';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import {
  archiveObstacle, permanentlyDeleteObstacle, createObstacle, listObstacles, listRelatedObstacles, releaseExpectation,
  restoreObstacle, updateObstacle,
} from '../api/obstacleApi';
import { getHelperFitCounts, listHelpers } from '../api/helperApi';
import { listPartners } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTaskLinks } from '../api/planNamesApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { useBulkChange } from '../hooks/useBulkChange';
import { usePhoneSelect } from '../hooks/usePhoneSelect';
import { useRowChange, type RowChangeConfig } from '../hooks/useRowChange';
import { RowNoteLine, ValueCell } from '../components/common/RowValue';
import { Button } from '../components/common/Button';
import { ColumnsChooser } from '../components/common/ColumnsChooser';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable } from '../components/common/DataTable';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { StatusBadge } from '../components/common/StatusBadge';
import { ObstaclesIcon } from '../components/common/concept-icons';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { JourneyActions } from '../components/support/JourneyHeader';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { GetHelpDialog } from '../components/obstacles/GetHelpDialog';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { useConvertToNextAction } from '../hooks/useConvertToNextAction';
import { useStoredState } from '../hooks/useStoredState';
import { suggestForObstacle } from '../utils/nextActionSuggestion';
import { useKeptList } from '../hooks/useKeptList';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useListAddress } from '../hooks/useListAddress';
import { useNavigate, } from 'react-router';
import type { BlockedTask, Dream, Goal, Helper, Obstacle, ObstacleRequest, ObstacleStatus, Partner, TaskItem, VisionStep, TaskLink } from '../types/vision';
import { whoCouldHelp } from '../utils/helperCategories';
import { obstacleStatusLabels, obstacleTypeLabels, severityLabels } from '../utils/enumLabels';
import { idOf, isLetter, oneOf } from '../utils/listFilters';
import { matchesSearch } from '../utils/search';
import { canTurnIntoStep, needsPlacing, placementText } from '../utils/obstaclePlacement';
import { severityRank, letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';
import { GapStepDialog } from '../components/coaching/GapStepDialog';
import { tr } from '../i18n/translate';
import { failureText, toFailure } from '../utils/formErrors';
import { useFormDraft } from '../hooks/useFormDraft';

export { hasNoNextAction, helperSummary };

export function ObstaclesPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const lastCreated = useRef<Obstacle | null>(null);
  const [offerHelp, setOfferHelp] = useState<Obstacle | null>(null);
  // V80 (FR-80-06, FR-80-07): the obstacle just added in one line, with its guessed type in words.
  const [quickAdded, setQuickAdded] = useState<Obstacle | null>(null);
  const [quickSaving, setQuickSaving] = useState(false);
  // V80 (FR-80-15, FR-80-20): the Ask for help and Close dialogs.
  const [asking, setAsking] = useState<{ obstacle: Obstacle; mode: AskMode } | null>(null);
  const [closing, setClosing] = useState<Obstacle | null>(null);
  const { showToast } = useToast();
  const crud = useCrudEntity<Obstacle, ObstacleRequest>({
    token,
    entityLabel: 'obstacles',
    large: true,
    list: listObstacles,
    // FR-70-04: keep the new obstacle, so the page can offer help with it.
    create: async (token: string, request: ObstacleRequest, saveNumber?: string) => {
      const created = await createObstacle(token, request, saveNumber);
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
  const answering = useAnswerDialog(token, () => void crud.reload());
  const [dreams, setDreams] = useKeptList<Dream>(token, 'Obstacles:dreams');
  const [goals, setGoals] = useKeptList<Goal>(token, 'Obstacles:goals');
  const [steps, setSteps] = useKeptList<VisionStep>(token, 'Obstacles:steps');
  // V17 BL-FR-20: the obstacle being turned into a "find help" step.
  const [convertObstacle, setConvertObstacle] = useState<Obstacle | null>(null);
  const [tasks, setTasks] = useState<TaskLink[]>([]);
  // V38 (D-38-3): the user's active helpers. V38.12: a new person helper can stand for one of the partners.
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [helperFits, setHelperFits] = useState<ReadonlyMap<number, number>>(new Map());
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
  const [searchParams, setSearchParams] = usePageParams();
  const inWindow = useFormLayer() !== null;
  // V48 (FR-48-15): the extra columns, remembered in this browser.
  const [shownColumns, setShownColumns] = useStoredState<string[]>('vms.obstacles.columns', []);
  // V48 (FR-48-04): obstacles (and the story's other records) open in the record drawer.
  const drawer = useSupportDrawer({
    onChanged: () => void crud.reload(),
    extraActions: (kind, id) => {
      const target = kind === 'obstacle' ? crud.items.find((item) => item.id === id) : undefined;
      return target && isOpenObstacle(target)
        ? <Button variant="secondary" onClick={() => { drawer.close(); setGetHelp({ obstacle: target }); }}>{tr('Get help')}</Button>
        : null;
    },
  });

  // V110 (FR-110-05): a link from another page names an obstacle that was archived or deleted meanwhile: the list says so.
  const [askedFor] = useState(() => (searchParams.get('openKind') === 'obstacle' ? Number(searchParams.get('open')) : 0));
  const [gone, setGone] = useState(false);
  const checked = useRef(false);
  useEffect(() => {
    if (!askedFor || checked.current || crud.loading || crud.loadError) return;
    checked.current = true;
    if (!crud.items.some((item) => item.id === askedFor)) {
      setGone(true);
      stripParams(['open', 'openKind']);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askedFor, crud.loading, crud.loadError, crud.items]);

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
    } else if (searchParams.get('stepId')) {
      // V108 (FR-108-06): "Name the obstacle" on a blocked step.
      form.set('relatedStepId')(searchParams.get('stepId') ?? '');
      form.set('title')(searchParams.get('title') ?? '');
      // V134 (FR-134-30): "Make it an obstacle" for a money shortage.
      if (searchParams.get('type') === 'MONEY') form.apply('obstacleType', 'MONEY');
    }
    stripParams(['create', 'taskId', 'stepId', 'title', 'type']);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // V38 (D-38-8): ?edit={id} opens an obstacle (Helpers page, drawer); V44 (FR-30): ?act={id} adds its next action;
  // V48 (FR-48-01): ?getHelp=new or ={id} opens Get help from another page. Each param is stripped once used.
  const editParam = searchParams.get('edit');
  const actParam = searchParams.get('act');
  const getHelpParam = searchParams.get('getHelp');
  // V106 (FR-106-07): ?close={id} opens Close on that obstacle, from "They answered".
  const closeParam = searchParams.get('close');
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
    const toClose = find(closeParam);
    if (toClose) {
      setClosing(toClose);
      stripParams(['close']);
    }
    const helping = find(getHelpParam);
    if (helping) {
      setGetHelp({ obstacle: helping });
      stripParams(['getHelp']);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, actParam, getHelpParam, closeParam, crud.items]);

  function stripParams(keys: string[]) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      keys.forEach((key) => next.delete(key));
      return next;
    }, { replace: true });
  }

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  // In the address, so the dashboard links straight into a filtered view and a filtered list stays shareable.
  const list = useListAddress({
    type: oneOf(obstacleTypeLabels), severity: oneOf(severityLabels), letterRank: isLetter, status: oneOf(obstacleStatusLabels), dreamId: idOf(dreams),
    // V17 BL-FR-15: a goal's blocker count links here filtered to that goal.
    goalId: idOf(goals),
    // V17 BL-FR-05: "unplaced" shows the obstacles that still need a step (BL-FR-07 links straight to it).
    placement: oneOf(['unplaced']),
    // V44 (FR-33): only obstacles nothing is acting on yet (?nextAction=none).
    nextAction: oneOf(['none']),
  });
  const {
    type: filterObstacleType, severity: filterSeverity, letterRank: filterLetterRank, status: filterStatus, dreamId: filterDreamId,
    goalId: filterGoalId, placement: filterPlacement, nextAction: filterNextAction,
  } = list.filters;
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const phoneSelect = usePhoneSelect();

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void Promise.all([listDreams(token), listGoals(token), listSteps(token), listTaskLinks(token), listHelpers(token, { size: 500 })]).then(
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

  const draft = useFormDraft({
    name: 'obstacle', id: crud.editingId, open: createOpen || crud.editingId !== null, values: form.kept, onRestore: form.restoreKept,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const success = await crud.save(form.toRequest());
    if (success) {
      form.clearAfterSave();
    }
    return success;
  }

  function startEdit(obstacle: Obstacle) {
    crud.startEdit(obstacle.id);
    form.load(obstacle);
  }

  function cancelEdit() {
    crud.cancelEdit();
    form.reset();
  }

  /** V80 (FR-80-06): one line and a step; the server guesses the type and makes it Medium and Open. */
  async function quickAdd(title: string, stepId: number, saveNumber: string): Promise<boolean> {
    if (!token) {
      return false;
    }
    setQuickSaving(true);
    try {
      const created = await createObstacle(token, { title, relatedStepId: stepId }, saveNumber);
      setQuickAdded(created);
      setOfferHelp(null);
      await crud.reload();
      return true;
    } catch (addError) {
      crud.setError(failureText(addError, tr('Unable to add this obstacle.')));
      return false;
    } finally {
      setQuickSaving(false);
    }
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
      crud.form.setFailure(toFailure(releaseError, tr('Unable to release this expectation.')));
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
    await inRow.change(obstacle.id, 'STATUS', nextStatus);
  }

  // Shared by the table's action column, the board's cards and the phone cards.
  /** V106 (FR-106-01): "They answered" for one person asked on this obstacle. */
  function answerAbout(obstacle: Obstacle, helperId?: number | null) {
    const link = obstacle.helpers?.find((item) => item.helperId === helperId);
    if (link) {
      answering.answer({
        target: { obstacleId: obstacle.id, helperId: link.helperId }, who: link.name, about: obstacle.title,
        partnerId: link.partnerId, obstacleId: obstacle.id,
      });
    }
  }

  /** V80 (FR-80-03, BO-80-5): the one next step in words, replacing FR-70-11's Get help on every row. */
  function renderNextStep(obstacle: Obstacle) {
    if (obstacle.archived || !isOpenObstacle(obstacle)) {
      return null;
    }
    return (
      <ObstacleNextStepAction obstacle={obstacle} onFindHelp={() => setGetHelp({ obstacle })}
        onAsk={() => setAsking({ obstacle, mode: 'ASK' })} onFollowUp={() => setAsking({ obstacle, mode: 'FOLLOW_UP' })}
        onAnswer={() => answerAbout(obstacle, obstacle.nextStepHelperId)} onClose={() => setClosing(obstacle)} />
    );
  }

  function renderObstacleActions(obstacle: Obstacle) {
    return (
      <>
      {renderNextStep(obstacle)}
      {renderObstacleIcons(obstacle)}
      </>
    );
  }

  /** V97 (FR-97-08): in the table the two icons stay together, on the line below the next step. */
  function renderObstacleRowActions(obstacle: Obstacle) {
    return (
      <>
      {renderNextStep(obstacle)}
      <div className="row-action-icons">{renderObstacleIcons(obstacle)}</div>
      </>
    );
  }

  function renderObstacleIcons(obstacle: Obstacle) {
    return (
      <>
      <HelpWithThis compact area="item" itemId={obstacle.id} title={obstacle.title} />
      {renderObstacleMenu(obstacle)}
      </>
    );
  }

  /** V86 (FR-86-06): the record's actions, Get help among them; the phone card shows it as its ⋮. */
  function renderObstacleMenu(obstacle: Obstacle) {
    const open = !obstacle.archived && isOpenObstacle(obstacle);
    return (
      <RowActionsMenu
        onEdit={() => startEdit(obstacle)}
        extraActions={[
          // V106 (FR-106-01): an answer from anyone who is still Asked.
          ...(open ? (obstacle.helpers ?? []).filter((link) => link.helpStatus === 'ASKED' && !link.archived)
            .map((link) => ({ label: tr('{name} answered', { name: link.name }), onClick: () => answerAbout(obstacle, link.helperId) })) : []),
          // V80 (FR-80-15, FR-80-20): asking and closing are always one click away on an open obstacle.
          ...(open ? [
            { label: tr('Ask for help'), onClick: () => setAsking({ obstacle, mode: 'ASK' }) },
            { label: tr('Get help (all ways)'), onClick: () => setGetHelp({ obstacle }) },
            { label: tr('Close'), onClick: () => setClosing(obstacle) },
          ] : []),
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
        onArchive={() => crud.archive(obstacle.id)}
        onRestore={() => crud.restore(obstacle.id)}
        onDeletePermanently={() => crud.permanentlyDelete(obstacle.id)}
        archived={obstacle.archived}
        label={tr('Obstacle actions')}
      />
    );
  }

  const filteredObstacles = crud.items.filter((obstacle) => {
    const checks: [string, boolean][] = [
      [filterObstacleType, obstacle.obstacleType === filterObstacleType],
      [filterNextAction, hasNoNextAction(obstacle)],
      [filterSeverity, crud.asLoaded(obstacle).severity === filterSeverity],
      [filterLetterRank, obstacle.letterRank === filterLetterRank],
      [filterStatus, crud.asLoaded(obstacle).status === filterStatus],
      [filterDreamId, String(obstacle.relatedDreamId ?? '') === filterDreamId],
      [filterGoalId, String(obstacle.relatedGoalId ?? '') === filterGoalId],
      [filterPlacement, needsPlacing(obstacle)],
    ];
    return checks.every(([active, passes]) => !active || passes)
      && matchesSearch(list.search, obstacle.title, obstacle.description, obstacle.solution, obstacleTypeLabels[obstacle.obstacleType]);
  })
    // The most severe first, whether or not the Severity column is shown.
    .sort((left, right) => severityRank(crud.asLoaded(right).severity) - severityRank(crud.asLoaded(left).severity));

  // V103: the bar and the values in the row save through the same calls.
  const changes: RowChangeConfig = {
    token,
    kind: 'OBSTACLE',
    recordOf: (id) => {
      const obstacle = crud.items.find((item) => item.id === id);
      return obstacle && {
        title: obstacle.title, archived: obstacle.archived, completed: false,
        values: { STATUS: obstacle.status, SEVERITY: obstacle.severity }, rootCause: obstacle.rootCause,
      };
    },
    statuses: OBSTACLE_STATUSES.map((value) => ({ value, label: obstacleStatusLabels[value] })),
    level: { field: 'SEVERITY', options: optionsFromLabels(severityLabels) },
    onSaved: (result) => {
      if (result.record) crud.replace(result.record as Obstacle);
      for (const related of result.related ?? []) {
        if (related.kind === 'TASK') setTasks((current) => current.map((task) => (task.id === related.id ? related.record as TaskItem : task)));
      }
    },
    openRecord: (id) => drawer.open('obstacle', id),
  };
  const bulk = useBulkChange({
    ...changes,
    selectedIds,
    onSelectionChange: setSelectedIds,
    visibleIds: filteredObstacles.map((obstacle) => obstacle.id),
    ready: !crud.loading,
  });
  // V133 (FR-133-08): counted again when an obstacle or a helper changes. A failure only hides the numbers.
  useEffect(() => {
    if (!token) {
      return;
    }
    const load = async () => {
      const counts = await getHelperFitCounts(token);
      setHelperFits(new Map(counts.map((count) => [count.obstacleId, count.fits])));
    };
    load().catch(() => setHelperFits(new Map()));
  }, [token, crud.items, helpers]);
  const inRow = useRowChange(changes);
  const noteLine = (id: number) => inRow.note(id) && <RowNoteLine note={inRow.note(id)} onClose={() => inRow.dismiss(id)} />;

  const unplacedCount = crud.items.filter(needsPlacing).length;
  const openInDrawer = (obstacle: Obstacle) => drawer.open('obstacle', obstacle.id);
  // FR-70-10, V133: an open obstacle with no helpers points to the helpers that fit it, counted by the server.
  const fitsFor = (obstacle: Obstacle) => (isOpenObstacle(obstacle) && !obstacle.archived ? helperFits.get(obstacle.id) ?? 0 : 0);
  const columns = obstacleColumns({ steps, tasks, actionsBySource, shown: shownColumns, onOpen: openInDrawer, renderActions: renderObstacleRowActions,
    fitsFor, onFindHelp: (obstacle) => setGetHelp({ obstacle }), renderStatus: statusCell, renderSeverity: severityCell });
  function statusCell(obstacle: Obstacle) {
    return (
      <ValueCell row={inRow} id={obstacle.id} field="STATUS" label={tr('Status')} title={obstacle.title} value={obstacle.status}
        options={changes.statuses} locked={obstacle.archived} badge={(value) => <StatusBadge status={value} />} />
    );
  }
  function severityCell(obstacle: Obstacle) {
    return (
      <ValueCell row={inRow} id={obstacle.id} field="SEVERITY" label={tr('Severity')} title={obstacle.title} value={obstacle.severity}
        options={optionsFromLabels(severityLabels)} locked={obstacle.archived} badge={(value) => <StatusBadge status={value} />} />
    );
  }

  // V15 (AH-FR-05, AH-FR-06): while the form is open, the assistant reads it as typed and a card fills one field.
  const formOpen = createOpen || crud.editingId !== null;
  // V121 (FR-121-17): a step added from the open form, in a window over it, is chosen in the form.
  useRecordsChanged(() => {
    if (!token || !formOpen) return;
    void listSteps(token).then((all) => {
      const added = all.filter((step) => !steps.some((known) => known.id === step.id));
      setSteps(all);
      if (added.length === 1 && !form.text.relatedStepId) form.set('relatedStepId')(String(added[0].id));
    });
  });
  const formSource: PageFormSource | null = formOpen ? { itemId: crud.editingId, read: form.read, apply: form.apply } : null;
  const formTopic = formOpen ? { area: 'form', itemId: crud.editingId, title: form.text.title || tr('New obstacle') } : null;

  // V15 (AH-FR-39): opens the create form filled from a Blocked task and its blocker reason.
  function makeObstacleFromTask(task: BlockedTask) {
    crud.cancelEdit();
    form.fillFromTask(task);
    setCreateOpen(true);
  }

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    // V15 (AH-FR-01): the page assistant on the Obstacles page.
    <PageAssistantProvider page="OBSTACLES" form={formSource} current={formTopic}>
    <PageSection
      title={tr('Obstacles')}
      subtitle={tr('Track blockers and the support needed to resolve them.')}
      phoneCompact
      // V86 (FR-86-07): on a phone Add with details is the + beside the title; it stays secondary to the quick add's Add.
      createAction={{ label: tr('Add with details'), onClick: () => { setOfferHelp(null); setCreateOpen(true); }, secondary: true }}
      // V78 (FR-78-05): the counts, Get help and Follow-ups due sit in the heading, so the list starts high on the page.
      summary={(
        <SummaryStrip
          chips={[
            { key: 'total', icon: ObstaclesIcon, label: crud.items.length === 1 ? 'Obstacle' : 'Obstacles', count: crud.items.length },
            { key: 'open', icon: SUMMARY_ICONS.open, label: 'Open', count: crud.items.filter((obstacle) => obstacle.status === 'OPEN').length, tone: 'warning', active: filterStatus === 'OPEN', onClick: () => list.toggleFilter('status', 'OPEN') },
            { key: 'critical', icon: SUMMARY_ICONS.critical, label: 'Critical', count: crud.items.filter((obstacle) => obstacle.severity === 'CRITICAL').length, tone: 'critical', active: filterSeverity === 'CRITICAL', onClick: () => list.toggleFilter('severity', 'CRITICAL') },
            { key: 'unplaced', icon: SUMMARY_ICONS.unplaced, label: 'Not on a step yet', count: unplacedCount, tone: 'warning', active: filterPlacement === 'unplaced', onClick: () => list.toggleFilter('placement', 'unplaced') },
            { key: 'resolved', icon: SUMMARY_ICONS.completed, label: 'Resolved', count: crud.items.filter((obstacle) => obstacle.status === 'RESOLVED').length, tone: 'positive', active: filterStatus === 'RESOLVED', onClick: () => list.toggleFilter('status', 'RESOLVED') },
          ]}
        />
      )}
      // V80 (FR-80-06, NFR-80-01): the quick add's Add is the one solid button; the full form is secondary.
      actions={(
        <>
          <JourneyActions token={token} onGetHelp={() => setGetHelp({ obstacle: null })} reloadKey={crud.items} />
        </>
      )}
    >
      <ObstacleQuickAdd steps={steps} saving={quickSaving} onAdd={quickAdd} />
      {quickAdded && (
        // FR-80-07: the guess in words, with Change and the next step.
        <Alert severity="success" role="status" className="offer-help" onClose={() => setQuickAdded(null)}
          action={(
            <Stack direction="row" spacing={1}>
              <Button type="button" variant="text" onClick={() => { startEdit(quickAdded); setQuickAdded(null); }}>{tr('Change')}</Button>
              <Button type="button" variant="secondary" onClick={() => { setGetHelp({ obstacle: quickAdded }); setQuickAdded(null); }}>{tr('Find help')}</Button>
            </Stack>
          )}>
          {tr('Added. Looks like a {kind} blocker, {severity}.', {
            kind: obstacleTypeLabels[quickAdded.obstacleType].toLowerCase(), severity: severityLabels[quickAdded.severity].toLowerCase() })}
        </Alert>
      )}
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Add obstacle')}
        createTitle={tr('Add obstacle')}
        editTitle={tr('Edit obstacle')}
        form={crud.form}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCreated={(keptOpen) => setOfferHelp(keptOpen ? null : lastCreated.current)}
        onCancelEdit={cancelEdit}
        draft={draft}
      >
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
      {offerHelp && inWindow && (
        // V121 (FR-121-11): the form was a window, so the offer is one too.
        <Modal title={tr('Added "{title}". Who or what could help with it?', { title: offerHelp.title })} onClose={() => setOfferHelp(null)}>
          <div className="row-actions dialog-actions">
            <Button type="button" onClick={() => { setGetHelp({ obstacle: offerHelp }); setOfferHelp(null); }}>{tr('Find who can help')}</Button>
            <Button type="button" variant="secondary" onClick={() => setOfferHelp(null)}>{tr('Not now')}</Button>
          </div>
        </Modal>
      )}
      {offerHelp && !inWindow && (
        // FR-70-04 (D-70-1): after adding, offer the rest of Get help for this obstacle.
        <Alert severity="success" role="status" className="offer-help"
          action={(
            <Stack direction="row" spacing={1}>
              <Button type="button" variant="secondary" onClick={() => { setGetHelp({ obstacle: offerHelp }); setOfferHelp(null); }}>{tr('Find who can help')}</Button>
              <Button type="button" variant="secondary" onClick={() => setOfferHelp(null)}>{tr('Not now')}</Button>
            </Stack>
          )}>
          {tr('Added "{title}". Who or what could help with it?', { title: offerHelp.title })}
        </Alert>
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      {gone && <Alert severity="info" role="status" onClose={() => setGone(false)}>{tr('This obstacle is not there any more.')}</Alert>}
      {/* V78 (FR-78-05): one notice area: blockers not on a step, and blocked tasks with no obstacle. */}
      {token && (
        <ObstacleNotices token={token} reloadKey={crud.items.length} unplacedCount={unplacedCount}
          showUnplacedLine={filterPlacement !== 'unplaced'} onShowUnplaced={() => list.setFilters({ placement: 'unplaced' })}
          onMakeObstacle={makeObstacleFromTask} />
      )}
      {/* FR-70-06: search in view; the other filters behind "Filters". */}
      <ListToolbar list={list} select={viewMode === 'list' ? phoneSelect : undefined} entityLabel="obstacles" results={filteredObstacles.length} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        filters={[
          { key: 'dreamId', label: tr('Dream'), kind: 'choice', options: optionsFromEntities(dreams, (dream) => dream.title) },
          { key: 'goalId', label: tr('Goal'), kind: 'choice', options: optionsFromEntities(goals, (goal) => goal.title) },
          { key: 'type', label: tr('Kind'), kind: 'choice', options: optionsFromLabels(obstacleTypeLabels) },
          { key: 'status', label: tr('Status'), kind: 'choice', options: optionsFromLabels(obstacleStatusLabels) },
          { key: 'severity', label: tr('Severity'), kind: 'choice', options: optionsFromLabels(severityLabels) },
          { key: 'letterRank', label: tr('Rank'), kind: 'choice', options: letterRankFilterOptions(crud.items) },
          { key: 'nextAction', label: tr('Next action'), kind: 'choice', options: [{ value: 'none', label: tr('No next action') }] },
          { key: 'placement', label: tr('Place'), kind: 'choice', options: [{ value: 'unplaced', label: tr('not on a step yet') }] },
        ]}
        view={(
          <>
            <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Obstacle view')} />
            {viewMode === 'list' && <ColumnsChooser options={OPTIONAL_OBSTACLE_COLUMNS} shown={shownColumns} onChange={setShownColumns} />}
            <HelpWithThis area="list" label={tr('your obstacles')} />
          </>
        )}
      />
      {viewMode === 'board' && !nothingYet && (
        <StatusBoard
          movesHaveMessage
          boardKey="obstacles"
          items={filteredObstacles}
          columns={OBSTACLE_STATUSES.map((value) => ({ value, label: obstacleStatusLabels[value] }))}
          statusOf={(obstacle) => obstacle.status}
          entityLabel="obstacles"
          onMove={(obstacle, nextStatus) => handleMove(obstacle, nextStatus)}
          renderCard={(obstacle) => (
            <>
              <strong>{obstacle.title}</strong>
              <p>{obstacleTypeLabels[obstacle.obstacleType]} · {tr('Who could help: {partner}', { partner: whoCouldHelp(obstacle.obstacleType) })}</p>
              {helperSummary(obstacle) && <p>{tr('Helpers')}: {helperSummary(obstacle)}</p>}
              {obstacle.action && <p><HelperActionSummary action={obstacle.action} /></p>}
              {hasNoNextAction(obstacle) && <p><span className="no-next-action">{tr('No next action')}</span></p>}
              <div className="inline-meta">{severityCell(obstacle)}</div>
              {noteLine(obstacle.id)}
            </>
          )}
          cardActions={(obstacle) => renderObstacleActions(obstacle)}
        />
      )}
      {(viewMode === 'list' || nothingYet) && (
      <Card className="wide-title-table wide-title-table--shared">
        <CardContent sx={{ pt: 0 }}>
        <DataTable
          rows={filteredObstacles}
          columns={columns}
          // V48 (FR-48-17): an empty list says what to do next.
          emptyMessage={list.hasFilters ? tr('No obstacles match these filters.') : tr('Nothing in your way right now. When something blocks a step, use Get help.')}
          mobileCard={(obstacle) => (
            <ObstacleCard obstacle={obstacle} followUps={actionsBySource.get(`OBSTACLE:${obstacle.id}`) ?? []} onOpen={openInDrawer}
              menu={renderObstacleMenu(obstacle)} nextStep={renderNextStep(obstacle)} status={statusCell(obstacle)} severity={severityCell(obstacle)} place={needsPlacing(obstacle) ? undefined : placementText(obstacle, steps, tasks)} />
          )}
          address={list.table}
          rowNote={(obstacle) => noteLine(obstacle.id)}
          rowClassName={(obstacle) => (obstacle.archived ? 'row-archived' : '')}
          selection={{
            selectedIds,
            phone: phoneSelect.on,
            onChange: setSelectedIds,
            rowLabel: (obstacle) => obstacle.title,
            actions: (
              <>
                {bulk.menus}
                <BulkArchiveAction
                  selectedIds={selectedIds}
                  onSelectionChange={setSelectedIds}
                  items={crud.items}
                  entityLabel={tr('obstacles')} singularLabel={tr('obstacle')}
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
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {/* V78 (FR-78-05): the sort-order helper sits under the list, so the list starts higher. */}
      {token && <ObstaclePriorityCard token={token} />}
      {answering.dialog}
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
      {asking && token && (
        <AskForHelpDialog token={token} obstacle={asking.obstacle} mode={asking.mode} helperId={asking.obstacle.nextStepHelperId}
          stepTitle={steps.find((step) => step.id === asking.obstacle.relatedStepId)?.title}
          goalTitle={goals.find((goal) => goal.id === asking.obstacle.relatedGoalId)?.title}
          userName={user?.fullName ?? ''}
          onClose={() => setAsking(null)}
          onDone={() => {
            setAsking(null);
            showToast(tr('Saved as sent. You will be reminded to follow up.'));
            void crud.reload();
          }} />
      )}
      {closing && token && (
        <CloseObstacleDialog token={token} obstacle={closing} onClose={() => setClosing(null)}
          onClosed={(closed) => {
            setClosing(null);
            showToast(closed.status === 'RESOLVED' ? tr('Marked solved.') : tr('Accepted. Moving on.'));
            void crud.reload();
          }} />
      )}
      {getHelp && token && (
        <GetHelpDialog token={token} obstacle={getHelp.obstacle} defaultOwner={user?.fullName ?? ''}
          onClose={() => setGetHelp(null)}
          onChanged={() => {
            void crud.reload();
            void listHelpers(token, { size: 500 }).then((page) => setHelpers(page.content));
          }} />
      )}
      {bulk.dialogs}
      {inRow.dialogs}
    </PageSection>
    </PageAssistantProvider>
  );
}

function isOpenObstacle(obstacle: Obstacle): boolean {
  return obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS';
}

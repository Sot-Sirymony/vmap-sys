import { useListDensity, ViewButton } from '../components/planning/ListCells';
import { PlanCard } from '../components/planning/PlanCard';
import { PlanningLook } from '../components/planning/PlanningLook';
import { planColumnHead } from '../components/planning/columnHead';
import { useColumnCreate } from '../components/planning/useColumnCreate';
import { explainProgress } from '../components/progress/progressParts';
import { useThemeSettings } from '../context/ThemeModeContext';
import { announceResume } from '../components/move/resumeOffer';
import { useGo } from '../components/in-place/useGo';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useMemo, useState, useRef } from 'react';
import { isInView } from '../utils/visibility';
import { EditTitleLink } from '../components/common/EditTitleLink';
import { RecordCode } from '../components/common/RecordCode';
import { Link, useNavigate, } from 'react-router';
import { archiveDream, permanentlyDeleteDream, createDream, listDreams, reorderDreams, updateDream } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Tooltip from '@mui/material/Tooltip';
import { Rocket, TriangleAlert } from 'lucide-react';
import { DreamsIcon } from '../components/common/concept-icons';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { useHiddenColumns } from '../components/common/useHiddenColumns';
import { useBulkChange } from '../hooks/useBulkChange';
import { usePhoneSelect } from '../hooks/usePhoneSelect';
import { useRowChange, type RowChangeConfig } from '../hooks/useRowChange';
import { DateCell, RowNoteLine, ValueCell } from '../components/common/RowValue';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { EmptyState } from '../components/common/EmptyState';
import { RecordTheme, useRecordLook } from '../components/record-detail/RecordLook';
import { DreamComments } from '../components/vision-map/DreamComments';
import { dreamFrame } from '../components/vision-map/DreamWindow';
import { DreamFormFields, dreamFormValues, NEW_DREAM } from '../components/forms/DreamFormFields';
import { DataTable, type DataTableColumn, type RowTools } from '../components/common/DataTable';
import { bySortOrder, orderWithin, saveMove, type Reordered } from '../utils/reorder';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import Chip from '@mui/material/Chip';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { markCurrentDream } from '../api/growthApi';
import { RelativeDate } from '../components/common/RelativeDate';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { AiDreamAssistant } from '../components/ai/AiStartAssistant';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useParentFirst, type ParentsState } from '../hooks/useParentFirst';
import { ParentFirstDialog } from '../components/common/ParentFirstDialog';
import { guidePath, thenFrom } from '../utils/planChain';
import { useFormStore } from '../hooks/useFormValues';
import { useStoredState } from '../hooks/useStoredState';
import type { Dream, DreamRequest, DreamStatus, Goal, VisionArea } from '../types/vision';
import { useListAddress } from '../hooks/useListAddress';
import { moonshotViolet } from '../theme';
import { linksStopWords } from '../utils/sharedItems';
import { archiveQuestion, deleteManyDetail, deleteQuestion } from '../utils/archiveTexts';
import { nudgeContributionForDream } from '../utils/contributionNudge';
import { dreamRequest } from '../utils/entityRequests';
import { dreamStatusLabels, dreamTypeLabels, EMPTY_DECISION_ANSWERS, priorityLabels, type DecisionChecklistKey } from '../utils/enumLabels';
import { isOverdue } from '../utils/overdue';
import { idOf, isFlag, isLetter, oneOf } from '../utils/listFilters';
import { matchesSearch } from '../utils/search';
import { priorityRank, letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { fieldFailure } from '../utils/formErrors';
import { safeHttpUrl } from '../utils/safeUrl';
import { FormWithValues } from '../components/common/FormWithValues';
import { ICON_SIZE } from '../design/sizes';
import { countOf } from '../utils/plural';

/** The fields and the answers to the decision checklist, which are kept and offered together. */
type DreamPageForm = typeof NEW_DREAM & { decisionAnswers: Record<DecisionChecklistKey, boolean | null> };
const EMPTY_FORM: DreamPageForm = { ...NEW_DREAM, decisionAnswers: EMPTY_DECISION_ANSWERS };

export function DreamsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const go = useGo();
  const { showToast } = useToast();
  const known = useRef<Dream[]>([]);
  const look = useRecordLook();
  const crud = useCrudEntity<Dream, DreamRequest>({
    token,
    entityLabel: 'dreams',
    list: listDreams,
    create: createDream,
    update: async (authToken, id, request) => {
      const before = known.current.find((dream) => dream.id === id);
      const after = await updateDream(authToken, id, request);
      announceResume(before, after);
      return after;
    },
    archive: archiveDream,
    permanentlyDelete: permanentlyDeleteDream,
    planKind: 'DREAM',
  });
  known.current = crud.items;
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [parents, setParents] = useState<ParentsState>('loading');
  // The goals, for the Goals column and the progress of a card (V145).
  const [goals, setGoals] = useState<Goal[]>([]);
  const goalCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const goal of goals) counts.set(goal.dreamId, (counts.get(goal.dreamId) ?? 0) + 1);
    return counts;
  }, [goals]);
  // V99: the fields live in DreamFormFields; the values stay here, for saving and for the kept draft.
  // In a store: this page with its whole list is not drawn again for each letter.
  const formStore = useFormStore<DreamPageForm>(EMPTY_FORM);
  const { change: changeForm, replace: setForm } = formStore;
  // FR-55.4: null until the BR-44 gate has cleared for the dream being
  // edited (or when creating a new one) — that's when the checklist below
  // is shown; once cleared, it never re-fires.
  const [editingDecisionGateClearedAt, setEditingDecisionGateClearedAt] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  // In the URL, not component state: the dashboard links straight into a
  // filtered view, and a filtered list stays shareable and bookmarkable.
  const list = useListAddress({
    visionAreaId: idOf(visionAreas), type: oneOf(dreamTypeLabels), status: oneOf(dreamStatusLabels), priority: oneOf(priorityLabels),
    letterRank: isLetter, overdue: isFlag, moonshot: isFlag,
  });
  const {
    visionAreaId: filterVisionAreaId, type: filterDreamType, status: filterStatus, priority: filterPriority, letterRank: filterLetterRank,
    overdue: filterOverdueOnly, moonshot: filterMoonshotOnly,
  } = list.filters;
  const { hasFilters } = list;
  const [searchParams, setSearchParams] = usePageParams();
  // FR-21.3: creation goes through the coaching wizard for first-timers; once
  // someone already has a dream, they know the drill and the flat form —
  // reachable via the wizard's own "skip" too — is faster.
  const [flatCreateOpen, setFlatCreateOpen] = useState(false);
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-dreams', 'list');
  const phoneSelect = usePhoneSelect();
  const { className: densityClass, choice: densityChoice } = useListDensity('dreams', useThemeSettings().settings.density === 'compact');
  // V145 (FR-145-07): a column's + sets the first status of this one form.
  const columnCreate = useColumnCreate<typeof NEW_DREAM>(changeForm, NEW_DREAM.status);

  function changeCreateOpen(open: boolean) {
    setFlatCreateOpen(open);
    if (!open) columnCreate.takeBack();
  }

  /** V145: a column's + always opens the form, which keeps every check. */
  function openCreateInColumn(status: DreamStatus) {
    columnCreate.give(status);
    if (filterVisionAreaId) changeForm({ visionAreaId: filterVisionAreaId });
    setFlatCreateOpen(true);
  }

  function openCreateFlow() {
    // A vision area filter is a strong hint of which one the next dream
    // belongs under.
    if (filterVisionAreaId) {
      changeForm({ visionAreaId: filterVisionAreaId });
    }
    if (crud.items.length > 0) {
      setFlatCreateOpen(true);
    } else {
      // V99 (D-99-4, FR-99-16): the first dream starts in the guide.
      navigate(guidePath([], filterVisionAreaId));
    }
  }

  // V99 (FR-99-20): Create is never off; a missing vision area is made first, then the form opens.
  const parentFirst = useParentFirst('dream', parents === 'known' ? { area: visionAreas.length } : {});

  // Arrived from a vision area's "Add dream" shortcut or the dashboard's
  // getting-started checklist: pre-select the area and open the guide (new
  // users) or the flat form (returning users), then strip the params so a
  // refresh doesn't reopen it. Waits for the list to load first so an
  // existing user's dreams aren't still empty when the decision is made.
  useEffect(() => {
    if (searchParams.get('create') !== 'dream' || crud.loading) {
      return;
    }
    const parent = searchParams.get('parent');
    if (parent) {
      changeForm({ visionAreaId: parent });
    }
    if (crud.items.length === 0 && searchParams.get('form') !== '1') {
      navigate(guidePath(thenFrom(searchParams), parent ?? filterVisionAreaId), { replace: true });
      return;
    }
    setFlatCreateOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('create');
    next.delete('parent');
    next.delete('form');
    next.delete('then');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, crud.loading]);

  // V121: something was saved in a window over this page.
  // V142 (FR-142-01): a title opens the window of its dream, like that of a goal.
  const recordDrawer = useRecordDrawer('dream', () => {
    void crud.reload();
    if (token) void reloadGoalCounts(token);
  });

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void listVisionAreas(token).then((areaData) => {
      setVisionAreas(areaData.filter((area) => area.status !== 'ARCHIVED'));
      setForm((current) => ({ ...current, visionAreaId: current.visionAreaId || String(areaData.find(isInView)?.id ?? '') }));
    }).then(() => setParents('known'), () => setParents('failed'));
    void reloadGoalCounts(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function reloadGoalCounts(activeToken: string) {
    setGoals(await listGoals(activeToken));
  }

  // The same number as on the dream's map: the average of its goals, or the typed one.
  const progressOf = (dream: Dream) => Math.round(explainProgress('dream', dream, { goals, steps: [], tasks: [] })?.value
    ?? Number(dream.progressPercent ?? 0));

  // FR-55.1: the checklist only applies the first time a High/Critical
  // moonshot dream moves to Active — once cleared (editingDecisionGateClearedAt
  // set), it never re-fires, matching BR-44's "does not re-apply" behavior.
  // Gate B (two linked Advisor/Mentor partners) isn't checked here since the
  // frontend doesn't have that count cheaply on hand; the backend enforces
  // the real either/or rule and shows its message in the form on save.
  const showDecisionChecklist = (form: DreamPageForm) => !editingDecisionGateClearedAt
    && form.moonshot
    && (form.priority === 'HIGH' || form.priority === 'CRITICAL')
    && form.status === 'ACTIVE';

  const draft = {
    name: 'dream', id: crud.editingId, open: flatCreateOpen || crud.editingId !== null,
    counts: ({ visionAreaId: _filledIn, ...typed }: DreamPageForm) => typed,
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const { decisionAnswers, ...form } = formStore.get();
    if (!form.visionAreaId) {
      crud.form.setFailure(fieldFailure({ visionAreaId: tr('Choose one from the list.') }));
      return false;
    }
    // FR-59.4: captured before the save so we know whether this is actually
    // a transition INTO Completed, not just "is Completed."
    const editingId = crud.editingId;
    const previousStatus = editingId != null ? crud.items.find((item) => item.id === editingId)?.status : undefined;
    const success = await crud.save({
      ...form,
      visionAreaId: Number(form.visionAreaId),
      letterRank: form.letterRank || undefined,
      startDate: form.startDate || null,
      targetDate: form.targetDate || undefined,
      moonshotVision: form.moonshot ? form.moonshotVision : undefined,
      imageUrl: form.imageUrl.trim() || undefined,
      decisionSkippedResearch: decisionAnswers.decisionSkippedResearch ?? undefined,
      decisionAssumedNoChange: decisionAnswers.decisionAssumedNoChange ?? undefined,
      decisionTrustedUnverifiedClaim: decisionAnswers.decisionTrustedUnverifiedClaim ?? undefined,
      decisionJudgedByAppearance: decisionAnswers.decisionJudgedByAppearance ?? undefined,
      decisionUnderTimePressure: decisionAnswers.decisionUnderTimePressure ?? undefined,
      decisionNoOutsideInput: decisionAnswers.decisionNoOutsideInput ?? undefined,
      decisionChasedEasyReward: decisionAnswers.decisionChasedEasyReward ?? undefined,
      decisionDismissedDisagreeingAdvice: decisionAnswers.decisionDismissedDisagreeingAdvice ?? undefined,
    });
    if (success) {
      columnCreate.saved();
      // The next one starts with the same area, date and priority; the fields behind More details start again.
      setForm((current) => ({ ...EMPTY_FORM, visionAreaId: current.visionAreaId, ...(editingId == null && { targetDate: current.targetDate, priority: current.priority }) }));
      setEditingDecisionGateClearedAt(null);
      if (token && editingId != null && previousStatus !== 'COMPLETED' && form.status === 'COMPLETED') {
        void nudgeContributionForDream({ token, dreamId: editingId, showToast, navigate: go });
      }
    }
    return success;
  }

  function startEdit(dream: Dream) {
    crud.startEdit(dream.id);
    setForm({ ...dreamFormValues(dream), decisionAnswers: {
      decisionSkippedResearch: dream.decisionSkippedResearch ?? null,
      decisionAssumedNoChange: dream.decisionAssumedNoChange ?? null,
      decisionTrustedUnverifiedClaim: dream.decisionTrustedUnverifiedClaim ?? null,
      decisionJudgedByAppearance: dream.decisionJudgedByAppearance ?? null,
      decisionUnderTimePressure: dream.decisionUnderTimePressure ?? null,
      decisionNoOutsideInput: dream.decisionNoOutsideInput ?? null,
      decisionChasedEasyReward: dream.decisionChasedEasyReward ?? null,
      decisionDismissedDisagreeingAdvice: dream.decisionDismissedDisagreeingAdvice ?? null,
    } });
    setEditingDecisionGateClearedAt(dream.decisionGateClearedAt ?? null);
  }

  function cancelEdit() {
    crud.cancelEdit();
    setForm((current) => ({ ...EMPTY_FORM, visionAreaId: current.visionAreaId }));
    setEditingDecisionGateClearedAt(null);
  }

  // Board drag/dropdown move. There is no status PATCH endpoint for dreams, so
  // the move sends a full update built from the loaded entity.
  async function handleMove(dream: Dream, nextStatus: DreamStatus) {
    if (!token || dream.status === nextStatus) {
      return;
    }
    // FR-55.1: a High/Critical moonshot dream's first move to Active needs
    // either the checklist or two linked counselors, which a silent drag
    // can't collect — open the edit form (pre-set to Active) instead of
    // completing the move directly.
    const needsDecisionGate = nextStatus === 'ACTIVE' && !dream.decisionGateClearedAt
      && dream.moonshot && (dream.priority === 'HIGH' || dream.priority === 'CRITICAL');
    if (needsDecisionGate) {
      startEdit(dream);
      changeForm({ status: 'ACTIVE' });
      return;
    }
    const result = await inRow.change(dream.id, 'STATUS', nextStatus);
    if (result?.saved && nextStatus === 'COMPLETED') {
      void nudgeContributionForDream({ token, dreamId: dream.id, showToast, navigate: go });
    }
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are the dragged dream's own vision area's non-archived dreams, ordered
  // by current position. Dropping onto a dream from a different vision area
  // is a no-op — reordering only makes sense within the same parent.
  const order = orderWithin(crud.items, (dream) => dream.visionAreaId, bySortOrder);
  async function handleReorderDreams(draggedId: number, targetId: number): Promise<Reordered | false> {
    const parentId = crud.items.find((item) => item.id === draggedId)?.visionAreaId;
    if (!token || parentId === undefined) {
      return false;
    }
    return saveMove(order.siblings(draggedId), draggedId, targetId, async (ids) => {
      try {
        await reorderDreams(token, parentId, ids);
        await crud.reload();
        return true;
      } catch (reorderError) {
        crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder dreams.'));
        return false;
      }
    });
  }

  // Only the Archive action archives, so no card can be moved into "Archived". The column shows with
  // "Show archived", or while a dream has only the word (set on the board before) and can be moved out.
  const showsArchivedColumn = crud.showArchived || crud.items.some((dream) => dream.status === 'ARCHIVED');
  const boardColumns = Object.entries(dreamStatusLabels)
    .filter(([value]) => value !== 'ARCHIVED' || showsArchivedColumn)
    .map(([value, label]) => ({ value: value as DreamStatus, label }));

  const filteredDreams = crud.items.filter((dream) => {
    if (!crud.isShown(dream)) return false;
    if (filterVisionAreaId && String(dream.visionAreaId) !== filterVisionAreaId) {
      return false;
    }
    if (filterDreamType && dream.dreamType !== filterDreamType) {
      return false;
    }
    const loaded = crud.asLoaded(dream);
    if (filterPriority && loaded.priority !== filterPriority) {
      return false;
    }
    if (filterLetterRank && dream.letterRank !== filterLetterRank) {
      return false;
    }
    if (filterStatus && loaded.status !== filterStatus) {
      return false;
    }
    if (filterOverdueOnly && !isOverdue(loaded.targetDate, loaded.status)) {
      return false;
    }
    if (filterMoonshotOnly && !dream.moonshot) {
      return false;
    }
    return matchesSearch(list.search, dream.code, dream.title, dream.description, dream.whyImportant, dream.successDefinition);
  });

  // V103: the bar and the values in the row save through the same calls.
  const changes: RowChangeConfig = {
    token,
    kind: 'DREAM',
    recordOf: (id) => {
      const dream = crud.items.find((item) => item.id === id);
      return dream && {
        code: dream.code, title: dream.title, archived: dream.archived, completed: dream.status === 'COMPLETED',
        values: { STATUS: dream.status, PRIORITY: dream.priority, DATE: dream.targetDate ?? null },
      };
    },
    // Only the Archive action archives.
    statuses: optionsFromLabels(dreamStatusLabels).filter((option) => option.value !== 'ARCHIVED'),
    level: { field: 'PRIORITY', options: optionsFromLabels(priorityLabels) },
    onSaved: (result) => {
      if (result.record) crud.replace(result.record as Dream);
    },
    openRecord: (id) => {
      const dream = crud.items.find((item) => item.id === id);
      if (dream) startEdit(dream);
    },
  };
  const bulk = useBulkChange({
    ...changes,
    date: { optional: true },
    selectedIds,
    onSelectionChange: setSelectedIds,
    visibleIds: filteredDreams.map((dream) => dream.id),
    ready: !crud.loading,
  });
  const inRow = useRowChange(changes);
  const noteLine = (id: number) => inRow.note(id) && <RowNoteLine note={inRow.note(id)} onClose={() => inRow.dismiss(id)} />;

  // Declared with `function`, as the columns above use them.
  function priorityCell(dream: Dream) {
    return (
      <ValueCell row={inRow} id={dream.id} field="PRIORITY" label={tr('Priority')} title={dream.title} value={dream.priority}
        options={optionsFromLabels(priorityLabels)} locked={dream.archived || dream.status === 'COMPLETED'}
        badge={(value) => <PriorityBadge priority={value} />} />
    );
  }
  function statusCell(dream: Dream) {
    return (
      <ValueCell row={inRow} id={dream.id} field="STATUS" label={tr('Status')} title={dream.title} value={dream.status}
        options={changes.statuses} locked={dream.archived} badge={(value) => <StatusBadge status={value} />} />
    );
  }
  function targetCell(dream: Dream) {
    return (
      <DateCell row={inRow} id={dream.id} label={tr('Target date')} title={dream.title} date={dream.targetDate} optional
        completed={dream.status === 'COMPLETED'} archived={dream.archived}
        priority={{ value: dream.priority, options: optionsFromLabels(priorityLabels) }} />
    );
  }

  // FR-23.1-style ancestry: shows which vision area a dream belongs to,
  // navigable, the same pattern the Tasks board uses under each row's title.
  function dreamCrumbs(dream: Dream) {
    const area = visionAreas.find((item) => item.id === dream.visionAreaId);
    return [
      area && { label: area.name, to: `/dreams?visionAreaId=${area.id}` },
    ].filter(Boolean) as { label: string; to: string }[];
  }

  async function makeCurrent(dream: Dream) {
    if (!token) return;
    try {
      await markCurrentDream(token, dream.id);
      await crud.reload();
    } catch (markError) {
      crud.setError(markError instanceof Error ? markError.message : tr('Unable to update dream status.'));
    }
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderDreamActions(dream: Dream, more: RowTools['moveActions'] = []) {
    return (
      <RowActionsMenu
        visibility={{ kind: 'DREAM', record: dream, onChanged: () => crud.reload() }}
        onEdit={() => startEdit(dream)}
        onArchive={() => crud.archive(dream.id)}
        onRestore={() => crud.restore(dream.id)}
        onDeletePermanently={() => crud.permanentlyDelete(dream.id)}
        confirmDelete={() => deleteQuestion(token ?? '', 'DREAM', dream)}
        archived={dream.archived}
        confirmArchive={() => archiveQuestion(token ?? '', 'DREAM', dream)}
        extraActions={[
          { label: tr('View map'), onClick: () => navigate(`/dreams/${dream.id}`) },
          { label: tr('View goals'), onClick: () => navigate(`/goals?dreamId=${dream.id}`) },
          { label: tr('Add goal'), onClick: () => go(`/goals?create=goal&parent=${dream.id}`) },
          // V66 (GS-FR-04, D-66-3): one current dream; marking this one moves the mark.
          ...(!dream.current && !dream.archived ? [{ label: tr('Make this my current dream'), onClick: () => void makeCurrent(dream) }] : []),
          ...more,
        ]}
        label={tr('Dream actions')}
      />
    );
  }

  /** V142 (FR-142-01): the title opens the dream's window. */
  function dreamTitle(dream: Dream) {
    return <EditTitleLink to={`/dreams/${dream.id}`} onEdit={() => recordDrawer.open(dream.id)}>{dream.title}</EditTitleLink>;
  }

  const columns: DataTableColumn<Dream>[] = [
    {
      key: 'position',
      label: tr('Order'),
      sortValue: (dream) => dream.sortOrder ?? Number.MAX_SAFE_INTEGER,
      render: (dream) => (dream.sortOrder != null ? dream.sortOrder + 1 : '—'),
    },
    { key: 'code', label: tr('Code'), sortValue: (dream) => dream.code, sx: { fontSize: 'var(--font-caption)', color: 'var(--text-label)' }, render: (dream) => <RecordCode code={dream.code} /> },
    {
      key: 'title',
      label: tr('Dream'),
      sortValue: (dream) => dream.title,
      className: 'title-col',
      sx: { fontWeight: 500 },
      render: (dream, tools) => (
        <>
          <span className="title-line">
            {safeHttpUrl(dream.imageUrl) && (
              <Box
                component="img"
                src={safeHttpUrl(dream.imageUrl)}
                alt=""
                loading="lazy"
                sx={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                onError={(event) => { event.currentTarget.style.display = 'none'; }}
              />
            )}
            {dream.moonshot && (
              <Tooltip title={dream.moonshotVision || tr('Moonshot dream')} arrow>
                <Box component="span" sx={{ display: 'inline-flex', color: moonshotViolet }} role="img" aria-label={tr('Moonshot dream')}>
                  <Rocket size={ICON_SIZE.control} />
                </Box>
              </Tooltip>
            )}
            {dream.scheduleOverrun && (
              // FR-51.2: fixed top-down deadline, but a goal now runs past it — informational only.
              <Tooltip title={dream.scheduleOverrunDetail || tr('A goal runs past this dream\'s fixed target date.')} arrow>
                <Box component="span" sx={{ display: 'inline-flex', color: 'var(--palette-warning-dark)' }} role="img" aria-label={tr('Schedule overrun')}>
                  <TriangleAlert size={ICON_SIZE.control} />
                </Box>
              </Tooltip>
            )}
            {dreamTitle(dream)}
            {dream.current && <Chip size="small" color="primary" label={tr('Current dream')} />}
          </span>
          {!tools.shared && <Breadcrumbs crumbs={dreamCrumbs(dream)} />}
        </>
      ),
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (dream) => priorityRank(crud.asLoaded(dream).priority),
      render: priorityCell,
    },
    {
      key: 'letterRank',
      label: tr('Rank'),
      sortValue: (dream) => dream.letterRank ?? '',
      render: (dream) => dream.letterRank ?? '—',
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (dream) => crud.asLoaded(dream).status,
      render: statusCell,
    },
    {
      key: 'goals',
      label: tr('Goals'),
      sortValue: (dream) => goalCounts.get(dream.id) ?? 0,
      render: (dream) => goalCounts.get(dream.id) ?? 0,
    },
    {
      key: 'targetDate',
      label: tr('Target'),
      className: 'date-col',
      sortValue: (dream) => crud.asLoaded(dream).targetDate,
      render: targetCell,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (dream, tools) => (
        <span className="planning-row-tools">
          <ViewButton label={tr('View dream')} onClick={() => recordDrawer.open(dream.id)} />
          {renderDreamActions(dream, tools.moveActions)}
        </span>
      ),
    },
  ];
  const hiddenColumns = useHiddenColumns('dreams', columns, densityChoice);

  const editedDream = crud.items.find((dream) => dream.id === crud.editingId);
  const formFields = (form: DreamPageForm) => (
    <>
      <DreamFormFields values={form} change={changeForm} visionAreas={visionAreas} editingId={crud.editingId}
        code={editedDream?.code}
        asksDecision={showDecisionChecklist(form)} decisions={form.decisionAnswers} onDecisions={(decisionAnswers) => changeForm({ decisionAnswers })} />
    </>
  );

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    <PlanningLook>
    <PageSection
      title={tr('Dreams')}
      subtitle={tr('Capture meaningful outcomes and prepare them for goals.')}
      actions={
        <>
          {/* V31 v1 (DC-FR-02): the guided path from a dream in your own words to a plan. */}
          {!nothingYet && <Button type="button" variant="secondary" onClick={() => navigate('/plan/new')}>{tr('Start a dream')}</Button>}
          <Button type="button" onClick={openCreateFlow}>
            {tr('Create dream')}
          </Button>
        </>
      }
      phoneCompact
      summary={(
        <SummaryStrip
          chips={[
            { key: 'total', icon: DreamsIcon, label: crud.items.length === 1 ? 'Dream' : 'Dreams', count: crud.items.length },
            { key: 'overdue', icon: SUMMARY_ICONS.overdue, label: 'Overdue', count: crud.items.filter((dream) => isOverdue(dream.targetDate, dream.status)).length, tone: 'critical', active: Boolean(filterOverdueOnly), onClick: () => list.toggleFilter('overdue') },
            { key: 'active', icon: SUMMARY_ICONS.active, label: 'Active', count: crud.items.filter((dream) => dream.status === 'ACTIVE').length, tone: 'positive', active: filterStatus === 'ACTIVE', onClick: () => list.toggleFilter('status', 'ACTIVE') },
            { key: 'completed', icon: SUMMARY_ICONS.completed, label: 'Completed', count: crud.items.filter((dream) => dream.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => list.toggleFilter('status', 'COMPLETED') },
          ]}
        />
      )}
    >
      <RecordTheme look={crud.editingId === null ? { ...look, theme: null } : look}>
      <FormWithValues store={formStore} draft={draft}>
        {(form, unsaved) => (
          <CrudModalForm
            editing={crud.editingId !== null}
            createLabel={tr('Create dream')}
            editTitle={tr('Edit Dream')}
            form={crud.form}
            creating={flatCreateOpen && parents !== 'loading' && !parentFirst.missing}
            onCreatingChange={changeCreateOpen}
            onCreated={parentFirst.comeBack}
            onCancelCreate={parentFirst.forget}
            hideTrigger
            onSubmit={handleSubmit}
            onCancelEdit={cancelEdit}
            editLink={editedDream && <Link to={`/dreams/${editedDream.id}`}>{tr('Open the map')}</Link>}
            draft={unsaved}
            record={dreamFrame(look)}
            below={token && editedDream && <DreamComments key={editedDream.id} token={token} dream={editedDream} />}
          >
            {formFields(form)}
          </CrudModalForm>
        )}
      </FormWithValues>
      </RecordTheme>
      {flatCreateOpen && parentFirst.missing && (
        <ParentFirstDialog wanted="dream" missing={parentFirst.missing} onGo={parentFirst.goToMissing} onClose={() => {
          changeCreateOpen(false);
          parentFirst.forget();
        }} />
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <ListToolbar list={list} select={viewMode === 'list' ? phoneSelect : undefined} entityLabel="dreams" results={filteredDreams.length} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        hidden={crud.hiddenFilter}
        filters={[
          { key: 'visionAreaId', label: tr('Vision Area'), kind: 'choice', options: optionsFromEntities(visionAreas, (area) => area.name) },
          { key: 'type', label: tr('Type'), kind: 'choice', options: optionsFromLabels(dreamTypeLabels) },
          // "Archived" can only ever match hidden rows, so the option appears
          // only while "Show archived" is on — otherwise it filters to nothing.
          { key: 'status', label: tr('Status'), kind: 'choice',
            options: optionsFromLabels(dreamStatusLabels).filter((option) => crud.showArchived || option.value !== 'ARCHIVED') },
          { key: 'priority', label: tr('Priority'), kind: 'choice', options: optionsFromLabels(priorityLabels) },
          { key: 'letterRank', label: tr('Rank'), kind: 'choice', options: letterRankFilterOptions(crud.items) },
          { key: 'overdue', label: tr('Overdue only'), kind: 'flag' },
          { key: 'moonshot', label: tr('Moonshots only'), kind: 'flag' },
        ]}
        view={(
          <>
            <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Dream view')} icons />
            {viewMode === 'list' && hiddenColumns.chooser}
          </>
        )}
      />
      {nothingYet ? (
        <EmptyState
          headline={tr('No dreams yet')}
          icon={DreamsIcon}
          action={
            <div className="row-actions">
              <Button type="button" variant="secondary" onClick={openCreateFlow}>{tr('Start my first dream')}</Button>
              {/* FR-99-16: the plain form stays. */}
              <Button type="button" variant="text" onClick={() => setFlatCreateOpen(true)}>{tr('Use the form instead')}</Button>
            </div>
          }
        >
          {tr('A dream is a meaningful outcome you want to reach — the guide asks a few questions to make it clear enough to plan.')}
        </EmptyState>
      ) : viewMode === 'list' ? (
        <Card className={`wide-title-table ${densityClass}`}>
          <CardContent>
          <DataTable
            storageKey="dreams"
              hiddenColumns={hiddenColumns.hidden}
            rows={filteredDreams}
            columns={columns}
            emptyMessage={!crud.hiddenFilter.shown && crud.hiddenFilter.count > 0 ? tr('Everything here is hidden. Turn on Show hidden to see it.') : hasFilters ? tr('No dreams match these filters.') : tr('No dreams yet.')}
            defaultSortKey="position"
            defaultSortDirection="asc"
            shared={{
              keyOf: (dream) => (dreamCrumbs(dream).length === 1 ? String(dream.visionAreaId) : ''),
              render: (dream) => <Breadcrumbs crumbs={dreamCrumbs(dream)} />,
            }}
            reorder={{ columnKey: 'position', onReorder: handleReorderDreams, canDrag: order.canDrag, canDrop: order.canDrop }}
            address={list.table}
            rowNote={(dream) => noteLine(dream.id)}
            rowClassName={(dream) => (dream.archived ? 'row-archived' : '')}
            selection={{
              selectedIds,
              phone: phoneSelect.on,
              onChange: setSelectedIds,
              rowLabel: (dream) => dream.title,
              actions: (
                <>
                  {bulk.menus}
                  <BulkArchiveAction
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    items={crud.items}
                    entityLabel={tr('dreams')} singularLabel={tr('dream')}
                    onArchive={crud.archiveMany}
                    onRestore={crud.restoreMany}
                    restoreDirectly
                    deleteDetail={(ids) => deleteManyDetail(token ?? '', ids.map((id) => ({ kind: 'DREAM', id })))}
                    archiveDetail={(ids) => linksStopWords(token ?? '', ids)}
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
          boardKey="dreams"
          items={filteredDreams}
          columns={boardColumns}
          canMove={(_dream, nextStatus) => nextStatus !== 'ARCHIVED'}
          statusOf={(dream) => dream.status}
          entityLabel="dreams"
          onMove={(dream, nextStatus) => handleMove(dream, nextStatus)}
          cardClassName={(dream) => (isOverdue(dream.targetDate, dream.status) ? 'list-card--overdue' : '')}
          className="task-board"
          cardPlacesActions
          columnHead={(status) => planColumnHead(status, {
            label: tr('Create dream in {status}', { status: tr(dreamStatusLabels[status]) }),
            open: () => openCreateInColumn(status),
          })}
          renderCard={(dream, parts) => (
            <PlanCard
              code={dream.code}
              priority={priorityCell(dream)}
              menu={parts.menu}
              title={(
                <>
                  {dream.moonshot && (
                    <Tooltip title={dream.moonshotVision || tr('Moonshot dream')} arrow>
                      <Box component="span" sx={{ display: 'inline-flex', color: moonshotViolet, mr: 0.75, verticalAlign: 'middle' }} role="img" aria-label={tr('Moonshot dream')}>
                        <Rocket size={ICON_SIZE.control} />
                      </Box>
                    </Tooltip>
                  )}
                  {dream.scheduleOverrun && (
                    <Tooltip title={dream.scheduleOverrunDetail || tr('A goal runs past this dream\'s fixed target date.')} arrow>
                      <Box component="span" sx={{ display: 'inline-flex', color: 'var(--palette-warning-dark)', mr: 0.75, verticalAlign: 'middle' }} role="img" aria-label={tr('Schedule overrun')}>
                        <TriangleAlert size={ICON_SIZE.control} />
                      </Box>
                    </Tooltip>
                  )}
                  {dreamTitle(dream)}
                </>
              )}
              context={[
                visionAreas.find((area) => area.id === dream.visionAreaId)?.name,
                dreamTypeLabels[dream.dreamType] && tr(dreamTypeLabels[dream.dreamType]),
                dream.letterRank && tr('Rank {rank}', { rank: dream.letterRank }),
                countOf('goals', goalCounts.get(dream.id) ?? 0),
              ].filter(Boolean).join(' · ')}
              date={targetCell(dream)}
              progress={progressOf(dream)}
              status={parts.status}
              view={{ label: tr('View dream'), onClick: () => recordDrawer.open(dream.id) }}
            >
              {dream.current && <p className="board-card-marks"><Chip size="small" color="primary" label={tr('Current dream')} /></p>}
              {noteLine(dream.id)}
            </PlanCard>
          )}
          cardActions={(dream) => renderDreamActions(dream)}
        />
      )}
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {/* V98 (FR-98-01): under the list, so that the list starts high on the page. */}
      {token && !nothingYet && (
        <AiDreamAssistant
          key={filterVisionAreaId}
          token={token}
          visionAreas={visionAreas}
          initialVisionAreaId={filterVisionAreaId}
          onDataChange={() => crud.reload()}
        />
      )}
      {bulk.dialogs}
      {inRow.dialogs}
      {recordDrawer.drawer}
    </PageSection>
    </PlanningLook>
  );
}

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { archiveDream, permanentlyDeleteDream, createDream, getDreamArchiveImpact, listDreams, reorderDreams, restoreDream, updateDream } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Tooltip from '@mui/material/Tooltip';
import { Rocket, TriangleAlert } from 'lucide-react';
import { DreamsIcon } from '../components/common/concept-icons';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { EmptyState } from '../components/common/EmptyState';
import { DreamFormFields, dreamFormValues, NEW_DREAM } from '../components/forms/DreamFormFields';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Loading } from '../components/common/Loading';
import { PriorityBadge } from '../components/common/PriorityBadge';
import Chip from '@mui/material/Chip';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { markCurrentDream } from '../api/growthApi';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { RelativeDate } from '../components/common/RelativeDate';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { AiDreamAssistant } from '../components/ai/AiStartAssistant';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useParentFirst, type ParentsState } from '../hooks/useParentFirst';
import { ParentFirstDialog } from '../components/common/ParentFirstDialog';
import { guidePath, thenFrom } from '../utils/planChain';
import { useFormValues } from '../hooks/useFormValues';
import { useStoredState } from '../hooks/useStoredState';
import { useUrlFilter, useUrlFlag } from '../hooks/useUrlFilter';
import type { Dream, DreamRequest, DreamStatus, VisionArea } from '../types/vision';
import { moonshotViolet } from '../theme';
import { nudgeContributionForDream } from '../utils/contributionNudge';
import { dreamRequest } from '../utils/entityRequests';
import { dreamStatusLabels, dreamTypeLabels, EMPTY_DECISION_ANSWERS, priorityLabels, type DecisionChecklistKey } from '../utils/enumLabels';
import { isOverdue } from '../utils/overdue';
import { matchesSearch } from '../utils/search';
import { priorityRank, letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { fieldFailure } from '../utils/formErrors';
import { safeHttpUrl } from '../utils/safeUrl';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { useSessionDraft } from '../hooks/useSessionDraft';
import { ICON_SIZE } from '../design/sizes';

export function DreamsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const crud = useCrudEntity<Dream, DreamRequest>({
    token,
    entityLabel: 'dreams',
    list: listDreams,
    create: createDream,
    update: updateDream,
    archive: archiveDream,
    permanentlyDelete: permanentlyDeleteDream,
    restore: restoreDream,
  });
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [parents, setParents] = useState<ParentsState>('loading');
  // Count of live goals per dream, for the Goals column.
  const [goalCounts, setGoalCounts] = useState<Map<number, number>>(new Map());
  // V99: the fields live in DreamFormFields; the values stay here, for saving and for the kept draft.
  const { values: form, change: changeForm, replace: setForm } = useFormValues(NEW_DREAM);
  const [decisionAnswers, setDecisionAnswers] = useState<Record<DecisionChecklistKey, boolean | null>>(EMPTY_DECISION_ANSWERS);
  // FR-55.4: null until the BR-44 gate has cleared for the dream being
  // edited (or when creating a new one) — that's when the checklist below
  // is shown; once cleared, it never re-fires.
  const [editingDecisionGateClearedAt, setEditingDecisionGateClearedAt] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  // In the URL, not component state: the dashboard links straight into a
  // filtered view, and a filtered list stays shareable and bookmarkable.
  const [filterVisionAreaId, setFilterVisionAreaId] = useUrlFilter('visionAreaId');
  const [filterDreamType, setFilterDreamType] = useUrlFilter('type');
  const [filterPriority, setFilterPriority] = useUrlFilter('priority');
  const [filterLetterRank, setFilterLetterRank] = useUrlFilter('letterRank');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterOverdueOnly, setFilterOverdueOnly] = useUrlFlag('overdue');
  const [filterMoonshotOnly, setFilterMoonshotOnly] = useUrlFlag('moonshot');
  const [searchParams, setSearchParams] = useSearchParams();
  // FR-21.3: creation goes through the coaching wizard for first-timers; once
  // someone already has a dream, they know the drill and the flat form —
  // reachable via the wizard's own "skip" too — is faster.
  const [flatCreateOpen, setFlatCreateOpen] = useState(false);
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-dreams', 'list');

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

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void listVisionAreas(token).then((areaData) => {
      setVisionAreas(areaData.filter((area) => area.status !== 'ARCHIVED'));
      setForm((current) => ({ ...current, visionAreaId: current.visionAreaId || String(areaData[0]?.id ?? '') }));
    }).then(() => setParents('known'), () => setParents('failed'));
    void reloadGoalCounts(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function reloadGoalCounts(activeToken: string) {
    const goals = await listGoals(activeToken);
    const counts = new Map<number, number>();
    for (const goal of goals) {
      counts.set(goal.dreamId, (counts.get(goal.dreamId) ?? 0) + 1);
    }
    setGoalCounts(counts);
  }

  // FR-55.1: the checklist only applies the first time a High/Critical
  // moonshot dream moves to Active — once cleared (editingDecisionGateClearedAt
  // set), it never re-fires, matching BR-44's "does not re-apply" behavior.
  // Gate B (two linked Advisor/Mentor partners) isn't checked here since the
  // frontend doesn't have that count cheaply on hand; the backend enforces
  // the real either/or rule and shows its message in the form on save.
  const showDecisionChecklist = !editingDecisionGateClearedAt
    && form.moonshot
    && (form.priority === 'HIGH' || form.priority === 'CRITICAL')
    && form.status === 'ACTIVE';

  // V71 (FR-71-18): the dream's text survives a reload in this tab, until saved or cancelled.
  const dreamFormOpen = flatCreateOpen || crud.editingId != null;
  const { title, description, whyImportant, successDefinition } = form;
  const dreamDraft = useSessionDraft(dreamFormOpen ? `dream:${crud.editingId ?? 'new'}` : null,
    useMemo(() => ({ title, description, whyImportant, successDefinition }), [title, description, whyImportant, successDefinition]),
    (draft) => !draft.title.trim() && !draft.description.trim() && !draft.whyImportant.trim() && !draft.successDefinition.trim());

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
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
      dreamDraft.clear();
      // The next one starts with the same area, date and priority; the fields behind More details start again.
      setForm((current) => ({ ...NEW_DREAM, visionAreaId: current.visionAreaId, ...(editingId == null && { targetDate: current.targetDate, priority: current.priority }) }));
      setDecisionAnswers(EMPTY_DECISION_ANSWERS);
      setEditingDecisionGateClearedAt(null);
      if (token && editingId != null && previousStatus !== 'COMPLETED' && form.status === 'COMPLETED') {
        void nudgeContributionForDream({ token, dreamId: editingId, showToast, navigate });
      }
    }
    return success;
  }

  function startEdit(dream: Dream) {
    crud.startEdit(dream.id);
    setForm(dreamFormValues(dream));
    setDecisionAnswers({
      decisionSkippedResearch: dream.decisionSkippedResearch ?? null,
      decisionAssumedNoChange: dream.decisionAssumedNoChange ?? null,
      decisionTrustedUnverifiedClaim: dream.decisionTrustedUnverifiedClaim ?? null,
      decisionJudgedByAppearance: dream.decisionJudgedByAppearance ?? null,
      decisionUnderTimePressure: dream.decisionUnderTimePressure ?? null,
      decisionNoOutsideInput: dream.decisionNoOutsideInput ?? null,
      decisionChasedEasyReward: dream.decisionChasedEasyReward ?? null,
      decisionDismissedDisagreeingAdvice: dream.decisionDismissedDisagreeingAdvice ?? null,
    });
    setEditingDecisionGateClearedAt(dream.decisionGateClearedAt ?? null);
  }

  function cancelEdit() {
    dreamDraft.clear();
    crud.cancelEdit();
    setForm((current) => ({ ...NEW_DREAM, visionAreaId: current.visionAreaId }));
    setDecisionAnswers(EMPTY_DECISION_ANSWERS);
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
    try {
      await updateDream(token, dream.id, { ...dreamRequest(dream), status: nextStatus });
      await crud.reload();
      if (nextStatus === 'COMPLETED') {
        void nudgeContributionForDream({ token, dreamId: dream.id, showToast, navigate });
      }
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update dream status.'));
    }
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are the dragged dream's own vision area's non-archived dreams, ordered
  // by current position. Dropping onto a dream from a different vision area
  // is a no-op — reordering only makes sense within the same parent.
  async function handleReorderDreams(draggedId: number, targetId: number) {
    const dragged = crud.items.find((item) => item.id === draggedId);
    const target = crud.items.find((item) => item.id === targetId);
    if (!token || !dragged || !target || dragged.visionAreaId !== target.visionAreaId) {
      return;
    }
    const orderedIds = crud.items
      .filter((item) => item.visionAreaId === dragged.visionAreaId && !item.archived)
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
      await reorderDreams(token, dragged.visionAreaId, nextOrder);
      await crud.reload();
    } catch (reorderError) {
      crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder dreams.'));
    }
  }

  async function archiveImpactMessage(dream: Dream) {
    if (!token) {
      return 'Archive this dream?';
    }
    const impact = await getDreamArchiveImpact(token, dream.id);
    return tr('Archiving "{title}" also archives {goals} goal(s), {steps} step(s), and {tasks} task(s). Everything can be restored later with "Show archived".', { title: dream.title, goals: impact.goals, steps: impact.steps, tasks: impact.tasks });
  }

  // Only the Archive action archives, so no card can be moved into "Archived". The column shows with
  // "Show archived", or while a dream has only the word (set on the board before) and can be moved out.
  const showsArchivedColumn = crud.showArchived || crud.items.some((dream) => dream.status === 'ARCHIVED');
  const boardColumns = Object.entries(dreamStatusLabels)
    .filter(([value]) => value !== 'ARCHIVED' || showsArchivedColumn)
    .map(([value, label]) => ({ value: value as DreamStatus, label }));

  const filteredDreams = crud.items.filter((dream) => {
    if (filterVisionAreaId && String(dream.visionAreaId) !== filterVisionAreaId) {
      return false;
    }
    if (filterDreamType && dream.dreamType !== filterDreamType) {
      return false;
    }
    if (filterPriority && dream.priority !== filterPriority) {
      return false;
    }
    if (filterLetterRank && dream.letterRank !== filterLetterRank) {
      return false;
    }
    if (filterStatus && dream.status !== filterStatus) {
      return false;
    }
    if (filterOverdueOnly && !isOverdue(dream.targetDate, dream.status)) {
      return false;
    }
    if (filterMoonshotOnly && !dream.moonshot) {
      return false;
    }
    return matchesSearch(searchTerm, dream.code, dream.title, dream.description, dream.whyImportant, dream.successDefinition);
  });

  const hasFilters = Boolean(
    searchTerm || filterVisionAreaId || filterDreamType || filterPriority || filterLetterRank || filterStatus
      || filterOverdueOnly || filterMoonshotOnly,
  );

  // FR-57.4: only letters actually in use are offered, so the dropdown
  // doesn't show 26 mostly-empty options.
  const letterRankOptions = letterRankFilterOptions(crud.items);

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
  function renderDreamActions(dream: Dream) {
    return (
      <RowActionsMenu
        onEdit={() => startEdit(dream)}
        onArchive={() => crud.archive(dream.id)}
        onRestore={() => void crud.restore(dream.id)}
        onDeletePermanently={() => crud.permanentlyDelete(dream.id)}
        archived={dream.archived}
        confirmArchive={() => archiveImpactMessage(dream)}
        extraActions={[
          { label: tr('View map'), onClick: () => navigate(`/dreams/${dream.id}`) },
          { label: tr('View goals'), onClick: () => navigate(`/goals?dreamId=${dream.id}`) },
          { label: tr('Add goal'), onClick: () => navigate(`/goals?create=goal&parent=${dream.id}`) },
          // V66 (GS-FR-04, D-66-3): one current dream; marking this one moves the mark.
          ...(!dream.current && !dream.archived ? [{ label: tr('Make this my current dream'), onClick: () => void makeCurrent(dream) }] : []),
        ]}
        label={tr('Dream actions')}
      />
    );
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
      // FR-24.4: the map is a dream's landing surface — its title goes there.
      render: (dream) => (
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
            <Link className="table-title-link" to={`/dreams/${dream.id}`}>{dream.title}</Link>
            {dream.current && <Chip size="small" color="primary" label={tr('Current dream')} />}
          </span>
          <Breadcrumbs crumbs={dreamCrumbs(dream)} />
        </>
      ),
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (dream) => priorityRank(dream.priority),
      render: (dream) => <PriorityBadge priority={dream.priority} />,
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
      sortValue: (dream) => dream.status,
      render: (dream) => <StatusBadge status={dream.status} />,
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
      sortValue: (dream) => dream.targetDate,
      render: (dream) => <RelativeDate date={dream.targetDate} completed={dream.status === 'COMPLETED'} />,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (dream) => renderDreamActions(dream),
    },
  ];

  const formFields = (
    <>
      {dreamDraft.offer && (
        <DraftRestoreBar
          onRestore={() => {
            const draft = dreamDraft.restore();
            if (draft) changeForm(draft);
          }}
          onDiscard={dreamDraft.discard} />
      )}
      <DreamFormFields values={form} change={changeForm} visionAreas={visionAreas} editingId={crud.editingId}
        asksDecision={showDecisionChecklist} decisions={decisionAnswers} onDecisions={setDecisionAnswers} />
    </>
  );

  const activeFilterCount = [searchTerm, filterVisionAreaId, filterDreamType, filterPriority, filterLetterRank, filterStatus, filterOverdueOnly, filterMoonshotOnly].filter(Boolean).length;
  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && activeFilterCount === 0;

  return (
    <PageSection
      title={tr('Dreams')}
      subtitle={tr('Capture meaningful outcomes and prepare them for goals.')}
      actions={
        <>
          {/* V31 v1 (DC-FR-02): the guided path from a dream in your own words to a plan. */}
          {!nothingYet && <Button type="button" variant="secondary" onClick={() => navigate('/plan/new')}>{tr('Plan a new dream with the Dream Coach')}</Button>}
          <Button type="button" onClick={openCreateFlow}>
            {tr('Create dream')}
          </Button>
        </>
      }
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Create dream')}
        editTitle="Edit Dream"
        form={crud.form}
        creating={flatCreateOpen && parents !== 'loading' && !parentFirst.missing}
        onCreatingChange={setFlatCreateOpen}
        onCreated={parentFirst.comeBack}
        onCancelCreate={parentFirst.forget}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </CrudModalForm>
      {flatCreateOpen && parentFirst.missing && (
        <ParentFirstDialog wanted="dream" missing={parentFirst.missing} onGo={parentFirst.goToMissing} onClose={() => {
          setFlatCreateOpen(false);
          parentFirst.forget();
        }} />
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      {token && !nothingYet && (
        <AiDreamAssistant
          key={filterVisionAreaId}
          token={token}
          visionAreas={visionAreas}
          initialVisionAreaId={filterVisionAreaId}
          onDataChange={() => crud.reload()}
        />
      )}
      <SummaryStrip
        chips={[
          { key: 'total', label: crud.items.length === 1 ? 'dream' : 'dreams', count: crud.items.length },
          { key: 'overdue', label: 'overdue', count: crud.items.filter((dream) => isOverdue(dream.targetDate, dream.status)).length, tone: 'critical', active: filterOverdueOnly, onClick: () => setFilterOverdueOnly(!filterOverdueOnly) },
          { key: 'active', label: 'active', count: crud.items.filter((dream) => dream.status === 'ACTIVE').length, active: filterStatus === 'ACTIVE', onClick: () => setFilterStatus(filterStatus === 'ACTIVE' ? '' : 'ACTIVE') },
          { key: 'completed', label: 'completed', count: crud.items.filter((dream) => dream.status === 'COMPLETED').length, tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => setFilterStatus(filterStatus === 'COMPLETED' ? '' : 'COMPLETED') },
        ]}
      />
      <FilterPanel activeCount={activeFilterCount} emptyList={nothingYet}>
        <SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel="dreams" />
        <FilterSelect
          label={tr('Vision Area')}
          value={filterVisionAreaId}
          onChange={setFilterVisionAreaId}
          options={optionsFromEntities(visionAreas, (area) => area.name)}
        />
        <FilterSelect
          label={tr('Type')}
          value={filterDreamType}
          onChange={setFilterDreamType}
          options={optionsFromLabels(dreamTypeLabels)}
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
        <FilterSelect
          label={tr('Status')}
          value={filterStatus}
          onChange={setFilterStatus}
          // "Archived" can only ever match hidden rows, so the option appears
          // only while "Show archived" is on — otherwise it filters to nothing.
          options={optionsFromLabels(dreamStatusLabels).filter(
            (option) => crud.showArchived || option.value !== 'ARCHIVED',
          )}
        />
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
      {!nothingYet && (
        <div className="view-toggle-row">
          <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Dream view')} />
        </div>
      )}
      {!crud.loading && crud.items.length === 0 && !hasFilters ? (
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
        <Card className="wide-title-table">
          <CardContent>
          <DataTable
            storageKey="dreams"
            rows={filteredDreams}
            columns={columns}
            emptyMessage={hasFilters ? tr('No dreams match these filters.') : tr('No dreams yet.')}
            defaultSortKey="position"
            defaultSortDirection="asc"
            reorder={{ columnKey: 'position', onReorder: (draggedId, targetId) => void handleReorderDreams(draggedId, targetId) }}
            pageResetKey={`${searchTerm}|${filterVisionAreaId}|${filterDreamType}|${filterPriority}|${filterLetterRank}|${filterStatus}|${filterOverdueOnly}|${filterMoonshotOnly}`}
            rowClassName={(dream) => (dream.archived ? 'row-archived' : '')}
            selection={{
              selectedIds,
              onChange: setSelectedIds,
              rowLabel: (dream) => dream.title,
              actions: (
                <BulkArchiveAction
                  selectedIds={selectedIds}
                  onSelectionChange={setSelectedIds}
                  items={crud.items}
                  entityLabel={tr('dream(s)')}
                  onArchive={crud.archiveMany}
                  onRestore={crud.restoreMany}
                  onDeletePermanently={crud.permanentlyDeleteMany}
                />
              ),
            }}
          />
          </CardContent>
        </Card>
      ) : (
        <StatusBoard
          boardKey="dreams"
          items={filteredDreams}
          columns={boardColumns}
          canMove={(_dream, nextStatus) => nextStatus !== 'ARCHIVED'}
          statusOf={(dream) => dream.status}
          entityLabel="dreams"
          onMove={(dream, nextStatus) => void handleMove(dream, nextStatus)}
          cardClassName={(dream) => (isOverdue(dream.targetDate, dream.status) ? 'list-card--overdue' : '')}
          renderCard={(dream) => (
            <>
              <strong>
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
                {dream.title}
              </strong>
              <p><RecordCode code={dream.code} /> · {goalCounts.get(dream.id) ?? 0} goal(s){dream.targetDate ? <> {tr('· Target')} <RelativeDate date={dream.targetDate} completed={dream.status === 'COMPLETED'} /></> : ''}</p>
              <div className="inline-meta">
                <PriorityBadge priority={dream.priority} />
                {dream.letterRank && <span>Rank {dream.letterRank}</span>}
                <span>{dreamTypeLabels[dream.dreamType]}</span>
              </div>
            </>
          )}
          cardActions={(dream) => renderDreamActions(dream)}
        />
      )}
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
    </PageSection>
  );
}

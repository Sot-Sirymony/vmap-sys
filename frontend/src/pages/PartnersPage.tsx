import { useGo } from '../components/in-place/useGo';
import { PlaceLink } from '../components/in-place/PlaceLink';
import { usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useState } from 'react';
import { FollowUpHistoryButton, followUpsBySource } from '../components/follow-ups/FollowUpHistory';
import { useFollowUps } from '../hooks/useFollowUps';
import { suggestForPartner } from '../utils/nextActionSuggestion';
import { useConvertToNextAction } from '../hooks/useConvertToNextAction';
import { RecordCode } from '../components/common/RecordCode';
import { PartnersIcon } from '../components/common/concept-icons';
import { useNavigate } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listIdealPartnerProfiles } from '../api/idealPartnerProfileApi';
import { listGoals } from '../api/goalApi';
import { archivePartner, permanentlyDeletePartner, createPartner, getPartner, listPartners, restorePartner, updatePartner } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTaskLinks } from '../api/planNamesApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { useBulkChange } from '../hooks/useBulkChange';
import { usePhoneSelect } from '../hooks/usePhoneSelect';
import { useRowChange, type RowChangeConfig } from '../hooks/useRowChange';
import { RowNoteLine, ValueCell } from '../components/common/RowValue';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { PhoneCard } from '../components/common/PhoneCard';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { PartnerFormFields } from '../components/partners/PartnerFormFields';
import { PARTNER_STAGE_LABELS, STAGE_STATUS, partnerStage, stageChoices, stageWords } from '../utils/growthContent';
import { SUPPORT_TYPES, partnerRequestFrom, usePartnerForm } from '../components/partners/usePartnerForm';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useFormDraft } from '../hooks/useFormDraft';
import { keepPageInList, serverSort, useListAddress } from '../hooks/useListAddress';
import { } from 'react-router';
import type { Dream, Goal, IdealPartnerProfile, Partner, PartnerRequest, PartnerStage, PartnerStatus, PartnerSupportType, VisionArea, VisionStep, WorkStyleArchetype, TaskLink } from '../types/vision';
import { idOf, oneOf } from '../utils/listFilters';
import { obstacleTypeLabels, partnerStatusLabels, partnerSupportTypeLabels } from '../utils/enumLabels';
import { helpStateWords } from '../components/who-can-help/personHelpStatus';
import { HELP_STATUS_LABELS } from '../utils/helperCategories';
import { tr } from '../i18n/translate';
import { fieldFailure } from '../utils/formErrors';
import { SectionShell } from '../components/who-can-help/SectionShell';
import { BOARD_SIZE, BoardCapNote } from '../components/common/BoardCapNote';

/** The columns the server can sort partners by. */
const SORTABLE = ['name', 'supportType'];

/** The stages counted above the list. */
const STAGE_CHIPS = [
  { stage: 'IDENTIFIED', label: 'Identified', icon: SUMMARY_ICONS.identified, tone: 'warning' },
  { stage: 'IN_TALKS', label: 'In talks', icon: SUMMARY_ICONS.inTalks, tone: undefined },
  { stage: 'AGREED', label: 'Agreed', icon: SUMMARY_ICONS.completed, tone: 'positive' },
] as const;

/** The five stages, in the reader's language. */
const stageLabels = () => Object.fromEntries(Object.entries(PARTNER_STAGE_LABELS).map(([value, label]) => [value, tr(label)])) as Record<PartnerStage, string>;

/** V109 (FR-109-20): the choices of the Help filter. */
const HELP_FILTER_LABELS = { ...HELP_STATUS_LABELS, NOT_LINKED: tr('Not linked yet') };

/**
 * V80 (FR-80-11, FR-80-13): embedded is the People section of "Who can help", which owns the page title and the
 * one Add button; the list, filters and ?create= links work the same.
 */
export function PartnersPage({ embedded = false, reloadKey = 0 }: Readonly<{ embedded?: boolean; reloadKey?: number }> = {}) {
  const { token, user } = useAuth();
  // V38.10: the partner a new task or step is being made for.
  const [acting, setActing] = useState<{ partner: Partner; kind: 'TASK' | 'STEP' } | null>(null);
  const navigate = useNavigate();
  const go = useGo();
  // Partners are paged and sorted by the server, so the table only renders what
  // the current request returned.
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalRows, setTotalRows] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [dreams, setDreams] = useState<Dream[]>([]);
  // In the address, not component state: the dashboard's partner pipeline links
  // straight into a status-filtered view, and a filtered list stays shareable
  // and bookmarkable. Search and the filters both run on the server, so they
  // span every page, not just the loaded one.
  const list = useListAddress({ dreamId: idOf(dreams), supportType: oneOf(partnerSupportTypeLabels), status: oneOf(partnerStatusLabels), helpsWith: oneOf(obstacleTypeLabels), help: oneOf(HELP_FILTER_LABELS), stage: oneOf(PARTNER_STAGE_LABELS) });
  const { dreamId: filterDreamId, supportType: filterSupportType, status: filterStatus, helpsWith: filterHelpsWith, help: filterHelp, stage: filterStage } = list.filters;
  const { page } = list.table;
  const sort = serverSort(list.table, SORTABLE);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const phoneSelect = usePhoneSelect();
  const crud = useCrudEntity<Partner, PartnerRequest>({
    token,
    entityLabel: 'people',
    list: async (currentToken, includeArchived) => {
      // V109 (FR-109-01): the board holds every match, whatever page of the table was open.
      const board = viewMode === 'board';
      const result = await listPartners(currentToken, board ? 0 : page, board ? BOARD_SIZE : rowsPerPage, includeArchived, sort,
        list.settledSearch, { supportType: filterSupportType, status: filterStatus, dreamId: filterDreamId, helpsWith: filterHelpsWith || undefined, help: filterHelp || undefined, stage: filterStage || undefined });
      setTotalRows(result.totalElements);
      if (!board) keepPageInList(list.table, result.totalElements, rowsPerPage);
      return result.content;
    },
    create: createPartner,
    update: updatePartner,
    archive: archivePartner,
    permanentlyDelete: permanentlyDeletePartner,
    restore: restorePartner,
    undoableArchive: true,
  });
  // V44 (FR-01, FR-08): convert with Undo.
  // V44 (FR-05): every action each partner has had, from one request.
  const followUps = useFollowUps(token);
  const actionsBySource = followUpsBySource(followUps.all);
  const convert = useConvertToNextAction(token, async () => {
    await crud.reload();
    await followUps.reload();
  });
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskLink[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = usePageParams();
  const form = usePartnerForm();
  // V106 (FR-106-32), V109 (BR-109-1): the chips count every person that matches, not only those of this page, so
  // each number is the list it opens. The server counts them, one row asked for each.
  const [counted, setCounted] = useState<Partial<Record<PartnerStage, number>>>({});
  // With everything that matches on this page, the page's own rows are the count.
  const complete = !filterStatus && !filterStage && crud.items.length === totalRows;
  const stageCounts: Partial<Record<PartnerStage, number>> = complete
    ? Object.fromEntries(STAGE_CHIPS.map((chip) => [chip.stage, crud.items.filter((partner) => partnerStage(partner.status) === chip.stage).length]))
    : counted;
  useEffect(() => {
    if (!token || complete) {
      return;
    }
    let current = true;
    Promise.all(STAGE_CHIPS.map(async (chip) => (await listPartners(token, 0, 1, crud.showArchived, undefined, list.settledSearch,
      { supportType: filterSupportType, status: '', dreamId: filterDreamId, help: filterHelp || undefined, stage: chip.stage })).totalElements))
      .then((found) => current && setCounted(Object.fromEntries(STAGE_CHIPS.map((chip, index) => [chip.stage, found[index]]))))
      // Without the counts the chips show none, not a wrong number.
      .catch(() => current && setCounted({}));
    return () => { current = false; };
  }, [token, complete, crud.items, crud.showArchived, list.settledSearch, filterSupportType, filterDreamId, filterHelp]);
  // V48 (FR-48-04): partners (and the story's other records) open in the record drawer.
  const drawer = useSupportDrawer({
    onChanged: () => void crud.reload(),
  });

  // Opened by the command palette / 'n' shortcut (FR-29), or by FR-59.4's
  // completion nudge with a Dream/Goal to pre-link; params stripped so a
  // refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'partner') {
      return;
    }
    const dreamId = searchParams.get('relatedDreamId');
    if (dreamId) {
      form.set('relatedDreamId')(dreamId);
    }
    const goalId = searchParams.get('relatedGoalId');
    if (goalId) {
      form.set('relatedGoalId')(goalId);
    }
    // V121 (FR-121-12): added from a step or a task, the partner is linked to it.
    for (const key of ['relatedStepId', 'relatedTaskId'] as const) {
      const value = searchParams.get(key);
      if (value) form.set(key)(value);
    }
    // V15 (AH-FR-35): "Add a partner" from an obstacle suggests the support type, with status To Contact.
    const prefillSupport = searchParams.get('supportType');
    if (prefillSupport && SUPPORT_TYPES.includes(prefillSupport as PartnerSupportType)) {
      form.setSupportType(prefillSupport as PartnerSupportType);
    }
    // V80 (FR-80-12): "More details" from the quick add on Who can help carries the name typed there.
    const prefillName = searchParams.get('name');
    if (prefillName) {
      form.set('name')(prefillName);
    }
    const prefillStatus = searchParams.get('status');
    if (prefillStatus === 'TO_CONTACT') {
      form.setStatus('TO_CONTACT');
    }
    setCreateOpen(true);
    const next = new URLSearchParams(searchParams);
    for (const key of ['create', 'relatedDreamId', 'relatedGoalId', 'relatedStepId', 'relatedTaskId', 'supportType', 'status', 'name']) {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // V44 (UX Insights): "Create follow-up" on the dashboard opens ?act={id}.
  useEffect(() => {
    const actId = Number(searchParams.get('act'));
    if (!token || !actId) {
      return;
    }
    getPartner(token, actId).then((partner) => setActing({ partner, kind: 'TASK' })).catch(() => undefined);
    const next = new URLSearchParams(searchParams);
    next.delete('act');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, token]);

  // V15 (AH-FR-74): "Open the partner form" from a style estimate opens that partner's edit form with the estimate filled in.
  // Nothing changes until the participant saves the form.
  useEffect(() => {
    const editId = Number(searchParams.get('edit'));
    if (!token || !editId) {
      return;
    }
    const estimate = searchParams.get('workStyleType');
    const toStatus = searchParams.get('toStatus');
    getPartner(token, editId).then((partner) => {
      startEdit(partner);
      if (toStatus === 'ACTIVE') {
        form.setStatus('ACTIVE');
      }
      if (estimate && ['DRIVER', 'CONNECTOR', 'STEADIER', 'PLANNER'].includes(estimate)) {
        form.setWorkStyleType(estimate as WorkStyleArchetype);
      }
    }).catch(() => undefined);
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    next.delete('workStyleType');
    next.delete('toStatus');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, token]);

  // Wanted-partner profiles defined on steps, shown here so recruitment starts from what is actually needed.
  const [profiles, setProfiles] = useState<IdealPartnerProfile[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void Promise.all([listVisionAreas(token), listDreams(token), listGoals(token), listSteps(token), listTaskLinks(token)]).then(
      ([areaData, dreamData, goalData, stepData, taskData]) => {
        setVisionAreas(areaData);
        setDreams(dreamData);
        setGoals(goalData);
        setSteps(stepData);
        setTasks(taskData);
      },
    );
    void listIdealPartnerProfiles(token).then(setProfiles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page, rowsPerPage, sort, list.settledSearch, filterSupportType, filterStatus, filterDreamId, filterHelpsWith, filterHelp, filterStage, viewMode]);

  // V120 (FR-120-05): a person added from "Who can help".
  useEffect(() => {
    if (reloadKey > 0) void crud.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const draft = useFormDraft({
    name: 'partner', id: crud.editingId, open: createOpen || crud.editingId !== null, values: form.kept, onRestore: form.restoreKept,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (form.showIntegrityChecklist && form.flagged && !form.values.riskOverrideNote.trim()) {
      crud.form.setFailure(fieldFailure({
        riskOverrideNote: tr('This person has one or more integrity concerns flagged. Record why you are proceeding anyway before moving them to Active.'),
      }));
      return false;
    }
    const success = await crud.save(form.toRequest());
    if (success) {
      form.clearAfterSave();
    }
    return success;
  }

  /** V109 (FR-109-22): adding from an ideal partner profile starts with its step chosen. */
  function addFor(stepId: number) {
    form.set('relatedStepId')(String(stepId));
    setCreateOpen(true);
  }

  function startEdit(partner: Partner) {
    crud.startEdit(partner.id);
    form.load(partner);
  }

  function cancelEdit() {
    crud.cancelEdit();
    form.reset();
  }

  // Board drag/dropdown move. There is no status PATCH endpoint for partners,
  // so the move sends a full update built from the loaded entity.
  async function handleMove(partner: Partner, stage: PartnerStage) {
    // FR-109-27: moving inside a column leaves Waiting, Active and Completed as they are.
    const nextStatus = STAGE_STATUS[stage];
    if (!token || partnerStage(partner.status) === stage) {
      return;
    }
    await inRow.change(partner.id, 'STATUS', nextStatus);
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderPartnerActions(partner: Partner) {
    return (
      <RowActionsMenu
        onEdit={() => startEdit(partner)}
        onArchive={() => crud.archive(partner.id)}
        onRestore={() => crud.restore(partner.id)}
        onDeletePermanently={() => crud.permanentlyDelete(partner.id)}
        archived={partner.archived}
        extraActions={[
          { label: tr('View details'), onClick: () => navigate(`/partners/${partner.id}`) },
          // V44 (FR-20): log a call, message, meeting or email.
          ...(partner.archived ? [] : [{ label: tr('Log contact'), onClick: () => go(`/partners/${partner.id}?log=1`) }]),
          // V38.10: one live action at a time; its status is shown in the Next action column.
          // V42 (D-42-3): the next follow-up can be added once the current one is done.
          ...(actionIsOpen(partner.action) ? [] : [
            { label: tr('Add task'), onClick: () => setActing({ partner, kind: 'TASK' }) },
            { label: tr('Add step'), onClick: () => setActing({ partner, kind: 'STEP' }) },
          ]),
        ]}
        label={tr('Person actions')}
      />
    );
  }

  // Column keys double as the server's sort fields, so they match Partner's JPA property names.
  // V103: the bar and the values in the row save through the same calls.
  const changes: RowChangeConfig = {
    token,
    kind: 'PARTNER',
    recordOf: (id) => {
      const partner = crud.items.find((item) => item.id === id);
      return partner && {
        code: partner.code, title: partner.name, archived: partner.archived, completed: false, values: { STATUS: partner.status },
      };
    },
    statuses: optionsFromLabels(stageChoices()),
    onSaved: (result) => {
      if (result.record) crud.replace(result.record as Partner);
    },
    openRecord: (id) => drawer.open('partner', id),
  };
  const bulk = useBulkChange({
    ...changes,
    selectedIds,
    onSelectionChange: setSelectedIds,
    // The list is paged by the server, so only the people on this page can be selected.
    visibleIds: crud.items.map((partner) => partner.id),
    ready: !crud.loading,
  });
  const inRow = useRowChange(changes);
  const noteLine = (id: number) => inRow.note(id) && <RowNoteLine note={inRow.note(id)} onClose={() => inRow.dismiss(id)} />;

  function stageCell(partner: Partner) {
    return (
      <ValueCell row={inRow} id={partner.id} field="STATUS" label={tr('Stage')} title={partner.name} value={partner.status}
        options={changes.statuses} locked={partner.archived}
        badge={(value) => <span>{stageWords(value as PartnerStatus)}</span>} />
    );
  }

  function helpsWithLine(partner: Partner) {
    const [first, ...rest] = partner.openObstacles ?? [];
    if (!first) return <span className="record-empty">{tr('Not linked to an obstacle yet')}</span>;
    return (
      <>
        <button type="button" className="link-button" onClick={() => drawer.open('obstacle', first.obstacleId)}>{first.title}</button>
        {' · '}{helpStateWords(first)}
        {rest.length > 0 ? ` ${tr('+{count} more', { count: rest.length })}` : ''}
      </>
    );
  }

  const columns: DataTableColumn<Partner>[] = [
    {
      // FR-70-12: the name first; the code sits under it in small text.
      key: 'name', label: tr('Name'), sortValue: (partner) => partner.name, sx: { fontWeight: 500 },
      render: (partner) => (
        <span className="name-with-code">
          <button type="button" className="link-button row-title-link" onClick={() => drawer.open('partner', partner.id)}>{partner.name}</button>
          <RecordCode code={partner.code} />
        </span>
      ),
    },
    {
      key: 'supportType',
      label: tr('Support'),
      sortValue: (partner) => partner.supportType,
      render: (partner) => partnerSupportTypeLabels[partner.supportType],
    },
    {
      // V66 (GS-FR-21, D-66-5), FR-70-12 (D-70-2): the one progress column.
      key: 'stage',
      label: tr('Stage'),
      render: stageCell,
    },
    {
      // V109 (FR-109-18): what they help with, the obstacle first, and where the help stands.
      key: 'helpsWith',
      label: tr('Helps with'),
      render: helpsWithLine,
    },
    {
      // V38.10: the task or step acting on this partner, with its status and progress.
      key: 'nextAction',
      label: tr('Next action'),
      // V44 (FR-33): a partner still being approached with nothing planned says so.
      render: (partner) => (
        <>
          <PartnerNextAction partner={partner} />
          <FollowUpHistoryButton followUps={actionsBySource.get(`PARTNER:${partner.id}`) ?? []} sourceName={partner.name} />
        </>
      ),
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (partner) => renderPartnerActions(partner),
    },
  ];

  // A first-run page shows one clear invitation instead of an empty table;
  // once a search or filter is narrowing the list, the table's own "no
  // matches" row explains the emptiness better than this would.
  const showFirstRun = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    <SectionShell
      embedded={embedded}
      title={tr('People')}
      subtitle={tr('Track mentors, experts and advisors.')}
      actions={<Button type="button" onClick={() => setCreateOpen(true)}>{tr('Add person')}</Button>}
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Add person')}
        createTitle={tr('Add person')}
        editTitle={tr('Edit person')}
        form={crud.form}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
        draft={draft}
      >
        <PartnerFormFields key={crud.editingId ?? 'new'} form={form} visionAreas={visionAreas} dreams={dreams} goals={goals} steps={steps} tasks={tasks} />
      </CrudModalForm>
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <SummaryStrip
        chips={[
          { key: 'total', icon: PartnersIcon, label: totalRows === 1 ? 'Person' : 'People', count: totalRows },
          ...STAGE_CHIPS.map((chip) => ({
            key: chip.stage, icon: chip.icon, label: chip.label, tone: chip.tone, count: stageCounts[chip.stage] ?? 0,
            active: filterStage === chip.stage, onClick: () => list.toggleFilter('stage', chip.stage),
          })),
        ]}
      />
      {/* FR-70-06: search in view; the other filters behind "Filters". */}
      <ListToolbar list={list} select={viewMode === 'list' ? phoneSelect : undefined} entityLabel="people" results={crud.loading ? undefined : totalRows} emptyList={showFirstRun}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        filters={[
          { key: 'dreamId', label: tr('Dream'), kind: 'choice', options: optionsFromEntities(dreams, (dream) => dream.title) },
          { key: 'stage', label: tr('Stage'), kind: 'choice', options: optionsFromLabels(stageLabels()) },
          // V109 (FR-109-28): an old address with ?status= still works, and shows which people it means.
          ...(filterStatus ? [{ key: 'status' as const, label: tr('Status'), kind: 'choice' as const, options: optionsFromLabels(partnerStatusLabels) }] : []),
          { key: 'supportType', label: tr('Support Type'), kind: 'choice', options: optionsFromLabels(partnerSupportTypeLabels) },
          // V109 (FR-109-04): the kind of obstacle a person helps with, through their helper.
          { key: 'helpsWith', label: tr('Helps with'), kind: 'choice', options: optionsFromLabels(obstacleTypeLabels) },
          { key: 'help', label: tr('Help'), kind: 'choice', options: optionsFromLabels(HELP_FILTER_LABELS) },
        ]}
        view={<ViewToggle value={viewMode} onChange={setViewMode} label={tr('People view')} />}
      />
      {showFirstRun && (
        <EmptyState
          headline={tr('No people yet')}
          icon={PartnersIcon}
          action={<Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Add your first person')}</Button>}
        >
          {tr('People are the mentors, experts and supporters who help unblock your work — link them to a dream, goal, step, or task.')}
        </EmptyState>
      )}
      {showFirstRun && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {!showFirstRun && viewMode === 'board' && (
        <>
        <BoardCapNote shown={crud.items.length} total={totalRows} />
        <StatusBoard
          movesHaveMessage
          boardKey="partners"
          items={crud.items}
          columns={Object.entries(stageLabels()).map(([value, label]) => ({ value: value as PartnerStage, label }))}
          statusOf={(partner) => partnerStage(partner.status)}
          entityLabel="people"
          onMove={(partner, nextStatus) => handleMove(partner, nextStatus)}
          renderCard={(partner) => (
            <>
              <strong>{partner.name}</strong>
              <p><RecordCode code={partner.code} />{partner.role ? ` · ${partner.role}` : ''}{partner.organization ? ` · ${partner.organization}` : ''}</p>
              <div className="inline-meta">
                <span>{partnerSupportTypeLabels[partner.supportType]}</span>
                {stageWords(partner.status) !== tr(PARTNER_STAGE_LABELS[partnerStage(partner.status)]) && <span>{stageWords(partner.status)}</span>}
              </div>
              {partner.action && <HelperActionSummary action={partner.action} />}
              {noteLine(partner.id)}
            </>
          )}
          cardActions={(partner) => renderPartnerActions(partner)}
        />
        </>
      )}
      {!showFirstRun && viewMode === 'list' && (
      <Card>
        <CardContent>
        <DataTable
          rows={crud.items}
          columns={columns}
          emptyMessage={
            list.hasFilters
              ? tr('No people match these filters.')
              : tr('No people yet.')
          }
          rowNote={(partner) => noteLine(partner.id)}
          rowClassName={(partner) => (partner.archived ? 'row-archived' : '')}
          // V48 (FR-48-18): a card per partner on a phone.
          mobileCard={(partner) => (
            // V98 (FR-98-27): the phone card of V86.
            <PhoneCard title={partner.name} onOpen={() => drawer.open('partner', partner.id)} menu={renderPartnerActions(partner)}
              status={<span className="support-card__stage">{stageCell(partner)}</span>}
              path={[partnerSupportTypeLabels[partner.supportType], partner.role, partner.organization].filter(Boolean).join(' · ')}>
              <div className="support-card__next">{helpsWithLine(partner)}</div>
              {(partner.action || partnerHasNoNextAction(partner)) && <div className="support-card__next"><PartnerNextAction partner={partner} /></div>}
              {noteLine(partner.id)}
            </PhoneCard>
          )}
          address={list.table}
          serverPaging={{
            page,
            rowsPerPage,
            totalRows,
            onPageChange: list.table.onPage,
            onRowsPerPageChange: (nextRowsPerPage) => {
              setRowsPerPage(nextRowsPerPage);
              list.table.onPage(0);
            },
            // The address keeps the sorting, and its change loads the list again.
            onSortChange: () => undefined,
          }}
          selection={{
            selectedIds,
            phone: phoneSelect.on,
            onChange: setSelectedIds,
            rowLabel: (partner) => partner.name,
            actions: (
              <>
                {bulk.menus}
                <BulkArchiveAction
                  selectedIds={selectedIds}
                  onSelectionChange={setSelectedIds}
                  items={crud.items}
                  entityLabel={tr('people')} singularLabel={tr('person')}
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
      {profiles.length > 0 && (
        <Card>
          <CardHeader
            title={tr('Ideal person profiles')}
            subheader={tr('The people your steps still need — defined on the Steps page, recruited from here')}
          />
          <CardContent>
            <div className="stack-list">
              {profiles.map((profile) => {
                const step = steps.find((candidate) => candidate.id === profile.stepId);
                return (
                  <article className="list-card" key={profile.id}>
                    <PlaceLink to={`/steps?open=${profile.stepId}`}>
                      <strong>{step ? step.title : tr('Step #{id}', { id: profile.stepId })}</strong>
                    </PlaceLink>
                    {profile.requiredExperience && <p>{tr('Experience: {text}', { text: profile.requiredExperience })}</p>}
                    {profile.characterTraits && <p>{tr('Traits: {text}', { text: profile.characterTraits })}</p>}
                    {profile.motivation && <p>{tr('Motivation: {text}', { text: profile.motivation })}</p>}
                    {profile.offerInReturn && <p>{tr('In return: {text}', { text: profile.offerInReturn })}</p>}
                    <Button type="button" variant="secondary" onClick={() => addFor(profile.stepId)}>{tr('Add a person')}</Button>
                  </article>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
      {drawer.drawer}
      {acting && token && (
        <ActionDialog
          heading={tr('Take action with {name}', { name: acting.partner.name })}
          kind={acting.kind}
          initialTitle={suggestForPartner(acting.partner, goals.find((goal) => goal.id === acting.partner.relatedGoalId)?.title).title}
          initialDate={suggestForPartner(acting.partner).dueDate}
          allowChecklist
          defaultOwner={user?.fullName ?? ''}
          places={{
            goals, steps,
            defaultStepId: acting.partner.relatedStepId
              ?? tasks.find((task) => task.id === acting.partner.relatedTaskId)?.stepId ?? null,
            defaultGoalId: acting.partner.relatedGoalId ?? null,
          }}
          stepHint={tr('A step of its own. If the person is linked to a step in that goal, it goes just before it.')}
          followText={tr('Their stage follows it: Contacted once it is in progress, Active now when it is completed.')}
          onClose={() => setActing(null)}
          submit={async (request) => {
            await convert({ ...request, sourceType: 'PARTNER', sourceId: acting.partner.id }, acting.partner.name);
            setActing(null);
          }}
        />
      )}
      {bulk.dialogs}
      {inRow.dialogs}
    </SectionShell>
  );
}

/** The partner's next action, or that it has none while it is still being approached (V44). */
function PartnerNextAction({ partner }: Readonly<{ partner: Partner }>) {
  if (actionIsOpen(partner.action)) {
    return <HelperActionSummary action={partner.action!} />;
  }
  if (partnerHasNoNextAction(partner)) {
    return <span className="no-next-action">{tr('No next action')}</span>;
  }
  return partner.action ? <HelperActionSummary action={partner.action} /> : <>—</>;
}

/** V44 (FR-33): a partner still to contact, contacted or waiting, with no open next action. */
export function partnerHasNoNextAction(partner: Partner): boolean {
  return !partner.archived && ['TO_CONTACT', 'CONTACTED', 'IN_TALKS', 'WAITING'].includes(partner.status) && !actionIsOpen(partner.action);
}

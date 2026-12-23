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
import { listHelpers } from '../api/helperApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { PartnerFormFields } from '../components/partners/PartnerFormFields';
import { PARTNER_STAGE_LABELS, partnerStage } from '../utils/growthContent';
import { SUPPORT_TYPES, partnerRequestFrom, usePartnerForm } from '../components/partners/usePartnerForm';
import { JourneyHeader } from '../components/support/JourneyHeader';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { useAuth } from '../context/AuthContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useSearchParams } from 'react-router';
import { useUrlFilter } from '../hooks/useUrlFilter';
import type { Dream, Goal, Helper, IdealPartnerProfile, Partner, PartnerRequest, PartnerStatus, PartnerSupportType, TaskItem, VisionArea, VisionStep, WorkStyleArchetype } from '../types/vision';
import { partnerStatusLabels, partnerSupportTypeLabels } from '../utils/enumLabels';
import { personHelpStatus } from '../components/who-can-help/personHelpStatus';
import { tr } from '../i18n/translate';
import { SectionShell } from '../components/who-can-help/SectionShell';

/**
 * V80 (FR-80-11, FR-80-13): embedded is the People section of "Who can help", which owns the page title and the
 * one Add button; the list, filters and ?create= links work the same.
 */
export function PartnersPage({ embedded = false }: Readonly<{ embedded?: boolean }> = {}) {
  const { token, user } = useAuth();
  // V38.10: the partner a new task or step is being made for.
  const [acting, setActing] = useState<{ partner: Partner; kind: 'TASK' | 'STEP' } | null>(null);
  const navigate = useNavigate();
  // Partners are paged and sorted by the server, so the table only renders what
  // the current request returned.
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sort, setSort] = useState('id,desc');
  const [totalRows, setTotalRows] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  // Search and the filters both run on the server, so they span every page, not
  // just the loaded one.
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm);
  // In the URL, not component state: the dashboard's partner pipeline links
  // straight into a status-filtered view, and a filtered list stays shareable
  // and bookmarkable.
  const [filterSupportType, setFilterSupportType] = useUrlFilter('supportType');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterDreamId, setFilterDreamId] = useUrlFilter('dreamId');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const crud = useCrudEntity<Partner, PartnerRequest>({
    token,
    entityLabel: 'partners',
    list: async (currentToken, includeArchived) => {
      const result = await listPartners(currentToken, page, rowsPerPage, includeArchived, sort, debouncedSearch, {
        supportType: filterSupportType,
        status: filterStatus,
        dreamId: filterDreamId,
      });
      setTotalRows(result.totalElements);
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
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const form = usePartnerForm();
  // V80 (FR-80-14): the person helpers, for each person's status in words.
  const [personHelpers, setPersonHelpers] = useState<Helper[]>([]);
  useEffect(() => {
    if (!token) {
      return;
    }
    listHelpers(token).then((result) => setPersonHelpers(result.content.filter((helper) => helper.partnerId != null)))
      .catch(() => setPersonHelpers([]));
  }, [token, crud.items]);
  // V48 (FR-48-04): partners (and the story's other records) open in the record drawer.
  const drawer = useSupportDrawer({
    onEdit: (kind, id) => {
      const target = kind === 'partner' ? crud.items.find((item) => item.id === id) : undefined;
      if (target) {
        startEdit(target);
      }
      return Boolean(target);
    },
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
    for (const key of ['create', 'relatedDreamId', 'relatedGoalId', 'supportType', 'status', 'name']) {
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
    getPartner(token, editId).then((partner) => {
      startEdit(partner);
      if (estimate && ['DRIVER', 'CONNECTOR', 'STEADIER', 'PLANNER'].includes(estimate)) {
        form.setWorkStyleType(estimate as WorkStyleArchetype);
      }
    }).catch(() => undefined);
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    next.delete('workStyleType');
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
    void Promise.all([listVisionAreas(token), listDreams(token), listGoals(token), listSteps(token), listTasks(token)]).then(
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
  }, [token, page, rowsPerPage, sort, debouncedSearch, filterSupportType, filterStatus, filterDreamId]);

  // A filter change can shrink the result below the current page, which would
  // otherwise leave the user staring at an empty page 3.
  function applyFilter(setFilter: (value: string) => void) {
    return (value: string) => {
      setFilter(value);
      setPage(0);
    };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (form.showIntegrityChecklist && form.flagged && !form.values.riskOverrideNote.trim()) {
      crud.setError(tr('This partner has one or more integrity concerns flagged. Record why you are proceeding anyway before moving them to Active.'));
      return false;
    }
    const success = await crud.save(form.toRequest());
    if (success) {
      form.clearAfterSave();
    }
    return success;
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
  async function handleMove(partner: Partner, nextStatus: PartnerStatus) {
    if (!token || partner.status === nextStatus) {
      return;
    }
    // A financial or technical partner's first move to Active needs the integrity check answered, which a drag
    // cannot collect: the edit form opens, set to Active, instead.
    const needsVetting = nextStatus === 'ACTIVE' && !partner.vettedAt
      && (partner.supportType === 'FINANCIAL' || partner.supportType === 'TECHNICAL');
    if (needsVetting) {
      startEdit(partner);
      form.setStatus('ACTIVE');
      return;
    }
    try {
      await updatePartner(token, partner.id, partnerRequestFrom(partner, nextStatus));
      await crud.reload();
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update partner status.'));
    }
  }

  // Shared by the table's action column and the board's cards, so both offer
  // the same row actions.
  function renderPartnerActions(partner: Partner) {
    return (
      <RowActionsMenu
        onEdit={() => startEdit(partner)}
        onArchive={() => void crud.archive(partner.id)}
        onRestore={() => void crud.restore(partner.id)}
        onDeletePermanently={() => void crud.permanentlyDelete(partner.id)}
        archived={partner.archived}
        extraActions={[
          { label: tr('View details'), onClick: () => navigate(`/partners/${partner.id}`) },
          // V44 (FR-20): log a call, message, meeting or email.
          ...(partner.archived ? [] : [{ label: tr('Log contact'), onClick: () => navigate(`/partners/${partner.id}?log=1`) }]),
          // V38.10: one live action at a time; its status is shown in the Next action column.
          // V42 (D-42-3): the next follow-up can be added once the current one is done.
          ...(actionIsOpen(partner.action) ? [] : [
            { label: tr('Add task'), onClick: () => setActing({ partner, kind: 'TASK' }) },
            { label: tr('Add step'), onClick: () => setActing({ partner, kind: 'STEP' }) },
          ]),
        ]}
        label={tr('Partner actions')}
      />
    );
  }

  // Column keys double as the server's sort fields, so they match Partner's JPA property names.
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
      sortValue: (partner) => partnerStage(partner.status),
      render: (partner) => tr(PARTNER_STAGE_LABELS[partnerStage(partner.status)]),
    },
    {
      // V80 (FR-80-14): where the help stands, in words.
      key: 'helpStatus',
      label: tr('Help'),
      render: (partner) => personHelpStatus(partner.id, personHelpers),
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
  const filtersNarrowing = Boolean(searchTerm || filterSupportType || filterStatus || filterDreamId);
  const showFirstRun = !crud.loading && crud.items.length === 0 && !filtersNarrowing;

  return (
    <SectionShell
      embedded={embedded}
      title={tr('Partners')}
      subtitle={tr('Track mentors, experts, advisors, and resources.')}
      actions={<Button type="button" onClick={() => setCreateOpen(true)}>{tr('Add partner')}</Button>}
    >
      <JourneyHeader page="partners" token={token} />
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Add partner')}
        createTitle={tr('Add partner')}
        editTitle={tr('Edit partner')}
        saving={crud.saving}
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        <PartnerFormFields key={crud.editingId ?? 'new'} form={form} visionAreas={visionAreas} dreams={dreams} goals={goals} steps={steps} tasks={tasks} />
      </CrudModalForm>
      {crud.loading && <Loading variant="table" />}
      {crud.error && <ErrorMessage message={crud.error} onRetry={() => void crud.reload()} />}
      <SummaryStrip
        chips={[
          { key: 'total', label: crud.items.length === 1 ? 'partner' : 'partners', count: crud.items.length },
          { key: 'to-contact', label: tr('to contact'), count: crud.items.filter((partner) => partner.status === 'TO_CONTACT').length, tone: 'warning', active: filterStatus === 'TO_CONTACT', onClick: () => setFilterStatus(filterStatus === 'TO_CONTACT' ? '' : 'TO_CONTACT') },
          { key: 'active', label: 'active', count: crud.items.filter((partner) => partner.status === 'ACTIVE').length, tone: 'positive', active: filterStatus === 'ACTIVE', onClick: () => setFilterStatus(filterStatus === 'ACTIVE' ? '' : 'ACTIVE') },
          { key: 'waiting', label: 'waiting', count: crud.items.filter((partner) => partner.status === 'WAITING').length, active: filterStatus === 'WAITING', onClick: () => setFilterStatus(filterStatus === 'WAITING' ? '' : 'WAITING') },
        ]}
      />
      {/* FR-70-06: search in view; the other filters behind "Filters". */}
      <FilterPanel activeCount={[filterSupportType, filterStatus, filterDreamId].filter(Boolean).length}
        lead={(
          <SearchBar
            value={searchTerm}
            onChange={(value) => {
              setSearchTerm(value);
              setPage(0);
            }}
            entityLabel="partners"
          />
        )}>
        <FilterSelect
          label={tr('Support Type')}
          value={filterSupportType}
          onChange={applyFilter(setFilterSupportType)}
          options={optionsFromLabels(partnerSupportTypeLabels)}
        />
        <FilterSelect
          label={tr('Status')}
          value={filterStatus}
          onChange={applyFilter(setFilterStatus)}
          options={optionsFromLabels(partnerStatusLabels)}
        />
        <FilterSelect
          label={tr('Dream')}
          value={filterDreamId}
          onChange={applyFilter(setFilterDreamId)}
          options={optionsFromEntities(dreams, (dream) => dream.title)}
        />
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      <div className="view-toggle-row">
        <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Partner view')} />
      </div>
      {showFirstRun && (
        <EmptyState
          headline={tr('No partners yet')}
          icon={PartnersIcon}
          action={<Button type="button" variant="secondary" onClick={() => setCreateOpen(true)}>{tr('Add your first partner')}</Button>}
        >
          {tr('Partners are the mentors, experts, and supporters who help unblock your work — link them to a dream, goal, step, or task.')}
        </EmptyState>
      )}
      {!showFirstRun && viewMode === 'board' && (
        // Partners are server-paged, so the board shows the currently loaded page.
        <StatusBoard
          boardKey="partners"
          items={crud.items}
          columns={Object.entries(partnerStatusLabels).map(([value, label]) => ({ value: value as PartnerStatus, label }))}
          statusOf={(partner) => partner.status}
          entityLabel="partners"
          onMove={(partner, nextStatus) => void handleMove(partner, nextStatus)}
          renderCard={(partner) => (
            <>
              <strong>{partner.name}</strong>
              <p><RecordCode code={partner.code} />{partner.role ? ` · ${partner.role}` : ''}{partner.organization ? ` · ${partner.organization}` : ''}</p>
              <div className="inline-meta">
                <span>{partnerSupportTypeLabels[partner.supportType]}</span>
              </div>
              {partner.action && <HelperActionSummary action={partner.action} />}
            </>
          )}
          cardActions={(partner) => renderPartnerActions(partner)}
        />
      )}
      {!showFirstRun && viewMode === 'list' && (
      <Card>
        <CardContent>
        <DataTable
          rows={crud.items}
          columns={columns}
          emptyMessage={
            searchTerm || filterSupportType || filterStatus || filterDreamId
              ? tr('No partners match these filters.')
              : tr('No partners yet.')
          }
          rowClassName={(partner) => (partner.archived ? 'row-archived' : '')}
          // V48 (FR-48-18): a card per partner on a phone.
          mobileCard={(partner) => (
            <div className="support-card">
              <div className="support-card__head">
                <button type="button" className="link-button support-card__title" onClick={() => drawer.open('partner', partner.id)}>{partner.name}</button>
                <span className="support-card__stage">{tr(PARTNER_STAGE_LABELS[partnerStage(partner.status)])}</span>
              </div>
              <p className="support-card__story">
                {[partnerSupportTypeLabels[partner.supportType], partner.role, partner.organization].filter(Boolean).join(' · ')}
              </p>
              <div className="support-card__next"><PartnerNextAction partner={partner} /></div>
              <div className="support-card__actions">{renderPartnerActions(partner)}</div>
            </div>
          )}
          serverPaging={{
            page,
            rowsPerPage,
            totalRows,
            onPageChange: setPage,
            onRowsPerPageChange: (nextRowsPerPage) => {
              setRowsPerPage(nextRowsPerPage);
              setPage(0);
            },
            onSortChange: (key, direction) => {
              setSort(`${key},${direction}`);
              setPage(0);
            },
          }}
          selection={{
            selectedIds,
            onChange: setSelectedIds,
            rowLabel: (partner) => partner.name,
            actions: (
              <BulkArchiveAction
                selectedIds={selectedIds}
                items={crud.items}
                entityLabel={tr('partner(s)')}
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
      {profiles.length > 0 && (
        <Card>
          <CardHeader
            title={tr('Ideal partner profiles')}
            subheader={tr('The partners your steps still need — defined on the Steps page, recruited from here')}
          />
          <CardContent>
            <div className="stack-list">
              {profiles.map((profile) => {
                const step = steps.find((candidate) => candidate.id === profile.stepId);
                return (
                  <article className="list-card" key={profile.id}>
                    <strong>{step ? step.title : tr('Step #{id}', { id: profile.stepId })}</strong>
                    {profile.requiredExperience && <p>{tr('Experience: {text}', { text: profile.requiredExperience })}</p>}
                    {profile.characterTraits && <p>{tr('Traits: {text}', { text: profile.characterTraits })}</p>}
                    {profile.motivation && <p>{tr('Motivation: {text}', { text: profile.motivation })}</p>}
                    {profile.offerInReturn && <p>{tr('In return: {text}', { text: profile.offerInReturn })}</p>}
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
          stepHint={tr('A step of its own. If the partner is linked to a step in that goal, it goes just before it.')}
          followText={tr('The partner status follows it: Contacted once it is in progress, Active when it is completed.')}
          onClose={() => setActing(null)}
          submit={async (request) => {
            await convert({ ...request, sourceType: 'PARTNER', sourceId: acting.partner.id }, acting.partner.name);
            setActing(null);
          }}
        />
      )}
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

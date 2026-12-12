import { FormEvent, useEffect, useState } from 'react';
import { FollowUpHistoryButton, followUpsBySource } from '../components/follow-ups/FollowUpHistory';
import { useFollowUps } from '../hooks/useFollowUps';
import { suggestForPartner } from '../utils/nextActionSuggestion';
import { useConvertToNextAction } from '../hooks/useConvertToNextAction';
import { RecordCode } from '../components/common/RecordCode';
import { Handshake } from 'lucide-react';
import { useNavigate } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listIdealPartnerProfiles } from '../api/idealPartnerProfileApi';
import { listGoals } from '../api/goalApi';
import { archivePartner, permanentlyDeletePartner, createPartner, getPartner, listPartners, restorePartner, updatePartner } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { StatusBoard } from '../components/common/StatusBoard';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { useAuth } from '../context/AuthContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useSearchParams } from 'react-router';
import { useUrlFilter } from '../hooks/useUrlFilter';
import type { Dream, Goal, IdealPartnerProfile, OfferType, Partner, PartnerMotivator, PartnerRequest, PartnerStatus, PartnerSupportType, TaskItem, VisionArea, VisionStep, WorkStyleArchetype } from '../types/vision';
import {
  INTEGRITY_CHECKLIST_QUESTIONS, offerTypeLabels, partnerMotivatorLabels, partnerStatusLabels,
  partnerSupportTypeLabels, type IntegrityFlagKey,
} from '../utils/enumLabels';
import { workStyleArchetypeLabels } from '../utils/workStyleAssessment';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';

// FR-50.1: unchecked by default — "no concerns flagged" is the common case.
const EMPTY_INTEGRITY_FLAGS: Record<IntegrityFlagKey, boolean> = {
  flagDishonesty: false,
  flagAnger: false,
  flagPoorJudgment: false,
  flagOutsizedReward: false,
  flagFlatteryPressure: false,
  flagGossip: false,
  flagDisregardBoundaries: false,
};

const SUPPORT_TYPES: PartnerSupportType[] = ['MENTOR', 'EXPERT', 'ADVISOR', 'COLLEAGUE', 'FINANCIAL', 'TECHNICAL', 'EMOTIONAL', 'OTHER'];

export function PartnersPage() {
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

  // Opened by the command palette / 'n' shortcut (FR-29), or by FR-59.4's
  // completion nudge with a Dream/Goal to pre-link; params stripped so a
  // refresh doesn't reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'partner') {
      return;
    }
    const dreamId = searchParams.get('relatedDreamId');
    if (dreamId) {
      setRelatedDreamId(dreamId);
    }
    const goalId = searchParams.get('relatedGoalId');
    if (goalId) {
      setRelatedGoalId(goalId);
    }
    // V15 (AH-FR-35): "Add a partner" from an obstacle suggests the support type, with status To Contact.
    const prefillSupport = searchParams.get('supportType');
    if (prefillSupport && SUPPORT_TYPES.includes(prefillSupport as PartnerSupportType)) {
      setSupportType(prefillSupport as PartnerSupportType);
    }
    const prefillStatus = searchParams.get('status');
    if (prefillStatus === 'TO_CONTACT') {
      setStatus('TO_CONTACT');
    }
    setCreateOpen(true);
    const next = new URLSearchParams(searchParams);
    for (const key of ['create', 'relatedDreamId', 'relatedGoalId', 'supportType', 'status']) {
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
        setWorkStyleType(estimate as WorkStyleArchetype);
      }
    }).catch(() => undefined);
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    next.delete('workStyleType');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, token]);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [strength, setStrength] = useState('');
  const [supportType, setSupportType] = useState<PartnerSupportType>('MENTOR');
  const [offerType, setOfferType] = useState<OfferType | ''>('');
  const [status, setStatus] = useState<PartnerStatus>('TO_CONTACT');
  // Wanted-partner profiles defined on steps (FR-15.1), shown here so
  // recruitment starts from what's actually needed.
  const [profiles, setProfiles] = useState<IdealPartnerProfile[]>([]);
  const [relatedVisionAreaId, setRelatedVisionAreaId] = useState('');
  const [relatedDreamId, setRelatedDreamId] = useState('');
  const [relatedGoalId, setRelatedGoalId] = useState('');
  const [relatedStepId, setRelatedStepId] = useState('');
  const [relatedTaskId, setRelatedTaskId] = useState('');
  const [notes, setNotes] = useState('');
  const [primaryMotivator, setPrimaryMotivator] = useState<PartnerMotivator | ''>('');
  const [workStyleType, setWorkStyleType] = useState<WorkStyleArchetype | ''>('');
  const [integrityFlags, setIntegrityFlags] = useState<Record<IntegrityFlagKey, boolean>>(EMPTY_INTEGRITY_FLAGS);
  const [riskOverrideNote, setRiskOverrideNote] = useState('');
  // FR-50.2: null until the BR-39 gate has cleared for the partner being
  // edited (or when creating a new one) — that's when the checklist below
  // is shown; once vetted, it never re-fires.
  const [editingVettedAt, setEditingVettedAt] = useState<string | null>(null);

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

  // FR-50.2: the checklist only applies the first time a FINANCIAL/TECHNICAL
  // partner moves to Active — once vetted (editingVettedAt set), it never
  // re-fires, matching BR-39's "does not re-apply" behavior.
  const showIntegrityChecklist = !editingVettedAt
    && status === 'ACTIVE'
    && (supportType === 'FINANCIAL' || supportType === 'TECHNICAL');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const anyFlagChecked = INTEGRITY_CHECKLIST_QUESTIONS.some((question) => integrityFlags[question.key]);
    if (showIntegrityChecklist && anyFlagChecked && !riskOverrideNote.trim()) {
      crud.setError(tr('This partner has one or more integrity concerns flagged. Record why you are proceeding anyway before moving them to Active.'));
      return false;
    }
    const success = await crud.save({
      name,
      role,
      organization,
      email: email || undefined,
      phone: phone || undefined,
      strength,
      supportType,
      offerType: offerType || undefined,
      status,
      relatedVisionAreaId: optionalNumber(relatedVisionAreaId),
      relatedDreamId: optionalNumber(relatedDreamId),
      relatedGoalId: optionalNumber(relatedGoalId),
      relatedStepId: optionalNumber(relatedStepId),
      relatedTaskId: optionalNumber(relatedTaskId),
      notes,
      primaryMotivator: primaryMotivator || undefined,
      flagDishonesty: integrityFlags.flagDishonesty,
      flagAnger: integrityFlags.flagAnger,
      flagPoorJudgment: integrityFlags.flagPoorJudgment,
      flagOutsizedReward: integrityFlags.flagOutsizedReward,
      flagFlatteryPressure: integrityFlags.flagFlatteryPressure,
      flagGossip: integrityFlags.flagGossip,
      flagDisregardBoundaries: integrityFlags.flagDisregardBoundaries,
      riskOverrideNote: riskOverrideNote || undefined,
      workStyleType: workStyleType || undefined,
    });
    if (success) {
      setName('');
      setRole('');
      setOrganization('');
      setEmail('');
      setPhone('');
      setStrength('');
      setNotes('');
      setPrimaryMotivator('');
      setIntegrityFlags(EMPTY_INTEGRITY_FLAGS);
      setRiskOverrideNote('');
      setWorkStyleType('');
    }
    return success;
  }

  function startEdit(partner: Partner) {
    crud.startEdit(partner.id);
    setName(partner.name);
    setRole(partner.role ?? '');
    setOrganization(partner.organization ?? '');
    setEmail(partner.email ?? '');
    setPhone(partner.phone ?? '');
    setStrength(partner.strength ?? '');
    setSupportType(partner.supportType);
    setOfferType(partner.offerType ?? '');
    setStatus(partner.status);
    setRelatedVisionAreaId(partner.relatedVisionAreaId ? String(partner.relatedVisionAreaId) : '');
    setRelatedDreamId(partner.relatedDreamId ? String(partner.relatedDreamId) : '');
    setRelatedGoalId(partner.relatedGoalId ? String(partner.relatedGoalId) : '');
    setRelatedStepId(partner.relatedStepId ? String(partner.relatedStepId) : '');
    setRelatedTaskId(partner.relatedTaskId ? String(partner.relatedTaskId) : '');
    setNotes(partner.notes ?? '');
    setPrimaryMotivator(partner.primaryMotivator ?? '');
    setIntegrityFlags({
      flagDishonesty: Boolean(partner.flagDishonesty),
      flagAnger: Boolean(partner.flagAnger),
      flagPoorJudgment: Boolean(partner.flagPoorJudgment),
      flagOutsizedReward: Boolean(partner.flagOutsizedReward),
      flagFlatteryPressure: Boolean(partner.flagFlatteryPressure),
      flagGossip: Boolean(partner.flagGossip),
      flagDisregardBoundaries: Boolean(partner.flagDisregardBoundaries),
    });
    setRiskOverrideNote(partner.riskOverrideNote ?? '');
    setEditingVettedAt(partner.vettedAt ?? null);
    setWorkStyleType(partner.workStyleType ?? '');
  }

  function cancelEdit() {
    crud.cancelEdit();
    setName('');
    setRole('');
    setOrganization('');
    setEmail('');
    setPhone('');
    setStrength('');
    setSupportType('MENTOR');
    setOfferType('');
    setStatus('TO_CONTACT');
    setRelatedVisionAreaId('');
    setRelatedDreamId('');
    setRelatedGoalId('');
    setRelatedStepId('');
    setRelatedTaskId('');
    setNotes('');
    setPrimaryMotivator('');
    setIntegrityFlags(EMPTY_INTEGRITY_FLAGS);
    setRiskOverrideNote('');
    setEditingVettedAt(null);
    setWorkStyleType('');
  }

  // Board drag/dropdown move. There is no status PATCH endpoint for partners,
  // so the move sends a full update built from the loaded entity.
  async function handleMove(partner: Partner, nextStatus: PartnerStatus) {
    if (!token || partner.status === nextStatus) {
      return;
    }
    // FR-50.2: a FINANCIAL/TECHNICAL partner's first move to Active needs the
    // checklist answered, which a silent drag can't collect — open the edit
    // form (pre-set to Active) instead of completing the move directly.
    const needsVetting = nextStatus === 'ACTIVE' && !partner.vettedAt
      && (partner.supportType === 'FINANCIAL' || partner.supportType === 'TECHNICAL');
    if (needsVetting) {
      startEdit(partner);
      setStatus('ACTIVE');
      return;
    }
    try {
      await updatePartner(token, partner.id, {
        name: partner.name,
        role: partner.role,
        organization: partner.organization,
        email: partner.email,
        phone: partner.phone,
        strength: partner.strength,
        supportType: partner.supportType,
        offerType: partner.offerType ?? undefined,
        relatedVisionAreaId: partner.relatedVisionAreaId,
        relatedDreamId: partner.relatedDreamId,
        relatedGoalId: partner.relatedGoalId,
        relatedStepId: partner.relatedStepId,
        relatedTaskId: partner.relatedTaskId,
        status: nextStatus,
        notes: partner.notes,
        primaryMotivator: partner.primaryMotivator ?? undefined,
        flagDishonesty: partner.flagDishonesty,
        flagAnger: partner.flagAnger,
        flagPoorJudgment: partner.flagPoorJudgment,
        flagOutsizedReward: partner.flagOutsizedReward,
        flagFlatteryPressure: partner.flagFlatteryPressure,
        flagGossip: partner.flagGossip,
        flagDisregardBoundaries: partner.flagDisregardBoundaries,
        riskOverrideNote: partner.riskOverrideNote,
        workStyleType: partner.workStyleType ?? undefined,
      });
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
    { key: 'code', label: tr('Code'), sortValue: (partner) => partner.code, sx: { fontSize: 'var(--font-caption)', color: 'var(--text-label)' }, render: (partner) => <RecordCode code={partner.code} /> },
    { key: 'name', label: tr('Name'), sortValue: (partner) => partner.name, sx: { fontWeight: 500 }, render: (partner) => partner.name },
    {
      key: 'supportType',
      label: tr('Support'),
      sortValue: (partner) => partner.supportType,
      render: (partner) => partnerSupportTypeLabels[partner.supportType],
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (partner) => partner.status,
      render: (partner) => <StatusBadge status={partner.status} />,
    },
    {
      // V38.10: the task or step acting on this partner, with its status and progress.
      key: 'nextAction',
      label: tr('Next action'),
      // V44 (FR-33): a partner still being approached with nothing planned says so.
      render: (partner) => (
        <>
          {actionIsOpen(partner.action) ? <HelperActionSummary action={partner.action!} />
            : partnerHasNoNextAction(partner) ? <span className="no-next-action">{tr('No next action')}</span>
            : partner.action ? <HelperActionSummary action={partner.action} /> : '—'}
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

  const formFields = (
    <>
      <label>
        {tr('Name')}
        <Input value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
      </label>
      <label>
        {tr('Role')}
        <Input value={role} onChange={(event) => setRole(event.target.value)} />
      </label>
      <label>
        {tr('Organization')}
        <Input value={organization} onChange={(event) => setOrganization(event.target.value)} />
      </label>
      <label>
        {tr('Email')}
        <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      <label>
        {tr('Phone')}
        <Input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      <label>
        {tr('Support Type')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Support Type" }} value={supportType} onChange={(event) => setSupportType(event.target.value as PartnerSupportType)}>
            {(['MENTOR', 'EXPERT', 'ADVISOR', 'COLLEAGUE', 'FINANCIAL', 'TECHNICAL', 'EMOTIONAL', 'OTHER'] as const).map((value) => (
              <MenuItem value={value} key={value}>{partnerSupportTypeLabels[value]}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Offer Type')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Offer Type" }} displayEmpty value={offerType} onChange={(event) => setOfferType(event.target.value as OfferType | '')}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {(['MONEY', 'SHARED_VISION', 'RECOGNITION', 'EXPERIENCE', 'OTHER'] as const).map((value) => (
              <MenuItem value={value} key={value}>{offerTypeLabels[value]}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <span className="field-hint">{tr('What this partner most likely responds to in exchange for their help.')}</span>
      </label>
      <label>
        {tr('Primary Motivator')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Primary Motivator" }} displayEmpty value={primaryMotivator} onChange={(event) => setPrimaryMotivator(event.target.value as PartnerMotivator | '')}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {(['FINANCIAL_GAIN', 'AVOIDING_LOSS', 'SHARED_VISION', 'RECOGNITION', 'OTHER'] as const).map((value) => (
              <MenuItem value={value} key={value}>{partnerMotivatorLabels[value]}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <span className="field-hint">{tr('What drives this partner, as distinct from what you\'re offering them.')}</span>
      </label>
      <label>
        {tr('Work Style')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Work Style" }} displayEmpty value={workStyleType} onChange={(event) => setWorkStyleType(event.target.value as WorkStyleArchetype | '')}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {(['DRIVER', 'CONNECTOR', 'STEADIER', 'PLANNER'] as const).map((value) => (
              <MenuItem value={value} key={value}>{workStyleArchetypeLabels[value]}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <span className="field-hint">{tr('Your own estimate of their style (FR-49.3) — not a self-report from them.')}</span>
      </label>
      <label>
        {tr('Status')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Status" }} value={status} onChange={(event) => setStatus(event.target.value as PartnerStatus)}>
            {(['TO_CONTACT', 'CONTACTED', 'AGREED', 'ACTIVE', 'WAITING', 'DECLINED', 'COMPLETED'] as const).map((value) => (
              <MenuItem value={value} key={value}>{partnerStatusLabels[value]}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </label>
      {showIntegrityChecklist && (
        <div className="field-full diligence-checklist">
          <strong>{tr('Before you move this partner to Active…')}</strong>
          <p>
            {tr('Check anything that concerns you. If nothing does, moving to Active needs no extra step. If something does, you\'ll need to record why you\'re proceeding anyway.')}
          </p>
          {INTEGRITY_CHECKLIST_QUESTIONS.map((question) => (
            <div className="diligence-row" key={question.key}>
              <span>{question.label}</span>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={integrityFlags[question.key] ? 'yes' : 'no'}
                onChange={(_event, value) => setIntegrityFlags((current) => ({
                  ...current,
                  [question.key]: value === 'yes',
                }))}
                aria-label={question.label}
              >
                <ToggleButton value="no">{tr('No concern')}</ToggleButton>
                <ToggleButton value="yes">{tr('Flag it')}</ToggleButton>
              </ToggleButtonGroup>
            </div>
          ))}
          <label>
            Why proceed anyway (required only if something is flagged above)
            <Textarea value={riskOverrideNote} onChange={(event) => setRiskOverrideNote(event.target.value)} />
          </label>
        </div>
      )}
      <label>
        {tr('Vision Area')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Vision Area" }} displayEmpty value={relatedVisionAreaId} onChange={(event) => setRelatedVisionAreaId(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {visionAreas.map((area) => <MenuItem value={String(area.id)} key={area.id}>{area.name}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Dream')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Dream" }} displayEmpty value={relatedDreamId} onChange={(event) => setRelatedDreamId(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {dreams.map((dream) => <MenuItem value={String(dream.id)} key={dream.id}>{dream.title}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Goal')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Goal" }} displayEmpty value={relatedGoalId} onChange={(event) => setRelatedGoalId(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {goals.map((goal) => <MenuItem value={String(goal.id)} key={goal.id}>{goal.title}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Step')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Step" }} displayEmpty value={relatedStepId} onChange={(event) => setRelatedStepId(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {steps.map((step) => <MenuItem value={String(step.id)} key={step.id}>{step.title}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Task')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': "Task" }} displayEmpty value={relatedTaskId} onChange={(event) => setRelatedTaskId(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {tasks.map((task) => <MenuItem value={String(task.id)} key={task.id}>{task.title}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label>
        {tr('Strength')}
        <Input value={strength} onChange={(event) => setStrength(event.target.value)} />
      </label>
      <label className="field-full">
        {tr('Notes')}
        <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
      </label>
    </>
  );

  // A first-run page shows one clear invitation instead of an empty table;
  // once a search or filter is narrowing the list, the table's own "no
  // matches" row explains the emptiness better than this would.
  const filtersNarrowing = Boolean(searchTerm || filterSupportType || filterStatus || filterDreamId);
  const showFirstRun = !crud.loading && crud.items.length === 0 && !filtersNarrowing;

  return (
    <PageSection
      title={tr('Partners')}
      subtitle={tr('Track mentors, experts, advisors, and resources.')}
      actions={<Button type="button" onClick={() => setCreateOpen(true)}>{tr('Create partner')}</Button>}
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Create partner')}
        editTitle="Edit Partner"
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
          { key: 'total', label: crud.items.length === 1 ? 'partner' : 'partners', count: crud.items.length },
          { key: 'to-contact', label: tr('to contact'), count: crud.items.filter((partner) => partner.status === 'TO_CONTACT').length, tone: 'warning', active: filterStatus === 'TO_CONTACT', onClick: () => setFilterStatus(filterStatus === 'TO_CONTACT' ? '' : 'TO_CONTACT') },
          { key: 'active', label: 'active', count: crud.items.filter((partner) => partner.status === 'ACTIVE').length, tone: 'positive', active: filterStatus === 'ACTIVE', onClick: () => setFilterStatus(filterStatus === 'ACTIVE' ? '' : 'ACTIVE') },
          { key: 'waiting', label: 'waiting', count: crud.items.filter((partner) => partner.status === 'WAITING').length, active: filterStatus === 'WAITING', onClick: () => setFilterStatus(filterStatus === 'WAITING' ? '' : 'WAITING') },
        ]}
      />
      <FilterPanel activeCount={[searchTerm, filterSupportType, filterStatus, filterDreamId].filter(Boolean).length}>
        <SearchBar
          value={searchTerm}
          onChange={(value) => {
            setSearchTerm(value);
            setPage(0);
          }}
          entityLabel="partners"
        />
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
          icon={Handshake}
          action={<Button type="button" onClick={() => setCreateOpen(true)}>{tr('Add your first partner')}</Button>}
        >
          {tr('Partners are the mentors, experts, and supporters who help unblock your work — link them to a dream, goal, step, or task.')}
        </EmptyState>
      )}
      {!showFirstRun && viewMode === 'board' && (
        // Partners are server-paged, so the board shows the currently loaded page.
        <StatusBoard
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
    </PageSection>
  );
}

/** V44 (FR-33): a partner still to contact, contacted or waiting, with no open next action. */
export function partnerHasNoNextAction(partner: Partner): boolean {
  return !partner.archived && ['TO_CONTACT', 'CONTACTED', 'WAITING'].includes(partner.status) && !actionIsOpen(partner.action);
}

function optionalNumber(value: string) {
  return value ? Number(value) : undefined;
}

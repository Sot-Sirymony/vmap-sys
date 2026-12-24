import { FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { archiveVisionArea, permanentlyDeleteVisionArea, createVisionArea, getVisionAreaArchiveImpact, listVisionAreas, reorderVisionAreas, restoreVisionArea, updateVisionArea, updateVisionAreaStatus } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { VisionAreasIcon } from '../components/common/concept-icons';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { EmptyState } from '../components/common/EmptyState';
import { VisionAreaWizard } from '../components/forms/VisionAreaWizard';
import { DataTable, type PhoneCardTools } from '../components/common/DataTable';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromLabels } from '../components/common/FilterSelect';
import { Field } from '../components/common/Field';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBoard } from '../components/common/StatusBoard';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { AiVisionAreaAssistant } from '../components/ai/AiStartAssistant';
import { areaColumns } from '../components/vision-areas/areaColumns';
import { AreaNumbersError } from '../components/vision-areas/AreaNumberParts';
import { VisionAreaBoardCard } from '../components/vision-areas/VisionAreaBoardCard';
import { areaDreamsPath } from '../components/vision-areas/VisionAreaNameCell';
import { VisionAreaPhoneCard } from '../components/vision-areas/VisionAreaPhoneCard';
import { useAuth } from '../context/AuthContext';
import { knownNumbers, useAreaNumbers } from '../hooks/useAreaNumbers';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { useParentFirst } from '../hooks/useParentFirst';
import { thenFrom } from '../utils/planChain';
import { useStoredState } from '../hooks/useStoredState';
import { useUrlFilter, useUrlFilterBatch, useUrlFlag } from '../hooks/useUrlFilter';
import type { LifecycleStatus, Priority, VisionArea, VisionAreaRequest } from '../types/vision';
import { lifecycleStatusLabels, priorityLabels } from '../utils/enumLabels';
import { matchesSearch } from '../utils/search';
import { letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';

// FR-95-28, FR-95-29: "Archived" is not a status to choose. Only the Archive action archives.
const chosenStatuses = Object.entries(lifecycleStatusLabels)
  .filter(([value]) => value !== 'ARCHIVED')
  .map(([value, label]) => ({ value: value as LifecycleStatus, label }));
const archivedColumn = { value: 'ARCHIVED' as LifecycleStatus, label: lifecycleStatusLabels.ARCHIVED };

/** The board neither archives nor restores (FR-95-29). */
function canMoveOnBoard(area: VisionArea, nextStatus: LifecycleStatus) {
  return area.status !== 'ARCHIVED' && nextStatus !== 'ARCHIVED';
}

/** The word "Archived" without the archiving: set by hand before V95 (L-3, FR-95-30). */
function isHalfArchived(area: VisionArea) {
  return !area.archived && area.status === 'ARCHIVED';
}

export function VisionAreasPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const areaNumbers = useAreaNumbers(token);
  const { numbersOf } = areaNumbers;
  const crud = useCrudEntity<VisionArea, VisionAreaRequest>({
    token,
    entityLabel: 'vision areas',
    // FR-95-14: every action on this page loads the areas again, and the numbers with them.
    list: (activeToken, includeArchived) => {
      const areas = listVisionAreas(activeToken, includeArchived);
      void areaNumbers.load(areas);
      return areas;
    },
    create: createVisionArea,
    update: updateVisionArea,
    archive: archiveVisionArea,
    permanentlyDelete: permanentlyDeleteVisionArea,
    restore: restoreVisionArea,
  });
  // FR-33.2: creation goes through the setup wizard by default; the flat
  // form remains for edits and for "skip the guide".
  const [wizardOpen, setWizardOpen] = useState(false);
  const [flatCreateOpen, setFlatCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  // V99 (FR-99-22): after the area that a dream was waiting for, the dream's form opens.
  const parentFirst = useParentFirst('area', {});

  // The step-by-step guide is for first-timers only — once someone already
  // has a vision area, they know the drill and the flat form is faster.
  function openCreateFlow() {
    if (crud.items.length > 0) {
      setFlatCreateOpen(true);
    } else {
      setWizardOpen(true);
    }
  }

  // Arrived from the dashboard's getting-started checklist: open the guide
  // (new users) or the flat form (returning users), then strip the param so
  // a refresh doesn't reopen it. Waits for the list to load first so an
  // existing user's areas aren't still empty when the decision is made.
  useEffect(() => {
    if (searchParams.get('create') !== 'area' || crud.loading) {
      return;
    }
    if (thenFrom(searchParams).length > 0) {
      setFlatCreateOpen(true);
    } else {
      openCreateFlow();
    }
    const next = new URLSearchParams(searchParams);
    next.delete('create');
    next.delete('then');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, crud.loading]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visionStatement, setVisionStatement] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [letterRank, setLetterRank] = useState('');
  const [status, setStatus] = useState<LifecycleStatus>('ACTIVE');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  // FR-95-21: in the address, as on Dreams, so a filtered list survives a reload and can be saved.
  const [filterPriority, setFilterPriority] = useUrlFilter('priority');
  const [filterLetterRank, setFilterLetterRank] = useUrlFilter('letterRank');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  const [filterOverdue, setFilterOverdue] = useUrlFlag('overdue');
  const [filterEmpty, setFilterEmpty] = useUrlFlag('empty');
  const setFilters = useUrlFilterBatch();
  const [viewMode, setViewMode] = useStoredState<ViewMode>('vms-view-vision-areas', 'list');
  useEffect(() => {
    void crud.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // The newest list, for a reorder that is undone from a toast after the list has changed.
  const areasRef = useRef(crud.items);
  useEffect(() => {
    areasRef.current = crud.items;
  }, [crud.items]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const success = await crud.save({ name, description, visionStatement, priority, letterRank: letterRank || undefined, status });
    if (success) {
      setName('');
      setDescription('');
      setVisionStatement('');
      setLetterRank('');
    }
    return success;
  }

  function startEdit(area: VisionArea) {
    crud.startEdit(area.id);
    setName(area.name);
    setDescription(area.description ?? '');
    setVisionStatement(area.visionStatement ?? '');
    setPriority(area.priority);
    setLetterRank(area.letterRank ?? '');
    setStatus(area.status);
  }

  function cancelEdit() {
    crud.cancelEdit();
    setName('');
    setDescription('');
    setVisionStatement('');
    setPriority('HIGH');
    setLetterRank('');
    setStatus('ACTIVE');
  }

  // Board drag/dropdown move (FR-95-31): only the status is sent.
  async function handleMove(area: VisionArea, nextStatus: LifecycleStatus) {
    if (!token || area.status === nextStatus || !canMoveOnBoard(area, nextStatus)) {
      return;
    }
    try {
      await updateVisionAreaStatus(token, area.id, nextStatus);
      await crud.reload();
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update vision area status.'));
    }
  }

  // Drag-and-drop reorder (List view only, see DataTableReorder): siblings
  // are every non-archived area, ordered by its current position.
  async function handleReorderAreas(draggedId: number, targetId: number) {
    if (!token) {
      return;
    }
    const orderedIds = areasRef.current
      .filter((area) => !area.archived)
      .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id)
      .map((area) => area.id);
    const fromIndex = orderedIds.indexOf(draggedId);
    const toIndex = orderedIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) {
      return;
    }
    const nextOrder = [...orderedIds];
    nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, draggedId);
    try {
      await reorderVisionAreas(token, nextOrder);
      await crud.reload();
    } catch (reorderError) {
      crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder vision areas.'));
    }
  }

  async function archiveImpactMessage(area: VisionArea) {
    if (!token) {
      return tr('Archive this vision area?');
    }
    const impact = await getVisionAreaArchiveImpact(token, area.id);
    // FR-95-33: "1 dream", "3 dreams", never "dream(s)".
    return tr('Archiving "{title}" also archives {dreams}, {goals}, {steps} and {tasks}. Everything can be restored later with "Show archived".', {
      title: area.name,
      dreams: impact.dreams === 1 ? tr('1 dream') : tr('{count} dreams', { count: impact.dreams }),
      goals: impact.goals === 1 ? tr('1 goal') : tr('{count} goals', { count: impact.goals }),
      steps: impact.steps === 1 ? tr('1 step') : tr('{count} steps', { count: impact.steps }),
      tasks: impact.tasks === 1 ? tr('1 task') : tr('{count} tasks', { count: impact.tasks }),
    });
  }

  const hasOverdueDreams = (area: VisionArea) => (knownNumbers(numbersOf(area))?.overdueDreams ?? 0) > 0;
  const hasNoDreams = (area: VisionArea) => knownNumbers(numbersOf(area))?.dreams === 0;

  const filteredAreas = crud.items.filter((area) => {
    if (filterPriority && area.priority !== filterPriority) {
      return false;
    }
    if (filterLetterRank && area.letterRank !== filterLetterRank) {
      return false;
    }
    if (filterStatus && area.status !== filterStatus) {
      return false;
    }
    // FR-95-22: numbers that are not known match neither filter.
    if (filterOverdue && !hasOverdueDreams(area)) {
      return false;
    }
    if (filterEmpty && !hasNoDreams(area)) {
      return false;
    }
    return matchesSearch(searchTerm, area.code, area.name, area.description, area.visionStatement);
  });

  const activeFilters = [searchTerm, filterPriority, filterLetterRank, filterStatus, filterOverdue, filterEmpty].filter(Boolean).length;
  const hasFilters = activeFilters > 0;
  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !hasFilters;
  // "Nothing matches" would be a guess while the numbers these filters need are on their way.
  const waitingForNumbers = (filterOverdue || filterEmpty) && areaNumbers.loading && filteredAreas.length === 0;

  function clearFilters() {
    setSearchTerm('');
    setFilters({ priority: '', letterRank: '', status: '', overdue: '', empty: '' });
  }

  // FR-95-19: the chips never count archived areas.
  const liveAreas = crud.items.filter((area) => !area.archived);
  const countStatus = (value: LifecycleStatus) => liveAreas.filter((area) => area.status === value).length;
  const toggleStatus = (value: LifecycleStatus) => setFilterStatus(filterStatus === value ? '' : value);

  // FR-57.4-style: only letters actually in use are offered, so the dropdown
  // doesn't show 26 mostly-empty options.
  const isLive = (id: number) => liveAreas.some((area) => area.id === id);

  const letterRankOptions = letterRankFilterOptions(crud.items);

  // Shared by the table, the phone cards and the board, so all offer the same
  // row actions. A phone card adds Move up and Move down (FR-95-26).
  function renderAreaActions(area: VisionArea, moveActions: PhoneCardTools['moveActions'] = []) {
    return (
      <RowActionsMenu
        onEdit={() => startEdit(area)}
        onArchive={() => crud.archive(area.id)}
        onRestore={() => void crud.restore(area.id)}
        onDeletePermanently={() => crud.permanentlyDelete(area.id)}
        archived={area.archived}
        confirmArchive={() => archiveImpactMessage(area)}
        extraActions={[
          { label: tr('View dreams'), onClick: () => navigate(areaDreamsPath(area.id)) },
          { label: tr('Add dream'), onClick: () => navigate(`/dreams?create=dream&parent=${area.id}`) },
          // V31 v1 (DC-FR-02): the Dream Coach with this area already chosen.
          { label: tr('Plan a dream in this area'), onClick: () => navigate(`/plan/new?areaId=${area.id}`) },
          ...moveActions,
        ]}
        label={tr('Vision area actions')}
      />
    );
  }

  const editedArea = crud.items.find((area) => area.id === crud.editingId);
  const editsHalfArchived = editedArea !== undefined && isHalfArchived(editedArea);
  const hiddenOnBoard = crud.showArchived ? 0 : filteredAreas.filter(isHalfArchived).length;

  const formFields = (
    <>
      <Field name="name">
        {tr('Name')}
        <Input value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
      </Field>
      <Field name="priority">
        {tr('Priority')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
            <MenuItem value="LOW">{tr('Low')}</MenuItem>
            <MenuItem value="MEDIUM">{tr('Medium')}</MenuItem>
            <MenuItem value="HIGH">{tr('High')}</MenuItem>
            <MenuItem value="CRITICAL">{tr('Critical')}</MenuItem>
          </Select>
        </FormControl>
      </Field>
      <Field name="letterRank">
        {tr('Rank')}
        <Input
          value={letterRank}
          onChange={(event) => setLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
          placeholder={tr('e.g. A')}
          maxLength={1}
        />
        <span className="field-hint">
          {tr('Optional. A, B, C… — assigned after listing everything, to mark which areas come first. Ties are fine; nothing enforces a unique order.')}
        </span>
      </Field>
      <Field name="status">
        {tr('Status')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={status} onChange={(event) => setStatus(event.target.value as LifecycleStatus)}>
            {chosenStatuses.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
            {/* FR-95-30: shown as the current value of a half-archived area, never offered. */}
            {editsHalfArchived && <MenuItem value="ARCHIVED" disabled>{archivedColumn.label}</MenuItem>}
          </Select>
        </FormControl>
        {editsHalfArchived && (
          <span className="field-hint">{tr('This area is not fully archived. Choose another status, or use Archive in the row menu.')}</span>
        )}
      </Field>
      <Field name="visionStatement" className="field-full">
        {tr('Vision Statement')}
        <Textarea value={visionStatement} onChange={(event) => setVisionStatement(event.target.value)} />
        <span className="field-hint">
          {tr('What does this area look like when it\'s going well? Optional, but writing it down first makes the dreams underneath it easier to judge.')}
        </span>
      </Field>
      <Field name="description" className="field-full">
        {tr('Description')}
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
    </>
  );

  return (
    <PageSection
      title={tr('Vision Areas')}
      subtitle={tr('Organize the major areas of life or work.')}
      actions={<Button type="button" onClick={openCreateFlow}>{tr('Create vision area')}</Button>}
      phoneCompact
    >
      <CrudModalForm
        editing={crud.editingId !== null}
        createLabel={tr('Create vision area')}
        editTitle={tr('Edit Vision Area')}
        createTitle={tr('Create Vision Area')}
        form={crud.form}
        creating={flatCreateOpen}
        onCreatingChange={setFlatCreateOpen}
        onCreated={parentFirst.comeBack}
        onCancelCreate={parentFirst.forget}
        hideTrigger
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </CrudModalForm>
      {wizardOpen && (
        <VisionAreaWizard
          token={token ?? ''}
          existingNames={crud.items.filter((area) => !area.archived).map((area) => area.name)}
          onClose={() => setWizardOpen(false)}
          onSkip={() => {
            setWizardOpen(false);
            setFlatCreateOpen(true);
          }}
          onCreated={() => void crud.reload()}
        />
      )}
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      {token && <AiVisionAreaAssistant token={token} onDataChange={() => crud.reload()} />}
      <SummaryStrip
        chips={[
          { key: 'total', label: liveAreas.length === 1 ? 'vision area' : 'vision areas', count: liveAreas.length },
          { key: 'overdue', label: 'with overdue dreams', count: liveAreas.filter(hasOverdueDreams).length, tone: 'critical', active: filterOverdue, onClick: () => setFilterOverdue(!filterOverdue) },
          { key: 'empty', label: 'without dreams', count: liveAreas.filter(hasNoDreams).length, tone: 'warning', active: filterEmpty, onClick: () => setFilterEmpty(!filterEmpty) },
          { key: 'active', label: 'active', count: countStatus('ACTIVE'), active: filterStatus === 'ACTIVE', onClick: () => toggleStatus('ACTIVE') },
          { key: 'completed', label: 'completed', count: countStatus('COMPLETED'), tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => toggleStatus('COMPLETED') },
        ]}
      />
      <FilterPanel activeCount={activeFilters} emptyList={nothingYet}>
        <SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel={tr('vision areas')} />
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
          options={optionsFromLabels(lifecycleStatusLabels).filter(
            (option) => crud.showArchived || option.value !== 'ARCHIVED',
          )}
        />
        <label className="checkbox-field">
          <Checkbox checked={filterOverdue} onChange={(event) => setFilterOverdue(event.target.checked)} />
          {tr('With overdue dreams')}
        </label>
        <label className="checkbox-field">
          <Checkbox checked={filterEmpty} onChange={(event) => setFilterEmpty(event.target.checked)} />
          {tr('Without dreams')}
        </label>
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      {!nothingYet && (
        <div className="view-toggle-row">
          <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Vision area view')} />
        </div>
      )}
      {areaNumbers.failed && crud.items.length > 0 && <AreaNumbersError onRetry={() => void areaNumbers.retry()} />}
      {nothingYet ? (
        <EmptyState
          headline={tr('No vision areas yet')}
          icon={VisionAreasIcon}
          action={<Button type="button" variant="secondary" onClick={() => setWizardOpen(true)}>{tr('Create your first vision area')}</Button>}
        >
          {tr('A vision area is a major part of your life or work — like Career, Health, or Family. Everything else builds under it.')}
        </EmptyState>
      ) : waitingForNumbers ? (
        <Loading variant="table" />
      ) : viewMode === 'list' ? (
        <Card className="area-table">
          <CardContent>
            <DataTable
              storageKey="vision-areas"
              rows={filteredAreas}
              columns={areaColumns({ numbersOf, renderActions: (area) => renderAreaActions(area) })}
              mobileCard={(area, tools) => (
                <VisionAreaPhoneCard
                  area={area}
                  numbers={numbersOf(area)}
                  menu={renderAreaActions(area, tools.moveActions)}
                  onOpen={() => navigate(areaDreamsPath(area.id))}
                />
              )}
              emptyMessage={hasFilters ? tr('No vision areas match these filters.') : tr('No vision areas yet.')}
              emptyAction={hasFilters && <Button type="button" variant="secondary" onClick={clearFilters}>{tr('Clear filters')}</Button>}
              defaultSortKey="position"
              defaultSortDirection="asc"
              reorder={{
                columnKey: 'position',
                onReorder: (draggedId, targetId) => void handleReorderAreas(draggedId, targetId),
                // An archived area has no place in the order.
                canDrag: isLive,
                canDrop: (_draggedId, targetId) => isLive(targetId),
              }}
              pageResetKey={`${searchTerm}|${filterPriority}|${filterLetterRank}|${filterStatus}|${filterOverdue}|${filterEmpty}`}
              rowClassName={(area) => (area.archived ? 'row-archived' : '')}
              selection={{
                selectedIds,
                onChange: setSelectedIds,
                rowLabel: (area) => area.name,
                actions: (
                  <BulkArchiveAction
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    items={crud.items}
                    entityLabel={tr('vision areas')}
                    singularLabel={tr('vision area')}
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
        <>
        {hiddenOnBoard > 0 && (
          <p className="field-hint">
            {tr(hiddenOnBoard === 1
              ? '1 area has the status Archived but is not fully archived. Turn on "Show archived" to see it here.'
              : '{count} areas have the status Archived but are not fully archived. Turn on "Show archived" to see them here.', { count: hiddenOnBoard })}
          </p>
        )}
        <StatusBoard
          boardKey="vision-areas"
          items={filteredAreas}
          columns={crud.showArchived ? [...chosenStatuses, archivedColumn] : chosenStatuses}
          statusOf={(area) => area.status}
          entityLabel={tr('vision areas')}
          onMove={(area, nextStatus) => void handleMove(area, nextStatus)}
          canMove={canMoveOnBoard}
          cardClassName={(area) => (hasOverdueDreams(area) ? 'list-card--overdue' : '')}
          renderCard={(area) => <VisionAreaBoardCard area={area} numbers={numbersOf(area)} />}
          cardActions={(area) => renderAreaActions(area)}
        />
        </>
      )}
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
    </PageSection>
  );
}

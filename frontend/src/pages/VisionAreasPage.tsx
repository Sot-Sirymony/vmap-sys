import { useListDensity } from '../components/planning/ListCells';
import { PlanningLook } from '../components/planning/PlanningLook';
import { planColumnHead } from '../components/planning/columnHead';
import { useHiddenColumns } from '../components/common/useHiddenColumns';
import { useThemeSettings } from '../context/ThemeModeContext';
import { useGo } from '../components/in-place/useGo';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { archiveVisionArea, permanentlyDeleteVisionArea, createVisionArea, listVisionAreas, reorderVisionAreas, updateVisionArea, updateVisionAreaStatus } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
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
import { DataTable, type RowTools } from '../components/common/DataTable';
import { saveMove, type Reordered } from '../utils/reorder';
import { optionsFromLabels } from '../components/common/FilterSelect';
import { Field } from '../components/common/Field';
import { Input } from '../components/common/Input';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { StatusBoard } from '../components/common/StatusBoard';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { Textarea } from '../components/common/Textarea';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { AiVisionAreaAssistant } from '../components/ai/AiStartAssistant';
import { areaColumns } from '../components/vision-areas/areaColumns';
import { AreaNumbersError } from '../components/vision-areas/AreaNumberParts';
import { VisionAreaBoardCard } from '../components/vision-areas/VisionAreaBoardCard';
import { areaDreamsPath } from '../components/vision-areas/VisionAreaNameCell';
import { VisionAreaPhoneCard } from '../components/vision-areas/VisionAreaPhoneCard';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { knownNumbers, useAreaNumbers } from '../hooks/useAreaNumbers';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { FormWithValues } from '../components/common/FormWithValues';
import { useFormStore } from '../hooks/useFormValues';
import { useParentFirst } from '../hooks/useParentFirst';
import { thenFrom } from '../utils/planChain';
import { useListAddress } from '../hooks/useListAddress';
import { useStoredState } from '../hooks/useStoredState';
import type { LifecycleStatus, Priority, VisionArea, VisionAreaRequest } from '../types/vision';
import { archiveQuestion, deleteManyDetail, deleteQuestion } from '../utils/archiveTexts';
import { lifecycleStatusLabels, priorityLabels } from '../utils/enumLabels';
import { isFlag, isLetter, oneOf } from '../utils/listFilters';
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

const NEW_AREA: { name: string; description: string; visionStatement: string; priority: Priority; letterRank: string; status: LifecycleStatus } = {
  name: '', description: '', visionStatement: '', priority: 'HIGH', letterRank: '', status: 'ACTIVE',
};

export function VisionAreasPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const go = useGo();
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
    planKind: 'VISION_AREA',
  });
  // FR-33.2: creation goes through the setup wizard by default; the flat
  // form remains for edits and for "skip the guide".
  const [wizardOpen, setWizardOpen] = useState(false);
  const [flatCreateOpen, setFlatCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = usePageParams();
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
  // V121: something was saved in a window over this page.
  // V142 (FR-142-01): a name opens the window of its area, like that of a goal.
  const recordDrawer = useRecordDrawer('area', () => void crud.reload());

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
  // In a store: this page with its whole list is not drawn again for each letter.
  const formStore = useFormStore(NEW_AREA);
  const { change: changeForm, replace: setForm } = formStore;
  // V121 (D-121-4): ?edit={id} opens an area's form, as from the breadcrumbs of a record.
  const editParam = searchParams.get('edit');
  useEffect(() => {
    const area = crud.items.find((item) => String(item.id) === editParam);
    if (!area) return;
    startEdit(area);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('edit');
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, crud.items]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  // FR-95-21: in the address, as on Dreams, so a filtered list survives a reload and can be saved.
  const list = useListAddress({
    status: oneOf(lifecycleStatusLabels), priority: oneOf(priorityLabels), letterRank: isLetter, overdue: isFlag, empty: isFlag,
  });
  const { status: filterStatus, priority: filterPriority, letterRank: filterLetterRank, overdue: filterOverdue, empty: filterEmpty } = list.filters;
  const { hasFilters } = list;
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

  const draft = {
    name: 'vision-area', id: crud.editingId, open: flatCreateOpen || crud.editingId !== null,
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const form = formStore.get();
    const success = await crud.save({ ...form, letterRank: form.letterRank || undefined });
    if (success) {
      setForm(crud.editingId === null ? { ...NEW_AREA, priority: form.priority, status: form.status } : NEW_AREA);
    }
    return success;
  }

  function startEdit(area: VisionArea) {
    crud.startEdit(area.id);
    setForm({
      name: area.name, description: area.description ?? '', visionStatement: area.visionStatement ?? '', priority: area.priority,
      letterRank: area.letterRank ?? '', status: area.status,
    });
  }

  function cancelEdit() {
    crud.cancelEdit();
    setForm(NEW_AREA);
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
  async function handleReorderAreas(draggedId: number, targetId: number): Promise<Reordered | false> {
    if (!token) {
      return false;
    }
    const orderedIds = areasRef.current
      .filter((area) => !area.archived)
      .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id)
      .map((area) => area.id);
    return saveMove(orderedIds, draggedId, targetId, async (order) => {
      try {
        await reorderVisionAreas(token, order);
        await crud.reload();
        return true;
      } catch (reorderError) {
        crud.setError(reorderError instanceof Error ? reorderError.message : tr('Unable to reorder vision areas.'));
        return false;
      }
    });
  }

  const hasOverdueDreams = (area: VisionArea) => (knownNumbers(numbersOf(area))?.overdueDreams ?? 0) > 0;
  const hasNoDreams = (area: VisionArea) => knownNumbers(numbersOf(area))?.dreams === 0;

  const filteredAreas = crud.items.filter((area) => {
    if (!crud.isShown(area)) return false;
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
    return matchesSearch(list.search, area.code, area.name, area.description, area.visionStatement);
  });

  // "Nothing matches" would be a guess while the numbers these filters need are on their way.
  const waitingForNumbers = (filterOverdue || filterEmpty) && areaNumbers.loading && filteredAreas.length === 0;

  // FR-95-19: the chips never count archived areas.
  const liveAreas = crud.items.filter((area) => !area.archived);
  const countStatus = (value: LifecycleStatus) => liveAreas.filter((area) => area.status === value).length;
  const toggleStatus = (value: LifecycleStatus) => list.toggleFilter('status', value);

  const isLive = (id: number) => liveAreas.some((area) => area.id === id);


  // Shared by the table, the phone cards and the board, so all offer the same
  // row actions. The lists add Move up and Move down (FR-95-26, FR-116-16).
  function renderAreaActions(area: VisionArea, moveActions: RowTools['moveActions'] = []) {
    return (
      <RowActionsMenu
        visibility={{ kind: 'VISION_AREA', record: area, onChanged: () => crud.reload() }}
        onEdit={() => startEdit(area)}
        onArchive={() => crud.archive(area.id)}
        onRestore={() => crud.restore(area.id)}
        onDeletePermanently={() => crud.permanentlyDelete(area.id)}
        confirmDelete={() => deleteQuestion(token ?? '', 'VISION_AREA', { id: area.id, title: area.name })}
        archived={area.archived}
        confirmArchive={() => archiveQuestion(token ?? '', 'VISION_AREA', { id: area.id, title: area.name })}
        extraActions={[
          { label: tr('View dreams'), onClick: () => navigate(areaDreamsPath(area.id)) },
          { label: tr('Add dream'), onClick: () => go(`/dreams?create=dream&parent=${area.id}`) },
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

  const formFields = ({ name, description, visionStatement, priority, letterRank, status }: typeof NEW_AREA) => (
    <>
      <Field name="name">
        {tr('Name')}
        <Input value={name} onChange={(event) => changeForm({ name: event.target.value })} required autoFocus />
      </Field>
      <Field name="priority">
        {tr('Priority')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={priority} onChange={(event) => changeForm({ priority: event.target.value as Priority })}>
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
          onChange={(event) => changeForm({ letterRank: event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, '') })}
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
          <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={status} onChange={(event) => changeForm({ status: event.target.value as LifecycleStatus })}>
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
        <Textarea value={visionStatement} onChange={(event) => changeForm({ visionStatement: event.target.value })} />
        <span className="field-hint">
          {tr('What does this area look like when it\'s going well? Optional, but writing it down first makes the dreams underneath it easier to judge.')}
        </span>
      </Field>
      <Field name="description" className="field-full">
        {tr('Description')}
        <Textarea value={description} onChange={(event) => changeForm({ description: event.target.value })} />
      </Field>
    </>
  );

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  const columns = areaColumns({ numbersOf, onOpen: (area) => recordDrawer.open(area.id), renderActions: (area, tools) => renderAreaActions(area, tools.moveActions) });
  const { className: densityClass, choice: densityChoice } = useListDensity('vision-areas', useThemeSettings().settings.density === 'compact');
  const hiddenColumns = useHiddenColumns('vision-areas', columns, densityChoice);

  return (
    <PlanningLook>
    <PageSection
      title={tr('Vision Areas')}
      subtitle={tr('Organize the major areas of life or work.')}
      actions={<Button type="button" onClick={openCreateFlow}>{tr('Create vision area')}</Button>}
      phoneCompact
      summary={(
        <SummaryStrip
          chips={[
            { key: 'total', icon: SUMMARY_ICONS.visionAreas, label: liveAreas.length === 1 ? 'Vision area' : 'Vision areas', count: liveAreas.length },
            { key: 'overdue', icon: SUMMARY_ICONS.overdue, label: 'With overdue dreams', count: liveAreas.filter(hasOverdueDreams).length, tone: 'critical', active: Boolean(filterOverdue), onClick: () => list.toggleFilter('overdue') },
            { key: 'empty', icon: SUMMARY_ICONS.withoutDreams, label: 'Without dreams', count: liveAreas.filter(hasNoDreams).length, tone: 'warning', active: Boolean(filterEmpty), onClick: () => list.toggleFilter('empty') },
            { key: 'active', icon: SUMMARY_ICONS.active, label: 'Active', count: countStatus('ACTIVE'), tone: 'positive', active: filterStatus === 'ACTIVE', onClick: () => toggleStatus('ACTIVE') },
            { key: 'completed', icon: SUMMARY_ICONS.completed, label: 'Completed', count: countStatus('COMPLETED'), tone: 'positive', active: filterStatus === 'COMPLETED', onClick: () => toggleStatus('COMPLETED') },
          ]}
        />
      )}
    >
      <FormWithValues store={formStore} draft={draft}>
        {(form, unsaved) => (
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
            editLink={editedArea && <Link to={areaDreamsPath(editedArea.id)}>{tr('View dreams')}</Link>}
            draft={unsaved}
          >
            {formFields(form)}
          </CrudModalForm>
        )}
      </FormWithValues>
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
      <ListToolbar list={list} entityLabel={tr('vision areas')} results={waitingForNumbers ? undefined : filteredAreas.length} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        hidden={crud.hiddenFilter}
        filters={[
          // "Archived" can only ever match hidden rows, so the option appears
          // only while "Show archived" is on — otherwise it filters to nothing.
          { key: 'status', label: tr('Status'), kind: 'choice',
            options: optionsFromLabels(lifecycleStatusLabels).filter((option) => crud.showArchived || option.value !== 'ARCHIVED') },
          { key: 'priority', label: tr('Priority'), kind: 'choice', options: optionsFromLabels(priorityLabels) },
          { key: 'letterRank', label: tr('Rank'), kind: 'choice', options: letterRankFilterOptions(crud.items) },
          { key: 'overdue', label: tr('With overdue dreams'), kind: 'flag' },
          { key: 'empty', label: tr('Without dreams'), kind: 'flag' },
        ]}
        view={(
          <>
            <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Vision area view')} icons />
            {viewMode === 'list' && hiddenColumns.chooser}
          </>
        )}
      />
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
        <Card className={`area-table ${densityClass}`}>
          <CardContent>
            <DataTable
              storageKey="vision-areas"
              rows={filteredAreas}
              columns={columns}
              hiddenColumns={hiddenColumns.hidden}
              mobileCard={(area, tools) => (
                <VisionAreaPhoneCard
                  area={area}
                  numbers={numbersOf(area)}
                  menu={renderAreaActions(area, tools.moveActions)}
                  onOpen={() => recordDrawer.open(area.id)}
                />
              )}
              emptyMessage={!crud.hiddenFilter.shown && crud.hiddenFilter.count > 0 ? tr('Everything here is hidden. Turn on Show hidden to see it.') : hasFilters ? tr('No vision areas match these filters.') : tr('No vision areas yet.')}
              emptyAction={hasFilters && <Button type="button" variant="secondary" onClick={list.clearAll}>{tr('Clear filters')}</Button>}
              defaultSortKey="position"
              defaultSortDirection="asc"
              reorder={{
                columnKey: 'position',
                onReorder: handleReorderAreas,
                // An archived area has no place in the order.
                canDrag: isLive,
                canDrop: (_draggedId, targetId) => isLive(targetId),
              }}
              address={list.table}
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
                    restoreDirectly
                    deleteDetail={(ids) => deleteManyDetail(token ?? '', ids.map((id) => ({ kind: 'VISION_AREA', id })))}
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
          onMove={(area, nextStatus) => handleMove(area, nextStatus)}
          canMove={canMoveOnBoard}
          cardClassName={(area) => (hasOverdueDreams(area) ? 'list-card--overdue' : '')}
          className="task-board"
          cardPlacesActions
          columnHead={(status) => planColumnHead(status)}
          renderCard={(area, parts) => (
            <VisionAreaBoardCard area={area} numbers={numbersOf(area)} onOpen={() => recordDrawer.open(area.id)}
              status={parts.status} menu={parts.menu} />
          )}
          cardActions={(area) => renderAreaActions(area)}
        />
        </>
      )}
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
      {/* V98 (FR-98-01): under the list, so that the list starts high on the page. */}
      {token && <AiVisionAreaAssistant token={token} onDataChange={() => crud.reload()} />}
      {recordDrawer.drawer}
    </PageSection>
    </PlanningLook>
  );
}

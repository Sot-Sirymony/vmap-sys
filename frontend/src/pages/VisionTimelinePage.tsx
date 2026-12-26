import { useEffect, useMemo, useState, useRef } from 'react';
import { ShowHiddenToggle } from '../components/common/ShowHiddenToggle';
import { DreamsIcon } from '../components/common/concept-icons';
import { useNavigate, useSearchParams } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FilterPanel, type FilterChip } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Loading } from '../components/common/Loading';
import { RefreshLine } from '../components/common/RefreshLine';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { PlanTimeline, type TimelineZoom } from '../components/vision-map/VisionMapTimeline';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { ZOOMS } from '../components/vision-map/timeline/timelineScale';
import type { QuickFilter } from '../components/vision-map/tree/treeModel';
import { useAuth } from '../context/AuthContext';
import { useTimelineMarkers } from '../hooks/useTimelineMarkers';
import { useTimelineActions } from '../hooks/useTimelineActions';
import { useTimelineReschedule } from '../hooks/useTimelineReschedule';
import { tr } from '../i18n/translate';
import type { Dream, Goal, Priority, TaskItem, VisionArea, VisionStep, WorkStatus } from '../types/vision';
import { priorityLabels, workStatusLabels } from '../utils/enumLabels';
import { MARKER_TYPES, buildPlanTimeline, editLinkFor, expandedForDream, fromDay, toDay, type TimelineMarkerType } from '../utils/timeline';
import { PageSection } from './PageSection';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';
import { guidePath } from '../utils/planChain';


/**
 * V16 (BRD 16.0.0, TL-FR-32 to TL-FR-37): every dream on one calendar,
 * grouped by vision area. The view lives in the URL, so a link or the Back
 * button reopens exactly what was on screen.
 */
export function VisionTimelinePage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  // V120 (FR-120-03): the timeline keeps what it shows, and its place, while it reads again.
  const [loaded, setLoaded] = useState(false);
  const firstLoad = loading && !loaded;
  const latestRead = useRef(0);
  const [error, setError] = useState('');

  const visionAreaId = searchParams.get('visionAreaId') ?? '';
  const dreamId = searchParams.get('dreamId') ?? '';
  const priority = searchParams.get('priority') ?? '';
  const status = searchParams.get('status') ?? '';
  const showArchived = searchParams.get('archived') === 'true';
  const showHidden = searchParams.get('hidden') === 'true';
  const zoomParam = searchParams.get('zoom') as TimelineZoom | null;
  const zoom: TimelineZoom = zoomParam && ZOOMS.includes(zoomParam) ? zoomParam : 'month';
  // FR-49-04: the quick filters live in the address like the rest of this page's view (TL-FR-36).
  const quick: QuickFilter[] = [
    ...(searchParams.get('quick') ?? '').split(',').filter((value): value is QuickFilter => value === 'attention' || value === 'week'),
    ...(searchParams.get('done') === 'hide' ? ['hideCompleted' as const] : []),
  ];
  const asTable = searchParams.get('as') === 'table';
  const at = searchParams.get('at');
  const focus = Number(searchParams.get('focus')) || null;
  // The open rows are `rows`; `open` now names the record in the drawer (FR-49-12).
  // An older link's `open=all` or `open=dream-1,…` still opens rows.
  const legacyRows = searchParams.get('open');
  const openParam = searchParams.get('rows') ?? (legacyRows && !/^\d+$/.test(legacyRows) ? legacyRows : null);
  const hiddenMarkers = (searchParams.get('hide') ?? '').split(',')
    .filter((value): value is TimelineMarkerType => MARKER_TYPES.includes(value as TimelineMarkerType));

  /** Changes some URL values in one step, without adding history entries. */
  function setParams(changes: Record<string, string | null>) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  }

  async function load() {
    if (!token) return;
    const read = ++latestRead.current;
    setLoading(true);
    try {
      const [areaData, dreamData, goalData, stepData, taskData] = await Promise.all([
        listVisionAreas(token),
        listDreams(token, showArchived),
        listGoals(token, showArchived),
        listSteps(token, showArchived),
        listTasks(token, showArchived),
      ]);
      if (read !== latestRead.current) return;
      setLoaded(true);
      setAreas(areaData);
      setDreams(dreamData);
      setGoals(goalData);
      setSteps(stepData);
      setTasks(taskData);
      setError('');
    } catch (loadError) {
      if (read === latestRead.current) setError(loadError instanceof Error ? loadError.message : tr('Unable to load the timeline.'));
    } finally {
      if (read === latestRead.current) setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, showArchived]);

  const shownDreams = useMemo(() => dreams.filter((dream) =>
    (!visionAreaId || String(dream.visionAreaId) === visionAreaId) && (!dreamId || String(dream.id) === dreamId)),
  [dreams, visionAreaId, dreamId]);

  // Expanded rows: from the URL; "all" means every row that has children; with
  // none given, the focused dream (opened from its map) or nothing.
  const allParents = useMemo(() => {
    const { rows } = buildPlanTimeline(areas, shownDreams, goals, steps, tasks);
    return { rows, keys: rows.filter((row) => row.hasChildren).map((row) => row.key) };
  }, [areas, shownDreams, goals, steps, tasks]);
  const expanded = useMemo(() => {
    if (openParam === 'all') return new Set(allParents.keys);
    if (openParam) return new Set(openParam.split(','));
    if (focus) return expandedForDream(allParents.rows, focus);
    return new Set<string>();
  }, [openParam, focus, allParents]);

  function changeExpanded(next: Set<string>) {
    const everything = allParents.keys.length > 0 && allParents.keys.every((key) => next.has(key));
    // A very long list would make an unwieldy link; past that, the view is kept but not linked.
    const value = everything ? 'all' : next.size === 0 ? '' : next.size <= 150 ? [...next].join(',') : null;
    setParams({ rows: value === '' ? null : value, focus: null, ...(legacyRows && !/^\d+$/.test(legacyRows) ? { open: null } : {}) });
  }

  const markers = useTimelineMarkers(token, shownDreams, goals, steps, tasks);
  const reschedule = useTimelineReschedule(token, steps, tasks, load, { goals, dreams });
  // FR-49-12: goals, steps and tasks open in the record drawer, here on the Timeline.
  const drawer = usePlanRecordDrawer(() => void load());
  const timelineActions = useTimelineActions({ token, steps, goals, dreams, onChanged: load });
  const hasDreams = dreams.length > 0;

  const chip = (key: string, text: string, alsoCleared?: Record<string, null>): FilterChip =>
    ({ key, label: text, onRemove: () => setParams({ [key]: null, ...alsoCleared }) });
  const chips: FilterChip[] = [
    ...(visionAreaId ? [chip('visionAreaId', `${tr('Vision Area')}: ${areas.find((area) => String(area.id) === visionAreaId)?.name ?? `#${visionAreaId}`}`, { dreamId: null })] : []),
    ...(dreamId ? [chip('dreamId', `${tr('Dream')}: ${dreams.find((dream) => String(dream.id) === dreamId)?.title ?? `#${dreamId}`}`)] : []),
    ...(priority ? [chip('priority', `${tr('Priority')}: ${priorityLabels[priority as Priority] ?? priority}`)] : []),
    ...(status ? [chip('status', `${tr('Status')}: ${workStatusLabels[status as WorkStatus] ?? status}`)] : []),
    ...(showArchived ? [chip('archived', tr('Show archived'))] : []),
    ...(showHidden ? [chip('hidden', tr('Show hidden'))] : []),
  ];

  return (
    <PageSection
      title={tr('Timeline')}
      subtitle={tr('Every dream on one calendar, grouped by vision area. Open a dream to see its goals, steps and tasks.')}
      phoneCompact
      // FR-49-02: New dream is this page's own action, not a timeline control. V98 (FR-98-28): the report and
      // the map are the tabs below.
      createAction={hasDreams ? {
        label: tr('New dream'),
        onClick: () => navigate(visionAreaId ? `/dreams?create=dream&parent=${visionAreaId}` : '/dreams?create=dream'),
      } : undefined}
    >
      {/* V37 (D-37-3): the Vision Map pages share one tab bar. */}
      <VisionMapTabs />
      {hasDreams && (
        // V98 (FR-98-28, BR-98-1): behind Filters on a phone, and what is in use always shows as a chip.
        <div className="vm-timeline-filters">
          <FilterPanel activeCount={chips.length} chips={chips}
            onClearAll={() => setParams({ visionAreaId: null, dreamId: null, priority: null, status: null, archived: null, hidden: null })}>
            <FilterSelect
              label={tr('Vision Area')}
              value={visionAreaId}
              onChange={(value) => setParams({ visionAreaId: value, dreamId: null })}
              options={optionsFromEntities(areas, (area) => area.name)}
              allLabel={tr('All areas')}
            />
            <FilterSelect
              label={tr('Dream')}
              value={dreamId}
              onChange={(value) => setParams({ dreamId: value })}
              options={optionsFromEntities(dreams.filter((dream) => !visionAreaId || String(dream.visionAreaId) === visionAreaId), (dream) => dream.title)}
              allLabel={tr('All dreams')}
            />
            <FilterSelect label={tr('Priority')} value={priority} onChange={(value) => setParams({ priority: value })} options={optionsFromLabels(priorityLabels)} />
            <FilterSelect label={tr('Status')} value={status} onChange={(value) => setParams({ status: value })} options={optionsFromLabels(workStatusLabels)} />
            <ShowArchivedToggle checked={showArchived} onToggle={() => setParams({ archived: showArchived ? null : 'true' })} />
            <ShowHiddenToggle shown={showHidden} toggle={() => setParams({ hidden: showHidden ? null : 'true' })} />
          </FilterPanel>
        </div>
      )}

      {firstLoad && <Loading />}
      <RefreshLine active={loading && loaded} />
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}

      {!firstLoad && (loaded || !error) && !hasDreams && (
        <EmptyState
          headline={tr('No dreams on the map yet')}
          icon={DreamsIcon}
          action={<Button type="button" onClick={() => navigate(guidePath())}>{tr('Create your first dream')}</Button>}
        >
          {tr('A dream is the meaningful outcome everything else builds toward — create one and the map grows from there.')}
        </EmptyState>
      )}
      {!firstLoad && hasDreams && shownDreams.length === 0 && <EmptyState>{tr('No dreams match these filters.')}</EmptyState>}

      {!firstLoad && shownDreams.length > 0 && (
        <PlanTimeline
          showHidden={showHidden}
          areas={areas}
          dreams={shownDreams}
          goals={goals}
          steps={steps}
          tasks={tasks}
          priorityFilter={priority}
          statusFilter={status}
          expanded={expanded}
          onExpandedChange={changeExpanded}
          zoom={zoom}
          onZoomChange={(next) => setParams({ zoom: next === 'month' ? null : next })}
          defaultZoom="month"
          quick={quick}
          onQuickChange={(next) => setParams({
            quick: next.filter((item) => item !== 'hideCompleted').join(',') || null,
            done: next.includes('hideCompleted') ? 'hide' : null,
          })}
          asTable={asTable}
          onAsTableChange={(next) => setParams({ as: next ? 'table' : null })}
          initialCentre={at ? toDay(at) : null}
          onCentreChange={(day) => setParams({ at: fromDay(day) })}
          focusKey={focus ? `dream-${focus}` : null}
          markers={markers}
          hiddenMarkers={hiddenMarkers}
          onHiddenMarkersChange={(next) => setParams({ hide: next.join(',') })}
          printable
          onOpen={(target) => (target.kind === 'dream' ? navigate(editLinkFor(target)) : drawer.open(target.kind, target.id))}
          onReschedule={reschedule}
          onQuickAdd={timelineActions.addChild}
          onArchive={timelineActions.archive}
          onRestore={timelineActions.restore}
        />
      )}
      {timelineActions.dialogs}
      {drawer.drawer}
    </PageSection>
  );
}

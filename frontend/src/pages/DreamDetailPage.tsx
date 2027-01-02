import { shortDate } from '../i18n/formatDate';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { isInView, offered } from '../utils/visibility';
import { VisibilityControl } from '../components/common/VisibilityControl';
import { HiddenBanner } from '../components/common/HiddenBanner';
import { HiddenNote, ShowHiddenToggle } from '../components/common/ShowHiddenToggle';
import type { FoldChoice } from '../components/vision-map/tree/treeModel';
import { RecordCode } from '../components/common/RecordCode';
import { LayoutGrid, Rocket, Table2 } from 'lucide-react';
import { DreamsIcon } from '../components/common/concept-icons';
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import { clearDreamCustomProgress, archiveDream, listDreams, permanentlyDeleteDream } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ArchivedBelowNotice } from '../components/common/ArchivedBelowNotice';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { MissingRecord } from '../components/common/MissingRecord';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Loading } from '../components/common/Loading';
import { RefreshLine } from '../components/common/RefreshLine';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { PriorityBadge } from '../components/common/PriorityBadge';
import Chip from '@mui/material/Chip';
import { DreamWizard } from '../components/forms/DreamWizard';
import { ProgressBar } from '../components/common/ProgressBar';
import { explainProgress } from '../components/progress/progressParts';
import { WorkedOutButton } from '../components/progress/WorkedOut';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { VisionMapTimeline } from '../components/vision-map/VisionMapTimeline';
import { VisionMapTree } from '../components/vision-map/VisionMapTree';
import { useAuth } from '../context/AuthContext';
import { useArchive } from '../context/ArchiveContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStoredState } from '../hooks/useStoredState';
import { useTimelineMarkers } from '../hooks/useTimelineMarkers';
import { useTimelineActions } from '../hooks/useTimelineActions';
import { rowTarget, useMoveWindow } from '../components/move/useMoveWindow';
import type { TimelineRow } from '../utils/timeline';
import { useTimelineReschedule } from '../hooks/useTimelineReschedule';
import { useUrlFilter, useUrlFilterBatch } from '../hooks/useUrlFilter';
import type { Dream, Goal, TaskItem, VisionArea, VisionStep } from '../types/vision';
import { archiveQuestion, deleteQuestion } from '../utils/archiveTexts';
import { priorityLabels, workStatusLabels } from '../utils/enumLabels';
import { DreamMoneyCard } from '../components/money/DreamMoneyCard';
import { DreamCommitmentCard } from '../components/vision-map/DreamCommitmentCard';
import { PlanShareCard } from '../components/vision-map/PlanShareCard';
import { AiPlanAssistant } from '../components/ai/AiPlanAssistant';
import { PageNotices } from '../components/common/PageNotices';
import { useLastPlanNotice } from '../components/plan-builder/UndoLastAdd';
import { PageSection } from './PageSection';
import { BottomSheet } from '../components/common/BottomSheet';
import { tr } from '../i18n/translate';
import { askServer } from '../utils/formErrors';
import { progressTone } from '../utils/progressTone';
import { DreamEditDialog } from '../components/vision-map/DreamEditDialog';
import { parseEditTarget, type TimelineKind } from '../utils/timeline';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';
import { ChoiceChips, pageChoices, PageFilters, ViewMenu, type PageTools } from '../components/vision-map/tree/PageTools';
import { useTimelineWork } from '../components/vision-map/timeline/useTimelineWork';
import { carryView, storedView as storedTimelineView } from '../components/vision-map/timeline/timelineViewStore';
import { planAddress } from '../components/vision-map/timeline/planAddress';
import { mapAddress, showState, withoutShow } from '../utils/mapAddress';
import { KEEP_FOCUS } from '../components/layout/pageFocus';
import { ICON_SIZE } from '../design/sizes';
import { guidePath } from '../utils/planChain';

/** V16 (TL-FR-01): how one dream is shown. */
type DreamView = 'tree' | 'timeline';
/** V38.16: how the overview shows the dreams. V49 (FR-49-01): every dream on a calendar is the Timeline tab. */
type OverviewView = 'cards' | 'table';
const PRIORITY_ORDER: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
const isOverviewView = (value: unknown): value is OverviewView => value === 'cards' || value === 'table';

/** Per-dream rollup for the overview cards. */
type DreamStats = { goals: number; steps: number; tasks: number; progress: number };

export function DreamDetailPage() {
  const { token, user } = useAuth();
  const { dreamId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  // V120 (FR-120-03): the map keeps what it shows while it reads again.
  const [loaded, setLoaded] = useState(false);
  const firstLoad = loading && !loaded;
  const latestRead = useRef(0);
  const [error, setError] = useState('');
  // Off by default: an archived dream/goal/step/task is a dead end you view to
  // restore or permanently remove, not part of the working map.
  const [showArchived, setShowArchived] = useState(false);
  const [showHidden, setShowHidden] = useStoredState('vms-show-hidden-map', false);
  // V102 (FR-102-08): "Look at them" opens the map with the archived records shown.
  const asksForArchived = new URLSearchParams(location.search).get('archived') === '1';
  useEffect(() => {
    if (asksForArchived) setShowArchived(true);
  }, [asksForArchived]);
  // Filters narrow which goals/steps/tasks the tree renders (the dream itself
  // always shows — it's already the one thing the Dream picker above selects).
  // A branch stays visible if it matches directly or leads to a descendant
  // that does, so a filtered view never orphans a matching row.
  // A Vision Area scope narrows the Dream picker to that area (and keeps the
  // shown dream inside it). In the URL, so a scoped map can be bookmarked and
  // shared — the same `visionAreaId` key the Dashboard and Dreams pages use.
  const [filterVisionAreaId, setFilterVisionAreaId] = useUrlFilter('visionAreaId');
  const [filterPriority, setFilterPriority] = useUrlFilter('priority');
  const [filterStatus, setFilterStatus] = useUrlFilter('status');
  // On a phone the filter card would fill the first screen, so only the Dream
  // picker stays out; the rest sit behind a "Filters" button.
  const isPhone = useMediaQuery('(max-width:600px)');
  // V85 (FR-85-09): the Dream panel as a bottom sheet on a phone.
  const [dreamDetailsOpen, setDreamDetailsOpen] = useState(false);
  const setUrlFilters = useUrlFilterBatch();
  // BRD 47 (FR-47-14): at 1200 px and wider the dream's support cards sit in a
  // Dream panel beside the map; narrower, they follow it. FR-47-19: the panel is
  // hidden until the user shows it, and stays shown for that dream, in this browser.
  const wide = useMediaQuery('(min-width:1200px)');
  const [panelOpenFor, setPanelOpenFor] = useStoredState<number[]>('vms-map-panel-open', []);
  // The plan assistant is not needed every visit: hidden until the user turns it on, remembered in this browser.
  const [assistantOn, setAssistantOn] = useStoredState<boolean>('vision-map:assistant-on', false);
  // V16 (TL-FR-01, TL-FR-04): Tree or Timeline. The URL wins, so a link opens
  // the view it names; otherwise the view last used in this browser.
  const [urlView, setUrlView] = useUrlFilter('view');
  const [storedView, setStoredView] = useStoredState<DreamView>('vision-map:dream-view', 'tree');
  // V115 (FR-115-17): ?show=task-7 brings one item into view, on the tree.
  const showParam = new URLSearchParams(location.search).get('show');
  const dreamView: DreamView = urlView === 'timeline' || urlView === 'tree' ? urlView : showParam ? 'tree' : storedView;
  // V124 (FR-124-30): Find stays when the view changes, and comes along from the Timeline of all dreams (FR-124-03).
  const [find, setFind] = useState(() => (location.state as { find?: string } | null)?.find ?? '');
  const [editRequest, setEditRequest] = useState<{ kind: 'dream' | 'goal' | 'step' | 'task'; id: number; nonce: number } | null>(null);
  // TL-FR-02: the overview as cards. V38.16: or as a table. V49 (FR-49-01, R-02): a stored
  // "timeline" choice falls back to cards, with a one-time note pointing to the Timeline tab.
  const [storedOverviewView, setStoredOverviewView] = useStoredState<OverviewView | DreamView>('vision-map:overview-view', 'cards');
  const movedTimeline = storedOverviewView === 'timeline';
  const overviewView: OverviewView = isOverviewView(urlView) ? urlView
    : isOverviewView(storedOverviewView) ? storedOverviewView : 'cards';
  // A bar on the overview or full timeline arrives here as ?edit=goal-10 (TL-FR-27),
  // and its "+" as ?add=goal-10 (TL-FR-31).
  const [editParam, setEditParam] = useUrlFilter('edit');
  const [addParam, setAddParam] = useUrlFilter('add');
  const [addRequest, setAddRequest] = useState<{ kind: 'dream' | 'goal' | 'step'; id: number; nonce: number } | null>(null);

  /** TL-FR-31: adding happens in the tree's own add field, so show the tree and focus it. */
  function quickAdd(kind: TimelineKind, id: number) {
    if (kind === 'task') return;
    changeDreamView('tree');
    setAddRequest((current) => ({ kind, id, nonce: (current?.nonce ?? 0) + 1 }));
  }

  function changeOverviewView(next: OverviewView | null) {
    if (!next) return;
    setStoredOverviewView(next);
    setUrlView(next === 'cards' ? '' : next);
  }

  function changeDreamView(next: DreamView | null) {
    if (!next) return;
    setStoredView(next);
    setUrlView(next === 'timeline' ? 'timeline' : '');
  }

  async function load() {
    if (!token) {
      return;
    }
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
      if (read !== latestRead.current) {
        return;
      }
      setLoaded(true);
      setVisionAreas(areaData);
      setDreams(dreamData);
      setGoals(goalData);
      setSteps(stepData);
      setTasks(taskData);
      setError('');
    } catch (loadError) {
      if (read === latestRead.current) {
        setError(loadError instanceof Error ? loadError.message : tr('Unable to load vision map.'));
      }
    } finally {
      if (read === latestRead.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, showArchived]);

  // Dreams within the active area scope (all dreams when no area is chosen).
  const areaDreams = useMemo(() => (
    filterVisionAreaId
      ? dreams.filter((dream) => String(dream.visionAreaId) === filterVisionAreaId)
      : dreams
  ), [dreams, filterVisionAreaId]);

  // Overview when no dream is routed: every dream as a card, instead of
  // silently auto-picking the first one — which made /vision-map look like a
  // single-dream product and hid the rest of the map.
  const overviewMode = !dreamId;

  const selectedDream = useMemo(
    () => (dreamId ? dreams.find((dream) => dream.id === Number(dreamId)) : undefined),
    [dreamId, dreams],
  );
  // V101 (FR-101-02): the browser tab says which dream this is.
  usePageTitle(selectedDream?.title);

  // Rollups for the overview cards. Dream progress follows the business rule
  // the tree uses: the average of its goals' progress (BR-10).
  const dreamStats = useMemo(() => {
    const stats = new Map<number, DreamStats>();
    for (const dream of dreams) {
      const dreamGoals = goals.filter((goal) => goal.dreamId === dream.id);
      const goalIds = new Set(dreamGoals.map((goal) => goal.id));
      const dreamSteps = steps.filter((step) => goalIds.has(step.goalId));
      const stepIds = new Set(dreamSteps.map((step) => step.id));
      const taskCount = tasks.filter((task) => stepIds.has(task.stepId)).length;
      // V38.6 / V38.13: with no goals, or with a custom progress, the dream's own typed value.
      // V115 (FR-115-30): the same number as the one that is explained, so archived goals do not count here either.
      const explained = explainProgress('dream', dream, { goals, steps, tasks });
      const progress = Math.round(explained?.value ?? Number(dream.progressPercent ?? 0));
      stats.set(dream.id, { goals: dreamGoals.length, steps: dreamSteps.length, tasks: taskCount, progress });
    }
    return stats;
  }, [dreams, goals, steps, tasks]);

  // Set when the area is chosen in Filters, not when it comes with a link.
  const areaPicked = useRef(false);
  // Keep the shown dream inside the active area scope. If the routed dream
  // falls outside it (area picked from the filter, or a deep link), jump to
  // that area's first dream — replace, so it doesn't stack in history. Other
  // query params (priority, status) are preserved. When the area has no
  // dreams there's nothing to jump to; the empty state below handles it.
  useEffect(() => {
    // Overview has no routed dream to keep in scope — the grid just filters.
    if (!dreamId || !filterVisionAreaId || dreams.length === 0) {
      return;
    }
    const current = dreamId ? dreams.find((dream) => dream.id === Number(dreamId)) : undefined;
    if (current && String(current.visionAreaId) === filterVisionAreaId) {
      return;
    }
    const first = areaDreams[0];
    if (first && first.id !== current?.id) {
      navigate(`/dreams/${first.id}${withoutShow(location.search)}`, { replace: true, state: KEEP_FOCUS });
      // V101: the filters stood in the tools of the other dream, which are gone.
      if (areaPicked.current) document.querySelector<HTMLElement>('.map-dream-title, .map-filter-dream [role="combobox"]')?.focus();
      areaPicked.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterVisionAreaId, dreamId, dreams]);

  // V16 (TL-FR-13): marks for whichever timeline is showing; nothing is fetched otherwise.
  const singleDreamList = useMemo(() => (selectedDream ? [selectedDream] : []), [selectedDream]);
  const dreamMarkers = useTimelineMarkers(token, singleDreamList, goals, steps, tasks, Boolean(selectedDream) && dreamView === 'timeline');
  // TL-FR-39 to TL-FR-41: dragged dates save like a form, then reload the map.
  const reschedule = useTimelineReschedule(token, steps, tasks, load, { goals, dreams });
  const mover = useMoveWindow(token, load);
  const moveRow = useCallback((row: TimelineRow) => mover.open(rowTarget(row)), [mover.open]);
  const openOnMap = (kind: TimelineKind, id: number) => setEditRequest((current) => ({ kind, id, nonce: (current?.nonce ?? 0) + 1 }));
  const work = useTimelineWork({ token, dreams, goals, steps, tasks, onChanged: load, onReschedule: reschedule, openRecord: openOnMap });
  // Add, archive and restore right on the timeline; Edit opens the tree's forms.
  const timelineActions = useTimelineActions({
    token,
    steps,
    goals,
    dreams,
    onChanged: load,
    onDreamArchived: (dreamId) => { if (selectedDream?.id === dreamId) navigate('/vision-map'); },
  });

  // V38.7: the actions on each dream card of the overview.
  const { showToast } = useToast();
  const archives = useArchive();
  // V38.14: Edit on a dream card opens the edit form here, on the overview, not on the dream's map.
  const [editingCardDream, setEditingCardDream] = useState<Dream | null>(null);
  /** A dream's map, keeping the overview's filters but not its view (cards, table or timeline). */
  const dreamLink = (dream: Dream) => {
    const params = new URLSearchParams(withoutShow(location.search));
    params.delete('view');
    const query = params.toString();
    return `/dreams/${dream.id}${query ? `?${query}` : ''}`;
  };
  const statsOf = (dream: Dream) => dreamStats.get(dream.id) ?? { goals: 0, steps: 0, tasks: 0, progress: 0 };
  const areaNameOf = (dream: Dream) => visionAreas.find((area) => area.id === dream.visionAreaId)?.name ?? tr('Unassigned');
  const dreamTarget = (dream: Dream) => ({ kind: 'dream' as const, id: dream.id, dreamId: dream.id, title: dream.title });

  /** V102.4: true when the dream is out of view only because its vision area is hidden. */
  const hiddenByParent = (dream: Dream) => Boolean(dream.hiddenBy && (dream.hiddenBy.kind !== 'DREAM' || dream.hiddenBy.id !== dream.id));

  /** V38.7: open, edit, add a goal, archive, restore or delete a dream; on its card and its table row. */
  function dreamActions(dream: Dream, withVisibility = true) {
    return (
    <RowActionsMenu
      visibility={withVisibility ? { kind: 'DREAM', record: dream, onChanged: load } : undefined}
      label={tr('Actions for {title}', { title: dream.title })}
      archived={dream.archived}
      extraActions={[
        { label: tr('Open'), onClick: () => navigate(dreamLink(dream)) },
        { label: tr('Add goal'), onClick: () => timelineActions.addChild(dreamTarget(dream)) },
      ]}
      onEdit={() => setEditingCardDream(dream)}
      confirmArchive={() => archiveQuestion(token ?? '', 'DREAM', dream)}
      onArchive={async () => {
        await askServer(() => archiveDream(token ?? '', dream.id), tr('Unable to archive.'), { onGone: () => void load() });
        archives.announceArchived({
          token: token ?? '', items: [{ kind: 'DREAM', id: dream.id }], message: tr('Archived "{title}".', { title: dream.title }), onChanged: load,
        });
        await load();
      }}
      onRestore={() => timelineActions.restore(dreamTarget(dream))}
      onDeletePermanently={() => runCardAction(() => permanentlyDeleteDream(token ?? '', dream.id),
        tr('Deleted "{title}".', { title: dream.title }))}
      confirmDelete={() => deleteQuestion(token ?? '', 'DREAM', dream)}
    />
    );
  }

  /** V115 (FR-115-25): the percentage of a dream in the overview, which says where it comes from. */
  function dreamPercent(dream: Dream, progress: number) {
    const explain = () => explainProgress('dream', dream, { goals, steps, tasks });
    const tone = `progress-text--${progressTone(progress)}`;
    return (
      <Typography variant="caption" className={tone} sx={{ flexShrink: 0, fontWeight: 600 }}>
        {explain() ? (
          <WorkedOutButton token={token ?? ''} explain={explain}
            onUse={dream.archived ? undefined : async () => { await clearDreamCustomProgress(token ?? '', dream.id); await load(); }}
            text={`${progress}%`} />
        ) : `${progress}%`}
      </Typography>
    );
  }

  /** V38.16: the overview's Table view, in the same style as the Helpers page table. */
  const dreamColumns: DataTableColumn<Dream>[] = [
    { key: 'code', label: tr('Code'), sortValue: (dream) => dream.code, render: (dream) => <RecordCode code={dream.code} /> },
    {
      key: 'title',
      label: tr('Dream'),
      sortValue: (dream) => dream.title.toLowerCase(),
      className: 'title-col',
      render: (dream) => (
        <>
          <Link component={RouterLink} to={dreamLink(dream)}>{dream.title}</Link>
          {dream.moonshot && <Rocket size={ICON_SIZE.inline} aria-label={tr('Moonshot')} style={{ color: 'var(--moonshot-fg)', marginLeft: 6, verticalAlign: 'middle' }} />}
          {dream.archived && <Chip size="small" variant="outlined" label={tr('Archived')} sx={{ ml: 1 }} />}
        </>
      ),
    },
    {
      key: 'area',
      label: tr('Vision Area'),
      sortValue: (dream) => areaNameOf(dream),
      render: (dream) => areaNameOf(dream),
    },
    { key: 'status', label: tr('Status'), sortValue: (dream) => dream.status, render: (dream) => <StatusBadge status={dream.status} /> },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (dream) => PRIORITY_ORDER[dream.priority] ?? 0,
      render: (dream) => <PriorityBadge priority={dream.priority} />,
    },
    { key: 'targetDate', label: tr('Target Date'), className: 'date-col', sortValue: (dream) => dream.targetDate ?? '', render: (dream) => dream.targetDate || '—' },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (dream) => statsOf(dream).progress,
      render: (dream) => {
        const progress = statsOf(dream).progress;
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 120 }}>
            <ProgressBar value={progress} colored />
            {dreamPercent(dream, progress)}
          </Box>
        );
      },
    },
    { key: 'goals', label: tr('Goals'), align: 'right', sortValue: (dream) => statsOf(dream).goals, render: (dream) => statsOf(dream).goals },
    { key: 'steps', label: tr('Steps'), align: 'right', sortValue: (dream) => statsOf(dream).steps, render: (dream) => statsOf(dream).steps },
    { key: 'tasks', label: tr('Tasks'), align: 'right', sortValue: (dream) => statsOf(dream).tasks, render: (dream) => statsOf(dream).tasks },
    { key: 'actions', label: tr('Actions'), render: (dream) => dreamActions(dream) },
  ];

  /** V94: started from a question, which shows the reason when it is refused. */
  async function runCardAction(action: () => Promise<unknown>, done: string) {
    await askServer(action, tr('Something went wrong. Please try again.'), { onGone: () => void load() });
    showToast(done);
    await load();
  }

  // V38.8: a new dream is made here, in the guide, so the Vision Map stays open.
  const [newDreamAreaId, setNewDreamAreaId] = useState<string | null>(null);
  function openNewDream(areaId?: number | string | null) {
    setNewDreamAreaId(areaId ? String(areaId) : '');
  }

  // Open the form named in ?edit= once the dream's records are loaded, then
  // drop it from the URL so a reload does not reopen it.
  useEffect(() => {
    const target = parseEditTarget(editParam || null);
    if (!target || loading || !selectedDream) return;
    setEditRequest((current) => ({ ...target, nonce: (current?.nonce ?? 0) + 1 }));
    setEditParam('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, loading, selectedDream?.id]);

  useEffect(() => {
    const target = parseEditTarget(addParam || null);
    if (!target || loading || !selectedDream) return;
    quickAdd(target.kind, target.id);
    setAddParam('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addParam, loading, selectedDream?.id]);

  const [showRequest, setShowRequest] = useState<{ kind: 'goal' | 'step' | 'task'; id: number; nonce: number } | null>(null);
  const shownFor = useRef({ asked: '', at: 0 });
  const shownAt = (location.state as { shownAt?: number } | null)?.shownAt;
  useEffect(() => {
    const target = parseEditTarget(showParam);
    if (!target || target.kind === 'dream' || loading || !selectedDream) return;
    const asked = `${dreamId} ${showParam}`;
    // The same item again only after another press on Show; the state of the address can also be lost on the way.
    if (shownFor.current.asked === asked && (!shownAt || shownFor.current.at === shownAt)) return;
    const { kind, id } = target;
    const step = steps.find((item) => item.id === (kind === 'task' ? tasks.find((task) => task.id === id)?.stepId : id));
    const goal = goals.find((item) => item.id === (kind === 'goal' ? id : step?.goalId));
    if (!goal) {
      // It may be archived.
      if (!showArchived) setShowArchived(true);
      return;
    }
    shownFor.current = { asked, at: shownAt ?? 0 };
    // It moved to another dream since the link was made.
    if (goal.dreamId !== selectedDream.id) navigate(mapAddress(goal.dreamId, kind, id), { replace: true, state: showState() });
    else setShowRequest((current) => ({ kind, id, nonce: (current?.nonce ?? 0) + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showParam, shownAt, loading, selectedDream?.id, showArchived, goals, steps, tasks]);

  const selectedArea = visionAreas.find((area) => area.id === selectedDream?.visionAreaId);
  // V102.1: the dreams the overview and the dream picker offer.
  const listedDreams = areaDreams.filter((dream) => showHidden || isInView(dream));
  const areaHasNoDreams = Boolean(filterVisionAreaId) && areaDreams.length === 0 && !firstLoad;
  // V85 (FR-85-07, FR-85-08): on a phone one dream's tree comes first. The page keeps only the dream picker; its
  // priority, status and archived filters move into the tree's own Filters, and the tabs replace the extra buttons.
  const phoneTree = isPhone && !overviewMode;
  const shownView: DreamView = phoneTree ? 'tree' : dreamView;

  // V76 (FR-76-52): the last plan added can be undone here for 7 days.
  const lastPlan = useLastPlanNotice({
    dreamId: selectedDream && !selectedDream.archived ? selectedDream.id : undefined, dreamTitle: selectedDream?.title ?? '', token,
    onUndone: (dreamToo) => (dreamToo ? navigate('/dreams') : void load()),
  });
  const panelOpen = Boolean(selectedDream) && panelOpenFor.includes(selectedDream!.id);
  // The assistant sits in the Dream panel on a wide screen, so with the panel hidden it is not showing.
  const assistantShown = assistantOn && (!wide || panelOpen);

  // V101 (FR-101-18, FR-101-19): the page's filters and switches stand in the tree's own row of tools.
  const pageTools: PageTools = {
    area: filterVisionAreaId, priority: filterPriority, status: filterStatus, showArchived, showHidden,
    onToggleHidden: () => setShowHidden(!showHidden),
    areaOptions: optionsFromEntities(visionAreas, (area) => area.name),
    priorityOptions: optionsFromLabels(priorityLabels),
    statusOptions: optionsFromLabels(workStatusLabels),
    onArea: (value) => {
      areaPicked.current = value !== '';
      setFilterVisionAreaId(value);
    },
    onPriority: setFilterPriority,
    onStatus: setFilterStatus,
    onToggleArchived: () => setShowArchived((current) => !current),
    assistantOn: selectedDream && !selectedDream.archived && token ? assistantShown : undefined,
    onToggleAssistant: () => {
      setAssistantOn(!assistantShown);
      // Turning the assistant on also opens a hidden dream panel, so the assistant can be seen.
      if (!assistantShown && wide && !panelOpen && selectedDream) setPanelOpenFor([...panelOpenFor, selectedDream.id]);
    },
    panelOpen: selectedDream && wide ? panelOpen : undefined,
    onTogglePanel: () => {
      if (!selectedDream) return;
      setPanelOpenFor(panelOpen ? panelOpenFor.filter((id) => id !== selectedDream.id) : [...panelOpenFor, selectedDream.id]);
    },
  };
  // With no dream to show they stand beside the dream picker.
  const dreamCardShown = Boolean(selectedDream) && !areaHasNoDreams;

  /** V124 (FR-124-06): Clear all beside the chips. */
  function clearPageFilters() {
    setUrlFilters({ visionAreaId: '', priority: '', status: '' });
    setShowArchived(false);
    if (showHidden) setShowHidden(false);
  }

  /** FR-124-03: on the Timeline another dream opens there too, with the same zoom, Find and quick filters. */
  function pickOnTimeline(id: number) {
    if (selectedDream) carryView(id, storedTimelineView(selectedDream.id));
    const params = new URLSearchParams(withoutShow(location.search));
    params.set('view', 'timeline');
    navigate(`/dreams/${id}?${params}`, { state: KEEP_FOCUS });
  }

  function pickAllOnTimeline() {
    if (!selectedDream) return;
    navigate(planAddress({
      focus: selectedDream.id, ...storedTimelineView(selectedDream.id), find,
      visionAreaId: filterVisionAreaId, priority: filterPriority, status: filterStatus, archived: showArchived, hidden: showHidden,
    }), { state: KEEP_FOCUS });
  }

  const supportCards = selectedDream && (
    <>
      {/* V134 (FR-134-27 to FR-134-29): early warnings, and what this dream costs. */}
      {!selectedDream.archived && token && (
        <DreamMoneyCard key={`money-${selectedDream.id}`} token={token} dreamId={selectedDream.id}
          goals={goals.filter((goal) => goal.dreamId === selectedDream.id && !goal.archived)} steps={steps} onPlanChanged={load} />
      )}
      {!selectedDream.archived && (
        <Box sx={{ mb: 2 }}>
          <DreamCommitmentCard
            key={selectedDream.id}
            dream={selectedDream}
            token={token ?? ''}
            defaultName={user?.fullName ?? ''}
            onChanged={load}
          />
        </Box>
      )}
      {!selectedDream.archived && token && (
        <Box sx={{ mb: 2 }}>
          <PlanShareCard key={selectedDream.id} dream={selectedDream} token={token} />
        </Box>
      )}
      {!selectedDream.archived && (
        // V11 (PB-FR-01): the guided path from this dream to a full plan.
        <Box className="map-build-cta" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => navigate(`/dreams/${selectedDream.id}/build`)}>{tr('Build my plan')}</Button>
          <Button variant="secondary" onClick={() => mover.open({ kind: 'DREAM', id: selectedDream.id, title: selectedDream.title })}>
            {tr('Move dates…')}
          </Button>
          <Typography variant="body2" color="text.secondary">
            {tr('A step-by-step guide from this dream to goals, steps and tasks.')}
          </Typography>
          {/* V35 (D-35-8): what this dream's plan has and still needs. */}
          <Link component={RouterLink} to={`/plan?dreamId=${selectedDream.id}`} variant="body2" className="touch-link">{tr('Plan checklist')}</Link>
          <Link component={RouterLink} to={`/strengths?dreamId=${selectedDream.id}&compare=1`} variant="body2" className="touch-link">{tr('Compare with my situation')}</Link>
        </Box>
      )}
      {assistantOn && !selectedDream.archived && token && (
        <Box id="map-plan-assistant" sx={{ mb: 2 }}>
          <AiPlanAssistant key={selectedDream.id} dream={selectedDream} goals={goals} steps={steps} tasks={tasks} token={token} onDataChange={load} />
        </Box>
      )}
    </>
  );

  return (
    <PageSection
      title={tr('Vision Map')}
      subtitle={overviewMode ? tr('Every dream at a glance — open one to work its tree.') : tr('View one dream from area to executable tasks.')}
    >
      {/* V37 (D-37-3): the Vision Map pages share one tab bar. */}
      <VisionMapTabs dream={selectedDream && { id: selectedDream.id, view: phoneTree ? undefined : dreamView, onView: changeDreamView }} />
      <PageNotices notices={[!overviewMode && lastPlan]} />
      {dreams.length > 0 && overviewMode && (
        <Card>
          <CardContent className="map-filter-bar" sx={{ display: 'flex', alignItems: 'flex-end', gap: 2, flexWrap: 'wrap' }}>
            <FilterSelect
              label={tr('Vision Area')}
              value={filterVisionAreaId}
              onChange={setFilterVisionAreaId}
              options={pageTools.areaOptions}
              allLabel={tr('All areas')}
            />
            <ShowArchivedToggle checked={showArchived} onToggle={() => setShowArchived((current) => !current)} />
            <ShowHiddenToggle shown={showHidden} toggle={() => setShowHidden(!showHidden)} />
          </CardContent>
        </Card>
      )}
      {/* V122 (FR-122-01), V124 (FR-124-01): with a dream, its card has the picker and the path. */}
      {dreams.length > 0 && !overviewMode && !dreamCardShown && (
        <div className="map-dream-bar">
          <label className="map-filter-dream">
            {tr('Dream')}
            <FormControl fullWidth size="small">
              <Select
                SelectDisplayProps={{ 'aria-label': tr('Dream') }}
                value={areaDreams.some((dream) => String(dream.id) === String(selectedDream?.id)) ? String(selectedDream?.id ?? '') : ''}
                displayEmpty
                onChange={(event) => event.target.value && navigate(`/dreams/${event.target.value}${location.search}`, { state: KEEP_FOCUS })}
              >
                {areaDreams.length === 0 && <MenuItem value="" disabled><em>{tr('No dreams in this area')}</em></MenuItem>}
                {offered(areaDreams, selectedDream?.id).map((dream) => <MenuItem value={String(dream.id)} key={dream.id}>{dream.title}{dream.archived ? ` ${tr('(archived)')}` : ''}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          {!phoneTree && (
            <>
              <PageFilters page={pageTools} />
              <ViewMenu page={pageTools} />
              <ChoiceChips choices={pageChoices(pageTools)} />
            </>
          )}
        </div>
      )}
      {firstLoad && <Loading variant={overviewMode ? 'cards' : 'tree'} />}
      <RefreshLine active={loading && loaded} />
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}

      {!overviewMode && !loading && !error && !selectedDream && <MissingRecord kind="dream" />}
      {overviewMode && !firstLoad && (loaded || !error) && dreams.length === 0 && (
        <EmptyState
          headline={tr('No dreams on the map yet')}
          icon={DreamsIcon}
          action={<Button type="button" variant="secondary" onClick={() => navigate(guidePath([], filterVisionAreaId ?? ''))}>{tr('Create your first dream')}</Button>}
        >
          {tr('A dream is the meaningful outcome everything else builds toward — create one and the map grows from there.')}
        </EmptyState>
      )}
      {overviewMode && areaHasNoDreams && <EmptyState>{tr('No dreams in this vision area yet.')}</EmptyState>}
      {overviewMode && !firstLoad && dreams.length > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 2, mt: 2 }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={overviewView}
            onChange={(_, next: OverviewView | null) => changeOverviewView(next)}
            aria-label={tr('How to show your dreams')}
          >
            <ToggleButton value="cards"><LayoutGrid size={ICON_SIZE.control} aria-hidden="true" style={{ marginRight: 6 }} />{tr('Cards')}</ToggleButton>
            <ToggleButton value="table"><Table2 size={ICON_SIZE.control} aria-hidden="true" style={{ marginRight: 6 }} />{tr('Table')}</ToggleButton>
          </ToggleButtonGroup>
          <Button onClick={() => openNewDream(filterVisionAreaId)}>{tr('New dream')}</Button>
        </Box>
      )}
      {overviewMode && movedTimeline && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setStoredOverviewView('cards')}>
          {tr('Every dream on one calendar is now on the Timeline tab.')}{' '}
          <Link component={RouterLink} to={`/vision-map/timeline${filterVisionAreaId ? `?visionAreaId=${filterVisionAreaId}` : ''}`}>
            {tr('Open the Timeline')}
          </Link>
        </Alert>
      )}
      {overviewMode && !firstLoad && (
        <HiddenNote shown={showHidden} toggle={() => setShowHidden(true)} count={areaDreams.length - listedDreams.length} />
      )}
      {overviewMode && !firstLoad && listedDreams.length > 0 && overviewView === 'table' && (
        <Card className="dreams-table wide-title-table">
          <CardContent>
            <DataTable rows={listedDreams} columns={dreamColumns}
              emptyMessage={tr('No dreams in this vision area yet.')}
              rowClassName={(dream) => (dream.archived ? 'row-archived' : '')}
              defaultSortKey="code" storageKey="vision-map.overview.table"
              pageResetKey={`${filterVisionAreaId ?? ''}-${areaDreams.length}`} />
          </CardContent>
        </Card>
      )}
      {overviewMode && !firstLoad && listedDreams.length > 0 && overviewView === 'cards' && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>
          {listedDreams.map((dream) => {
            const stats = dreamStats.get(dream.id) ?? { goals: 0, steps: 0, tasks: 0, progress: 0 };
            const areaName = visionAreas.find((area) => area.id === dream.visionAreaId)?.name ?? tr('Unassigned');
            return (
              <Card key={dream.id} className="map-overview-card" sx={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
                {/* V38.7: open, edit, add a goal, archive, restore or delete, without opening the dream first. */}
                {/* V102.4: icons only here; why a dream is hidden is said under the card, where it has room. */}
                <Box className="map-overview-card__actions">
                  {dreamActions(dream, !hiddenByParent(dream))}
                </Box>
                <CardActionArea
                  onClick={() => navigate(`/dreams/${dream.id}${location.search}`)}
                  sx={{ flexGrow: 1, alignItems: 'stretch' }}
                >
                  <CardContent sx={{ display: 'grid', gap: 1, height: '100%', alignContent: 'start' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ pr: { xs: 11, sm: 8 } }} noWrap>
                      {areaName}
                    </Typography>
                    <Typography sx={{ fontWeight: 600, lineHeight: 1.3, pr: { xs: 11, sm: 8 } }}>
                      {dream.title}
                      {dream.archived ? ` ${tr('(archived)')}` : ''}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <StatusBadge status={dream.status} />
                      {dream.moonshot && <Rocket size={ICON_SIZE.inline} aria-label={tr('Moonshot')} style={{ color: 'var(--moonshot-fg)' }} />}
                      {dream.targetDate && (
                        <Typography variant="caption" color="text.secondary">{tr('Target date: {date}', { date: shortDate(dream.targetDate) })}</Typography>
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {stats.goals === 0
                        ? tr('No goals yet — open to add the first')
                        : tr('{goals} goal(s) · {steps} step(s) · {tasks} task(s)', { goals: stats.goals, steps: stats.steps, tasks: stats.tasks })}
                    </Typography>
                  </CardContent>
                </CardActionArea>
                {/* V115 (FR-115-25): under the part that opens the dream, as a button cannot stand in another one. */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, pb: 2 }}>
                  <ProgressBar value={stats.progress} colored />
                  {dreamPercent(dream, stats.progress)}
                </Box>
                {!isInView(dream) && (
                  <Box className="map-overview-card__hidden">
                    {hiddenByParent(dream) && !dream.archived
                      ? <VisibilityControl kind="DREAM" record={dream} onChanged={load} />
                      : <span className="hidden-mark">{tr('Hidden')}</span>}
                  </Box>
                )}
              </Card>
            );
          })}
        </Box>
      )}

      {!overviewMode && !areaHasNoDreams && !loading && !selectedDream && <EmptyState>{tr('No dream selected.')}</EmptyState>}
      {!overviewMode && !areaHasNoDreams && selectedDream && (
        <>
        {/* FR-47-14: the map comes first. Wide screens show the support cards
            in a Dream panel beside it; narrower ones, after it. */}
        <Box className={`map-layout${wide && panelOpen ? ' map-layout--panel' : ''}`}>
        <Box className="map-layout-main">
        {!selectedDream.archived && token && (
          <ArchivedBelowNotice key={selectedDream.id} token={token} kind="DREAM" id={selectedDream.id} dreamId={selectedDream.id} onChanged={load} />
        )}
        <HiddenBanner kind="DREAM" record={selectedDream} onChanged={load} />
        <VisionMapTree
          key={selectedDream.id}
          find={find}
          onFindChange={setFind}
          timeline={shownView === 'timeline' ? {
            onAddGoal: () => timelineActions.addChild(dreamTarget(selectedDream)),
            render: (shared) => (
              <VisionMapTimeline
                showHidden={showHidden}
                dream={selectedDream}
                goals={goals}
                steps={steps}
                tasks={tasks}
                markers={dreamMarkers}
                shared={shared}
                filters={{ page: pageTools, withArea: false, onClearAll: clearPageFilters }}
                onReschedule={reschedule}
                onMoveDates={moveRow}
                work={work}
                onQuickAdd={timelineActions.addChild}
                onArchive={timelineActions.archive}
                onRestore={timelineActions.restore}
                priorityFilter={filterPriority}
                statusFilter={filterStatus}
                onOpen={openOnMap}
              />
            ),
          } : undefined}
          editRequest={editRequest}
          addRequest={addRequest}
          showRequest={showRequest}
          allDreams={dreams}
          dream={selectedDream}
          visionAreaName={selectedArea?.name ?? tr('Unassigned')}
          goals={goals}
          steps={steps}
          tasks={tasks}
          token={token ?? ''}
          onDataChange={load}
          onDreamPermanentlyDeleted={() => navigate('/dreams')}
          priorityFilter={filterPriority}
          statusFilter={filterStatus}
          onClearPageFilters={() => setUrlFilters({ priority: '', status: '' })}
          initialFold={foldFromUrl(location.search)}
          page={phoneTree ? undefined : pageTools}
          picker={{
            options: offered(areaDreams, selectedDream.id).map((dream) => ({ id: dream.id, label: `${dream.title}${dream.archived ? ` ${tr('(archived)')}` : ''}` })),
            onPick: shownView === 'timeline' ? pickOnTimeline : (id) => {
              setFind('');
              navigate(`/dreams/${id}${withoutShow(location.search)}`, { state: KEEP_FOCUS });
            },
            onAll: shownView === 'timeline' ? pickAllOnTimeline : undefined,
            allDreams: `/vision-map${withoutShow(location.search)}`,
            area: selectedArea ? `/dreams?visionAreaId=${selectedArea.id}` : '/dreams',
            onNewDream: () => openNewDream(selectedDream.visionAreaId),
          }}
          phone={phoneTree ? {
            ...pageTools,
            onOpenDreamDetails: () => setDreamDetailsOpen(true),
            assistantOn: !selectedDream.archived && Boolean(token) ? assistantOn : undefined,
            onToggleAssistant: () => {
              const next = !assistantOn;
              setAssistantOn(next);
              if (next) setDreamDetailsOpen(true);
            },
          } : undefined}
        />
        </Box>
        {wide && panelOpen && (
          <aside id="map-dream-panel" className="map-dream-panel" aria-label={tr('Dream panel')}>{supportCards}</aside>
        )}
        </Box>
        {!wide && !phoneTree && <Box sx={{ mt: 2 }}>{supportCards}</Box>}
        {phoneTree && (
          <BottomSheet open={dreamDetailsOpen} title={tr('Dream details')} onClose={() => setDreamDetailsOpen(false)}>
            {selectedDream.successDefinition && (
              <Typography variant="body2" sx={{ mb: 2 }}>{tr('Success looks like: {text}', { text: selectedDream.successDefinition })}</Typography>
            )}
            <Typography variant="body2" sx={{ mb: 2 }}><Link component={RouterLink} to={`/obstacles?dreamId=${selectedDream.id}`}>{tr('Blockers')}</Link></Typography>
            {supportCards}
          </BottomSheet>
        )}
        </>
      )}
      {timelineActions.dialogs}
      {editingCardDream && token && (
        <DreamEditDialog token={token} dream={editingCardDream} onClose={() => setEditingCardDream(null)}
          onSaved={async () => {
            showToast(tr('Saved.'));
            await load();
          }} />
      )}
      {newDreamAreaId !== null && token && (
        <DreamWizard
          token={token}
          visionAreas={visionAreas.filter((area) => area.status !== 'ARCHIVED')}
          initialVisionAreaId={newDreamAreaId || undefined}
          onClose={() => setNewDreamAreaId(null)}
          onCreated={(created) => {
            showToast(tr('"{title}" is on the map.', { title: created.title }));
            void load();
          }}
        />
      )}
      {mover.window}
    </PageSection>
  );
}

/** V54 (FR-54-05): ?fold=goalsOnly or ?fold=downToSteps from the Plan checklist's See them. */
function foldFromUrl(search: string): FoldChoice | undefined {
  const value = new URLSearchParams(search).get('fold');
  return value === 'goalsOnly' || value === 'downToSteps' ? value : undefined;
}

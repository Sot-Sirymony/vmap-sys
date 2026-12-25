import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import { keyframes } from '@mui/material/styles';
import { getDashboardSummary } from '../api/dashboardApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { optionsFromEntities } from '../components/common/FilterSelect';
import { lazyPart } from '../components/common/lazyPart';
import { PartErrorBoundary } from '../components/common/PartErrorBoundary';
import { StatusChip } from '../components/common/StatusChip';
import { AccountCards } from '../components/dashboard/AccountCards';
import { AttentionPanel } from '../components/dashboard/AttentionPanel';
import { rememberCompletedGoals, shouldCelebrate } from '../components/dashboard/Celebration';
import { BlockedDialog } from '../components/dashboard/BlockedDialog';
import { blockedCount, hiddenBlocked, hiddenText, isCalm } from '../components/dashboard/planSignals';
import { ChartCard } from '../components/dashboard/ChartCard';
import { ProgressTrendChart } from '../components/dashboard/charts';
import { GettingStarted } from '../components/dashboard/GettingStarted';
import { span, zoneGrid } from '../components/dashboard/grid';
import { InsightTabs } from '../components/dashboard/InsightTabs';
import { FollowUpsDueLink } from '../components/support/JourneyHeader';
import { MobileCollapse } from '../components/dashboard/MobileCollapse';
import { NextUpList, sortNextUp, type NextUpTask } from '../components/dashboard/NextUpList';
import { localDateIso } from '../utils/localDate';
import { followUpKey, useFollowUps } from '../hooks/useFollowUps';
import { sourceSentence } from '../components/follow-ups/FollowUpSource';
import { useNextActionPrompts } from '../context/NextActionPromptContext';
import { OverallProgress } from '../components/dashboard/OverallProgress';
import { DashboardFilterFields, usePhoneFilters, type DashboardFilters } from '../components/dashboard/PhoneFilters';
import { RankedProgressList, type RankedProgressItem } from '../components/dashboard/RankedProgressList';
import { StackedStatusBar, WORK_STATUS_ORDER } from '../components/dashboard/StackedStatusBar';
import { tabular } from '../components/dashboard/surface';
import { SummaryCard, type PlanSummary } from '../components/dashboard/SummaryCard';
import { ZoneHeader } from '../components/dashboard/ZoneHeader';
import { ReportReminderNotice } from '../components/report/ReportReminderNotice';
import { useAuth } from '../context/AuthContext';
import { GrowthDashboardPanel } from '../components/growth/GrowthDashboardPanel';
import { useToast } from '../context/ToastContext';
import { useStatusUndo } from '../hooks/useStatusUndo';
import { changeStatus } from '../utils/statusChange';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useIsCompact, useIsPhone } from '../hooks/useScreenSize';
import { useUrlFilter, useUrlFilterBatch } from '../hooks/useUrlFilter';
import { formatDate } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import type { DashboardSummary as DashboardSummaryData, TaskItem, VisionArea } from '../types/vision';
import { listCounts } from '../utils/plural';
import { formatNumber, formatPercent } from '../utils/format';
import { PageSection } from './PageSection';

/** V89 (FR-89-07): the record behind a Next up row, loaded when one is opened. */
const NextUpDrawer = lazyPart(() => import('../components/dashboard/NextUpDrawer'));

type DashboardPeriod = 'month' | 'quarter' | 'year';

/** BRD 25 §8 — zones fade and rise in once, 200ms, staggered; off under reduced motion. */
const fadeRise = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
`;

/** V102 (FR-102-13): ?show=blocked opens the list behind the number Blocked. */
const SHOW = 'show';

const SLOW_LOAD_MS = 10_000;

const PERIOD_OPTIONS = [
  { value: 'month', label: tr('This month') },
  { value: 'quarter', label: tr('This quarter') },
  { value: 'year', label: tr('This year') },
];

function isPeriod(value: string): value is DashboardPeriod {
  return value === 'month' || value === 'quarter' || value === 'year';
}

function isoDay(year: number, month1: number, day: number): string {
  return `${year}-${String(month1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Calendar-aligned window for the two time-based figures. All bounds are
// inclusive and computed from the browser's local date.
function periodRange(period: DashboardPeriod): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-11
  if (period === 'year') {
    return { from: isoDay(year, 1, 1), to: isoDay(year, 12, 31) };
  }
  if (period === 'quarter') {
    const startMonth = Math.floor(month / 3) * 3; // 0, 3, 6, 9
    const lastDay = new Date(year, startMonth + 3, 0).getDate();
    return { from: isoDay(year, startMonth + 1, 1), to: isoDay(year, startMonth + 3, lastDay) };
  }
  const lastDay = new Date(year, month + 1, 0).getDate();
  return { from: isoDay(year, month + 1, 1), to: isoDay(year, month + 1, lastDay) };
}

/** "Good morning, Sokha" by the user's own clock (BRD 25 §3 header). */
function greeting(fullName: string | undefined, now: Date = new Date()): string {
  const name = fullName?.trim().split(/\s+/)[0];
  const hour = now.getHours();
  let text = tr('Good evening');
  if (hour < 12) {
    text = tr('Good morning');
  } else if (hour < 18) {
    text = tr('Good afternoon');
  }
  return name ? `${text}, ${name}` : text;
}

/**
 * V78 (FR-78-08, D-78-2): the one primary action on the dashboard starts the
 * first task in Next up's order that has not been started and is not blocked.
 */
export function taskToStart(tasks: NextUpTask[], today: string = localDateIso()): NextUpTask | undefined {
  return sortNextUp(tasks, today).find((task) => task.status === 'NOT_STARTED');
}

function toNextUp(task: TaskItem): NextUpTask {
  return {
    id: task.id,
    title: task.title,
    context: task.code,
    priority: task.priority,
    dueDate: task.dueDate,
    status: task.status,
    blockerReason: task.blockerReason,
  };
}

/**
 * BRD 25 — the redesigned Dashboard. Three zones in a fixed reading order
 * (D-25-2): Today (what to do next, how am I doing), Plan health (areas,
 * goals and tasks), Insights (trend, obstacles, partners, reviews, and the
 * account cards). One request feeds it all, as before.
 */
export function DashboardPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const offerUndo = useStatusUndo(token);
  // V100: one change at a time for a task, so a second press on the circle cannot count as "before".
  const changing = useRef(new Set<number>());
  const [summary, setSummary] = useState<DashboardSummaryData | null>(null);
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slow, setSlow] = useState(false);
  const [celebration, setCelebration] = useState(0);
  // In the URL, so a scoped dashboard can be bookmarked and shared (DA-FR-16).
  const [filterVisionAreaId, setFilterVisionAreaId] = useUrlFilter('visionAreaId');
  const [periodValue, setPeriodValue] = useUrlFilter('period');
  const setFilters = useUrlFilterBatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const isPhone = useIsPhone();
  const period = isPeriod(periodValue) ? periodValue : 'month';
  const periodLabel = PERIOD_OPTIONS.find((option) => option.value === period)?.label.toLowerCase() ?? tr('this month');
  const { from, to } = periodRange(period);
  // Drill-down links carry the dashboard's vision-area scope, so the target page
  // shows the same rows the widget counted.
  const scopeSuffix = filterVisionAreaId ? `&visionAreaId=${filterVisionAreaId}` : '';
  const scoped = (base: string) => (filterVisionAreaId ? `${base}${base.includes('?') ? '&' : '?'}visionAreaId=${filterVisionAreaId}` : base);

  function reloadSummary(showSpinner: boolean) {
    if (!token) {
      return;
    }
    if (showSpinner) {
      setLoading(true);
    }
    getDashboardSummary(token, filterVisionAreaId, from, to)
      .then((summaryData) => {
        setSummary(summaryData);
        setError('');
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : tr('Unable to load dashboard.')))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    reloadSummary(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filterVisionAreaId, from, to]);

  // The dropdown always offers every area, even while the dashboard is scoped.
  useEffect(() => {
    if (!token) {
      return;
    }
    void listVisionAreas(token).then(setVisionAreas).catch(() => setVisionAreas([]));
  }, [token]);

  // BRD 25 §8: after 10 s of loading, say so calmly instead of leaving skeletons unexplained.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setSlow(true), SLOW_LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  // DA-FR-14: celebrate once when more goals are complete than at the last visit.
  // Only for the whole plan; a scoped view counts a different set of goals.
  useEffect(() => {
    if (!summary || filterVisionAreaId) {
      return;
    }
    const completed = summary.goalsByStatus?.COMPLETED ?? 0;
    const previous = rememberCompletedGoals(String(user?.id ?? 'me'), completed);
    if (shouldCelebrate(previous, completed)) {
      setCelebration((count) => count + 1);
      showToast(tr('A goal is complete. One step closer to your dream.'));
    }
    // showToast is stable; the summary is what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, filterVisionAreaId, user?.id]);

  // V44 (UX "Next up card", FR-30, FR-32): where each task comes from, and closing the loop once it is done.
  const followUps = useFollowUps(token);
  const nextActionPrompts = useNextActionPrompts();
  const sourceOf = (taskId: string | number) => {
    const followUp = followUps.byRecord.get(followUpKey('TASK', Number(taskId)));
    return followUp ? sourceSentence(followUp) : undefined;
  };

  async function completeTask(task: NextUpTask) {
    const id = Number(task.id);
    if (!token || changing.current.has(id)) {
      return;
    }
    changing.current.add(id);
    try {
      const change = await changeStatus(token, 'TASK', id, 'COMPLETED');
      offerUndo(tr('Task completed: {title}', { title: task.title }), change, () => reloadSummary(false));
      nextActionPrompts.afterComplete(followUps.byRecord.get(followUpKey('TASK', Number(task.id))));
      reloadSummary(false);
    } catch (completeError) {
      showToast(completeError instanceof Error ? completeError.message : tr('Could not complete the task.'));
    } finally {
      changing.current.delete(id);
    }
  }

  async function startTask(task: NextUpTask) {
    const id = Number(task.id);
    if (!token || changing.current.has(id)) {
      return;
    }
    changing.current.add(id);
    try {
      const change = await changeStatus(token, 'TASK', id, 'IN_PROGRESS');
      offerUndo(tr('Task started: {title}', { title: task.title }), change, () => reloadSummary(false));
      reloadSummary(false);
    } catch (startError) {
      showToast(startError instanceof Error ? startError.message : tr('Could not start the task.'));
    } finally {
      changing.current.delete(id);
    }
  }

  function openTask(task: NextUpTask) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('open', String(task.id));
      next.set('openKind', 'task');
      return next;
    });
  }

  const withBlocked = new URLSearchParams(searchParams);
  withBlocked.set(SHOW, 'blocked');
  const closeBlocked = () => setSearchParams((current) => {
    const next = new URLSearchParams(current);
    next.delete(SHOW);
    return next;
  }, { replace: true });

  const filters: DashboardFilters = {
    areaId: filterVisionAreaId,
    areas: optionsFromEntities(visionAreas, (area) => area.name),
    onArea: setFilterVisionAreaId,
    period,
    periods: PERIOD_OPTIONS,
    onPeriod: setPeriodValue,
    onClear: () => setFilters({ visionAreaId: '', period: '' }),
  };
  const phoneFilters = usePhoneFilters(filters);

  const hasArea = (summary?.totalVisionAreas ?? 0) > 0;
  const hasDream = (summary?.activeDreams ?? 0) > 0;
  const hasGoal = (summary?.activeGoals ?? 0) > 0;
  const isFirstRun = !loading && !error && summary !== null && !hasArea;
  const showOnboardingBanner = !loading && !error && summary !== null && hasArea && (!hasDream || !hasGoal);
  const cardState = loading && !summary ? 'loading' : 'ready';
  const nextTask = taskToStart((summary?.nextUpTasks ?? summary?.priorityTasks ?? []).map(toNextUp));
  // Exactly one solid button on the page (FR-78-08): Getting started has its own.
  const gettingStartedShown = isFirstRun || showOnboardingBanner;
  const newTaskPrimary = !nextTask && !gettingStartedShown;

  const addTask = () => navigate('/tasks?new=true');
  const startNext = nextTask && !gettingStartedShown ? () => void startTask(nextTask) : undefined;

  return (
    <div className="dash">
    <PageSection
      title={greeting(user?.fullName)}
      subtitle={`${formatDate(new Date())} · ${tr('{n} tasks due this week', { n: formatNumber(summary?.tasksDueThisWeek ?? 0) })}`}
      // V89 (FR-89-01, FR-89-02, D-89-6 A): on a phone, Filters and + sit beside the greeting; Start next task is in Next up.
      summary={isPhone ? phoneFilters.chip : undefined}
      titleActions={isPhone ? phoneFilters.button : undefined}
      createAction={isPhone ? { label: tr('New Task'), onClick: addTask } : undefined}
      actions={isPhone ? undefined : (
        <>
          <DashboardFilterFields filters={filters} />
          <MuiButton variant={newTaskPrimary ? 'contained' : 'outlined'} onClick={addTask} sx={{ whiteSpace: 'nowrap' }}>
            {tr('New Task')}
          </MuiButton>
          {startNext && <MuiButton variant="contained" onClick={startNext} sx={{ whiteSpace: 'nowrap' }}>{tr('Start next task')}</MuiButton>}
        </>
      )}
    >
      {isPhone && phoneFilters.sheet}
      {error && (
        <Box sx={{ display: 'grid', gap: 1.5, justifyItems: 'start' }}>
          <ErrorMessage message={error} />
          <MuiButton variant="outlined" size="small" onClick={() => reloadSummary(true)}>{tr('Try again')}</MuiButton>
        </Box>
      )}
      {slow && (
        <Box role="status" sx={{ color: 'var(--text-secondary)', fontSize: 'var(--font-meta)' }}>{tr('Still loading…')}</Box>
      )}
      {!isFirstRun && !error && <FollowUpsDueLink token={token} />}
      {isFirstRun && <GettingStarted hasArea={hasArea} hasDream={hasDream} hasGoal={hasGoal} />}
      {!isFirstRun && !error && (
        <DashboardZones
          summary={summary}
          cardState={cardState}
          visionAreas={visionAreas}
          periodLabel={periodLabel}
          dueLink={`/tasks?dueFrom=${from}&dueTo=${to}${scopeSuffix}`}
          blockedLink={`/?${withBlocked}`}
          scopeSuffix={scopeSuffix}
          scoped={scoped}
          onComplete={completeTask}
          onOpen={openTask}
          startNext={isPhone && startNext && nextTask ? (
            <MuiButton variant="contained" fullWidth onClick={startNext} aria-label={tr('Start next task: {title}', { title: nextTask.title })} sx={{ mb: 0.5 }}>
              {tr('Start next task')}
            </MuiButton>
          ) : undefined}
          sourceOf={sourceOf}
          celebration={celebration}
          before={
            <>
              {showOnboardingBanner && <GettingStarted hasArea={hasArea} hasDream={hasDream} hasGoal={hasGoal} />}
              <ReportReminderNotice token={token} />
            </>
          }
          accountCards={<AccountCards token={token} summary={summary} onChanged={() => reloadSummary(false)} />}
          attention={<PartErrorBoundary><AttentionPanel attention={summary?.attention} signals={summary?.signals} visionAreaId={filterVisionAreaId} /></PartErrorBoundary>}
          // V66 (GS-FR-32) growth view; V78 (FR-78-02) moved it under Today, so Next up comes first.
          growth={token ? <PartErrorBoundary><GrowthDashboardPanel token={token} /></PartErrorBoundary> : null}
        />
      )}
      {searchParams.get(SHOW) === 'blocked' && summary?.signals && (
        <BlockedDialog signals={summary.signals} tasksLink={scoped('/tasks?status=BLOCKED')} onClose={closeBlocked} />
      )}
      {searchParams.has('open') && <PartErrorBoundary><Suspense fallback={null}><NextUpDrawer onChanged={() => reloadSummary(false)} /></Suspense></PartErrorBoundary>}
    </PageSection>
    </div>
  );
}

type ZonesProps = {
  summary: DashboardSummaryData | null;
  cardState: 'loading' | 'ready';
  visionAreas: VisionArea[];
  periodLabel: string;
  dueLink: string;
  /** V102 (FR-102-13): opens the list of blocked tasks and steps on this page. */
  blockedLink: string;
  scopeSuffix: string;
  scoped: (base: string) => string;
  onComplete: (task: NextUpTask) => void;
  /** V89 (FR-89-07): opens a Next up task's record from its phone row. */
  onOpen: (task: NextUpTask) => void;
  /** V89 (FR-89-06): the page's one primary button, inside Next up on a phone. */
  startNext?: ReactNode;
  /** V44: "From obstacle: …" for a follow-up task. */
  sourceOf?: (taskId: string | number) => string | undefined;
  /** Increments to play the goal-completed burst (DA-FR-14). */
  celebration: number;
  before: ReactNode;
  attention: ReactNode;
  accountCards: ReactNode;
  growth?: ReactNode;
};

function DashboardZones({ summary, cardState, visionAreas, periodLabel, dueLink, blockedLink, scopeSuffix, scoped, onComplete, onOpen, startNext, sourceOf, celebration, before, attention, accountCards, growth }: ZonesProps) {
  const reduced = useReducedMotion();
  const phone = useIsPhone();
  const compact = useIsCompact();
  const tablet = compact && !phone;
  // Staggered entry per zone; nothing moves under reduced motion.
  const enter = (index: number) => (reduced ? {} : { animation: `${fadeRise} 200ms var(--motion-ease) both`, animationDelay: `${index * 40}ms` });
  const tasksByPriority = summary?.tasksByPriority ?? {};
  const nextUp = (summary?.nextUpTasks ?? summary?.priorityTasks ?? []).map(toNextUp);

  // Delta over the trend window: the last weekly point against the first.
  const trend = (summary?.progressTrend ?? []).map((point) => ({
    label: formatDate(new Date(`${point.weekEnd}T00:00:00`), { year: false }),
    progress: Number(point.progress),
  }));
  const delta = trend.length >= 2 ? trend[trend.length - 1].progress - trend[0].progress : null;

  // Areas: colour by their position among the user's areas (first five get a
  // chart slot, the rest "Other"), so an area keeps its colour across cards.
  const areaIndex = new Map([...visionAreas].sort((a, b) => a.id - b.id).map((area, index) => [area.name, { area, index }]));
  const areaColor = (name: string) => {
    const found = areaIndex.get(name);
    return found && found.index < 5 ? `var(--chart-${found.index + 1})` : 'var(--chart-other)';
  };
  const dreamsByArea = summary?.dreamsByVisionArea ?? {};
  const dreamCount = (name: string) => {
    const count = dreamsByArea[name] ?? 0;
    return count === 1 ? tr('1 dream') : tr('{n} dreams', { n: formatNumber(count) });
  };
  const areaItems: RankedProgressItem[] = (summary?.visionAreaProgress ?? []).map((entry) => {
    const area = areaIndex.get(entry.name)?.area;
    return {
      id: entry.name,
      label: entry.name,
      value: Number(entry.progress),
      caption: dreamCount(entry.name),
      color: areaColor(entry.name),
      to: area ? `/dreams?visionAreaId=${area.id}` : undefined,
    };
  });

  const goalsByStatus = summary?.goalsByStatus ?? {};
  const tasksByStatus = summary?.tasksByStatus ?? {};
  const statusTotal = WORK_STATUS_ORDER.reduce((sum, status) => sum + (goalsByStatus[status] ?? 0) + (tasksByStatus[status] ?? 0), 0);

  const blockedWithoutPartner = summary?.attention?.blockedTasksWithoutPartner.length ?? 0;
  const obstaclesWithoutNextAction = summary?.attention?.obstaclesWithoutNextAction ?? 0;
  const openByPriority = tr('{critical} Critical · {high} High open', { critical: formatNumber(tasksByPriority.CRITICAL ?? 0), high: formatNumber(tasksByPriority.HIGH ?? 0) });
  const counts = tr('{areas} areas · {dreams} dreams · {goals} goals · {tasks} open tasks', {
    areas: formatNumber(summary?.totalVisionAreas ?? 0),
    dreams: formatNumber(summary?.activeDreams ?? 0),
    goals: formatNumber(summary?.activeGoals ?? 0),
    tasks: formatNumber(summary?.activeTasks ?? 0),
  });
  const moonshots = (summary?.moonshotGoals ?? 0) + (summary?.moonshotDreams ?? 0) > 0
    ? tr('{goals} moonshot goals · {dreams} moonshot dreams', { goals: formatNumber(summary?.moonshotGoals ?? 0), dreams: formatNumber(summary?.moonshotDreams ?? 0) })
    : undefined;
  // V44 (FR-33): how many blockers nothing is acting on; else the V25 caption.
  let blockedNote: string | undefined;
  if (obstaclesWithoutNextAction > 0) blockedNote = tr('{n} with no next action', { n: formatNumber(obstaclesWithoutNextAction) });
  else if (blockedWithoutPartner > 0) blockedNote = tr('{n} need a partner', { n: formatNumber(blockedWithoutPartner) });
  // V102 (FR-102-13): with blocked steps the number is more than its tasks, so the line says what it holds.
  const { blockedSteps = [], blockedTasks: blockedTaskItems = [] } = summary?.signals ?? {};
  const blockedHidden = summary?.signals ? hiddenText(hiddenBlocked(summary.signals)) : null;
  if (blockedSteps.length > 0 || blockedHidden) {
    blockedNote = [listCounts({ steps: blockedSteps.length, tasks: blockedTaskItems.length }), blockedHidden, blockedNote].filter(Boolean).join(' · ');
  }
  const calm = isCalm(summary);
  const planSummary: PlanSummary = {
    loading: cardState === 'loading',
    progress: Number(summary?.averageProgress ?? 0),
    delta,
    counts,
    moonshots,
    celebration,
    figures: [
      {
        key: 'due', short: tr('Due'), full: tr('Due {period}', { period: periodLabel }), value: summary?.tasksDueInPeriod ?? 0, to: dueLink,
        caption: tr('{n} completed {period}', { n: formatNumber(summary?.completedTasksInPeriod ?? 0), period: periodLabel }),
      },
      { key: 'overdue', short: tr('Late'), full: tr('Overdue Tasks'), value: summary?.overdueTasks ?? 0, calmWhenZero: calm, to: scoped('/tasks?overdue=true') },
      { key: 'blocked', short: tr('Blocked'), full: tr('Blocked'), value: blockedCount(summary), calmWhenZero: calm, to: blockedLink, caption: blockedNote },
    ],
  };

  const insightTabs = (
    <InsightTabs
      obstaclesByType={summary?.activeObstaclesByType ?? {}}
      blockedTasks={summary?.blockedTasks ?? 0}
      partnersByStatus={summary?.partnersByStatus ?? {}}
      reviewCadence={summary?.reviewCadence ?? {}}
      weeksWithDiligence={summary?.weeksWithDiligence ?? 0}
      scope={scopeSuffix}
      obstaclesWithoutNextAction={obstaclesWithoutNextAction}
      partnersWithoutNextAction={summary?.attention?.partnersWithoutNextAction ?? 0}
      obstaclesNeedingNextAction={summary?.attention?.obstaclesNeedingNextAction ?? []}
      partnersNeedingNextAction={summary?.attention?.partnersNeedingNextAction ?? []}
    />
  );

  return (
    <Box className="dash-zone" sx={{ display: 'grid', gap: { xs: 2, md: 'var(--style-zone-gap)' } }}>
      {before}

      {/* ---------------- Today ---------------- */}
      <Box component="section" className="dash-zone" aria-labelledby="zone-today" sx={{ display: 'grid', gap: 2, ...enter(0) }}>
        <ZoneHeader id="zone-today" label={tr('Today')} />
        <Box sx={zoneGrid}>
          <Box sx={span(5, 8)}>
            <ChartCard title={tr('Next up')} caption={tr('Overdue first, then due today, then by priority')} state={cardState}>
              {startNext}
              <NextUpList tasks={nextUp} onComplete={onComplete} onOpen={onOpen} sourceOf={sourceOf} emptyMessage={tr('Nothing open right now. Add a task to a goal to see it here.')} />
              {compact ? (
                // V89 (FR-89-08): the whole row is one 44 px link.
                <Link to={scoped('/tasks')} className="dash-row-link">
                  <Box component="span" sx={{ ...tabular, color: 'var(--text-secondary)' }}>{openByPriority}</Box>
                  <b>{tr('View all tasks')}</b>
                </Link>
              ) : (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 1.5, pt: 1.5, borderTop: '1px solid var(--divider)' }}>
                <Box component="span" sx={{ ...tabular, fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>
                  {openByPriority}
                </Box>
                <Box component={Link} to={scoped('/tasks')} className="dash-link" sx={{ color: 'var(--primary)', fontSize: 'var(--font-meta)', fontWeight: 500, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                  {tr('View all tasks')}
                </Box>
              </Box>
              )}
            </ChartCard>
          </Box>

          {compact ? (
            <>
              {/* V89 (FR-89-09, FR-89-25): below 900 px one Summary card replaces the ring and the three number cards. */}
              <Box sx={span(3, 4, 1)}>
                <SummaryCard {...planSummary} fullLabels={tablet} />
              </Box>
              {/* V89 (FR-89-24): on a tablet the Insights tabs sit beside the Summary card. */}
              {tablet && <Box sx={span(3, 4, 1)}>{insightTabs}</Box>}
            </>
          ) : (
            <OverallProgress {...planSummary} />
          )}
        </Box>
      </Box>

      {growth}

      {/* ---------------- Plan health ---------------- */}
      <Box component="section" className="dash-zone" aria-labelledby="zone-health" sx={{ display: 'grid', gap: 2, ...enter(1) }}>
        <ZoneHeader id="zone-health" label={tr('Plan health')} />
        <Box sx={zoneGrid}>
          <Box sx={span('1 / -1', 7, 1)}>
            <ChartCard
              title={tr('Vision Area progress')}
              caption={tr('Average goal progress per area — lowest first is what needs attention')}
              state={areaItems.length === 0 && cardState === 'ready' ? 'empty' : cardState}
              emptyMessage={tr('No vision areas yet.')}
              table={
                <table className="data-table">
                  <thead><tr><th>{tr('Vision Area')}</th><th>{tr('Progress')}</th><th>{tr('Dreams')}</th></tr></thead>
                  <tbody>
                    {areaItems.map((item) => (
                      <tr key={item.id}><td>{item.label}</td><td>{formatPercent(item.value)}</td><td>{formatNumber(dreamsByArea[item.label] ?? 0)}</td></tr>
                    ))}
                  </tbody>
                </table>
              }
            >
              <RankedProgressList items={areaItems} label={tr('Vision Area progress')} />
            </ChartCard>
          </Box>
          <Box sx={span('1 / -1', 5, 1)}>
            <MobileCollapse name="status" label={tr('Show goals and tasks by status')}>
            <ChartCard
              title={tr('Goals and tasks by status')}
              caption={tr('Completed sits on the right, so the bar fills towards green')}
              state={statusTotal === 0 && cardState === 'ready' ? 'empty' : cardState}
              emptyMessage={tr('No goals or tasks yet.')}
              table={
                <table className="data-table">
                  <thead><tr><th>{tr('Status')}</th><th>{tr('Goals')}</th><th>{tr('Tasks')}</th></tr></thead>
                  <tbody>
                    {WORK_STATUS_ORDER.map((status) => (
                      <tr key={status}>
                        <td><StatusChip status={status} /></td>
                        <td><Link to={scoped(`/goals?status=${status}`)}>{formatNumber(goalsByStatus[status] ?? 0)}</Link></td>
                        <td><Link to={scoped(`/tasks?status=${status}`)}>{formatNumber(tasksByStatus[status] ?? 0)}</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            >
              <Box sx={{ display: 'grid', gap: 2.5 }}>
                <StackedStatusBar label={tr('Goals')} counts={goalsByStatus} />
                <StackedStatusBar label={tr('Tasks')} counts={tasksByStatus} />
              </Box>
              {Object.keys(dreamsByArea).length > 0 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.75, mt: 2.5, pt: 1.75, borderTop: '1px solid var(--divider)', fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>
                  <span>{tr('Dreams by vision area')}</span>
                  {Object.entries(dreamsByArea).map(([name, count]) => {
                    const area = areaIndex.get(name)?.area;
                    const content = (
                      <>
                        <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: areaColor(name) }} />
                        {name} <Box component="b" sx={{ ...tabular, color: 'var(--text-primary)', fontWeight: 600 }}>{formatNumber(count)}</Box>
                      </>
                    );
                    return area ? (
                      <Box key={name} component={Link} to={`/dreams?visionAreaId=${area.id}`} className="dash-link" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{content}</Box>
                    ) : (
                      <Box key={name} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>{content}</Box>
                    );
                  })}
                </Box>
              )}
            </ChartCard>
            </MobileCollapse>
          </Box>
        </Box>
      </Box>

      {/* ---------------- Insights ---------------- */}
      <Box component="section" className="dash-zone" aria-labelledby="zone-insights" sx={{ display: 'grid', gap: 2, ...enter(2) }}>
        <ZoneHeader id="zone-insights" label={tr('Insights')} />
        {attention}
        <Box sx={zoneGrid}>
          <Box sx={{ ...span('1 / -1', 7), order: { xs: 2, lg: 0 } }}>
            <MobileCollapse name="trend" label={tr('Show the progress trend')}>
            <ChartCard
              title={tr('Progress trend')}
              caption={tr('Portfolio-wide average task progress over the last 12 weeks')}
              state={trend.length === 0 && cardState === 'ready' ? 'empty' : cardState}
              emptyMessage={tr('No progress logged yet — update a task\'s progress to start the trend.')}
              table={
                <table className="data-table">
                  <thead><tr><th>{tr('Week ending')}</th><th>{tr('Progress')}</th></tr></thead>
                  <tbody>{trend.map((point) => <tr key={point.label}><td>{point.label}</td><td>{formatPercent(point.progress)}</td></tr>)}</tbody>
                </table>
              }
            >
              <Box sx={{ width: '100%', height: 220 }} role="img" aria-label={trend.length >= 2 ? tr('Progress went from {from} to {to} over 12 weeks', { from: formatPercent(trend[0].progress), to: formatPercent(trend[trend.length - 1].progress) }) : tr('Progress trend')}>
                <ProgressTrendChart data={trend} />
              </Box>
            </ChartCard>
            </MobileCollapse>
          </Box>
          {!tablet && <Box sx={{ ...span('1 / -1', 5), order: { xs: 1, lg: 0 } }}>{insightTabs}</Box>}
        </Box>
        <Box sx={{ display: 'grid', gap: { xs: 'var(--style-gap-sm)', md: 'var(--style-gap-md)', lg: 'var(--style-gap-lg)' }, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start' }}>
          {accountCards}
        </Box>
      </Box>
    </Box>
  );
}

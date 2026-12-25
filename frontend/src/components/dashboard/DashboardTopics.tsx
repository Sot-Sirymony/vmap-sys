import type { ReactNode } from 'react';
import { Link } from 'react-router';
import Box from '@mui/material/Box';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { tr } from '../../i18n/translate';
import type { GrowthDashboard } from '../../types/growth';
import type { DashboardSummary, VisionArea } from '../../types/vision';
import { formatNumber, formatPercent } from '../../utils/format';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { StatusChip } from '../common/StatusChip';
import { GrowthDashboardPanel } from '../growth/GrowthDashboardPanel';
import { growthWeeks, hasProgress } from '../growth/growthWeeks';
import { PROGRESS_LINES } from '../growth/progressLines';
import { AttentionPanel } from './AttentionPanel';
import { ChartCard } from './ChartCard';
import { GrowthProgressChart } from './charts';
import { EnergyBudgetCard } from './EnergyBudgetCard';
import { GratitudeCard } from './GratitudeCard';
import { span, zoneGrid } from './grid';
import { InsightTabs } from './InsightTabs';
import { ProgressMetricsCard } from './ProgressMetricsCard';
import { RankedProgressList, type RankedProgressItem } from './RankedProgressList';
import { ReminderSummaryLine } from './ReminderSummaryLine';
import { StackedStatusBar, WORK_STATUS_ORDER } from './StackedStatusBar';
import { StreamlineCard } from './StreamlineCard';
import { tabular } from './surface';

export type DashboardTopic = 'progress' | 'habits' | 'plan';

export type TopicProps = {
  token: string | null;
  summary: DashboardSummary | null;
  visionAreas: VisionArea[];
  /** Undefined while loading, null when it could not be loaded. */
  growth: GrowthDashboard | null | undefined;
  onRetryGrowth: () => void;
  onChanged: () => void;
  visionAreaId: string;
  scoped: (base: string) => string;
};

/** What is inside the Dashboard's three folded topics (V102, FR-102-18). Loaded when the first one is opened. */
export function DashboardTopics({ topic, ...props }: Readonly<TopicProps & { topic: DashboardTopic }>) {
  if (topic === 'progress') return <ProgressTopic {...props} />;
  return topic === 'habits' ? <HabitsTopic {...props} /> : <PlanTopic {...props} />;
}

const cardState = (summary: DashboardSummary | null) => (summary ? 'ready' : 'loading');

/** One card that cannot be drawn does not take the others with it. */
const Part = ({ children }: Readonly<{ children: ReactNode }>) => <PartErrorBoundary>{children}</PartErrorBoundary>;

function ProgressTopic({ token, summary, visionAreas, growth, onRetryGrowth, scoped }: Readonly<TopicProps>) {
  const weeks = growth ? growthWeeks(growth) : [];
  // Areas: colour by their position among the user's areas (first five get a
  // chart slot, the rest "Other"), so an area keeps its colour across cards.
  const areaIndex = new Map([...visionAreas].sort((a, b) => a.id - b.id).map((area, index) => [area.name, { area, index }]));
  const areaColor = (name: string) => {
    const found = areaIndex.get(name);
    return found && found.index < 5 ? `var(--chart-${found.index + 1})` : 'var(--chart-other)';
  };
  const areaLink = (name: string) => {
    const area = areaIndex.get(name)?.area;
    return area ? `/dreams?visionAreaId=${area.id}` : undefined;
  };
  const dreamsByArea = summary?.dreamsByVisionArea ?? {};
  const dreamCount = (name: string) => {
    const count = dreamsByArea[name] ?? 0;
    return count === 1 ? tr('1 dream') : tr('{n} dreams', { n: formatNumber(count) });
  };
  const areaItems: RankedProgressItem[] = (summary?.visionAreaProgress ?? []).map(({ name, progress }) => ({
    id: name, label: name, value: Number(progress), caption: dreamCount(name), color: areaColor(name), to: areaLink(name),
  }));
  const goalsByStatus = summary?.goalsByStatus ?? {};
  const tasksByStatus = summary?.tasksByStatus ?? {};
  const statusTotal = WORK_STATUS_ORDER.reduce((sum, status) => sum + (goalsByStatus[status] ?? 0) + (tasksByStatus[status] ?? 0), 0);
  const state = cardState(summary);
  let chartState: 'loading' | 'error' | 'empty' | 'ready' = hasProgress(weeks) ? 'ready' : 'empty';
  if (growth === undefined) chartState = 'loading';
  else if (growth === null) chartState = 'error';

  return (
    <Box sx={zoneGrid}>
      <Box sx={span('1 / -1', 7)}>
        <ChartCard
          title={tr('Steps and tasks done each week')}
          caption={tr('The last 12 weeks. Press a name to hide or show its line.')}
          state={chartState}
          onRetry={onRetryGrowth}
          emptyMessage={tr('Nothing to chart yet. Lines appear once a week has planned steps or tasks.')}
          table={
            <table className="data-table growth-chart-table">
              <thead><tr><th scope="col">{tr('Week from')}</th>{PROGRESS_LINES.map((line) => <th scope="col" key={line.key}>{tr(line.label)}</th>)}</tr></thead>
              <tbody>
                {weeks.map((point) => (
                  <tr key={point.week}><td>{point.week}</td>{PROGRESS_LINES.map(({ key }) => <td key={key}>{point[key] == null ? '–' : `${point[key]}%`}</td>)}</tr>
                ))}
              </tbody>
            </table>
          }
        >
          <GrowthProgressChart weeks={weeks} />
        </ChartCard>
      </Box>
      <Box sx={span('1 / -1', 5)}>
        <ChartCard
          title={tr('Goals and tasks by status')}
          caption={tr('Completed sits on the right, so the bar fills towards green')}
          state={statusTotal === 0 && state === 'ready' ? 'empty' : state}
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
                const to = areaLink(name);
                const content = (
                  <>
                    <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: areaColor(name) }} />
                    {name} <Box component="b" sx={{ ...tabular, color: 'var(--text-primary)', fontWeight: 600 }}>{formatNumber(count)}</Box>
                  </>
                );
                return to ? (
                  <Box key={name} component={Link} to={to} className="dash-link" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{content}</Box>
                ) : (
                  <Box key={name} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>{content}</Box>
                );
              })}
            </Box>
          )}
        </ChartCard>
      </Box>
      <Box sx={span('1 / -1', 7)}>
        <ChartCard
          title={tr('Vision Area progress')}
          caption={tr('Average goal progress per area — lowest first is what needs attention')}
          state={areaItems.length === 0 && state === 'ready' ? 'empty' : state}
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
      <Box sx={span('1 / -1', 5)}><Part><ProgressMetricsCard token={token} /></Part></Box>
    </Box>
  );
}

function HabitsTopic({ token, summary, growth, onRetryGrowth, onChanged }: Readonly<TopicProps>) {
  const { hidden: hideWisdom } = useHideWisdom(token ?? '');
  return (
    <>
      {growth
        ? <Part><GrowthDashboardPanel data={growth} hideWisdom={hideWisdom} /></Part>
        : <ChartCard title={tr('This week')} state={growth === null ? 'error' : 'loading'} onRetry={onRetryGrowth} />}
      <Box sx={zoneGrid}>
        <Box sx={span('1 / -1', 6)}><Part><EnergyBudgetCard budget={summary?.energyBudget} /></Part></Box>
        <Box sx={span('1 / -1', 6)}><Part><GratitudeCard token={token} gratitude={summary?.gratitude} onChanged={onChanged} /></Part></Box>
      </Box>
      <ReminderSummaryLine token={token} />
    </>
  );
}

function PlanTopic({ token, summary, visionAreaId }: Readonly<TopicProps>) {
  const attention = summary?.attention;
  return (
    <>
      <Part><AttentionPanel attention={attention} signals={summary?.signals} visionAreaId={visionAreaId} /></Part>
      <Box sx={zoneGrid}>
        <Box sx={span('1 / -1', summary?.streamline ? 7 : '1 / -1')}>
          <Part>
            <InsightTabs
              obstaclesByType={summary?.activeObstaclesByType ?? {}}
              blockedTasks={summary?.blockedTasks ?? 0}
              partnersByStatus={summary?.partnersByStatus ?? {}}
              reviewCadence={summary?.reviewCadence ?? {}}
              weeksWithDiligence={summary?.weeksWithDiligence ?? 0}
              scope={visionAreaId ? `&visionAreaId=${visionAreaId}` : ''}
              obstaclesWithoutNextAction={attention?.obstaclesWithoutNextAction ?? 0}
              partnersWithoutNextAction={attention?.partnersWithoutNextAction ?? 0}
              obstaclesNeedingNextAction={attention?.obstaclesNeedingNextAction ?? []}
              partnersNeedingNextAction={attention?.partnersNeedingNextAction ?? []}
            />
          </Part>
        </Box>
        {summary?.streamline && <Box sx={span('1 / -1', 5)}><Part><StreamlineCard token={token} streamline={summary.streamline} /></Part></Box>}
      </Box>
    </>
  );
}

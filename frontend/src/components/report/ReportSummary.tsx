import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { ReportFilter } from '../../api/reportApi';
import { useStoredState } from '../../hooks/useStoredState';
import { tr } from '../../i18n/translate';
import type { ManagementReport, ObstacleType } from '../../types/vision';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import {
  blockedTasksLink, changeWords, dueSoonUntil, goalChangeText, goalsWithoutTarget, noTargetLink, obstaclesLink, overdueTasksLink, reportDate, unplacedLink,
} from '../../utils/managementReport';
import { surface } from '../../design/surface';
import { Button } from '../common/Button';
import { listCounts } from '../../utils/plural';
import { DataTable, type DataTableColumn } from '../common/DataTable';
import { ProgressBar } from '../common/ProgressBar';
import { BlockersChart, ProgressTrendCard, TasksByStatusChart } from './ReportCharts';
import {
  ChangeLine, GoalHealthList, GoalProgressBars, HEALTH_RANK, HealthWithReasons, NeedsAttentionList, PeriodCard, PriorityBars,
  SummaryTile, WhatChangedCard, type GoalRow,
} from './ReportSummaryParts';

/** Q-50-6: whether Charts was left open, remembered in this browser. */
export const CHARTS_OPEN_KEY = 'vision-map:report-charts-open';

/**
 * V50 FR-50-04: goal health in words, "3 on track · 2 at risk · 1 off track",
 * leaving out the parts that are zero.
 */
export function healthWords(health: Partial<Record<string, number>>): string {
  const parts = [
    [health.GREEN ?? 0, '{count} on track'],
    [health.AMBER ?? 0, '{count} at risk'],
    [health.RED ?? 0, '{count} off track'],
  ] as const;
  const words = parts.filter(([count]) => count > 0).map(([count, text]) => tr(text, { count }));
  return words.length ? words.join(' · ') : tr('No open goals');
}

/** V50 FR-50-04: what each health means, in words, beside the tile and the goal health list. */
function HealthMeaning() {
  const items = [
    [tr('On track'), tr('No overdue work, no open blocker, and not behind schedule.')],
    [tr('At risk'), tr('Overdue work, an open blocker, or more than 20 points behind schedule.')],
    [tr('Off track'), tr('Overdue, or a blocked task or a critical blocker.')],
    [tr('Done – open work'), tr('Completed, but tasks are still open.')],
    [tr('Done'), tr('Completed, with no open work.')],
  ];
  return (
    <Box component="section" id="report-health-meaning" aria-label={tr('What the health words mean')} sx={surface('card')}>
      <Box component="dl" sx={{ m: 0, display: 'grid', gap: 0.75 }}>
        {items.map(([term, meaning]) => (
          <Box key={term} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Typography component="dt" sx={{ fontWeight: 600, fontSize: 'var(--font-body-sm)' }}>{term}:</Typography>
            <Typography component="dd" sx={{ m: 0, fontSize: 'var(--font-body-sm)' }}>{meaning}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** V50 FR-50-02: the same opening sentences the files start with. */
function ExecutiveSummaryCard({ sentences, noTarget, noTargetTo }: Readonly<{
  sentences: string[];
  /** V125 FR-125-37: open goals without a target date. */
  noTarget: number;
  /** Where the owner finds them; left out for a reader. */
  noTargetTo?: string;
}>) {
  return (
    <Box component="section" aria-label={tr('In short')} sx={surface('card')}>
      <Typography component="h3" sx={{ fontSize: 'var(--font-body)', fontWeight: 600, mb: 0.5 }}>{tr('In short')}</Typography>
      <Typography component="p" sx={{ m: 0, fontSize: 'var(--font-body)' }} data-testid="executive-summary">
        {sentences.join(' ')}
      </Typography>
      {noTarget > 0 && (
        <Typography component="p" sx={{ m: 0, mt: 0.75, fontSize: 'var(--font-meta)', color: 'var(--text-secondary)' }}>
          {noTarget === 1 ? tr('1 goal has no target date, so its progress is not checked against time.')
            : tr('{count} goals have no target date, so their progress is not checked against time.', { count: noTarget })}
          {noTargetTo && <> <Link to={noTargetTo}>{noTarget === 1 ? tr('Show this goal') : tr('Show these goals')}</Link></>}
        </Typography>
      )}
    </Box>
  );
}

/**
 * V18 MR-FR-07 to MR-FR-13, V19 RM-FR-07 to RM-FR-37, laid out by V50
 * (FR-50-03) as a briefing, in the order a reader needs: the executive
 * summary, the user's own words, what changed, what needs attention, goal
 * health with reasons, the key numbers, then Charts (closed by default, each
 * chart once) and the goal details table.
 */
export function ReportSummary({
  report, filter, onShowDetails, comparisonHint, compareChooser, yourWords, onOpenRecord, shared = false,
}: Readonly<{
  report: ManagementReport;
  filter: ReportFilter;
  onShowDetails?: () => void;
  /** V19 RM-FR-36: shown when there is no comparison and no chooser. */
  comparisonHint?: string;
  /** V50 FR-50-03, AC-50-03: the compare chooser shown when there is no comparison yet. */
  compareChooser?: ReactNode;
  /** The user's commentary, after the executive summary. */
  yourWords?: ReactNode;
  /** V50 FR-50-14: opens a task, step or goal in the record drawer. */
  onOpenRecord?: (kind: 'task' | 'step' | 'goal', id: number) => void;
  /**
   * V19 RM-FR-47: the reviewer's read-only view through a share link: no links into the plan, no "needs attention"
   * list, and no goal health when it was not shared.
   */
  shared?: boolean;
}>) {
  const [chartsOpen, setChartsOpen] = useStoredState<boolean>(CHARTS_OPEN_KEY, false);
  const [meaningOpen, setMeaningOpen] = useState(false);
  const showGoals = !shared || report.goals.length > 0;
  const { headline } = report;
  const blockedSteps = headline.blockedSteps ?? 0;
  const comparison = report.comparison ?? null;
  const goalRows: GoalRow[] = report.goals.map((goal) => ({ ...goal, id: goal.goalId }));
  const change = (value: number, words: string) => (comparison ? <ChangeLine value={value} words={words} /> : undefined);
  const activeGoals = report.goals.filter((goal) => goal.health !== 'DONE').length;
  const noTarget = goalsWithoutTarget(report);
  const blockerKinds = Object.entries(report.blockersByKind)
    .filter(([, count]) => (count ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([kind, count]) => `${count} ${tr(obstacleTypeLabels[kind as ObstacleType]).toLowerCase()}`)
    .join(', ');
  const meaningToggle = (
    <Button variant="secondary" aria-expanded={meaningOpen} aria-controls="report-health-meaning"
      onClick={() => setMeaningOpen((open) => !open)}>
      {meaningOpen ? tr('Hide the meanings') : tr('What do these mean?')}
    </Button>
  );
  const columns: DataTableColumn<GoalRow>[] = [
    ...(report.scope.kind === 'DREAM' ? [] : [{
      key: 'dream', label: tr('Dream'), sortValue: (row: GoalRow) => row.dreamTitle, render: (row: GoalRow) => row.dreamTitle,
    }]),
    { key: 'goal', label: tr('Goal'), sortValue: (row) => row.goalTitle, render: (row) => row.goalTitle },
    {
      key: 'health',
      label: tr('Health'),
      sortValue: (row) => HEALTH_RANK[row.health],
      render: (row) => <HealthWithReasons health={row.health} reasons={row.reasons ?? []} />,
    },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (row) => Number(row.progress),
      render: (row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 120 }}>
          <Box sx={{ flex: 1 }}><ProgressBar value={Number(row.progress)} /></Box>
          <span>{Math.round(Number(row.progress))}%</span>
        </Box>
      ),
    },
    // V50 FR-50-06: the user's date format, never ISO text.
    { key: 'target', label: tr('Target date'), sortValue: (row) => row.targetDate ?? '9999',
      render: (row) => (row.targetDate ? reportDate(row.targetDate) : '—') },
    { key: 'overdue', label: tr('Overdue tasks'), sortValue: (row) => row.overdueTasks, render: (row) => row.overdueTasks },
    { key: 'blocked', label: tr('Blocked items'), sortValue: (row) => row.blockedItems, render: (row) => row.blockedItems },
    { key: 'next', label: tr('Next action'), render: (row) => row.nextAction ?? '—' },
    ...(comparison ? [{
      key: 'change',
      label: tr('Change'),
      render: (row: GoalRow) => goalChangeText(comparison.goals.find((goal) => goal.goalId === row.goalId), row) || '—',
    }] : []),
  ];

  return (
    <Stack spacing={3} className="report-briefing">
      <Typography component="h2" sx={{ fontSize: 'var(--font-title-panel)', fontWeight: 600, m: 0 }}>{tr('Summary')}</Typography>

      {report.executiveSummary && report.executiveSummary.length > 0 && (
        <ExecutiveSummaryCard sentences={report.executiveSummary} noTarget={noTarget} noTargetTo={shared ? undefined : noTargetLink(filter)} />
      )}

      {yourWords}

      {comparison && <WhatChangedCard comparison={comparison} onShowDetails={onShowDetails} />}
      {!comparison && compareChooser && (
        <Alert severity="info" icon={false} sx={{ '& .MuiAlert-message': { width: '100%' } }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <Typography variant="body2" sx={{ flex: '1 1 240px' }}>{tr('Compare with your last final report to see what changed.')}</Typography>
            {compareChooser}
          </Box>
        </Alert>
      )}
      {!comparison && !compareChooser && comparisonHint && <Alert severity="info">{comparisonHint}</Alert>}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))' }}>
        {!shared && <NeedsAttentionList items={report.attention} onOpenRecord={onOpenRecord} />}
        {showGoals && <GoalHealthList goals={report.goals} action={meaningToggle} />}
      </Box>

      <Box component="section" aria-label={tr('Key metrics')} className="report-tiles"
        sx={{ display: 'grid', gap: 1.75, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fit, minmax(140px, 1fr))' } }}>
        <SummaryTile label={tr('Overall progress')} value={`${headline.overallProgress}%`}
          sub={tr('Across {count} active goal(s)', { count: activeGoals })}
          extra={comparison && change(comparison.headline.overallProgress, changeWords('progress', comparison.headline.overallProgress, ''))} />
        <SummaryTile label={tr('Goals by health')}
          value={<Box component="span" sx={{ fontSize: 'var(--font-body)', display: 'block' }}>{healthWords(headline.goalsByHealth)}</Box>}
          extra={showGoals ? undefined : meaningToggle} />
        <SummaryTile label={tr('Overdue tasks')} value={headline.overdueTasks} tone={headline.overdueTasks > 0 ? 'red' : undefined}
          to={!shared && headline.overdueTasks > 0 ? overdueTasksLink(filter) : undefined} hint={tr('View overdue tasks')}
          extra={comparison && change(comparison.headline.overdueTasks, changeWords('count', comparison.headline.overdueTasks, tr('overdue tasks')))} />
        {/* V102 (FR-102-12, FR-102-13): the same number as on the Dashboard; a report saved before V102 has only the tasks. */}
        <SummaryTile label={blockedSteps > 0 ? tr('Blocked') : tr('Blocked tasks')} value={headline.blockedTasks + blockedSteps}
          tone={headline.blockedTasks + blockedSteps > 0 ? 'amber' : undefined}
          sub={blockedSteps > 0 ? listCounts({ steps: blockedSteps, tasks: headline.blockedTasks }) : undefined}
          to={!shared && headline.blockedTasks > 0 ? blockedTasksLink(filter) : undefined} hint={tr('View blocked tasks')}
          extra={comparison && change(comparison.headline.blockedTasks, changeWords('count', comparison.headline.blockedTasks, tr('blocked tasks')))} />
        <SummaryTile label={tr('Open blockers')} value={headline.openBlockers} sub={blockerKinds || tr('None open')}
          extra={comparison && change(comparison.headline.openBlockers, changeWords('count', comparison.headline.openBlockers, tr('open blockers')))} />
        <SummaryTile label={tr('Due in next 14 days')} value={headline.dueSoonTasks} tone={headline.dueSoonTasks > 0 ? 'green' : undefined}
          sub={tr('Due by {date}', { date: reportDate(dueSoonUntil(report.asOf)) })}
          extra={comparison && change(comparison.headline.dueSoonTasks, changeWords('count', comparison.headline.dueSoonTasks, tr('tasks due soon')))} />
      </Box>

      {meaningOpen && <HealthMeaning />}

      {!shared && report.unplacedObstacles > 0 && (
        <Alert severity="warning" action={<Link to={unplacedLink(filter)}>{tr('Show them')}</Link>}>
          {tr('{count} blocker(s) are not on a step yet, so they are not counted on any goal.', { count: report.unplacedObstacles })}
        </Alert>
      )}

      {/* V38.5: blockers nobody has been lined up to help with yet. */}
      {!shared && (report.blockersWithoutHelper ?? 0) > 0 && (
        <Alert severity="info" action={<Link to={obstaclesLink(filter)}>{tr('Add helpers')}</Link>}>
          {tr('{count} open blocker(s) have no helper yet.', { count: report.blockersWithoutHelper ?? 0 })}
        </Alert>
      )}

      <PeriodCard report={report} />

      {/* V50 FR-50-05: each chart once, under Charts, closed until asked for (open again next time, Q-50-6). */}
      <Box>
        <Button variant="secondary" aria-expanded={chartsOpen} aria-controls="report-charts" onClick={() => setChartsOpen(!chartsOpen)}>
          {chartsOpen ? tr('Hide charts') : tr('Charts')}
        </Button>
        {chartsOpen && (
          <Box id="report-charts" component="section" aria-label={tr('Charts')}
            sx={{ mt: 2, display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))' }}>
            {showGoals && <GoalProgressBars goals={report.goals} />}
            <PriorityBars report={report} />
            <TasksByStatusChart report={report} />
            <BlockersChart report={report} />
            <Box sx={{ gridColumn: '1 / -1' }}><ProgressTrendCard report={report} /></Box>
          </Box>
        )}
      </Box>

      {showGoals && (
        <Card component="section" aria-label={tr('Goal details')}>
          <CardHeader title={tr('Goal details')} titleTypographyProps={{ variant: 'subtitle1', component: 'h3', fontWeight: 600 }} />
          <CardContent sx={{ pt: 0 }}>
            <DataTable rows={goalRows} columns={columns} emptyMessage={tr('No goals in this scope.')} defaultSortKey="health" />
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { ReportFilter } from '../../api/reportApi';
import { surface } from '../../design/surface';
import { useIsPhone } from '../../hooks/useScreenSize';
import { useStoredState } from '../../hooks/useStoredState';
import { tr } from '../../i18n/translate';
import type { ManagementReport } from '../../types/vision';
import { goalsWithoutTarget, noTargetLink, obstaclesLink, unplacedLink } from '../../utils/managementReport';
import { ExecutiveSummaryCard } from './ExecutiveSummaryCard';
import { GoalDetailsCard } from './GoalDetailsCard';
import { HealthDefinitionsDialog } from './HealthDefinitionsDialog';
import { BlockersChart, ProgressTrendCard, TasksByStatusChart } from './ReportCharts';
import { ReportKeyNumbers } from './ReportKeyNumbers';
import {
  GoalHealthList, GoalProgressBars, NeedsAttentionList, PeriodCard, PriorityBars, ReportCardHead, WhatChangedCard,
} from './ReportSummaryParts';
import './report.css';
import { scrollToPart } from '../../utils/scroll';

/** Q-50-6: whether Charts was left open, remembered in this browser. */
export const CHARTS_OPEN_KEY = 'vision-map:report-charts-open';

/**
 * V18 MR-FR-07 to MR-FR-13, V19 RM-FR-07 to RM-FR-37, laid out by V125 (D-125-3): the summary card, the person's own
 * words, what changed when compared, the key numbers, goal health and what needs attention, the period with its charts,
 * and the goals in full. What needs attention stands before goal health when there is something, and on a phone before
 * the numbers too, so a problem cannot be missed.
 */
export function ReportSummary({
  report, filter, onShowDetails, comparisonHint, compareChooser, yourWords, onOpenRecord, shared = false,
}: Readonly<{
  report: ManagementReport;
  filter: ReportFilter;
  onShowDetails?: () => void;
  /** V19 RM-FR-36: shown when there is no comparison and nothing to choose from yet. */
  comparisonHint?: string;
  /** The compare chooser; given only when there is a final report to choose (FR-125-19). */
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
  const phone = useIsPhone();
  // The review window shows a second Summary over the page, so the ids are its own.
  const goalsId = useId();
  const chartsId = useId();

  /** V125 FR-125-14: the rest of a long goal list is in Goal details. */
  function showGoalDetails() {
    const table = document.getElementById(goalsId);
    scrollToPart(table);
    table?.focus({ preventScroll: true });
  }

  const [chartsOpen, setChartsOpen] = useStoredState<boolean>(CHARTS_OPEN_KEY, false);
  const [definitionsOpen, setDefinitionsOpen] = useState(false);
  const showGoals = !shared || report.goals.length > 0;
  const comparison = report.comparison ?? null;
  const urgent = !shared && report.attention.length > 0;

  const attention = shared ? null : <NeedsAttentionList items={report.attention} onOpenRecord={onOpenRecord} />;
  const health = showGoals && (
    <GoalHealthList goals={report.goals} showDream={report.scope.kind !== 'DREAM'} onShowAll={showGoalDetails}
      onDefinitions={() => setDefinitionsOpen(true)} />
  );
  const compare = !shared && !comparison && (compareChooser || comparisonHint) ? (
    <Box component="section" aria-label={tr('Compare')} className="report-block no-print" sx={surface('card')}>
      <ReportCardHead title={tr('Compare')} />
      {compareChooser ?? <Typography component="p" sx={{ m: 0, fontSize: 'var(--font-body-sm)' }}>{comparisonHint}</Typography>}
    </Box>
  ) : null;

  const numbers = (
    <>
      <ReportKeyNumbers report={report} filter={filter} shared={shared} />
      {/* FR-125-25: one line each, and only when there are any. */}
      {!shared && report.unplacedObstacles > 0 && (
        <Alert severity="warning" className="no-print" action={<Link to={unplacedLink(filter)}>{tr('Show them')}</Link>}>
          {tr('{count} blocker(s) are not on a step yet, so they are not counted on any goal.', { count: report.unplacedObstacles })}
        </Alert>
      )}
      {/* V38.5: blockers nobody has been lined up to help with yet. */}
      {!shared && (report.blockersWithoutHelper ?? 0) > 0 && (
        <Alert severity="info" className="no-print" action={<Link to={obstaclesLink(filter)}>{tr('Add helpers')}</Link>}>
          {tr('{count} open blocker(s) have no helper yet.', { count: report.blockersWithoutHelper ?? 0 })}
        </Alert>
      )}
    </>
  );

  // One order for the eye, the keyboard and a screen reader, so the parts are placed here and not moved by CSS.
  const middle = phone ? (
    <>
      {urgent && attention}
      {numbers}
      {health}
      {!urgent && attention}
      {compare}
    </>
  ) : (
    <>
      {numbers}
      {(health || attention) && (
        urgent ? (
          <>
            <div className="report-pair report-pair--even">{attention}{health}</div>
            {compare}
          </>
        ) : (
          <div className={`report-pair${attention || compare ? ' report-pair--two' : ''}`}>
            {health}
            {(attention || compare) && <div className="report-pair__side">{attention}{compare}</div>}
          </div>
        )
      )}
    </>
  );

  return (
    <div className="report-briefing">
      <div className="report-briefing__stack">
        <ExecutiveSummaryCard report={report} noTarget={goalsWithoutTarget(report)} noTargetTo={shared ? undefined : noTargetLink(filter)} />

        {yourWords}

        {comparison && <WhatChangedCard comparison={comparison} onShowDetails={onShowDetails} chooser={compareChooser} />}

        {middle}

        <PeriodCard report={report} chartsId={chartsId} chartsOpen={chartsOpen} onCharts={() => setChartsOpen(!chartsOpen)} />
        {chartsOpen && (
          // V50 FR-50-05: each chart once, closed until asked for (open again next time, Q-50-6).
          <Box id={chartsId} component="section" aria-label={tr('Charts')} className="report-charts">
            {showGoals && <GoalProgressBars goals={report.goals} />}
            <PriorityBars report={report} />
            <TasksByStatusChart report={report} />
            <BlockersChart report={report} />
            <ProgressTrendCard report={report} />
          </Box>
        )}

        {showGoals && <GoalDetailsCard report={report} id={goalsId} />}
      </div>
      {definitionsOpen && <HealthDefinitionsDialog onClose={() => setDefinitionsOpen(false)} />}
    </div>
  );
}

import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { surface } from '../../design/surface';
import { usePrinting } from '../../hooks/usePrinting';
import { tr } from '../../i18n/translate';
import type { ManagementReport } from '../../types/vision';
import { goalChangeText, reportDate } from '../../utils/managementReport';
import { DataTable, type DataTableColumn } from '../common/DataTable';
import { ProgressBar } from '../common/ProgressBar';
import { Select } from '../common/Select';
import { HEALTH_RANK, HealthWithReasons, ReportCardHead, type GoalRow } from './ReportSummaryParts';

function goalColumns(report: ManagementReport): DataTableColumn<GoalRow>[] {
  const comparison = report.comparison ?? null;
  return [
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
}

/** FR-125-31: every goal on paper, without sort buttons or pages. */
function PrintedGoals({ rows, columns }: Readonly<{ rows: GoalRow[]; columns: DataTableColumn<GoalRow>[] }>) {
  return (
    <table className="report-print-table">
      <thead><tr>{columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>{columns.map((column) => <td key={column.key}>{column.render(row, { moveActions: [] })}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * V125 FR-125-23, FR-125-24: every goal in scope, sortable and in pages. The Goal choice narrows this table only; the
 * numbers above stay those of the whole report.
 */
export function GoalDetailsCard({ report, id }: Readonly<{ report: ManagementReport; id: string }>) {
  const [goalId, setGoalId] = useState('');
  const printing = usePrinting();
  // A goal that left the report (another scope or filter) shows all goals again.
  const chosen = report.goals.some((goal) => String(goal.goalId) === goalId) ? goalId : '';
  const all: GoalRow[] = report.goals.map((goal) => ({ ...goal, id: goal.goalId }));
  const rows = all.filter((goal) => !chosen || String(goal.goalId) === chosen);
  const columns = goalColumns(report);
  return (
    <Box component="section" id={id} tabIndex={-1} aria-label={tr('Goal details')} className="report-block report-goal-details"
      sx={{ ...surface('card'), scrollMarginTop: '80px', '&:focus': { outline: 'none' }, '&:focus-visible': { outline: '3px solid var(--ring)' } }}>
      <ReportCardHead title={tr('Goal details')}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Typography component="span" role="status" className="no-print" sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)' }}>
            {tr('{shown} of {total} goal(s)', { shown: rows.length, total: report.goals.length })}
          </Typography>
          {report.goals.length > 1 && (
            <Box className="no-print" sx={{ width: 220, maxWidth: '100%' }}>
              <Select aria-label={tr('Goal')} value={chosen} onChange={(event) => setGoalId(event.target.value)}>
                <option value="">{tr('All goals')}</option>
                {report.goals.map((goal) => <option key={goal.goalId} value={goal.goalId}>{goal.goalTitle}</option>)}
              </Select>
            </Box>
          )}
        </Box>
      </ReportCardHead>
      {printing
        ? <PrintedGoals rows={[...all].sort((a, b) => HEALTH_RANK[a.health] - HEALTH_RANK[b.health])} columns={columns} />
        : <DataTable rows={rows} columns={columns} emptyMessage={tr('No goals in this scope.')} defaultSortKey="health" pageResetKey={chosen} />}
    </Box>
  );
}

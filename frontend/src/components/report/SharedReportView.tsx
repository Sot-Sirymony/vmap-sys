import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import type { SharedReport } from '../../types/vision';
import { periodLabel, reportDay } from '../../utils/managementReport';
import { useIsPhone } from '../../hooks/useScreenSize';
import { Button } from '../common/Button';
import { ReportCommentaryCard } from './ReportCommentaryCard';
import { ReportDetailsTab } from './ReportDetailsTab';
import { ReportSummary } from './ReportSummary';

/**
 * V19 (RM-FR-47, RM-FR-50): a shared final report (or, V50 FR-50-10, the owner's preview of one), read-only, with only the
 * sections the participant chose and no links into the plan. Used by the
 * public share link and by the coach view.
 */
export function SharedReportView({ shared, reloadKey, action, error, sharedLine, titleLevel = 'h1' }: Readonly<{
  shared: SharedReport;
  /** Keeps the Details table's rows apart between reports. */
  reloadKey: string;
  /** A button beside the title, such as Download PDF. */
  action?: ReactNode;
  error?: string;
  /** The line above the title; "{name} shared this report with you" when left out. */
  sharedLine?: string;
  /** h2 inside a page that already has its own h1. */
  titleLevel?: 'h1' | 'h2';
}>) {
  const { report } = shared;
  const isPhone = useIsPhone();
  const [showRows, setShowRows] = useState(false);
  // A goal or a step without tasks has a row too.
  const tasks = shared.rows?.filter((row) => row.task).length ?? 0;
  const scope = report.scope.kind === 'ALL' ? tr('All dreams') : report.scope.label ?? '';
  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 260 }}>
          <Typography variant="overline" color="text.secondary">
            {sharedLine ?? tr('{name} shared this report with you', { name: shared.sharedBy })}
          </Typography>
          <Typography variant="h4" component={titleLevel}>{shared.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {`${shared.code} · ${scope} · ${periodLabel(report.period)}`}
          </Typography>
          {/* V110 (FR-110-17): the reader knows from the start what this is and until when it is there. */}
          {shared.expiresAt && (
            <Typography variant="body2">
              {tr('Read only · this link works until {date}', { date: reportDay(shared.expiresAt) })}
            </Typography>
          )}
          {shared.finalizedAt && (
            <Typography variant="body2" role="status">
              {tr('Final · figures fixed on {date}', { date: reportDay(shared.finalizedAt) })}
            </Typography>
          )}
        </Box>
        {action}
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      {/* V50 FR-50-16: the briefing order: the opening sentences, the participant's words, what changed, health, numbers. */}
      <ReportSummary report={report} filter={{}} shared yourWords={shared.commentary && (
        <ReportCommentaryCard commentary={shared.commentary} editable={false}
          goals={report.goals.map((goal) => ({ goalId: goal.goalId, goalTitle: goal.goalTitle }))} />
      )} />
      {/* V108 (FR-108-30): on a phone the long list waits until it is asked for. */}
      {isPhone && !showRows && shared.rows && shared.rows.length > 0 && (
        <Button variant="secondary" onClick={() => setShowRows(true)}>
          {tasks > 0 ? tr('Show all {count} tasks', { count: tasks }) : tr('Show the details')}
        </Button>
      )}
      {shared.rows && (!isPhone || showRows || shared.rows.length === 0) && (
        // The Details table is its own "Details" card.
        <ReportDetailsTab loadRows={() => Promise.resolve(shared.rows ?? [])} showDream={report.scope.kind !== 'DREAM'}
          reloadKey={reloadKey} noLinks />
      )}
    </Stack>
  );
}

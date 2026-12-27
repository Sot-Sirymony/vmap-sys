import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import useMediaQuery from '@mui/material/useMediaQuery';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ManagementReport, SavedReport } from '../../types/vision';
import { periodLabel, reportDate } from '../../utils/managementReport';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { ReportSummary } from './ReportSummary';
import './report.css';

/**
 * V125 FR-125-26 to FR-125-29: "Review before sharing". Shows the report as a reader sees it, from the figures already on
 * the page, so it opens at once; nothing is saved and no link is made until the person chooses to continue (BR-125-3).
 * Its print says on each sheet that the figures are not fixed yet (BR-125-4).
 */
export function ReportReviewDialog({ report, existing, busy, error, onContinue, onClose }: Readonly<{
  report: ManagementReport;
  /** The report in progress with the same scope, period and filters, if there is one. */
  existing: SavedReport | null;
  busy: boolean;
  error: string;
  /** With the report in progress to go on with, or null to start a new one. */
  onContinue: (existing: SavedReport | null) => void;
  onClose: () => void;
}>) {
  const fullScreen = useMediaQuery('(max-width:599.95px)');
  const scope = report.scope.kind === 'ALL' ? tr('All dreams') : report.scope.label ?? '';
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullScreen={fullScreen} fullWidth maxWidth="lg" className="report-review"
      aria-labelledby="report-review-title">
      <DialogTitle id="report-review-title" className="no-print">{tr('Review before sharing')}</DialogTitle>
      <DialogContent dividers>
        <Box className="no-print" sx={{ mb: 2, display: 'grid', gap: 1 }}>
          <Box component="p" sx={{ m: 0, fontSize: 'var(--font-body-sm)', color: 'var(--text-secondary)' }}>
            {tr('This is what a reader sees. Nothing is saved, and no link is made, until you continue.')}
          </Box>
          {existing && (
            <Alert severity="info">
              {tr('You already have a report in progress with this scope, period and filters: {name} ({code}).', { name: existing.name, code: existing.code })}
            </Alert>
          )}
        </Box>
        <div className="report-paper">
          <p className="report-paper__mark">
            {tr('In progress · figures as of {date}', { date: reportDate(report.asOf) })}
          </p>
          <div className="report-paper__body">
            <h2 className="report-paper__title">{scope}</h2>
            <p className="report-paper__line">{tr('Management Report')} · {periodLabel(report.period)}</p>
            <ReportSummary report={report} filter={{}} shared />
          </div>
        </div>
      </DialogContent>
      {error && <Box className="no-print" sx={{ px: 3, pt: 2 }}><FormError failure={error} /></Box>}
      <DialogActions className="no-print" sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
        <Button variant="text" onClick={onClose} disabled={busy}>{tr('Close')}</Button>
        <Button variant="secondary" onClick={() => window.print()}>{tr('Print or save as PDF')}</Button>
        {existing && <Button variant="secondary" onClick={() => onContinue(null)} disabled={busy}>{tr('Start a new one')}</Button>}
        <Button autoFocus onClick={() => onContinue(existing)} busy={busy} disabled={busy}>
          {existing ? tr('Continue the one from {date}', { date: formatDate(new Date(existing.createdAt), { year: false }) }) : tr('Continue')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

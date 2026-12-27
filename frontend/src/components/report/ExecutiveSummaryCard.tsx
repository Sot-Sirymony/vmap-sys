import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { ManagementReport, ReportHealth } from '../../types/vision';
import { HEALTH_LABELS } from '../../utils/managementReport';
import { HEALTH_LOOK } from './ReportSummaryParts';
import './report.css';

const COUNTED: readonly ReportHealth[] = ['GREEN', 'AMBER', 'RED', 'DONE'];

/** The server ends each sentence with a full stop; a headline has none. */
function headlineOf(sentence: string | undefined) {
  return sentence?.replace(/[.។]\s*$/, '');
}

/**
 * V125 FR-125-05 to FR-125-08: how the plan is doing in one look: the headline (the worst state first, from the server, the
 * same as in the files), the other two opening sentences, open goals without a target date (FR-125-37), and the goals by
 * health as numbers with a dot and a word.
 */
export function ExecutiveSummaryCard({ report, noTarget, noTargetTo }: Readonly<{
  report: ManagementReport;
  noTarget: number;
  /** Where the owner finds the goals without a target date; left out for a reader. */
  noTargetTo?: string;
}>) {
  const counts = report.headline.goalsByHealth;
  const [first, ...others] = report.executiveSummary ?? [];
  const shown = (counts.DONE_OPEN_WORK ?? 0) > 0 ? [...COUNTED, 'DONE_OPEN_WORK' as const] : COUNTED;
  const worst = (counts.RED ?? 0) > 0 ? 'RED' : (counts.AMBER ?? 0) > 0 ? 'AMBER' : undefined;
  return (
    <Box component="section" aria-label={tr('Executive summary')} className="report-exec report-block" data-worst={worst} sx={surface('card')}>
      <Box sx={{ minWidth: 0 }} data-testid="executive-summary">
        <Typography component="p" sx={{ m: 0, fontSize: 'var(--font-meta)', color: 'var(--text-secondary)', fontWeight: 600 }}>
          {tr('Executive summary')}
        </Typography>
        <h2>{headlineOf(first) ?? tr('Summary')}</h2>
        {others.length > 0 && <Typography component="p" sx={{ m: 0, fontSize: 'var(--font-body-sm)' }}>{others.join(' ')}</Typography>}
        {noTarget > 0 && (
          <Typography component="p" sx={{ m: 0, mt: 0.5, fontSize: 'var(--font-meta)', color: 'var(--text-secondary)' }}>
            {noTarget === 1 ? tr('1 goal has no target date, so its progress is not checked against time.')
              : tr('{count} goals have no target date, so their progress is not checked against time.', { count: noTarget })}
            {noTargetTo && <> <Link className="no-print" to={noTargetTo}>{noTarget === 1 ? tr('Show this goal') : tr('Show these goals')}</Link></>}
          </Typography>
        )}
      </Box>
      <ul className="report-counts" aria-label={tr('Goals by health')}>
        {shown.map((health) => (
          <li key={health}>
            <strong>{counts[health] ?? 0}</strong>
            <span><Box component="i" aria-hidden="true" sx={{ bgcolor: HEALTH_LOOK[health].fill }} />{tr(HEALTH_LABELS[health])}</span>
          </li>
        ))}
      </ul>
    </Box>
  );
}

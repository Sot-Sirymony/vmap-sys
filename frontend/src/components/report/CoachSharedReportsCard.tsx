import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { listCoachSharedReports } from '../../api/cohortApi';
import { tr } from '../../i18n/translate';
import type { CoachSharedReportSummary } from '../../types/vision';
import { reportDate } from '../../utils/managementReport';
import { ErrorMessage } from '../common/ErrorMessage';
import type { ReportPart } from '../coaching/participant/types';

/** V19 (RM-FR-50): the final reports a participant shared with their coach, newest share first. */
export function CoachSharedReportsCard({ token, userId, onPart, linkState }: Readonly<{
  token: string;
  userId: number;
  /** V104 (FR-104-21): with it, an empty card is left out and reported. */
  onPart?: ReportPart;
  /** V104 (FR-104-23): carried to the report, so that the way back keeps the person's place. */
  linkState?: unknown;
}>) {
  const [reports, setReports] = useState<CoachSharedReportSummary[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    listCoachSharedReports(token, userId)
      .then((list) => {
        if (!active) return;
        setReports(list);
        setError('');
        onPart?.('reports', list.length === 0);
      })
      .catch((loadError: unknown) => active && setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load the shared reports.')));
    return () => {
      active = false;
    };
  }, [token, userId, onPart, attempt]);

  if (error) {
    return <ErrorMessage message={tr('The shared reports could not be loaded. {reason}', { reason: error })} tryAgain onRetry={() => setAttempt((current) => current + 1)} />;
  }
  if (onPart && reports?.length === 0) return null;

  return (
    <Card component="section" aria-label={tr('Shared reports')}>
      <CardHeader title={tr('Shared reports')} subheader={tr('Final reports this participant chose to share with you, read-only')} />
      <CardContent sx={{ pt: 0 }}>
        {reports?.length === 0 && <Typography variant="body2">{tr('No reports shared with you yet.')}</Typography>}
        {reports && reports.length > 0 && (
          <Box component="ul" sx={{ m: 0, pl: 0, listStyle: 'none', display: 'grid', gap: 1 }}>
            {reports.map((report) => (
              <Box component="li" key={report.reportId}>
                <Link component={RouterLink} to={`/coach/participants/${userId}/reports/${report.reportId}`} state={linkState} sx={{ fontWeight: 600 }}>
                  {`${report.code} · ${report.name}`}
                </Link>
                <Typography variant="caption" color="text.secondary" component="p">
                  {[report.scopeLabel ?? tr('All dreams'),
                    report.finalizedAt ? tr('Final · figures fixed on {date}', { date: reportDate(report.finalizedAt.slice(0, 10)) }) : '',
                    tr('shared {date}', { date: reportDate(report.sharedAt.slice(0, 10)) })].filter(Boolean).join(' · ')}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { FileBarChart, Lock, PencilLine } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ReportReminderNotice } from '../components/report/ReportReminderNotice';
import { listSavedReports } from '../api/savedReportApi';
import { Button } from '../components/common/Button';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import type { SavedReport } from '../types/vision';
import { PERIOD_LABELS, reportDate } from '../utils/managementReport';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';

type StatusFilter = 'ALL' | 'DRAFT' | 'FINAL';

/** "This month" for a draft's moving preset, else its dates. */
function periodText(report: SavedReport) {
  if (report.periodFrom && report.periodTo) {
    return tr('{from} to {to}', { from: reportDate(report.periodFrom), to: reportDate(report.periodTo) });
  }
  return report.periodKind === 'CUSTOM' ? '—' : tr(PERIOD_LABELS[report.periodKind]);
}

/**
 * RM-FR-19: In progress or Final, with an icon and words, never colour alone.
 * V50 FR-50-08: a draft is shown as In progress; the stored value is unchanged.
 */
export function ReportStatusChip({ status }: Readonly<{ status: SavedReport['status'] }>) {
  return status === 'FINAL'
    ? <Chip size="small" icon={<Lock size={14} aria-hidden="true" />} label={tr('Final')} color="primary" />
    : <Chip size="small" icon={<PencilLine size={14} aria-hidden="true" />} label={tr('In progress')} variant="outlined" />;
}

/** V50 R-02: the rename note shows until this day, then disappears. */
export const RENAME_NOTE_UNTIL = '2027-01-12';

/**
 * V19 RM-FR-17: every saved report. V50 FR-50-07: the Reports tab lists
 * reports in progress first, each with Continue, then final ones, newest
 * first; search, status and archived as before. Export and share live only on
 * a report (FR-50-11).
 */
export function SavedReportsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<SavedReport[] | null>(null);
  const [error, setError] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    setError('');
    listSavedReports(token, showArchived)
      .then((data) => active && setReports(data))
      .catch((loadError) => active && setError(loadError instanceof Error ? loadError.message : tr('Unable to load the reports.')));
    return () => {
      active = false;
    };
  }, [token, showArchived]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (reports ?? [])
      .filter((report) => status === 'ALL' || report.status === status)
      .filter((report) => !needle || report.name.toLowerCase().includes(needle) || report.code.toLowerCase().includes(needle));
  }, [reports, status, search]);
  const inProgress = visible.filter((report) => report.status === 'DRAFT');
  const finals = visible.filter((report) => report.status === 'FINAL');
  const showRenameNote = new Date().toISOString().slice(0, 10) <= RENAME_NOTE_UNTIL
    && (reports ?? []).some((report) => report.status === 'DRAFT');

  const progressColumns: DataTableColumn<SavedReport>[] = [
    { key: 'name', label: tr('Name'), sortValue: (row) => row.name,
      render: (row) => <Link to={`/vision-map/reports/${row.id}`}>{row.name}</Link> },
    { key: 'scope', label: tr('Report on'), render: (row) => (row.scopeKind === 'ALL' ? tr('All dreams') : row.scopeLabel ?? '—') },
    { key: 'period', label: tr('Period'), render: periodText },
    { key: 'updated', label: tr('Last changed'), sortValue: (row) => row.updatedAt, render: (row) => reportDate(row.updatedAt.slice(0, 10)) },
    { key: 'continue', label: tr('Action'), render: (row) => (
      <Button variant="secondary" onClick={() => navigate(`/vision-map/reports/${row.id}?prepare=1`)}
        aria-label={tr('Continue {name}', { name: row.name })}>
        {tr('Continue')}
      </Button>
    ) },
  ];

  const columns: DataTableColumn<SavedReport>[] = [
    { key: 'name', label: tr('Name'), sortValue: (row) => row.name,
      render: (row) => <Link to={`/vision-map/reports/${row.id}`}>{row.name}</Link> },
    { key: 'code', label: tr('Code'), sortValue: (row) => row.code, render: (row) => <RecordCode code={row.code} /> },
    { key: 'scope', label: tr('Report on'), sortValue: (row) => row.scopeLabel ?? '',
      render: (row) => (row.scopeKind === 'ALL' ? tr('All dreams') : row.scopeLabel ?? '—') },
    { key: 'period', label: tr('Period'), render: periodText },
    { key: 'status', label: tr('Status'), sortValue: (row) => row.status,
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          <ReportStatusChip status={row.status} />
          {row.archived && <Chip size="small" label={tr('Archived')} />}
        </Box>
      ) },
    { key: 'compared', label: tr('Compared with'), render: (row) => {
      const source = reports?.find((other) => other.id === row.compareToReportId);
      return source ? <Link to={`/vision-map/reports/${source.id}`}>{source.code}</Link> : '—';
    } },
    { key: 'updated', label: tr('Last changed'), sortValue: (row) => row.updatedAt,
      render: (row) => reportDate(row.updatedAt.slice(0, 10)) },
    { key: 'finalized', label: tr('Finalised on'), sortValue: (row) => row.finalizedAt ?? '',
      render: (row) => (row.finalizedAt ? reportDate(row.finalizedAt.slice(0, 10)) : '—') },
  ];

  return (
    <PageSection
      title={tr('Reports')}
      subtitle={tr('Reports you prepared from the Management Report. In progress ones still update; final ones keep their figures.')}
      actions={<Button onClick={() => navigate('/vision-map/report')}>{tr('Open the Management Report')}</Button>}
    >
      {/* V37 (D-37-3): the Vision Map pages share one tab bar. */}
      <VisionMapTabs />
      <ReportReminderNotice token={token} />
      {error && <ErrorMessage message={error} />}
      {reports === null && !error && <Loading />}
      {reports !== null && reports.length === 0 && !showArchived ? (
        <EmptyState headline={tr('No reports yet')} icon={FileBarChart}
          action={<Button onClick={() => navigate('/vision-map/report')}>{tr('Open the Management Report')}</Button>}>
          {tr('Open the Management Report, check what it covers, and press Prepare a report.')}
        </EmptyState>
      ) : reports !== null && (
        <Card>
          <CardContent sx={{ display: 'grid', gap: 1.5 }}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <Box sx={{ minWidth: 220, flex: '1 1 220px', maxWidth: 340 }}>
                <Input type="search" aria-label={tr('Search reports')} placeholder={tr('Search reports')} value={search}
                  onChange={(event) => setSearch(event.target.value)} />
              </Box>
              <label>
                {tr('Status')}
                <FormControl size="small" sx={{ minWidth: 140, display: 'flex' }}>
                  <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={status}
                    onChange={(event) => setStatus(event.target.value as StatusFilter)}>
                    <MenuItem value="ALL">{tr('All')}</MenuItem>
                    <MenuItem value="DRAFT">{tr('In progress')}</MenuItem>
                    <MenuItem value="FINAL">{tr('Final')}</MenuItem>
                  </Select>
                </FormControl>
              </label>
              <ShowArchivedToggle checked={showArchived} onToggle={() => setShowArchived((current) => !current)} />
            </Box>
            {showRenameNote && (
              <Alert severity="info">{tr('Drafts are now called In progress. Nothing about them has changed.')}</Alert>
            )}
            {visible.length === 0 && <Typography variant="body2">{tr('No reports match.')}</Typography>}
            {inProgress.length > 0 && (
              <Box component="section" aria-labelledby="reports-in-progress" sx={{ display: 'grid', gap: 1 }}>
                <Typography id="reports-in-progress" component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {tr('In progress ({count})', { count: inProgress.length })}
                </Typography>
                <DataTable rows={inProgress} columns={progressColumns} emptyMessage={tr('No reports match.')} defaultSortKey="updated"
                  defaultSortDirection="desc" defaultRowsPerPage={10} />
              </Box>
            )}
            {finals.length > 0 && (
              <Box component="section" aria-labelledby="reports-final" sx={{ display: 'grid', gap: 1 }}>
                <Typography id="reports-final" component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {tr('Final ({count})', { count: finals.length })}
                </Typography>
                <DataTable rows={finals} columns={columns} emptyMessage={tr('No reports match.')} defaultSortKey="finalized"
                  defaultSortDirection="desc" defaultRowsPerPage={25} />
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import MuiLink from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { ChevronDown, FileBarChart, Lock, PencilLine, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ReportReminderNotice } from '../components/report/ReportReminderNotice';
import { SeriesTrendDialog } from '../components/report/SeriesTrendDialog';
import { listReportSeries, listSavedReports } from '../api/savedReportApi';
import { Button } from '../components/common/Button';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { optionsFromLabels } from '../components/common/FilterSelect';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useListAddress } from '../hooks/useListAddress';
import { useStoredState } from '../hooks/useStoredState';
import { isText, oneOf } from '../utils/listFilters';
import { localDateIso } from '../utils/localDate';
import { surface } from '../design/surface';
import type { ReportSeries, SavedReport } from '../types/vision';
import { PERIOD_LABELS, reportDate, reportDay } from '../utils/managementReport';
import { matchesShared, sharingText, type SharedFilter } from '../utils/reportSharing';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';
import { ICON_SIZE } from '../design/sizes';

const STATUS_LABELS: Record<SavedReport['status'], string> = { DRAFT: tr('In progress'), FINAL: tr('Final') };
const SHARED_LABELS: Record<Exclude<SharedFilter, 'ANY'>, string> = { LINK: tr('By link'), COACH: tr('With my coach'), NONE: tr('Not shared') };

/** V51 FR-51-02: the columns that can be added under Columns. */
type OptionalColumn = 'code' | 'scope' | 'compared' | 'finalized';
const OPTIONAL_COLUMNS: { key: OptionalColumn; label: string }[] = [
  { key: 'code', label: 'Code' },
  { key: 'scope', label: 'Report on' },
  { key: 'compared', label: 'Compared with' },
  { key: 'finalized', label: 'Finalised on' },
];
export const COLUMNS_KEY = 'vision-map:reports-columns';

const CADENCE_LABELS: Record<ReportSeries['cadence'], string> = {
  MONTHLY: 'Monthly', WEEKLY: 'Weekly', QUARTERLY: 'Quarterly', MIXED: 'Mixed', OTHER: 'Other periods',
};

/** "This month" for a draft's moving preset, else its dates. */
function periodText(report: SavedReport) {
  if (report.periodFrom && report.periodTo) {
    return tr('{from} to {to}', { from: reportDate(report.periodFrom), to: reportDate(report.periodTo) });
  }
  return report.periodKind === 'CUSTOM' ? '—' : tr(PERIOD_LABELS[report.periodKind]);
}

function scopeText(report: { scopeKind: SavedReport['scopeKind']; scopeLabel?: string | null }) {
  return report.scopeKind === 'ALL' ? tr('All dreams') : report.scopeLabel ?? '—';
}

/**
 * RM-FR-19: In progress or Final, with an icon and words, never colour alone.
 * V50 FR-50-08: a draft is shown as In progress; the stored value is unchanged.
 */
export function ReportStatusChip({ status }: Readonly<{ status: SavedReport['status'] }>) {
  return status === 'FINAL'
    ? <Chip size="small" icon={<Lock size={ICON_SIZE.inline} aria-hidden="true" />} label={tr('Final')} color="primary" />
    : <Chip size="small" icon={<PencilLine size={ICON_SIZE.inline} aria-hidden="true" />} label={tr('In progress')} variant="outlined" />;
}

/** V50 R-02: the rename note shows until this day, then disappears. */
export const RENAME_NOTE_UNTIL = '2027-01-12';

/**
 * V51 FR-51-01: one card per series: what it covers, its cadence and count,
 * the newest report with its state, period and who can see it, Open or
 * Continue, and its Trend.
 */
function SeriesCard({ series, onTrend }: Readonly<{ series: ReportSeries; onTrend: () => void }>) {
  const navigate = useNavigate();
  const latest = series.latest;
  const title = scopeText(series);
  const draft = latest.status === 'DRAFT';
  return (
    <Box component="li" aria-labelledby={`series-${series.seriesId}`} sx={{ ...surface('card'), display: 'grid', gap: 1, alignContent: 'start' }}>
      <Typography id={`series-${series.seriesId}`} component="h3" sx={{ fontWeight: 600, fontSize: 'var(--font-body)' }}>
        {tr('{scope} · {cadence} · {count} report(s)', { scope: title, cadence: tr(CADENCE_LABELS[series.cadence]), count: series.reports })}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <ReportStatusChip status={latest.status} />
        {latest.archived && <Chip size="small" label={tr('Archived')} />}
        <Link to={`/vision-map/reports/${latest.id}`}>{latest.name}</Link>
      </Box>
      <Typography variant="body2" color="text.secondary">{periodText(latest)}</Typography>
      <Typography variant="body2">{tr('Who can see it: {who}', { who: sharingText(latest.sharing) })}</Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
        <Button variant="secondary" onClick={() => navigate(`/vision-map/reports/${latest.id}${draft ? '?prepare=1' : ''}`)}
          aria-label={draft ? tr('Continue {name}', { name: latest.name }) : tr('Open {name}', { name: latest.name })}>
          {draft ? tr('Continue') : tr('Open')}
        </Button>
        {series.finals > 0 && (
          <Button variant="text" onClick={onTrend} aria-label={tr('Trend of {series}', { series: title })}>
            <TrendingUp size={ICON_SIZE.control} aria-hidden="true" style={{ marginRight: 4 }} />{tr('Trend')}
          </Button>
        )}
      </Box>
    </Box>
  );
}

/**
 * V19 RM-FR-17: every saved report. V50 FR-50-07: reports in progress have
 * Continue. V51: the list is a history: series cards (FR-51-01) with a trend
 * across final reports (FR-51-04), then All reports with five columns, more
 * under Columns, and filters by state, scope and who it is shared with
 * (FR-51-02, FR-51-03).
 */
export function SavedReportsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<SavedReport[] | null>(null);
  const [series, setSeries] = useState<ReportSeries[]>([]);
  const [error, setError] = useState('');
  const [showArchived, setShowArchived] = useStoredState('vms-show-archived-reports', false);
  const [extraColumns, setExtraColumns] = useStoredState<OptionalColumn[]>(COLUMNS_KEY, []);
  const [columnMenu, setColumnMenu] = useState<HTMLElement | null>(null);
  const [trendOf, setTrendOf] = useState<ReportSeries | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setError('');
    listSavedReports(token, showArchived)
      .then((data) => active && setReports(data))
      .catch((loadError) => active && setError(loadError instanceof Error ? loadError.message : tr('Unable to load the reports.')));
    // The cards are an extra view: without them the table still works.
    listReportSeries(token, showArchived).then((data) => active && setSeries(data ?? [])).catch(() => active && setSeries([]));
    return () => {
      active = false;
    };
  }, [token, showArchived]);

  const scopes = useMemo(() => {
    const seen = new Map<string, string>();
    (reports ?? []).forEach((report) => seen.set(scopeKey(report), scopeText(report)));
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [reports]);

  // V110 (FR-110-33): the search and the filters are in the address, so Back returns to the same list.
  const list = useListAddress({
    status: oneOf(STATUS_LABELS),
    scope: reports === null ? isText : oneOf(scopes.map(([key]) => key)),
    shared: oneOf(SHARED_LABELS),
  });
  const { search } = list;
  const { status, scope, shared } = list.filters;

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (reports ?? [])
      .filter((report) => !status || report.status === status)
      .filter((report) => !scope || scopeKey(report) === scope)
      .filter((report) => matchesShared(report, (shared || 'ANY') as SharedFilter))
      .filter((report) => !needle || report.name.toLowerCase().includes(needle) || report.code.toLowerCase().includes(needle));
  }, [reports, status, scope, shared, search]);
  // V110 (D-110-6): one report on its own is a row of the list, not a series.
  const trends = series.filter((entry) => entry.reports >= 2);
  const showRenameNote = localDateIso() <= RENAME_NOTE_UNTIL
    && (reports ?? []).some((report) => report.status === 'DRAFT');

  const optional: Record<OptionalColumn, DataTableColumn<SavedReport>> = {
    code: { key: 'code', label: tr('Code'), sortValue: (row) => row.code, render: (row) => <RecordCode code={row.code} /> },
    scope: { key: 'scope', label: tr('Report on'), sortValue: (row) => scopeText(row), render: scopeText },
    compared: { key: 'compared', label: tr('Compared with'), render: (row) => {
      const source = reports?.find((other) => other.id === row.compareToReportId);
      return source ? <Link to={`/vision-map/reports/${source.id}`}>{source.name}</Link> : '—';
    } },
    finalized: { key: 'finalized', label: tr('Finalised on'), sortValue: (row) => row.finalizedAt ?? '',
      render: (row) => (row.finalizedAt ? reportDay(row.finalizedAt) : '—') },
  };
  const columns: DataTableColumn<SavedReport>[] = [
    { key: 'name', label: tr('Name'), sortValue: (row) => row.name,
      render: (row) => <Link to={`/vision-map/reports/${row.id}`}>{row.name}</Link> },
    { key: 'period', label: tr('Period'), sortValue: (row) => row.periodTo ?? row.updatedAt, render: periodText },
    { key: 'status', label: tr('State'), sortValue: (row) => row.status,
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          <ReportStatusChip status={row.status} />
          {row.archived && <Chip size="small" label={tr('Archived')} />}
        </Box>
      ) },
    { key: 'shared', label: tr('Shared'), sortValue: (row) => sharingText(row.sharing), render: (row) => sharingText(row.sharing) },
    { key: 'updated', label: tr('Last changed'), sortValue: (row) => row.updatedAt, render: (row) => reportDay(row.updatedAt) },
    ...OPTIONAL_COLUMNS.filter((column) => extraColumns.includes(column.key)).map((column) => optional[column.key]),
    { key: 'actions', label: tr('Action'), render: (row) => (row.status === 'DRAFT' && !row.archived ? (
      <Button variant="secondary" onClick={() => navigate(`/vision-map/reports/${row.id}?prepare=1`)}
        aria-label={tr('Continue {name}', { name: row.name })}>
        {tr('Continue')}
      </Button>
    ) : null) },
  ];

  function toggleColumn(key: OptionalColumn) {
    setExtraColumns(extraColumns.includes(key) ? extraColumns.filter((value) => value !== key) : [...extraColumns, key]);
  }

  return (
    <PageSection
      title={tr('Reports')}
      subtitle={tr('Reports you prepared from the Management Report. In progress ones still update; final ones keep their figures.')}
      actions={<Button onClick={() => navigate('/vision-map/report')}>{tr('Open the Management Report')}</Button>}
    >
      {/* V37 (D-37-3): the Vision Map pages share one tab bar. */}
      <VisionMapTabs />
      <ReportReminderNotice token={token} />
      <Box><MuiLink component={Link} to="/shared-by-me">{tr('Everything I share')}</MuiLink></Box>
      {error && <ErrorMessage message={error} />}
      {reports === null && !error && <Loading />}
      {reports !== null && reports.length === 0 && !showArchived ? (
        <EmptyState headline={tr('No reports yet')} icon={FileBarChart}
          action={<Button variant="secondary" onClick={() => navigate('/vision-map/report')}>{tr('Open the Management Report')}</Button>}>
          {tr('Open the Management Report, check what it covers, and press Prepare a report.')}
        </EmptyState>
      ) : reports !== null && (
        <>
          {showRenameNote && (
            <Alert severity="info">{tr('Drafts are now called In progress. Nothing about them has changed.')}</Alert>
          )}
          {trends.length > 0 && (
            <Box component="section" aria-labelledby="report-series-title" sx={{ display: 'grid', gap: 1 }}>
              <Typography id="report-series-title" component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                {tr('Series ({count})', { count: trends.length })}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {tr('Reports on the same scope, one after another. Open the newest, or see the trend across final reports.')}
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(280px, 1fr))' } }}>
                {trends.map((entry) => <SeriesCard key={entry.seriesId} series={entry} onTrend={() => setTrendOf(entry)} />)}
              </Box>
            </Box>
          )}
          <Card component="section" aria-labelledby="all-reports-title">
            <CardContent sx={{ display: 'grid', gap: 1.5 }}>
              <Typography id="all-reports-title" component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                {tr('All reports ({count})', { count: visible.length })}
              </Typography>
              <ListToolbar list={list} entityLabel="reports" results={visible.length}
                archived={{ shown: showArchived, toggle: () => setShowArchived(!showArchived) }}
                filters={[
                  { key: 'status', label: tr('Status'), kind: 'choice', options: optionsFromLabels(STATUS_LABELS) },
                  { key: 'scope', label: tr('Report on'), kind: 'choice', options: scopes.map(([value, label]) => ({ value, label })) },
                  { key: 'shared', label: tr('Shared'), kind: 'choice', options: optionsFromLabels(SHARED_LABELS) },
                ]}
                view={(
                  <>
                    <Button variant="text" onClick={(event) => setColumnMenu(event.currentTarget)} aria-haspopup="menu" aria-expanded={Boolean(columnMenu)}>
                      {tr('Columns')}
                      <ChevronDown size={ICON_SIZE.control} aria-hidden="true" style={{ marginLeft: 4 }} />
                    </Button>
                    <Menu anchorEl={columnMenu} open={Boolean(columnMenu)} onClose={() => setColumnMenu(null)}>
                      {OPTIONAL_COLUMNS.map((column) => (
                        <MenuItem key={column.key} role="menuitemcheckbox" aria-checked={extraColumns.includes(column.key)}
                          onClick={() => toggleColumn(column.key)}>
                          <span className="map-menu-check" aria-hidden="true">{extraColumns.includes(column.key) ? '✓' : ''}</span>
                          {tr(column.label)}
                        </MenuItem>
                      ))}
                    </Menu>
                  </>
                )} />
              {visible.length === 0 ? <Typography variant="body2">{tr('No reports match.')}</Typography> : (
                <DataTable rows={visible} columns={columns} emptyMessage={tr('No reports match.')} defaultSortKey="updated"
                  defaultSortDirection="desc" defaultRowsPerPage={25} address={list.table} />
              )}
            </CardContent>
          </Card>
        </>
      )}
      {trendOf && token && (
        <SeriesTrendDialog token={token} series={trendOf} title={scopeText(trendOf)} onClose={() => setTrendOf(null)} />
      )}
    </PageSection>
  );
}

function scopeKey(report: SavedReport) {
  return `${report.scopeKind}:${report.areaId ?? ''}:${report.dreamId ?? ''}`;
}

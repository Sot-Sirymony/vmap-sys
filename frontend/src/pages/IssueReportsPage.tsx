import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { MoreVertical } from 'lucide-react';
import {
  archiveIssueReport,
  listAllIssueReports,
  listMyIssueReports,
  permanentlyDeleteIssueReport,
  restoreIssueReport,
  updateIssueReportStatus,
} from '../api/issueReportApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ListToolbar } from '../components/common/ListToolbar';
import { optionsFromLabels } from '../components/common/FilterSelect';
import { FormError } from '../components/common/FormError';
import { Loading } from '../components/common/Loading';
import { RefreshLine } from '../components/common/RefreshLine';
import { Modal } from '../components/common/Modal';
import { ReportIssueModal } from '../components/common/ReportIssueModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { Textarea } from '../components/common/Textarea';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { IssueReport, IssueReportStatus } from '../types/vision';
import { issueReportStatusLabels, reportTypeLabels, severityLabels } from '../utils/enumLabels';
import { PageSection } from './PageSection';
import { useListAddress } from '../hooks/useListAddress';
import { useStoredState } from '../hooks/useStoredState';
import { adminDateTime } from '../utils/adminDate';
import { oneOf } from '../utils/listFilters';
import { tr } from '../i18n/translate';
import { askServer } from '../utils/formErrors';
import { can } from '../utils/permissions';
import { ICON_SIZE } from '../design/sizes';

const statuses: IssueReportStatus[] = ['OPEN', 'IN_REVIEW', 'PLANNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'WONT_FIX'];

type Scope = 'mine' | 'all';

/**
 * FR-38.3 / FR-38.4: the reporter tracks their own reports; an admin can switch
 * to the whole queue, filter it, and change a report's status with a resolution
 * note. Reporting itself happens through the header's "Report an issue" modal;
 * this page also surfaces one button that opens the same modal.
 */
export function IssueReportsPage() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = can(user, 'HANDLE_SUPPORT');

  // FR-104-40: people who handle support find their queue again; FR-104-35: the choices stand in the address.
  const [kept, setKept] = useStoredState<Scope>('vms-issue-scope', 'mine');
  const list = useListAddress({
    scope: oneOf(['mine', 'all']), type: oneOf(reportTypeLabels), status: oneOf(issueReportStatusLabels), severity: oneOf(severityLabels),
  });
  const scope: Scope = isAdmin ? ((list.filters.scope || kept) as Scope) : 'mine';
  const { type: filterType, status: filterStatus, severity: filterSeverity } = list.filters;
  const [reports, setReports] = useState<IssueReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  const [detail, setDetail] = useState<IssueReport | null>(null);
  const [triageTarget, setTriageTarget] = useState<IssueReport | null>(null);
  const [confirm, setConfirm] = useState<{ message: string; danger?: boolean; onConfirm: () => Promise<void> } | null>(null);

  const reload = useCallback(() => {
    if (!token) {
      return;
    }
    setLoading(true);
    const request = scope === 'all'
      ? listAllIssueReports(token, { reportType: filterType, status: filterStatus, severity: filterSeverity })
      : listMyIssueReports(token, true);
    request
      .then((data) => {
        setReports(data);
        setLoaded(true);
        setError('');
      })
      .catch((loadError) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load reports.')))
      .finally(() => setLoading(false));
  }, [token, scope, filterType, filterStatus, filterSeverity]);

  useEffect(() => {
    reload();
  }, [reload]);

  /** V94: a question about one report; a refusal is thrown for the question to show. */
  async function runAsked(request: (token: string, id: number) => Promise<unknown>, report: IssueReport, message: string) {
    if (!token) return;
    await askServer(() => request(token, report.id), tr('Action failed.'), { onGone: reload });
    showToast(message);
    reload();
  }

  async function runAction(action: Promise<unknown>, message: string) {
    try {
      await action;
      showToast(message);
      reload();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : tr('Action failed.'));
    }
  }

  const columns: DataTableColumn<IssueReport>[] = [
    { key: 'code', label: tr('Code'), sortValue: (report) => report.code, render: (report) => <RecordCode code={report.code} /> },
    {
      key: 'reportType',
      label: tr('Type'),
      sortValue: (report) => reportTypeLabels[report.reportType],
      render: (report) => reportTypeLabels[report.reportType],
    },
    {
      key: 'title',
      label: tr('Title'),
      sortValue: (report) => report.title,
      sx: { fontWeight: 500 },
      render: (report) => (
        <Link component="button" type="button" underline="hover" sx={{ textAlign: 'left', fontWeight: 500 }} onClick={() => setDetail(report)}>
          {report.title}
        </Link>
      ),
    },
    ...(isAdmin && scope === 'all'
      ? [{
          key: 'reporter',
          label: tr('Reporter'),
          sortValue: (report: IssueReport) => report.reporterName,
          render: (report: IssueReport) => report.reporterName,
        }]
      : []),
    {
      key: 'severity',
      label: tr('Severity'),
      sortValue: (report) => report.severity ?? '',
      render: (report) => (report.severity ? <StatusBadge status={report.severity} /> : '-'),
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (report) => report.status,
      render: (report) => <StatusBadge status={report.status} />,
    },
    {
      key: 'createdAt',
      label: tr('Reported'),
      sortValue: (report) => report.createdAt,
      render: (report) => <span title={report.createdAt}>{adminDateTime(report.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (report) => (
        <ReportActions
          report={report}
          isAdmin={isAdmin}
          onView={() => setDetail(report)}
          onTriage={() => setTriageTarget(report)}
          onArchive={() => setConfirm({
            message: tr('Archive this report? You can bring it back later with the archive filter.'),
            onConfirm: () => runAsked(archiveIssueReport, report, 'Archived.'),
          })}
          onRestore={() => void runAction(restoreIssueReport(token!, report.id), 'Restored.')}
          onDelete={() => setConfirm({
            message: tr('Permanently delete this report? This cannot be undone.'),
            danger: true,
            onConfirm: () => runAsked(permanentlyDeleteIssueReport, report, 'Deleted.'),
          })}
        />
      ),
    },
  ];

  const openCount = useMemo(
    () => reports.filter((report) => report.status === 'OPEN').length,
    [reports],
  );

  const words = list.search.trim().toLocaleLowerCase();
  const shown = reports.filter((report) => !words || `${report.code} ${report.title}`.toLocaleLowerCase().includes(words));
  const adminFilters = isAdmin && scope === 'all';

  return (
    <PageSection
      title={tr('Issue Reports')}
      subtitle={isAdmin
        ? tr('Track your reports, or switch to the full queue to triage what others have raised.')
        : tr('Bugs and improvements you’ve raised, and where each one stands.')}
      actions={<Button type="button" onClick={() => setReportOpen(true)}>{tr('Report an issue')}</Button>}
    >
      {isAdmin && (
        <ToggleButtonGroup
          size="small"
          exclusive
          value={scope}
          onChange={(_event, next: Scope | null) => {
            if (!next) return;
            setKept(next);
            list.setFilters({ scope: next });
          }}
          sx={{ mb: 1, '& .MuiToggleButton-root': { minHeight: { xs: 44, sm: 0 } } }}
        >
          <ToggleButton value="mine">{tr('My reports')}</ToggleButton>
          <ToggleButton value="all">{tr('All reports')}{openCount > 0 && scope === 'all' ? ` · ${tr('{count} open', { count: openCount })}` : ''}</ToggleButton>
        </ToggleButtonGroup>
      )}

      <ListToolbar list={list} entityLabel="reports" results={shown.length} filters={adminFilters ? [
        { key: 'type', kind: 'choice', label: tr('Type'), options: optionsFromLabels(reportTypeLabels) },
        { key: 'status', kind: 'choice', label: tr('Status'), options: optionsFromLabels(issueReportStatusLabels) },
        { key: 'severity', kind: 'choice', label: tr('Severity'), options: optionsFromLabels(severityLabels) },
      ] : []} />

      {loading && !loaded && <Loading variant="table" />}
      <RefreshLine active={loading && loaded} />
      {error && <ErrorMessage message={error} tryAgain onRetry={reload} />}

      {(loaded || !loading) && !error && shown.length === 0 && (
        <EmptyState>
          {scope === 'all' || words
            ? tr('No reports match these filters.')
            : tr('You haven’t raised any reports yet. Use "Report an issue" when something looks off.')}
        </EmptyState>
      )}

      {(loaded || (!loading && !error)) && shown.length > 0 && (
        <Card>
          <CardContent>
            <DataTable
              rows={shown}
              address={list.table}
              columns={columns}
              emptyMessage={tr('No reports.')}
              defaultSortKey="createdAt"
              defaultSortDirection="desc"
              rowClassName={(report) => (report.archived ? 'row-archived' : '')}
            />
          </CardContent>
        </Card>
      )}

      {reportOpen && (
        <ReportIssueModal onClose={() => setReportOpen(false)} onSubmitted={reload} />
      )}
      {detail && <ReportDetailModal report={detail} onClose={() => setDetail(null)} />}
      {triageTarget && (
        <TriageModal
          report={triageTarget}
          onClose={() => setTriageTarget(null)}
          onSaved={() => { setTriageTarget(null); reload(); }}
        />
      )}
      {confirm && (
        <ConfirmDialog
          title={tr('Please confirm')}
          message={confirm.message}
          confirmLabel={tr('Confirm')}
          danger={confirm.danger}
          onConfirm={confirm.onConfirm}
          onClose={() => setConfirm(null)}
        />
      )}
    </PageSection>
  );
}

type ReportActionsProps = {
  report: IssueReport;
  isAdmin: boolean;
  onView: () => void;
  onTriage: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
};

function ReportActions({ report, isAdmin, onView, onTriage, onArchive, onRestore, onDelete }: ReportActionsProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const close = () => setAnchorEl(null);

  return (
    <>
      <IconButton size="small" aria-label={tr('Report actions')} onClick={(event) => setAnchorEl(event.currentTarget)}>
        <MoreVertical size={ICON_SIZE.control} />
      </IconButton>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={close}>
        <MenuItem onClick={() => { close(); onView(); }}>{tr('View details')}</MenuItem>
        {isAdmin && <MenuItem onClick={() => { close(); onTriage(); }}>{tr('Change status')}</MenuItem>}
        {!report.archived && <MenuItem onClick={() => { close(); onArchive(); }}>{tr('Archive')}</MenuItem>}
        {report.archived && <MenuItem onClick={() => { close(); onRestore(); }}>{tr('Restore')}</MenuItem>}
        {report.archived && (
          <MenuItem sx={{ color: 'error.main' }} onClick={() => { close(); onDelete(); }}>{tr('Delete permanently')}</MenuItem>
        )}
      </Menu>
    </>
  );
}

function ReportDetailModal({ report, onClose }: { report: IssueReport; onClose: () => void }) {
  return (
    <Modal title={`${report.code} · ${reportTypeLabels[report.reportType]}`} onClose={onClose}>
      <Stack spacing={1.25}>
        <Typography variant="h6">{report.title}</Typography>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <StatusBadge status={report.status} />
          {report.severity && <StatusBadge status={report.severity} />}
        </Stack>
        {report.description && (
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{report.description}</Typography>
        )}
        <DetailRow label={tr('Reported by')} value={`${report.reporterName} (${report.reporterEmail})`} />
        <DetailRow label={tr('On page')} value={report.contextRoute || '—'} />
        <DetailRow label={tr('App version')} value={report.appVersion || '—'} />
        <DetailRow label={tr('Reported')} value={adminDateTime(report.createdAt)} />
        {report.resolutionNote && <DetailRow label={tr('Resolution')} value={report.resolutionNote} />}
      </Stack>
    </Modal>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Typography variant="body2" color="text.secondary">
      <strong>{label}:</strong> {value}
    </Typography>
  );
}

function TriageModal({ report, onClose, onSaved }: { report: IssueReport; onClose: () => void; onSaved: () => void }) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [status, setStatus] = useState<IssueReportStatus>(report.status);
  const [resolutionNote, setResolutionNote] = useState(report.resolutionNote ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // BR-32: a bug moved to Resolved must carry a note; surface it before the save.
  const noteRequired = report.reportType === 'BUG' && status === 'RESOLVED';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateIssueReportStatus(token, report.id, { status, resolutionNote: resolutionNote || undefined });
      showToast('Status updated.');
      onSaved();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : tr('Unable to update status.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('Triage {code}', { code: report.code })} onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <label>
          {tr('Status')}
          <FormControl fullWidth size="small">
            <Select
              SelectDisplayProps={{ 'aria-label': 'Status' }}
              value={status}
              onChange={(event) => setStatus(event.target.value as IssueReportStatus)}
            >
              {statuses.map((value) => (
                <MenuItem value={value} key={value}>{issueReportStatusLabels[value]}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </label>
        <label className="field-full">
          {tr('Resolution note')}
          <Textarea
            value={resolutionNote}
            onChange={(event) => setResolutionNote(event.target.value)}
            required={noteRequired}
          />
          {noteRequired && (
            <span className="field-hint">{tr('A resolved bug must record how it was resolved.')}</span>
          )}
        </label>
        <FormError failure={error} />
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }} className="field-full dialog-actions">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>{tr('Cancel')}</Button>
          <Button type="submit" disabled={saving}>{saving ? tr('Saving…') : tr('Save')}</Button>
        </Stack>
      </form>
    </Modal>
  );
}

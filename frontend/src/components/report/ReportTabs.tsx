import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { FileBarChart } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { ReportFilter } from '../../api/reportApi';
import type { ManagementReport, ReportRow } from '../../types/vision';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ReportDetailsTab } from './ReportDetailsTab';
import { ReportSummary } from './ReportSummary';
import { tr } from '../../i18n/translate';

export type ReportTab = 'summary' | 'commentary' | 'details' | 'share';

/** The names Share and download had in an address before V110, when it was two tabs. */
const SHARE_TABS = ['share', 'export', 'sharing'];

/** V51 FR-51-08, V110 (FR-110-27): savedTabs adds a saved report's Commentary and Share and download tabs. */
export function reportTabFrom(value: string | null, savedTabs = false): ReportTab {
  if (value === 'details') return value;
  if (!savedTabs) return 'summary';
  if (value === 'commentary') return value;
  return SHARE_TABS.includes(value ?? '') ? 'share' : 'summary';
}

/**
 * V18 MR-FR-02, V19 RM-FR-13: the report's Summary and Details tabs,
 * shared by the live report and saved reports. V50: the Summary is a
 * briefing; a saved report's commentary sits right after the executive
 * summary (FR-50-03), and the live report has no Export tab (FR-50-11).
 */
export function ReportTabs({
  report, filter, tab, onTabChange, loadRows, reloadKey, aboveSummary, comparisonHint,
  exportPointer, compareChooser, onOpenRecord, commentaryPanel, sharePanel,
}: Readonly<{
  report: ManagementReport | null;
  filter: ReportFilter;
  tab: ReportTab;
  onTabChange: (tab: ReportTab) => void;
  loadRows: (language: string) => Promise<ReportRow[]>;
  reloadKey: string;
  aboveSummary?: ReactNode;
  /** V19 RM-FR-36: shown on the Summary when there is no comparison. */
  comparisonHint?: string;
  /**
   * V50 FR-50-11: the live report has no files of its own; this quiet line below the report (V125 FR-125-01) leads to Prepare a
   * report, so every file comes from a stored report. Its Summary / Details switch stands in the scope line.
   */
  exportPointer?: ReactNode;
  /** V50 FR-50-03: the compare chooser shown on the Summary when there is no comparison. */
  compareChooser?: ReactNode;
  /** V50 FR-50-14: opens a "needs attention" task, step or goal in the record drawer. */
  onOpenRecord?: (kind: 'task' | 'step' | 'goal', id: number) => void;
  /** V51 FR-51-08: a saved report's Commentary tab, where the words are written. */
  commentaryPanel?: ReactNode;
  /** V110 (FR-110-27): a saved report's Share and download tab. */
  sharePanel?: ReactNode;
}>) {
  const savedTabs = Boolean(commentaryPanel || sharePanel);
  const navigate = useNavigate();
  const empty = report !== null && report.goals.length === 0;
  const emptyState = (
    // MR-FR-05.
    <EmptyState
      headline={tr('Nothing to report yet')}
      icon={FileBarChart}
      action={<Button variant="secondary" onClick={() => navigate('/vision-map')}>{tr('Open the Vision Map')}</Button>}
    >
      {tr('Add goals, steps and tasks to a dream, and the report fills in from them.')}
    </EmptyState>
  );

  return (
    <>
      {savedTabs && <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_event, value: string) => onTabChange(reportTabFrom(value, savedTabs))} aria-label={tr('Report views')}
          variant="scrollable" scrollButtons={false}>
          <Tab value="summary" label={tr('Summary')} id="report-tab-summary" aria-controls="report-panel-summary" />
          {commentaryPanel && <Tab value="commentary" label={tr('Commentary')} id="report-tab-commentary" aria-controls="report-panel-commentary" />}
          <Tab value="details" label={tr('Details')} id="report-tab-details" aria-controls="report-panel-details" />
          {sharePanel && <Tab value="share" label={tr('Share and download')} id="report-tab-share" aria-controls="report-panel-share" />}
        </Tabs>
      </Box>}

      <Box role="tabpanel" id="report-panel-summary" aria-labelledby="report-tab-summary" hidden={tab !== 'summary'}>
        {tab === 'summary' && (
          <Stack spacing={2}>
            {(empty || !report) && aboveSummary}
            {empty && emptyState}
            {report && !empty && (
              // V50 FR-50-03: the user's words come right after the executive summary.
              <ReportSummary report={report} filter={filter} onShowDetails={() => onTabChange('details')} comparisonHint={comparisonHint}
                compareChooser={compareChooser} yourWords={aboveSummary} onOpenRecord={onOpenRecord} />
            )}
          </Stack>
        )}
      </Box>
      {commentaryPanel && (
        <Box role="tabpanel" id="report-panel-commentary" aria-labelledby="report-tab-commentary" hidden={tab !== 'commentary'}>
          {tab === 'commentary' && commentaryPanel}
        </Box>
      )}
      <Box role="tabpanel" id="report-panel-details" aria-labelledby="report-tab-details" hidden={tab !== 'details'}>
        {tab === 'details' && (empty ? emptyState : report && (
          <ReportDetailsTab loadRows={loadRows} showDream={report.scope.kind !== 'DREAM'} reloadKey={reloadKey} />
        ))}
      </Box>
      {sharePanel && (
        <Box role="tabpanel" id="report-panel-share" aria-labelledby="report-tab-share" hidden={tab !== 'share'}>
          {tab === 'share' && sharePanel}
        </Box>
      )}
      {exportPointer}
    </>
  );
}

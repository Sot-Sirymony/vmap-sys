import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { FileBarChart } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { DeckOptions, ReportFilter, ReportFormat } from '../../api/reportApi';
import type { ManagementReport, ReportRow, ReportSection } from '../../types/vision';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ReportDetailsTab } from './ReportDetailsTab';
import { ReportExportTab } from './ReportExportTab';
import { ReportSummary } from './ReportSummary';
import { tr } from '../../i18n/translate';

export type ReportTab = 'summary' | 'details' | 'export';

export function reportTabFrom(value: string | null, exportTab = true): ReportTab {
  if (value === 'details') return value;
  return value === 'export' && exportTab ? value : 'summary';
}

/**
 * V18 MR-FR-02, V19 RM-FR-13: the report's Summary, Details and Export tabs,
 * shared by the live report and saved reports. V50: the Summary is a
 * briefing; a saved report's commentary sits right after the executive
 * summary (FR-50-03), and the live report has no Export tab (FR-50-11).
 */
export function ReportTabs({
  report, filter, tab, onTabChange, loadRows, reloadKey, token, download, exportNote, aboveSummary, comparisonHint, sections,
  onSectionsChange, defaultLanguage, belowExport, onDownloaded, exportPointer, compareChooser, onOpenRecord,
}: Readonly<{
  report: ManagementReport | null;
  filter: ReportFilter;
  tab: ReportTab;
  onTabChange: (tab: ReportTab) => void;
  loadRows: (language: string) => Promise<ReportRow[]>;
  reloadKey: string;
  token: string;
  download?: (format: ReportFormat, language: string, deck: DeckOptions) => Promise<{ blob: Blob; fileName: string }>;
  exportNote?: string;
  aboveSummary?: ReactNode;
  /** V19 RM-FR-36: shown on the Summary when there is no comparison. */
  comparisonHint?: string;
  /** V19 RM-FR-39, RM-FR-44: the Export tab's remembered sections and starting file language. */
  sections?: ReportSection[];
  onSectionsChange?: (sections: ReportSection[]) => void;
  defaultLanguage?: string;
  /** V19 RM-FR-25: shown under the Export tab, e.g. a saved report's download history. */
  belowExport?: ReactNode;
  onDownloaded?: () => void;
  /**
   * V50 FR-50-11: the live report has no Export tab; this line (with a way to Prepare a report) shows in its place,
   * so every file comes from a stored report.
   */
  exportPointer?: ReactNode;
  /** V50 FR-50-03: the compare chooser shown on the Summary when there is no comparison. */
  compareChooser?: ReactNode;
  /** V50 FR-50-14: opens a "needs attention" task, step or goal in the record drawer. */
  onOpenRecord?: (kind: 'task' | 'step' | 'goal', id: number) => void;
}>) {
  const exportTab = !exportPointer;
  const navigate = useNavigate();
  const empty = report !== null && report.goals.length === 0;
  const emptyState = (
    // MR-FR-05.
    <EmptyState
      headline={tr('Nothing to report yet')}
      icon={FileBarChart}
      action={<Button onClick={() => navigate('/vision-map')}>{tr('Open the Vision Map')}</Button>}
    >
      {tr('Add goals, steps and tasks to a dream, and the report fills in from them.')}
    </EmptyState>
  );

  return (
    <>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_event, value: string) => onTabChange(reportTabFrom(value, exportTab))} aria-label={tr('Report views')}>
          <Tab value="summary" label={tr('Summary')} id="report-tab-summary" aria-controls="report-panel-summary" />
          <Tab value="details" label={tr('Details')} id="report-tab-details" aria-controls="report-panel-details" />
          {exportTab && <Tab value="export" label={tr('Export')} id="report-tab-export" aria-controls="report-panel-export" />}
        </Tabs>
      </Box>
      {exportPointer}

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
      <Box role="tabpanel" id="report-panel-details" aria-labelledby="report-tab-details" hidden={tab !== 'details'}>
        {tab === 'details' && (empty ? emptyState : report && (
          <ReportDetailsTab loadRows={loadRows} showDream={report.scope.kind !== 'DREAM'} reloadKey={reloadKey} />
        ))}
      </Box>
      {exportTab && (
        <Box role="tabpanel" id="report-panel-export" aria-labelledby="report-tab-export" hidden={tab !== 'export'}>
          {tab === 'export' && (
            <ReportExportTab token={token} filter={filter} download={download} note={exportNote} sections={sections}
              onSectionsChange={onSectionsChange} defaultLanguage={defaultLanguage} onDownloaded={onDownloaded}
              disabledReason={empty ? tr('Add goals to a dream first; there is nothing to export yet.') : ''} />
          )}
          {tab === 'export' && belowExport && <Box sx={{ mt: 2 }}>{belowExport}</Box>}
        </Box>
      )}
    </>
  );
}

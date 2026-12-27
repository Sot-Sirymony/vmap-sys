import { useEffect, useState } from 'react';
import Typography from '@mui/material/Typography';
import { useNavigate, useSearchParams } from 'react-router';
import { listDreams } from '../api/dreamApi';
import { getManagementReport, getReportRows, type ReportFilter } from '../api/reportApi';
import { listSavedReports } from '../api/savedReportApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { ReportComparePicker, comparableReports } from '../components/report/ReportComparePicker';
import { ReportControls } from '../components/report/ReportControls';
import { ReportReviewDialog } from '../components/report/ReportReviewDialog';
import { ReportScopeLine } from '../components/report/ReportScopeLine';
import { ReportViewSwitch } from '../components/report/ReportViewSwitch';
import { ReportTabs, reportTabFrom, type ReportTab } from '../components/report/ReportTabs';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { Dream, ManagementReport, SavedReport, VisionArea } from '../types/vision';
import { PERIOD_LABELS, filterFromSearch, filterToSearch, periodLabel, reportDate } from '../utils/managementReport';
import { preparePath, prepareReport, reportInProgress } from '../utils/prepareReport';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';

/** The period in words before the report has loaded. */
function periodName(filter: ReportFilter) {
  const kind = filter.period ?? 'THIS_MONTH';
  return kind === 'CUSTOM' ? tr('Custom period') : tr(PERIOD_LABELS[kind]);
}

/**
 * V18 (BRD 18.0.0): the Management Report under the Vision Map. The scope,
 * period, filters and tab live in the URL, so a view can be bookmarked
 * (MR-FR-02, MR-FR-03, RM-FR-06, RM-FR-10).
 * V50 (BRD 50.0.0): one scope line with Change (FR-50-01), the Summary as a
 * briefing (FR-50-03), no Export tab (FR-50-11): Prepare a report makes a
 * report in progress from this view and opens its four-step panel (FR-50-09).
 */
export function ManagementReportPage() {
  const { token } = useAuth();
  const { language } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = reportTabFrom(searchParams.get('tab'), false);
  const filter = filterFromSearch(searchParams);
  const filterKey = JSON.stringify(filter);

  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [report, setReport] = useState<ManagementReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  // V125 FR-125-26: Prepare a report opens a look at it first; nothing is saved before Continue.
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [reloads, setReloads] = useState(0);
  // V50 FR-50-14: a "needs attention" task, step or goal opens here, in the drawer.
  const recordDrawer = usePlanRecordDrawer(() => setReloads((count) => count + 1));

  useEffect(() => {
    if (!token) return;
    void Promise.all([listVisionAreas(token), listDreams(token)])
      .then(([areaData, dreamData]) => {
        setAreas(areaData.filter((area) => !area.archived));
        setDreams(dreamData.filter((dream) => !dream.archived));
      })
      .catch(() => undefined);
    // RM-FR-32: the final reports the live report can be compared with.
    void listSavedReports(token, true).then(setSavedReports).catch(() => undefined);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError('');
    getManagementReport(token, filter, language)
      .then((data) => active && setReport(data))
      .catch((loadError) => active && setError(loadError instanceof Error ? loadError.message : tr('Unable to load the report.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // filter is rebuilt from the URL each render; filterKey says when it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filterKey, language, reloads]);

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setSearchParams(next, { replace: true });
  }

  function changeTab(next: ReportTab) {
    update({ tab: next === 'summary' ? '' : next });
  }

  /** A comparison only holds within one scope (RM-FR-32), so changing the scope drops it. */
  function changeFilter(next: ReportFilter) {
    const sameScope = next.dreamId === filter.dreamId && next.areaId === filter.areaId;
    update(filterToSearch(sameScope ? next : { ...next, compareTo: undefined }));
  }

  function review() {
    setReviewError('');
    setReviewing(true);
  }

  /**
   * V50 FR-50-09, FR-50-12: a report in progress from this view, with last time's sections and language; or, V125
   * FR-125-29, the one that is already there.
   */
  async function prepare(existing: SavedReport | null) {
    if (!token) return;
    if (existing) {
      navigate(preparePath(existing));
      return;
    }
    setPreparing(true);
    setReviewError('');
    try {
      navigate(preparePath(await prepareReport(token, filter, language)));
    } catch (prepareError) {
      setReviewError(prepareError instanceof Error ? prepareError.message : tr('Unable to save the report.'));
      setPreparing(false);
    }
  }

  const scopeName = report?.scope.kind === 'ALL' || !report ? tr('All dreams') : report.scope.label ?? '';
  const comparable = comparableReports(savedReports, filter);
  const picker = (
    <ReportComparePicker reports={comparable} value={filter.compareTo}
      onChange={(compareTo) => update({ compareTo: compareTo ? String(compareTo) : '' })} emptyLabel={tr("Don't compare")} />
  );

  return (
    <PageSection
      title={tr('Management Report')}
      subtitle={tr('See how your plan is doing, and prepare a report for a manager, sponsor or mentor.')}
      actions={(
        <Button onClick={review} disabled={!report}>{tr('Prepare a report')}</Button>
      )}
    >
      {/* V37 (D-37-3): the Vision Map pages share one tab bar. */}
      <VisionMapTabs />
      <ReportScopeLine
        scope={scopeName}
        period={report ? periodLabel(report.period) : periodName(filter)}
        asOf={report ? reportDate(report.asOf) : undefined}
        filter={filter}
        onChange={changeFilter}
        controls={(
          <ReportControls value={filter} onChange={changeFilter} areas={areas} dreams={dreams} owners={report?.owners ?? []}>
            {picker}
          </ReportControls>
        )}
        end={<ReportViewSwitch tab={tab} onTabChange={changeTab} />}
      />

      {error && <ErrorMessage message={error} />}
      {loading && !report && <Loading />}

      {token && (
        <ReportTabs
          report={report}
          filter={filter}
          tab={tab}
          onTabChange={changeTab}
          loadRows={(rowsLanguage) => getReportRows(token, filter, rowsLanguage)}
          reloadKey={`${filterKey}|${reloads}`}
          token={token}
          compareChooser={comparable.length > 0 ? picker : undefined}
          comparisonHint={tr('Finalise a report to see next time what changed.')}
          onOpenRecord={(kind, id) => recordDrawer.open(kind, id)}
          exportPointer={(
            <Typography component="p" className="no-print" sx={{ m: 0, mt: 2, fontSize: 'var(--font-body-sm)', color: 'var(--text-secondary)' }}>
              {tr('Check the report before you share a file or link.')}{' '}
              <Button variant="text" onClick={review} disabled={!report}>{tr('Prepare a report')}</Button>
            </Typography>
          )}
        />
      )}
      {reviewing && report && (
        <ReportReviewDialog report={report} existing={reportInProgress(savedReports, filter)} busy={preparing} error={reviewError}
          onContinue={(existing) => void prepare(existing)} onClose={() => setReviewing(false)} />
      )}
      {recordDrawer.drawer}
    </PageSection>
  );
}

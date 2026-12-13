import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { getAiStatus } from '../api/aiApi';
import { listDreams } from '../api/dreamApi';
import type { ReportFilter, ReportFormat } from '../api/reportApi';
import {
  archiveSavedReport, copySavedReport, deleteSavedReport, downloadSavedReport, draftReportCommentary, finalizeSavedReport,
  getSavedReport, getSavedReportRows, listSavedReports, renameSavedReport, restoreSavedReport, saveReportCommentary, saveReportSections,
  updateSavedReport,
} from '../api/savedReportApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { ReportCommentaryCard, type CommentarySection, type SaveState } from '../components/report/ReportCommentaryCard';
import { ReportComparePicker, comparableReports } from '../components/report/ReportComparePicker';
import { ReportControls } from '../components/report/ReportControls';
import { PrepareReportPanel, stepsDone, type PrepareSteps } from '../components/report/PrepareReportPanel';
import { ReportPreviewDialog } from '../components/report/ReportPreviewDialog';
import { ReportScopeLine } from '../components/report/ReportScopeLine';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { useStoredState } from '../hooks/useStoredState';
import { saveBlob } from '../utils/saveBlob';
import { PREPARE_PARAM } from '../utils/prepareReport';
import { ReportExportHistory } from '../components/report/ReportExportHistory';
import { ReportCoachShareCard } from '../components/report/ReportCoachShareCard';
import { ReportShareCard } from '../components/report/ReportShareCard';
import { ReportTabs, reportTabFrom, type ReportTab } from '../components/report/ReportTabs';
import { useAuth } from '../context/AuthContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useI18n } from '../i18n/I18nContext';
import type { Dream, ReportSection, SavedReport, SavedReportCommentary, VisionArea } from '../types/vision';
import { periodLabel, reportDate } from '../utils/managementReport';
import { PageSection } from './PageSection';
import { ReportStatusChip } from './SavedReportsPage';
import { tr } from '../i18n/translate';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';

/** RM-FR-27: commentary is saved at most this often while typing. */
export const AUTOSAVE_MS = 2000;

/** A saved report's settings as the report controls use them. */
export function filterOf(saved: SavedReport): ReportFilter {
  const filter: ReportFilter = {};
  if (saved.dreamId) filter.dreamId = saved.dreamId;
  else if (saved.areaId) filter.areaId = saved.areaId;
  if (saved.periodKind !== 'THIS_MONTH') filter.period = saved.periodKind;
  if (saved.periodKind === 'CUSTOM' && saved.periodFrom && saved.periodTo) Object.assign(filter, { from: saved.periodFrom, to: saved.periodTo });
  if (saved.filters.priorities.length) filter.priorities = saved.filters.priorities;
  if (saved.filters.owner) filter.owner = saved.filters.owner;
  if (saved.filters.healths.length) filter.healths = saved.filters.healths;
  if (!saved.filters.includeCompleted) filter.includeCompleted = false;
  return filter;
}

type Pending = 'finalize' | 'delete' | 'archive' | null;

/** V50 FR-50-09: the steps a user marked done, remembered per report in this browser. */
type StoredSteps = { covers?: boolean; checked?: boolean; sent?: boolean };

/** V50 R-03: whether the four-step panel was hidden. */
export const STEPS_HIDDEN_KEY = 'vision-map:report-steps-hidden';

/** True when any commentary section or goal note has text. */
function hasWords(commentary: SavedReportCommentary) {
  return Boolean(commentary.highlights?.trim() || commentary.risks?.trim() || commentary.decisionsNeeded?.trim()
    || commentary.nextFocus?.trim() || commentary.nothingNeeded || Object.values(commentary.goalNotes ?? {}).some((note) => note?.trim()));
}

/**
 * V19 (BRD 19.0.0, RM-FR-16 to RM-FR-31): one saved report. A report in
 * progress (stored as DRAFT) shows live figures; its scope, period, filters
 * and commentary can change, and the commentary saves as the participant
 * types. Finalise fixes the figures; a final report is read-only except its
 * name.
 * V50 (BRD 50.0.0): the four-step Prepare a report panel (FR-50-09) beside
 * the report, Preview as reader (FR-50-10), plain state words (FR-50-08), the
 * scope line (FR-50-01) and needs-attention items in the drawer (FR-50-14).
 */
export function SavedReportPage() {
  const { token } = useAuth();
  const { language } = useI18n();
  const navigate = useNavigate();
  const { id: idParam } = useParams();
  const id = Number(idParam);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = reportTabFrom(searchParams.get('tab'));
  const phone = useMediaQuery('(max-width:599.95px)');
  const [storedSteps, setStoredSteps] = useStoredState<StoredSteps>(`vision-map:report-steps:${id}`, {});
  const [stepsHidden, setStepsHidden] = useStoredState<boolean>(STEPS_HIDDEN_KEY, false);
  const [stepsOpenOnPhone, setStepsOpenOnPhone] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [downloading, setDownloading] = useState<ReportFormat | null>(null);
  const [sendAfterFinalise, setSendAfterFinalise] = useState<ReportFormat | null>(null);
  const [notice, setNotice] = useState('');
  const recordDrawer = usePlanRecordDrawer();

  const [saved, setSaved] = useState<SavedReport | null>(null);
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [others, setOthers] = useState<SavedReport[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [name, setName] = useState('');
  const [commentary, setCommentary] = useState<SavedReportCommentary | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [suggested, setSuggested] = useState<Set<CommentarySection>>(new Set());
  const [suggesting, setSuggesting] = useState(false);
  const [aiOn, setAiOn] = useState(false);
  const [openLinks, setOpenLinks] = useState(0);
  const [coachShared, setCoachShared] = useState(false);
  const [downloads, setDownloads] = useState(0);
  const countOpenLinks = useCallback((count: number) => setOpenLinks(count), []);
  const lastSaved = useRef('');
  const debounced = useDebouncedValue(commentary, AUTOSAVE_MS);
  const isDraft = saved?.status === 'DRAFT';

  function show(report: SavedReport) {
    setSaved(report);
    setName(report.name);
  }

  useEffect(() => {
    if (!token || !id) return;
    let active = true;
    getSavedReport(token, id, language)
      .then((report) => {
        if (!active) return;
        show(report);
        setCommentary(report.commentary);
        lastSaved.current = JSON.stringify(report.commentary);
      })
      .catch((loadError) => active && setError(loadError instanceof Error ? loadError.message : tr('Unable to load the report.')));
    void Promise.all([listVisionAreas(token), listDreams(token)])
      .then(([areaData, dreamData]) => {
        if (!active) return;
        setAreas(areaData.filter((area) => !area.archived));
        setDreams(dreamData.filter((dream) => !dream.archived));
      })
      .catch(() => undefined);
    // RM-FR-32: the final reports a draft can be compared with.
    void listSavedReports(token, true).then((list) => active && setOthers(list)).catch(() => undefined);
    // RM-FR-29: Draft with AI shows only while AI can run for this participant.
    void getAiStatus(token).then((status) => active && setAiOn(Boolean(status.available))).catch(() => undefined);
    return () => {
      active = false;
    };
    // The opening sentences follow the app's language; reloading for it keeps the rest as it was.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, id, language]);

  // V50 FR-50-09: a report opened to prepare it shows the panel even if it was hidden before.
  useEffect(() => {
    if (searchParams.get(PREPARE_PARAM)) setStepsHidden(false);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveCommentary(value: SavedReportCommentary) {
    if (!token || !isDraft || JSON.stringify(value) === lastSaved.current) return;
    setSaveState('saving');
    try {
      await saveReportCommentary(token, id, value);
      lastSaved.current = JSON.stringify(value);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }

  // RM-FR-27: save once typing pauses.
  useEffect(() => {
    if (debounced) void saveCommentary(debounced);
    // saveCommentary reads the latest state; only a new pause should trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : tr('Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  /** RM-FR-18, RM-FR-32: a draft's settings; a comparison holds only within one scope, so a new scope drops it. */
  function changeSettings(next: ReportFilter, compareToReportId = saved?.compareToReportId) {
    if (!token || !saved) return;
    const sameScope = (next.dreamId ?? null) === (saved.dreamId ?? null) && (next.areaId ?? null) === (saved.areaId ?? null);
    void run(async () => show(await updateSavedReport(token, id, {
      ...next, name: saved.name, compareToReportId: sameScope ? compareToReportId : null,
    })));
  }

  /** RM-FR-39: remembered for the next download; a failure only means the choice is not kept. */
  function changeSections(sections: ReportSection[]) {
    if (!token) return;
    void saveReportSections(token, id, sections).catch(() => undefined);
  }

  function rename() {
    if (!token || !name.trim()) return;
    void run(async () => show(await renameSavedReport(token, id, name.trim())));
  }

  function finalize() {
    if (!token || !commentary) return;
    setPending(null);
    const then = sendAfterFinalise;
    setSendAfterFinalise(null);
    void run(async () => {
      await saveCommentary(commentary);
      const finalised = await finalizeSavedReport(token, id, language);
      show(finalised);
      // AC-50-05: the file asked for before finalising downloads once the figures are fixed.
      if (then) await download(then, finalised);
    });
  }

  /** V50 FR-50-09 step 4: a file with the report's sections and language; a report in progress is finalised first (AC-50-05). */
  async function download(format: ReportFormat, report: SavedReport | null = saved) {
    if (!token || !report) return;
    setDownloading(format);
    setError('');
    setNotice('');
    try {
      const { blob, fileName } = await downloadSavedReport(token, id, format, report.language, { sections: report.sections });
      saveBlob(blob, fileName);
      setNotice(tr('Downloaded {file}.', { file: fileName }));
      setDownloads((count) => count + 1);
      markStep({ sent: true });
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : tr('Unable to download the report.'));
    } finally {
      setDownloading(null);
    }
  }

  function send(format: ReportFormat) {
    if (isDraft) {
      setSendAfterFinalise(format);
      setPending('finalize');
      return;
    }
    void download(format);
  }

  function markStep(changes: StoredSteps) {
    setStoredSteps({ ...storedSteps, ...changes });
  }

  /** Brings a part of the page into view and moves focus to it. */
  function reveal(elementId: string) {
    const element = document.getElementById(elementId);
    setStepsOpenOnPhone(false);
    element?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    element?.querySelector<HTMLElement>('textarea, button, input')?.focus();
  }

  function copy() {
    if (!token) return;
    void run(async () => navigate(`/vision-map/reports/${(await copySavedReport(token, id)).id}`));
  }

  /** RM-FR-51: archiving stops the report's share links and coach share, so it asks first when any are on. */
  function archive(confirmed = false) {
    if (!token || !saved) return;
    if (!saved.archived && (openLinks > 0 || coachShared) && !confirmed) {
      setPending('archive');
      return;
    }
    setPending(null);
    void run(async () => show(await (saved.archived ? restoreSavedReport(token, id) : archiveSavedReport(token, id))));
  }

  function remove() {
    if (!token) return;
    setPending(null);
    void run(async () => {
      await deleteSavedReport(token, id);
      navigate('/vision-map/reports');
    });
  }

  async function suggest(mode: 'RULES' | 'AI' = 'RULES') {
    if (!token || !commentary) return;
    setSuggesting(true);
    setError('');
    try {
      const draft = await draftReportCommentary(token, id, language, mode);
      const next = { ...commentary };
      const marked = new Set(suggested);
      (['highlights', 'risks', 'decisionsNeeded', 'nextFocus'] as CommentarySection[]).forEach((section) => {
        const text = draft[section];
        if (text && !next[section]?.trim()) {
          next[section] = text;
          marked.add(section);
        }
      });
      setCommentary(next);
      setSuggested(marked);
    } catch (suggestError) {
      setError(suggestError instanceof Error ? tr(suggestError.message) : tr('Unable to suggest a draft.'));
    } finally {
      setSuggesting(false);
    }
  }

  if (error && !saved) return <PageSection title={tr('Report')} subtitle=""><ErrorMessage message={error} /></PageSection>;
  if (!saved || !commentary || !token) return <Loading />;

  const report = saved.report ?? null;
  const filter = filterOf(saved);
  const goals = (report?.goals ?? []).map((goal) => ({ goalId: goal.goalId, goalTitle: goal.goalTitle }));
  const scopeName = saved.scopeKind === 'ALL' ? tr('All dreams') : saved.scopeLabel ?? '';
  const period = report ? periodLabel(report.period) : '';
  const shareBlock = saved.archived ? tr('Restore this report before you share it.')
    : saved.verified === false ? tr('This report could not be verified, so it cannot be shared.') : '';
  const steps: PrepareSteps = {
    covers: !isDraft || Boolean(storedSteps.covers),
    words: hasWords(commentary),
    checked: Boolean(storedSteps.checked),
    sent: Boolean(storedSteps.sent) || openLinks > 0 || coachShared,
  };
  const canShare: true | string = isDraft ? tr('Finalise first to share a link or with your coach.') : shareBlock || true;
  const panel = (
    <PrepareReportPanel
      steps={steps}
      coversText={tr('{scope} · {period}', { scope: scopeName, period })}
      isDraft={isDraft}
      archived={saved.archived}
      busy={busy}
      downloading={downloading}
      canShare={canShare}
      suggesting={suggesting}
      onCoversConfirmed={() => markStep({ covers: true })}
      onWrite={() => reveal('report-commentary')}
      onSuggest={() => void suggest()}
      onPreview={() => {
        setStepsOpenOnPhone(false);
        setPreviewing(true);
        markStep({ checked: true });
      }}
      onFinalise={() => setPending('finalize')}
      onDownload={send}
      onShareLink={() => reveal('report-share-link')}
      onShareCoach={() => reveal('report-share-coach')}
      onHide={phone ? () => setStepsOpenOnPhone(false) : () => setStepsHidden(true)}
    />
  );
  const showPanel = !saved.archived;

  return (
    <PageSection
      title={saved.name}
      subtitle={`${saved.code} · ${scopeName}${period ? ` · ${period}` : ''}`}
      actions={(
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          <Button variant="secondary" onClick={() => navigate('/vision-map/reports')}>{tr('All reports')}</Button>
          {showPanel && (phone || stepsHidden) && (
            <Button onClick={() => (phone ? setStepsOpenOnPhone(true) : setStepsHidden(false))}>
              {tr('Prepare: {done} of 4 steps done', { done: stepsDone(steps) })}
            </Button>
          )}
          <Button variant="secondary" onClick={copy} disabled={busy}>{tr('New report from this')}</Button>
          <Button variant="secondary" onClick={() => archive()} disabled={busy}>{saved.archived ? tr('Restore') : tr('Archive')}</Button>
          {isDraft && <Button variant="danger" onClick={() => setPending('delete')} disabled={busy}>{tr('Delete')}</Button>}
        </Stack>
      )}
    >
      {/* V37 (D-37-3): the Vision Map pages share one tab bar. */}
      <VisionMapTabs />
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start',
        gridTemplateColumns: { xs: '1fr', lg: showPanel && !stepsHidden ? 'minmax(0, 1fr) 320px' : '1fr' } }}>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <ReportStatusChip status={saved.status} />
            {saved.status === 'FINAL' && saved.finalizedAt ? (
              <Typography variant="body2" role="status">
                {tr('Final · figures fixed on {date}', { date: reportDate(saved.finalizedAt.slice(0, 10)) })}
              </Typography>
            ) : (
              <Typography variant="body2" role="status">{tr('In progress · figures update until you finalise')}</Typography>
            )}
            <Box component="form" sx={{ display: 'flex', gap: 1, ml: { md: 'auto' }, alignItems: 'center', flexWrap: 'wrap' }}
              onSubmit={(event) => { event.preventDefault(); rename(); }}>
              <Box sx={{ width: { xs: '100%', sm: 280 } }}>
                <Input aria-label={tr('Report name')} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
              </Box>
              <Button type="submit" variant="secondary" disabled={busy || !name.trim() || name.trim() === saved.name}>{tr('Rename')}</Button>
            </Box>
          </Box>
          {saved.verified === false && (
            <Alert severity="warning">{tr('This report could not be verified. Its stored figures may have been changed.')}</Alert>
          )}
          <ReportScopeLine
            scope={scopeName}
            period={period}
            asOf={report ? reportDate(report.asOf) : undefined}
            filter={filter}
            editable={isDraft}
            onChange={(next) => changeSettings(next)}
            controls={(
              <ReportControls value={filter} onChange={(next) => changeSettings(next)} areas={areas} dreams={dreams} owners={report?.owners ?? []}>
                <ReportComparePicker reports={comparableReports(others, filter, saved.id)} value={saved.compareToReportId}
                  onChange={(compareTo) => changeSettings(filter, compareTo ?? null)} emptyLabel={tr('The latest final report')} />
              </ReportControls>
            )}
          />

          {error && <ErrorMessage message={error} />}
          {notice && <Alert severity="success" role="status" onClose={() => setNotice('')}>{notice}</Alert>}

          {saved.status === 'FINAL' && (
            // RM-FR-46: only a final report can be shared (RMC-18).
            <Box id="report-share-link" sx={{ scrollMarginTop: 80 }}>
              <ReportShareCard token={token} reportId={saved.id} onOpenLinks={countOpenLinks} reloadKey={`${saved.archived}`}
                disabledReason={shareBlock} />
            </Box>
          )}
          {saved.status === 'FINAL' && (
            // RM-FR-50: a final report can be shared with the participant's coach.
            <Box id="report-share-coach" sx={{ scrollMarginTop: 80 }}>
              <ReportCoachShareCard token={token} reportId={saved.id} onShared={setCoachShared} reloadKey={`${saved.archived}`}
                disabledReason={shareBlock} />
            </Box>
          )}

          <ReportTabs
            report={report}
            filter={filter}
            tab={tab}
            onTabChange={(next: ReportTab) => {
              const params = new URLSearchParams(searchParams);
              if (next === 'summary') params.delete('tab'); else params.set('tab', next);
              setSearchParams(params, { replace: true });
            }}
            loadRows={(rowsLanguage) => getSavedReportRows(token, id, rowsLanguage)}
            reloadKey={`${saved.id}|${saved.updatedAt}|${saved.status}`}
            token={token}
            download={(format, fileLanguage, deck) => downloadSavedReport(token, id, format, fileLanguage, deck)}
            belowExport={<ReportExportHistory token={token} reportId={saved.id} reloadKey={String(downloads)} />}
            onDownloaded={() => {
              setDownloads((count) => count + 1);
              markStep({ sent: true });
            }}
            sections={saved.sections}
            onSectionsChange={changeSections}
            defaultLanguage={isDraft ? undefined : saved.language}
            comparisonHint={tr('Finalise this report to compare the next one with it.')}
            onOpenRecord={(kind, recordId) => recordDrawer.open(kind, recordId)}
            exportNote={isDraft ? tr('These files show the live figures of a report in progress and are marked DRAFT.')
              : tr('These files show the figures fixed on {date}.', { date: reportDate((saved.finalizedAt ?? '').slice(0, 10) || saved.updatedAt.slice(0, 10)) })}
            aboveSummary={(
              <Box id="report-commentary" sx={{ scrollMarginTop: 80 }}>
                <ReportCommentaryCard
                  commentary={commentary}
                  goals={goals}
                  editable={isDraft}
                  onChange={(next, edited) => {
                    setCommentary(next);
                    if (edited && suggested.has(edited)) {
                      const marked = new Set(suggested);
                      marked.delete(edited);
                      setSuggested(marked);
                    }
                  }}
                  onBlur={() => void saveCommentary(commentary)}
                  onSuggest={() => void suggest()}
                  onSuggestAi={aiOn ? () => void suggest('AI') : undefined}
                  suggested={suggested}
                  saveState={saveState}
                  suggesting={suggesting}
                />
              </Box>
            )}
          />
        </Stack>
        {showPanel && !stepsHidden && !phone && <Box sx={{ position: { lg: 'sticky' }, top: { lg: 16 } }}>{panel}</Box>}
      </Box>

      {/* V50 FR-50-15: on a phone the four steps open full screen. */}
      {showPanel && phone && (
        <Dialog open={stepsOpenOnPhone} onClose={() => setStepsOpenOnPhone(false)} fullScreen aria-labelledby="prepare-report-title">
          <Box sx={{ p: 1 }}>{panel}</Box>
        </Dialog>
      )}
      {previewing && <ReportPreviewDialog token={token} reportId={saved.id} onClose={() => setPreviewing(false)} />}
      {recordDrawer.drawer}

      {pending === 'finalize' && (
        <ConfirmDialog
          title={tr('Finalise and fix the figures?')}
          message={`${sendAfterFinalise ? `${tr('Finalise first, then the file downloads.')} ` : ''}${tr('The figures will be fixed on {date}. You can still archive it or make a new report from it.', { date: reportDate(report?.asOf ?? new Date().toISOString().slice(0, 10)) })}`}
          confirmLabel={tr('Finalise and fix the figures')}
          onConfirm={finalize}
          onClose={() => {
            setPending(null);
            setSendAfterFinalise(null);
          }}
        />
      )}
      {pending === 'archive' && (
        <ConfirmDialog
          title={tr('Archive this report?')}
          message={[
            openLinks > 0 ? tr('Its {count} open share link(s) will stop working at once. Restoring the report does not reopen them.', { count: openLinks }) : '',
            coachShared ? tr('Your coach will no longer see it. Restoring the report does not share it again.') : '',
          ].filter(Boolean).join(' ')}
          confirmLabel={tr('Archive')}
          onConfirm={() => archive(true)}
          onClose={() => setPending(null)}
        />
      )}
      {pending === 'delete' && (
        <ConfirmDialog
          title={tr('Delete this report in progress?')}
          message={tr('The report and its commentary are removed for good. This cannot be undone.')}
          confirmLabel={tr('Delete')}
          danger
          onConfirm={remove}
          onClose={() => setPending(null)}
        />
      )}
    </PageSection>
  );
}

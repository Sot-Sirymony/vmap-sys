import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { MoreHorizontal, X } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { getAiStatus } from '../api/aiApi';
import { listDreams } from '../api/dreamApi';
import type { ReportFilter, ReportFormat } from '../api/reportApi';
import {
  archiveSavedReport, copySavedReport, deleteSavedReport, downloadSavedReport, draftReportCommentary, finalizeSavedReport,
  getSavedReport, getSavedReportRows, listSavedReports, moveReportToSeries, renameSavedReport, restoreSavedReport, saveReportCommentary,
  saveReportSections, updateSavedReport,
} from '../api/savedReportApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Field } from '../components/common/Field';
import { FormError } from '../components/common/FormError';
import { FormErrorScope } from '../components/common/formErrorScope';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { Select } from '../components/common/Select';
import {
  ReportCommentaryCard, SECTION_LABELS, type CommentaryGoal, type CommentarySection, type SaveState, type SuggestMode,
} from '../components/report/ReportCommentaryCard';
import { ReportComparePicker, comparableReports } from '../components/report/ReportComparePicker';
import { ReportControls } from '../components/report/ReportControls';
import { FinaliseCheckDialog } from '../components/report/FinaliseCheckDialog';
import { PrepareReportPanel, type PrepareSteps } from '../components/report/PrepareReportPanel';
import { ReportPreviewDialog } from '../components/report/ReportPreviewDialog';
import { ReportScopeLine } from '../components/report/ReportScopeLine';
import { WhoCanSeeThisPanel } from '../components/report/WhoCanSeeThisPanel';
import { timeOf } from '../components/report/ReportExportHistory';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { useDialogAction } from '../hooks/useDialogAction';
import { useStoredState } from '../hooks/useStoredState';
import { useUnsavedChangesPrompt } from '../hooks/useUnsavedChangesPrompt';
import { saveBlob } from '../utils/saveBlob';
import { PREPARE_PARAM } from '../utils/prepareReport';
import { ReportTabs, reportTabFrom, type ReportTab } from '../components/report/ReportTabs';
import { useAuth } from '../context/AuthContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useI18n } from '../i18n/I18nContext';
import type { Dream, ManagementReport, ReportSection, SavedReport, SavedReportCommentary, VisionArea } from '../types/vision';
import { periodLabel, reportDate } from '../utils/managementReport';
import { PageSection } from './PageSection';
import { ReportStatusChip } from './SavedReportsPage';
import { tr } from '../i18n/translate';
import { VisionMapTabs } from '../components/vision-map/VisionMapTabs';
import { ICON_SIZE } from '../design/sizes';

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

type Pending = 'finalize' | 'delete' | 'archive' | 'rename' | 'move' | null;

/** V50 FR-50-09: the steps a user marked done, remembered per report in this browser. */
type StoredSteps = { covers?: boolean; checked?: boolean; sent?: boolean };

/** V50 R-03: whether the four-step panel was hidden. */
export const STEPS_HIDDEN_KEY = 'vision-map:report-steps-hidden';

const SECTIONS: CommentarySection[] = ['highlights', 'risks', 'decisionsNeeded', 'nextFocus'];

/** True when any commentary section or goal note has text. */
function hasWords(commentary: SavedReportCommentary) {
  return Boolean(commentary.highlights?.trim() || commentary.risks?.trim() || commentary.decisionsNeeded?.trim()
    || commentary.nextFocus?.trim() || commentary.nothingNeeded || Object.values(commentary.goalNotes ?? {}).some((note) => note?.trim()));
}

/**
 * V51 FR-51-10, Q-51-6: the goals offered a note first: off track, at risk,
 * new or changed since the compared report, or with a new blocker on the goal.
 */
export function commentaryGoals(report: ManagementReport | null): CommentaryGoal[] {
  const comparison = report?.comparison;
  const newBlocker = new Set((comparison?.changes ?? []).filter((change) => change.kind === 'NEW_BLOCKER' && change.itemType === 'GOAL')
    .map((change) => change.itemId));
  return (report?.goals ?? []).map((goal) => {
    const before = comparison?.goals.find((entry) => entry.goalId === goal.goalId);
    let why = '';
    if (goal.health === 'RED') why = tr('Off track');
    else if (goal.health === 'AMBER') why = tr('At risk');
    else if (before?.isNew) why = tr('New since the last report');
    else if (before?.healthBefore && before.healthBefore !== goal.health) why = tr('Changed since the last report');
    else if (before?.targetBefore) why = tr('Target date changed');
    else if (newBlocker.has(goal.goalId)) why = tr('New blocker');
    return { goalId: goal.goalId, goalTitle: goal.goalTitle, why };
  });
}

/**
 * V19 (BRD 19.0.0, RM-FR-16 to RM-FR-31): one saved report. A report in
 * progress (stored as DRAFT) shows live figures; its scope, period, filters
 * and commentary can change, and the commentary saves as the participant
 * types. Finalise fixes the figures; a final report is read-only except its
 * name.
 * V50 (BRD 50.0.0): the four-step Prepare a report panel (FR-50-09), Preview
 * as reader (FR-50-10), plain state words (FR-50-08), the scope line (FR-50-01).
 * V51 (BRD 51.0.0): the report comes first. A header with the state line, one
 * main action and a ⋯ menu (FR-51-05); rename in a dialog (FR-51-06); a guard
 * on scope changes (FR-51-07); Commentary and Sharing tabs (FR-51-08,
 * FR-51-14); safe saving (FR-51-12); a finalise check (FR-51-13); a plain
 * verification message (FR-51-18); archive and delete that say what happens
 * (FR-51-19).
 */
export function SavedReportPage() {
  const { token } = useAuth();
  const { language } = useI18n();
  const navigate = useNavigate();
  const { id: idParam } = useParams();
  const id = Number(idParam);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = reportTabFrom(searchParams.get('tab'), true, true);
  const phone = useMediaQuery('(max-width:599.95px)');
  const [storedSteps, setStoredSteps] = useStoredState<StoredSteps>(`vision-map:report-steps:${id}`, {});
  const [stepsHidden, setStepsHidden] = useStoredState<boolean>(STEPS_HIDDEN_KEY, false);
  const [stepsOpenOnPhone, setStepsOpenOnPhone] = useState(false);
  const [sharingOpenOnPhone, setSharingOpenOnPhone] = useState(false);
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
  // V94: the rename, move and finalise dialogs; only one is open at a time.
  const dialog = useDialogAction();
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [name, setName] = useState('');
  const [moveTo, setMoveTo] = useState('');
  const [scopeChange, setScopeChange] = useState<ReportFilter | null>(null);
  const [commentary, setCommentary] = useState<SavedReportCommentary | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [savedAt, setSavedAt] = useState('');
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
  // FR-51-12: typed words not yet stored.
  const dirty = Boolean(isDraft && commentary && JSON.stringify(commentary) !== lastSaved.current);
  const confirmLeave = useUnsavedChangesPrompt(dirty, tr('Your latest words are not saved yet. Leave anyway?'));

  function show(report: SavedReport) {
    setSaved(report);
    setName(report.name);
    if (report.sharing) {
      setOpenLinks(report.sharing.openLinks);
      setCoachShared(report.sharing.coach);
    }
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
    // RM-FR-32: the final reports a draft can be compared with; V51: the series it could move to.
    void listSavedReports(token, true).then((list) => active && setOthers(list)).catch(() => undefined);
    // RM-FR-29: With AI shows only while AI can run for this participant.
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
      setSavedAt(timeOf(new Date().toISOString()));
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

  function sameScope(next: ReportFilter) {
    return (next.dreamId ?? null) === (saved?.dreamId ?? null) && (next.areaId ?? null) === (saved?.areaId ?? null);
  }

  /**
   * RM-FR-18, RM-FR-32: a draft's settings; a comparison holds only within one scope, so a new scope drops it.
   * V51 FR-51-07: when a comparison is set, a new scope asks first.
   */
  function changeSettings(next: ReportFilter, compareToReportId = saved?.compareToReportId) {
    if (!token || !saved) return;
    if (!sameScope(next) && saved.compareToReportId) {
      setScopeChange(next);
      return;
    }
    void run(() => applySettings(next, compareToReportId));
  }

  async function applySettings(next: ReportFilter, compareToReportId = saved?.compareToReportId) {
    if (!token || !saved) return;
    show(await updateSavedReport(token, id, {
      ...next, name: saved.name, compareToReportId: sameScope(next) ? compareToReportId : null,
    }));
  }

  /** RM-FR-39: remembered for the next download; a failure only means the choice is not kept. */
  function changeSections(sections: ReportSection[]) {
    if (!token) return;
    void saveReportSections(token, id, sections).catch(() => undefined);
  }

  function closeDialog() {
    dialog.close();
    setPending(null);
    setSendAfterFinalise(null);
  }

  /** V94: the dialog waits for the answer, shows a refusal and closes only once the change is made. */
  async function runInDialog(action: () => Promise<unknown>) {
    const done = await dialog.run(action, tr('Something went wrong. Please try again.'));
    if (done) setPending(null);
    return done;
  }

  function rename() {
    if (!token || !name.trim()) return;
    void runInDialog(async () => show(await renameSavedReport(token, id, name.trim())));
  }

  async function finalize() {
    if (!token || !commentary) return;
    const then = sendAfterFinalise;
    let finalised: SavedReport | null = null;
    if (await runInDialog(async () => {
      await saveCommentary(commentary);
      finalised = await finalizeSavedReport(token, id, language);
      show(finalised);
    })) {
      setSendAfterFinalise(null);
      // AC-50-05: the file asked for before finalising downloads once the figures are fixed.
      if (then) await download(then, finalised);
    }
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

  function goToTab(next: ReportTab) {
    const params = new URLSearchParams(searchParams);
    if (next === 'summary') params.delete('tab'); else params.set('tab', next);
    setSearchParams(params, { replace: true });
  }

  /** Brings a part of the page into view and moves focus to it, after the tab it is on has drawn. */
  function reveal(elementId: string, onTab?: ReportTab) {
    setStepsOpenOnPhone(false);
    if (onTab && onTab !== tab) goToTab(onTab);
    setTimeout(() => {
      const element = document.getElementById(elementId);
      element?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      element?.querySelector<HTMLElement>('textarea, button, input')?.focus();
    }, 0);
  }

  function openSharing() {
    if (phone) setSharingOpenOnPhone(true);
    else reveal('report-panel-sharing', 'sharing');
  }

  function continuePreparing() {
    if (phone) setStepsOpenOnPhone(true);
    else {
      setStepsHidden(false);
      setTimeout(() => document.getElementById('prepare-report-title')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 0);
    }
  }

  function copy() {
    if (!token || !confirmLeave()) return;
    void run(async () => navigate(`/vision-map/reports/${(await copySavedReport(token, id)).id}`));
  }

  /** RM-FR-51, V51 FR-51-19: archiving says what stops and that the report stays in its series. */
  function archiveOrRestore() {
    if (!token || !saved) return;
    if (!saved.archived) {
      setPending('archive');
      return;
    }
    void run(async () => show(await restoreSavedReport(token, id)));
  }

  async function archive() {
    if (token) show(await archiveSavedReport(token, id));
  }

  async function remove() {
    if (!token) return;
    await deleteSavedReport(token, id);
    lastSaved.current = JSON.stringify(commentary);
    navigate('/vision-map/reports');
  }

  function move() {
    if (!token) return;
    void runInDialog(async () => {
      show(await moveReportToSeries(token, id, moveTo === 'NEW' ? null : Number(moveTo)));
      setNotice(tr('Moved to another series.'));
    });
  }

  /** RM-FR-28, RM-FR-29, V51 FR-51-11: fills the empty sections only. */
  async function suggest(mode: SuggestMode = 'RULES') {
    if (!token || !commentary) return;
    setSuggesting(true);
    setError('');
    try {
      const draft = await draftReportCommentary(token, id, language, mode);
      const next = { ...commentary };
      const marked = new Set(suggested);
      let filled = 0;
      SECTIONS.forEach((section) => {
        const text = draft[section];
        if (text && !next[section]?.trim()) {
          next[section] = text;
          marked.add(section);
          filled += 1;
        }
      });
      setCommentary(next);
      setSuggested(marked);
      setNotice(filled ? tr('Suggested text was added to {count} empty section(s).', { count: filled })
        : tr('No empty section had a suggestion. Use Replace with a suggestion on a section to change its text.'));
    } catch (suggestError) {
      setError(suggestError instanceof Error ? tr(suggestError.message) : tr('Unable to suggest a draft.'));
    } finally {
      setSuggesting(false);
    }
  }

  /** V51 FR-51-11: a suggestion from the plan in place of a section's own text. */
  async function replace(section: CommentarySection) {
    if (!token || !commentary) return;
    setSuggesting(true);
    setError('');
    try {
      const text = (await draftReportCommentary(token, id, language, 'RULES', true))[section];
      if (text) {
        setCommentary({ ...commentary, [section]: text });
        setSuggested(new Set(suggested).add(section));
      } else {
        setNotice(tr('There is no suggestion for {section} from your plan yet.', { section: tr(SECTION_LABELS[section]) }));
      }
    } catch (suggestError) {
      setError(suggestError instanceof Error ? tr(suggestError.message) : tr('Unable to suggest a draft.'));
    } finally {
      setSuggesting(false);
    }
  }

  const report = saved?.report ?? null;
  const goals = useMemo(() => commentaryGoals(report), [report]);
  // R-01: the other series on this report's scope it could move to.
  const seriesChoices = useMemo(() => {
    if (!saved) return [];
    const byId = new Map<number, SavedReport[]>();
    others.filter((other) => other.id !== saved.id && other.scopeKind === saved.scopeKind && (other.areaId ?? null) === (saved.areaId ?? null)
      && (other.dreamId ?? null) === (saved.dreamId ?? null) && other.seriesId && other.seriesId !== saved.seriesId)
      .forEach((other) => byId.set(other.seriesId as number, [...(byId.get(other.seriesId as number) ?? []), other]));
    return [...byId.entries()].map(([seriesId, members]) => ({
      seriesId,
      label: tr('{name} and {count} other(s)', {
        name: [...members].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0].name, count: members.length - 1,
      }),
    }));
  }, [others, saved]);

  if (error && !saved) return <PageSection title={tr('Report')} subtitle=""><ErrorMessage message={error} /></PageSection>;
  if (!saved || !commentary || !token) return <Loading />;

  const filter = filterOf(saved);
  const scopeName = saved.scopeKind === 'ALL' ? tr('All dreams') : saved.scopeLabel ?? '';
  const period = report ? periodLabel(report.period) : '';
  const unverified = saved.verified === false;
  const shareBlock = saved.archived ? tr('Restore this report before you share it.')
    : unverified ? tr('Sharing is off for this report because its figures could not be confirmed.') : '';
  const steps: PrepareSteps = {
    covers: !isDraft || Boolean(storedSteps.covers),
    words: hasWords(commentary),
    checked: Boolean(storedSteps.checked),
    sent: Boolean(storedSteps.sent) || openLinks > 0 || coachShared,
  };
  const canShare: true | string = isDraft ? tr('Finalise first to share a link or with your coach.') : shareBlock || true;
  // FR-51-13: whether the series has a final report to compare with (null: nothing to check).
  const seriesHasFinal = others.some((other) => other.id !== saved.id && other.status === 'FINAL'
    && (other.seriesId ?? other.id) === (saved.seriesId ?? saved.id));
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
      onWrite={() => reveal('report-commentary', 'commentary')}
      onSuggest={() => void suggest()}
      onPreview={() => {
        setStepsOpenOnPhone(false);
        setPreviewing(true);
        markStep({ checked: true });
      }}
      onFinalise={() => setPending('finalize')}
      onDownload={send}
      onShareLink={() => (phone ? setSharingOpenOnPhone(true) : reveal('report-share-link', 'sharing'))}
      onShareCoach={() => (phone ? setSharingOpenOnPhone(true) : reveal('report-share-coach', 'sharing'))}
      onHide={phone ? () => setStepsOpenOnPhone(false) : () => setStepsHidden(true)}
    />
  );
  const showPanel = !saved.archived && isDraft;
  const whoCanSee = (
    <WhoCanSeeThisPanel token={token} reportId={saved.id} isDraft={isDraft} archived={saved.archived} blockReason={shareBlock}
      openLinks={openLinks} coachShared={coachShared} onOpenLinks={countOpenLinks} onCoachShared={setCoachShared}
      downloadsKey={String(downloads)} onDownload={(format) => void download(format)} downloading={downloading} onFinalise={() => {
        setSharingOpenOnPhone(false);
        setPending('finalize');
      }} busy={busy} />
  );
  const editor = (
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
        onSuggest={(mode) => void suggest(mode)}
        aiOn={aiOn}
        onReplace={(section) => void replace(section)}
        suggested={suggested}
        saveState={saveState}
        savedAt={savedAt}
        onRetry={() => void saveCommentary(commentary)}
        suggesting={suggesting}
      />
    </Box>
  );
  // FR-51-08: the Summary keeps the words, read-only; an empty report in progress points to the Commentary tab.
  const summaryWords = isDraft && !hasWords(commentary) ? (
    <Alert severity="info" action={<Button variant="text" onClick={() => reveal('report-commentary', 'commentary')}>{tr('Write your words')}</Button>}>
      {tr('No commentary yet. Your reader sees your words first.')}
    </Alert>
  ) : (
    <ReportCommentaryCard commentary={commentary} goals={goals} editable={false} />
  );
  const archiveMessage = [
    openLinks > 0 ? tr('Its {count} open share link(s) will stop working at once. Restoring the report does not reopen them.', { count: openLinks }) : '',
    coachShared ? tr('Your coach will no longer see it. Restoring the report does not share it again.') : '',
    tr('It stays in its series, marked archived, and you can restore it at any time.'),
  ].filter(Boolean).join(' ');
  const comparedName = others.find((other) => other.id === saved.compareToReportId)?.name ?? tr('the report you chose');

  function menuAction(action: () => void) {
    return () => {
      setMenu(null);
      action();
    };
  }

  return (
    <PageSection
      title={saved.name}
      subtitle={`${saved.code} · ${scopeName}${period ? ` · ${period}` : ''}`}
      actions={(
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {!phone && <Button variant="text" onClick={() => confirmLeave() && navigate('/vision-map/reports')}>{tr('All reports')}</Button>}
          {/* FR-51-05: one main action. */}
          {isDraft ? (
            !saved.archived && <Button onClick={continuePreparing}>{tr('Continue preparing')}</Button>
          ) : (
            <Button variant="secondary" onClick={openSharing}>{tr('Share or download')}</Button>
          )}
          <IconButton aria-label={tr('More actions')} aria-haspopup="menu" aria-expanded={Boolean(menu)} onClick={(event) => setMenu(event.currentTarget)}
            disabled={busy}>
            <MoreHorizontal size={ICON_SIZE.bar} aria-hidden="true" />
          </IconButton>
          <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
            {phone && <MenuItem onClick={menuAction(() => confirmLeave() && navigate('/vision-map/reports'))}>{tr('All reports')}</MenuItem>}
            <MenuItem onClick={menuAction(() => {
              setName(saved.name);
              setPending('rename');
            })}>{tr('Rename')}</MenuItem>
            <MenuItem onClick={menuAction(copy)}>{tr('New report from this')}</MenuItem>
            <MenuItem onClick={menuAction(() => {
              setMoveTo('');
              setPending('move');
            })}>{tr('Move to series')}</MenuItem>
            <Divider />
            <MenuItem onClick={menuAction(archiveOrRestore)}>{saved.archived ? tr('Restore') : tr('Archive')}</MenuItem>
            {isDraft && (
              <MenuItem onClick={menuAction(() => setPending('delete'))} sx={{ color: 'error.main' }}>{tr('Delete report in progress')}</MenuItem>
            )}
          </Menu>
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
            {saved.archived && <Typography variant="body2" component="span">{tr('Archived')}</Typography>}
            {saved.status === 'FINAL' && saved.finalizedAt ? (
              <Typography variant="body2" role="status">
                {tr('Final · figures fixed on {date}', { date: reportDate(saved.finalizedAt.slice(0, 10)) })}
              </Typography>
            ) : (
              <Typography variant="body2" role="status">{tr('In progress · figures update until you finalise')}</Typography>
            )}
          </Box>
          {unverified && (
            // FR-51-18: what happened, what stays off, and what to do next.
            <Alert severity="warning" action={<Button variant="text" onClick={copy} disabled={busy}>{tr('New report from this')}</Button>}>
              {tr('We could not confirm these figures are unchanged since {date}. Sharing is off for this report. Make a new report from your plan to share current figures.', {
                date: reportDate((saved.finalizedAt ?? saved.updatedAt).slice(0, 10)),
              })}
            </Alert>
          )}
          <Box id="report-scope-line" sx={{ scrollMarginTop: 80 }}>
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
          </Box>

          {error && <ErrorMessage message={error} />}
          {notice && <Alert severity="success" role="status" onClose={() => setNotice('')}>{notice}</Alert>}

          {/* FR-51-05, AC-51-10: the report tabs come straight after the header. */}
          <ReportTabs
            report={report}
            filter={filter}
            tab={tab}
            onTabChange={goToTab}
            loadRows={(rowsLanguage) => getSavedReportRows(token, id, rowsLanguage)}
            reloadKey={`${saved.id}|${saved.updatedAt}|${saved.status}`}
            token={token}
            download={(format, fileLanguage, deck) => downloadSavedReport(token, id, format, fileLanguage, deck)}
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
            aboveSummary={summaryWords}
            commentaryPanel={editor}
            sharingPanel={whoCanSee}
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
      {/* FR-51-20: on a phone Who can see this opens full screen. */}
      {phone && (
        <Dialog open={sharingOpenOnPhone} onClose={() => setSharingOpenOnPhone(false)} fullScreen aria-labelledby="who-can-see-title">
          <Box sx={{ p: 1, display: 'grid', gap: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <IconButton aria-label={tr('Close')} onClick={() => setSharingOpenOnPhone(false)}><X size={ICON_SIZE.bar} aria-hidden="true" /></IconButton>
            </Box>
            {sharingOpenOnPhone && whoCanSee}
          </Box>
        </Dialog>
      )}
      {previewing && <ReportPreviewDialog token={token} reportId={saved.id} onClose={() => setPreviewing(false)} />}
      {recordDrawer.drawer}

      {pending === 'finalize' && (
        <FinaliseCheckDialog
          checks={{ words: hasWords(commentary), comparison: seriesHasFinal ? Boolean(report?.comparison) : null, previewed: steps.checked }}
          fixedOn={reportDate(report?.asOf ?? new Date().toISOString().slice(0, 10))}
          sendAfter={Boolean(sendAfterFinalise)}
          action={dialog}
          onFinalise={() => void finalize()}
          onClose={closeDialog}
          onWrite={() => {
            closeDialog();
            reveal('report-commentary', 'commentary');
          }}
          onCompare={() => {
            closeDialog();
            reveal('report-scope-line');
          }}
          onPreview={() => {
            closeDialog();
            setPreviewing(true);
            markStep({ checked: true });
          }}
        />
      )}
      {pending === 'rename' && (
        // FR-51-06: rename in a small dialog; a final report can still be renamed.
        <Dialog open onClose={dialog.locked ? undefined : closeDialog} aria-labelledby="rename-title" maxWidth="xs" fullWidth>
          <FormErrorScope failure={dialog.failure}>
          <Box component="form" onSubmit={(event) => { event.preventDefault(); rename(); }}>
            <DialogTitle id="rename-title">{tr('Rename report')}</DialogTitle>
            <DialogContent>
              <Field name="name">
                {tr('Report name')}
                <Input value={name} maxLength={120} autoFocus onChange={(event) => setName(event.target.value)} />
              </Field>
            </DialogContent>
            <div className="dialog-error"><FormError failure={dialog.failure} slow={dialog.slow} /></div>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button type="submit" disabled={dialog.running || !name.trim() || name.trim() === saved.name}>{dialog.running ? tr('Saving...') : tr('Save')}</Button>
              <Button variant="secondary" disabled={dialog.locked} onClick={closeDialog}>{tr('Cancel')}</Button>
            </DialogActions>
          </Box>
          </FormErrorScope>
        </Dialog>
      )}
      {pending === 'move' && (
        // R-01, Q-51-2: grouping never changes the report itself.
        <Dialog open onClose={dialog.locked ? undefined : closeDialog} aria-labelledby="move-title" maxWidth="xs" fullWidth>
          <DialogTitle id="move-title">{tr('Move to series')}</DialogTitle>
          <DialogContent sx={{ display: 'grid', gap: 1.5 }}>
            <Typography variant="body2">{tr('Reports on the same scope are grouped into a series. Moving changes only the grouping, never the report.')}</Typography>
            <label>
              {tr('Series')}
              <Select value={moveTo} onChange={(event) => setMoveTo(event.target.value)}>
                <option value="">{tr('Choose a series')}</option>
                {seriesChoices.map((choice) => <option key={choice.seriesId} value={choice.seriesId}>{choice.label}</option>)}
                <option value="NEW">{tr('A new series of its own')}</option>
              </Select>
            </label>
          </DialogContent>
          <div className="dialog-error"><FormError failure={dialog.failure} slow={dialog.slow} /></div>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={move} disabled={dialog.running || !moveTo}>{dialog.running ? tr('Moving...') : tr('Move')}</Button>
            <Button variant="secondary" disabled={dialog.locked} onClick={closeDialog}>{tr('Cancel')}</Button>
          </DialogActions>
        </Dialog>
      )}
      {scopeChange && (
        <ConfirmDialog
          title={tr('Change what this report covers?')}
          message={tr('This drops the comparison with {name}. Change anyway?', { name: comparedName })}
          confirmLabel={tr('Change anyway')}
          busyLabel={tr('Saving...')}
          onConfirm={() => applySettings(scopeChange)}
          onClose={() => setScopeChange(null)}
        />
      )}
      {pending === 'archive' && (
        <ConfirmDialog
          title={tr('Archive this report?')}
          message={archiveMessage}
          confirmLabel={tr('Archive')}
          busyLabel={tr('Archiving...')}
          onConfirm={archive}
          onClose={() => setPending(null)}
        />
      )}
      {pending === 'delete' && (
        <ConfirmDialog
          title={tr('Delete this report in progress?')}
          message={tr('The report and its commentary are removed for good. Other reports in its series are not affected. This cannot be undone.')}
          confirmLabel={tr('Delete')}
          danger
          busyLabel={tr('Deleting...')}
          onConfirm={remove}
          onClose={() => setPending(null)}
        />
      )}
    </PageSection>
  );
}

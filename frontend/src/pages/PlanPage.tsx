import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isInView, offered } from '../utils/visibility';
import { MoreHorizontal, PartyPopper } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import LinearProgress from '@mui/material/LinearProgress';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { downloadPlanPdf } from '../api/accountApi';
import { listDreams } from '../api/dreamApi';
import {
  archiveMilestone, chooseNothingNeeded, clearNothingNeeded, createMilestone, getPlanStatus, listMilestones, listPlanSummaries,
  restoreMilestone,
} from '../api/planApi';
import { Button } from '../components/common/Button';
import { PutFirstTaskButton } from '../components/today/PutFirstTaskButton';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AssistantSection, Dream, Milestone, PlanDraft, PlanStatus, PlanSummary } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { saveBlob } from '../utils/saveBlob';
import { useI18n } from '../i18n/I18nContext';
import { PageSection } from './PageSection';
import { HelpWithSectionButton, PlanAssistantProvider } from '../components/ai/plan-assistant/PlanAssistant';
import { getPlanDraft } from '../api/aiPlanApi';
import { shortDate } from '../i18n/formatDate';
import { useRecordDrawer } from '../components/record-detail/useRecordDrawer';
import { ChecklistRow } from '../components/plan-checklist/ChecklistRow';
import { EarlyWarnings } from '../components/money/EarlyWarnings';
import { MilestonesCard } from '../components/plan-checklist/MilestonesCard';
import { NothingNeededDialog } from '../components/plan-checklist/NothingNeededDialog';
import { coreLabel, dreamThatNeedsWork, planPdfName, rowsOf, stateOf } from '../components/plan-checklist/checklistText';
import { ICON_SIZE } from '../design/sizes';
import { guidePath } from '../utils/planChain';

export { builderPath, stagePath } from '../components/plan-checklist/checklistActions';

/** The rows the plan assistant has a section for (FR-54-11); others use the whole plan. */
const PLAN_SECTIONS = new Set<string>(['STATEMENT', 'GOALS', 'STEPS', 'DATES', 'RESOURCES', 'PEOPLE']);
const READY_SEEN = (dreamId: number) => `vms-plan-ready-seen-${dreamId}`;

/**
 * FR-73 and FR-74: one dream's plan, checked. V35 named it the Plan checklist;
 * Build my plan builds the plan, this page checks it. V54 (BRD 54) gives it a
 * summary, two groups (Core plan and Make it stronger), sentences in the
 * user's language, the missing goals and steps by name, an action on every
 * row, "Nothing needed for now" on Resources needed and People, one assistant
 * button, the dream that needs work first, and milestones with Undo.
 */
export function PlanPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dreams, setDreams] = useState<Dream[] | null>(null);
  const [summaries, setSummaries] = useState<PlanSummary[]>([]);
  const [status, setStatus] = useState<PlanStatus | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [pdfError, setPdfError] = useState('');
  const [rowError, setRowError] = useState<{ key: string; message: string } | null>(null);
  // V11 Phase 7: bumped after each load, so the plan assistant reads the section check again.
  const [version, setVersion] = useState(0);
  // V35 (D-35-3): an unfinished Build my plan draft for the selected dream.
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [topic, setTopic] = useState<AssistantSection>('WHOLE');
  const [nothingFor, setNothingFor] = useState<'RESOURCES' | 'PEOPLE' | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [drawerKind, setDrawerKind] = useState<'goal' | 'step'>('goal');

  // FR-54-02: archived dreams are not listed.
  const activeDreams = useMemo(() => dreams?.filter((dream) => !dream.archived) ?? null, [dreams]);
  const requestedId = Number(searchParams.get('dreamId'));
  const dreamId = activeDreams?.some((dream) => dream.id === requestedId)
    ? requestedId
    : dreamThatNeedsWork(summaries.filter((summary) => activeDreams?.some((dream) => dream.id === summary.dreamId)))
      ?? activeDreams?.find(isInView)?.id
      ?? activeDreams?.[0]?.id;

  // R-02: the dream chosen for the user is put in the address, so it stays put while the plan changes.
  const pinned = useRef(false);
  useEffect(() => {
    if (!pinned.current && activeDreams && dreamId) {
      pinned.current = true;
      if (dreamId !== requestedId) {
        setSearchParams({ dreamId: String(dreamId) }, { replace: true });
      }
    }
  }, [activeDreams, dreamId, requestedId, setSearchParams]);

  const loadSummaries = useCallback(() => {
    if (!token) return Promise.resolve();
    // The switcher's states are a help, not a must: a failure leaves the plain titles.
    return listPlanSummaries(token).then((found) => setSummaries(found ?? []), () => undefined);
  }, [token]);

  const loadDreams = useCallback(async () => {
    if (!token) {
      return;
    }
    setError('');
    try {
      const [found] = await Promise.all([listDreams(token), loadSummaries()]);
      setDreams(found);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load your dreams.'));
    }
  }, [token, loadSummaries]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadDreams();
  }, [loadDreams]);

  const loadDream = useCallback(async () => {
    if (!token || !dreamId) {
      return;
    }
    setLoadError('');
    try {
      const [nextStatus, nextMilestones, nextDraft] = await Promise.all([getPlanStatus(token, dreamId), listMilestones(token, dreamId),
        // The draft is a hint only: a failure leaves the page working without it.
        Promise.resolve().then(() => getPlanDraft(token, dreamId)).then((found) => found ?? null, () => null)]);
      setStatus(nextStatus);
      setMilestones(nextMilestones);
      setDraft(nextDraft);
      setVersion((current) => current + 1);
      // FR-54-13: the ready moment is celebrated once per dream, then a calm line.
      if (nextStatus.planReady && !localStorage.getItem(READY_SEEN(dreamId))) {
        localStorage.setItem(READY_SEEN(dreamId), '1');
        setCelebrate(true);
      }
    } catch (failure) {
      setLoadError(failure instanceof Error ? failure.message : t('Unable to load this plan.'));
    }
  }, [token, dreamId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setExpanded(null);
    setCelebrate(false);
    setRowError(null);
    void loadDream();
  }, [loadDream]);

  const reload = useCallback(async () => {
    await Promise.all([loadDream(), loadSummaries()]);
  }, [loadDream, loadSummaries]);

  const recordDrawer = useRecordDrawer(drawerKind, () => void reload());

  async function handleAddMilestone(title: string, achievedOn: string) {
    if (!token || !dreamId) return;
    await createMilestone(token, { dreamId, title, achievedOn });
    await loadDream();
  }

  async function handleRemoveMilestone(milestone: Milestone) {
    if (!token) return;
    await archiveMilestone(token, milestone.id);
    await loadDream();
    showToast(t('Removed "{title}".', { title: milestone.title }), {
      action: {
        label: t('Undo'),
        onClick: () => void restoreMilestone(token, milestone.id).then(() => loadDream(),
          () => showToast(t('Unable to restore this milestone.'), { kind: 'error' })),
      },
    });
  }

  async function handleDownloadPdf() {
    setMenu(null);
    if (!token || !dreamId) {
      return;
    }
    setPdfError('');
    try {
      saveBlob(await downloadPlanPdf(token, dreamId), planPdfName(selectedTitle, localDateIso()));
    } catch (downloadError) {
      setPdfError(downloadError instanceof Error ? downloadError.message : t('Unable to download this plan.'));
    }
  }

  async function saveNothingNeeded(note: string) {
    if (!token || !dreamId || !nothingFor) return;
    setStatus(await chooseNothingNeeded(token, dreamId, nothingFor, note));
    setNothingFor(null);
    void loadSummaries();
  }

  async function changeNothingNeeded(row: 'RESOURCES' | 'PEOPLE') {
    if (!token || !dreamId) return;
    setRowError(null);
    try {
      await clearNothingNeeded(token, dreamId, row);
      await reload();
    } catch (failure) {
      setRowError({ key: row, message: failure instanceof Error ? failure.message : t('Unable to save this choice.') });
    }
  }

  function focusRow(key: string) {
    setTopic(PLAN_SECTIONS.has(key) ? (key as AssistantSection) : 'WHOLE');
  }

  const selectedTitle = activeDreams?.find((dream) => dream.id === dreamId)?.title ?? '';
  const current = useMemo(() => ({ section: topic }), [topic]);
  const loaded = status && status.dreamId === dreamId ? status : null;
  const coreRows = loaded ? rowsOf(loaded.stages, 'CORE') : [];
  const extraRows = loaded ? rowsOf(loaded.stages, 'EXTRA') : [];
  const firstOpenCore = coreRows.find((stage) => stateOf(stage) === 'TODO')?.key;
  const coreDone = loaded?.coreDone ?? coreRows.filter((stage) => stateOf(stage) !== 'TODO').length;
  const coreTotal = loaded?.coreTotal ?? 4;
  const extrasDone = loaded?.extrasDone ?? extraRows.filter((stage) => stateOf(stage) !== 'TODO').length;
  const extrasTotal = loaded?.extrasTotal ?? 4;
  const summaryOf = (id: number) => summaries.find((summary) => summary.dreamId === id);

  function rows(list: typeof coreRows) {
    return list.map((stage) => (
      <ChecklistRow key={stage.key} stage={stage} dreamId={dreamId as number} primary={stage.key === firstOpenCore}
        expanded={expanded === stage.key}
        onToggle={() => { setExpanded(expanded === stage.key ? null : stage.key); focusRow(stage.key); }}
        onOpenItem={(kind, id) => { setDrawerKind(kind); recordDrawer.open(id); }}
        onNothingNeeded={() => setNothingFor(stage.key as 'RESOURCES' | 'PEOPLE')}
        onChange={() => void changeNothingNeeded(stage.key as 'RESOURCES' | 'PEOPLE')}
        onFocusRow={() => focusRow(stage.key)}
        error={rowError?.key === stage.key ? rowError.message : undefined} />
    ));
  }

  return (
    <PageSection
      title={t('Plan checklist')}
      subtitle={t("See what one dream's plan has and what it still needs. Build my plan builds it; this checklist checks it.")}
    >
      {error && <ErrorMessage message={error} tryAgain onRetry={() => void loadDreams()} />}
      {!dreams && !error && <Loading />}
      {activeDreams && activeDreams.length === 0 && (
        <EmptyState action={<Button onClick={() => navigate(guidePath())}>{t('Create your first dream')}</Button>}>
          {t('A plan starts from a dream.')}
        </EmptyState>
      )}
      {activeDreams && activeDreams.length > 0 && dreamId && token && (
        <PlanAssistantProvider token={token} surface="PLAN" dreamId={dreamId} current={current} version={version}
          onPlanChanged={() => void reload()}>
        <Stack spacing={2}>
          {/* FR-54-01: one line with the dream switcher, Build my plan and ⋯. */}
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: { xs: 'stretch', sm: 'flex-start' }, flexDirection: { xs: 'column', sm: 'row' } }}>
            <FormControl size="small" sx={{ flex: 1, minWidth: 0 }}>
              <InputLabel id="plan-dream-label">{t('Dream')}</InputLabel>
              <Select labelId="plan-dream-label" label={t('Dream')}
                SelectDisplayProps={{ 'aria-label': t('Dream') }}
                value={String(dreamId)}
                onChange={(event) => setSearchParams({ dreamId: event.target.value })}
              >
                {offered(activeDreams, dreamId).map((dream) => {
                  const summary = summaryOf(dream.id);
                  return (
                    <MenuItem value={String(dream.id)} key={dream.id}>
                      {summary ? `${dream.title} · ${coreLabel(summary)}` : dream.title}
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>
            <Box sx={{ display: 'grid', gap: 0.25, justifyItems: { xs: 'stretch', sm: 'end' } }}>
              {/* V35 (D-35-3): the builder for the selected dream, or its unfinished draft. */}
              <Button onClick={() => navigate(`/dreams/${dreamId}/build`)}
                aria-label={t(draft ? 'Continue Build my plan for {dream}' : 'Build my plan for {dream}', { dream: selectedTitle })}>
                {draft ? t('Continue Build my plan') : t('Build my plan')}
              </Button>
              {draft && draft.dreamId === dreamId && (
                <Typography variant="caption" color="text.secondary">
                  {t('Draft saved {date}. Kept until {until}.', { date: shortDate(draft.updatedAt), until: shortDate(draft.expiresAt) })}
                </Typography>
              )}
            </Box>
            <IconButton aria-label={t('More actions')} onClick={(event) => setMenu(event.currentTarget)} sx={{ alignSelf: { xs: 'flex-end', sm: 'flex-start' } }}>
              <MoreHorizontal size={ICON_SIZE.nav} />
            </IconButton>
            <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
              <MenuItem onClick={() => void handleDownloadPdf()}>{t('Download PDF')}</MenuItem>
            </Menu>
          </Box>
          {pdfError && <Alert severity="error">{pdfError}</Alert>}
          {/* V134 (FR-134-29) */}
          <EarlyWarnings key={`warnings-${dreamId}`} token={token} dreamId={dreamId} version={version} onPlanChanged={reload} />

          <Card>
            <CardHeader title={t('Your plan')}
              action={<HelpWithSectionButton section={topic} label={t('Ask the assistant')} />} />
            <CardContent>
              {loadError && <ErrorMessage message={loadError} onRetry={() => void loadDream()} />}
              {!loaded && !loadError && (
                <Stack spacing={1.5} aria-busy="true" aria-label={t('Loading this plan')}>
                  {[0, 1, 2, 3].map((index) => <Skeleton key={index} variant="rounded" height={44} />)}
                </Stack>
              )}
              {loaded && (
                <Stack spacing={2}>
                  {/* FR-54-03: the summary, announced when it changes. */}
                  <Box role="status" aria-live="polite">
                    <Typography variant="subtitle2">{t('Core plan {done} of {total}', { done: coreDone, total: coreTotal })}</Typography>
                    <LinearProgress variant="determinate" value={(coreDone / coreTotal) * 100}
                      aria-label={t('Core plan {done} of {total}', { done: coreDone, total: coreTotal })} sx={{ my: 0.75, height: 8, borderRadius: 'var(--style-radius-control)' }} />
                    <Typography variant="body2" color="text.secondary">
                      {t('Make it stronger {done} of {total}', { done: extrasDone, total: extrasTotal })}
                    </Typography>
                  </Box>

                  {/* FR-54-13: the core plan is ready; what comes next. */}
                  {loaded.planReady && (
                    celebrate ? (
                      <Alert severity="success" icon={<PartyPopper size={ICON_SIZE.bar} />}
                        action={(
                          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            {token && dreamId ? (
                              <PutFirstTaskButton token={token} dreamId={dreamId} variant="text" fallback={<Button variant="text" onClick={() => navigate('/today')}>{t('Go to Today')}</Button>} />
                            ) : <Button variant="text" onClick={() => navigate('/today')}>{t('Go to Today')}</Button>}
                            <Button variant="text" onClick={() => navigate('/vision-map/timeline')}>{t('See the timeline')}</Button>
                          </Box>
                        )}>
                        {t('Your core plan is ready.')}
                      </Alert>
                    ) : (
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="body2" sx={{ flex: 1 }}>{t('Your core plan is ready.')}</Typography>
                        {token && dreamId ? (
                              <PutFirstTaskButton token={token} dreamId={dreamId} variant="text" fallback={<Button variant="text" onClick={() => navigate('/today')}>{t('Go to Today')}</Button>} />
                            ) : <Button variant="text" onClick={() => navigate('/today')}>{t('Go to Today')}</Button>}
                        <Button variant="text" onClick={() => navigate('/vision-map/timeline')}>{t('See the timeline')}</Button>
                      </Box>
                    )
                  )}

                  <Box component="section" aria-labelledby="checklist-core">
                    <Typography id="checklist-core" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
                      {t('Core plan')} · {coreDone}/{coreTotal}
                    </Typography>
                    <Box component="ul" sx={{ m: 0, p: 0 }}>{rows(coreRows)}</Box>
                  </Box>
                  {extraRows.length > 0 && (
                    <Box component="section" aria-labelledby="checklist-extra">
                      <Typography id="checklist-extra" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
                        {t('Make it stronger')} · {extrasDone}/{extrasTotal}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">{t('These make your plan stronger. They never hold back a ready plan.')}</Typography>
                      <Box component="ul" sx={{ m: 0, p: 0 }}>{rows(extraRows)}</Box>
                    </Box>
                  )}
                </Stack>
              )}
            </CardContent>
          </Card>

          <MilestonesCard key={dreamId} dreamId={dreamId} milestones={milestones} reachedGoals={loaded?.reachedGoals ?? []}
            onAdd={handleAddMilestone} onRemove={handleRemoveMilestone} onFocusCard={() => setTopic('MILESTONES')} />
        </Stack>
        {nothingFor && <NothingNeededDialog row={nothingFor} onSave={saveNothingNeeded} onClose={() => setNothingFor(null)} />}
        {recordDrawer.drawer}
        </PlanAssistantProvider>
      )}
    </PageSection>
  );
}

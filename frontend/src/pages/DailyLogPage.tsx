import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import Link from '@mui/material/Link';
import { createVerse, getDailyLog, getTopThree, saveDailyLog, saveTimeZone, scoreTopItem } from '../api/growthApi';
import { getDailyPlan, saveDailyFocus } from '../api/dailyPlanApi';
import { updateStepStatus } from '../api/stepApi';
import { LifeAreaSelect } from '../components/growth/LifeAreaSelect';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { useSessionDraft } from '../hooks/useSessionDraft';
import { ScaleButtons } from '../components/growth/ScaleButtons';
import { PlanMyDayDialog } from '../components/today/PlanMyDayDialog';
import { groupsOf } from '../components/today/todayModel';
import { useToast } from '../context/ToastContext';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { Disclosure } from '../components/common/Disclosure';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { Applied, DailyEntryRequest, DailyLog, FocusScoreRequest, ProverbLine, TopItem, TopThree } from '../types/growth';
import type { DailyPlan } from '../types/vision';
import type { Goal, VisionArea, VisionStep } from '../types/vision';
import { PageSection } from './PageSection';

const MAX_ROUTINE_SECONDS = 3600;
const MAX_WHAT_HAPPENED = 2000;

/** V67 (GW-FR-02): a verse tapped in the Read step. */
type PickedVerse = { chapter: number; verse: number; text: string };

/**
 * V66 (GS-FR-08 to GS-FR-14, BR-01 to BR-03) and V67 (GW-FR-01, 02, 05, 09,
 * D-67-1): the Daily Log as the five-step routine. 1 Read the Proverbs chapter
 * for today's date (tap a verse to capture it), 2 Capture it in your own words,
 * 3 Plan one action, the Next dream step and Today's top 3, 4 Execute (score
 * the top 3; optional) and 5 Reflect. Read, Capture, Plan and Reflect make a
 * complete day; Execute never counts (BR-67-3).
 */
export function DailyLogPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedDate = searchParams.get('date') ?? undefined;
  const [log, setLog] = useState<DailyLog | null>(null);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [picked, setPicked] = useState<PickedVerse | null>(null);
  const lastSave = useRef(Date.now());

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      let next = await getDailyLog(token, requestedDate);
      if (!next.timeZoneSaved) {
        // BR-01: the browser's zone decides "today" until the user sets one.
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (zone) next = await saveTimeZone(token, zone).catch(() => next);
      }
      setLog(next);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load the Daily Log.'));
    }
  }, [token, requestedDate, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    listVisionAreas(token).then(setAreas).catch(() => setAreas([]));
    listSteps(token).then(setSteps).catch(() => setSteps([]));
    listGoals(token).then(setGoals).catch(() => setGoals([]));
  }, [token]);

  async function save(request: DailyEntryRequest) {
    if (!token || !log) return;
    setSaveError('');
    // GS-NFR-02: time on the routine since the last save, so the median routine can be measured.
    const seconds = Math.min(MAX_ROUTINE_SECONDS, Math.round((Date.now() - lastSave.current) / 1000));
    lastSave.current = Date.now();
    try {
      setLog(await saveDailyLog(token, log.date, { ...request, addRoutineSeconds: seconds }));
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save.'));
    }
  }

  const dreamSteps = useMemo(() => {
    if (!log?.currentDreamId) return [];
    const goalIds = new Set(goals.filter((goal) => goal.dreamId === log.currentDreamId).map((goal) => goal.id));
    return steps.filter((step) => goalIds.has(step.goalId) && step.status !== 'COMPLETED');
  }, [log?.currentDreamId, goals, steps]);

  return (
    <PageSection
      title={t('Daily Log')}
      subtitle={t('Read, capture, plan, execute and reflect: a few minutes each morning and evening')}
      actions={<Button variant="secondary" onClick={() => navigate('/verses')}>{t('Verse Library')}</Button>}
    >
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!log && !loadError && <Loading />}
      {log && (
        <Stack spacing={2}>
          <DayStatus log={log} />
          {saveError && <Alert severity="error">{saveError}</Alert>}
          <ReadCard log={log} picked={picked} onPick={setPicked} onRead={() => void save({ readDone: true })} />
          <VerseCard log={log} areas={areas} token={token} picked={picked} onPick={setPicked}
            onAreasAdded={(added) => setAreas((current) => [...current, ...added])} onSaved={() => void load()} />
          <PlanCard log={log} dreamSteps={dreamSteps} token={token} onSave={(request) => void save(request)} />
          {token && <ExecuteCard token={token} date={log.date} />}
          <ReflectCard log={log} focused={searchParams.get('part') === 'evening'} onSave={(request) => void save(request)} />
        </Stack>
      )}
    </PageSection>
  );
}

function DayStatus({ log }: { log: DailyLog }) {
  const { t } = useI18n();
  const parts: [boolean, string][] = [[log.read, 'Read'], [log.captured, 'Captured'], [log.planned, 'Planned'], [log.reflected, 'Reflected']];
  const done = parts.filter(([value]) => value).length;
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{ mr: 1 }}>
            {log.date === log.today ? t('Today') : log.date}
          </Typography>
          {parts.map(([done, label]) => (
            <Chip key={label} size="small" color={done ? 'success' : 'default'} variant={done ? 'filled' : 'outlined'}
              label={`${done ? '✓' : '○'} ${t(label)}`} />
          ))}
          <Chip size="small" color="primary" label={t('Streak: {count} day(s)', { count: log.streak })} />
        </Stack>
        {/* V67 (GW-FR-05): Execute is optional and never counts. */}
        <Typography variant="body2" sx={{ mt: 1 }} aria-live="polite">
          {t('{done} of 4 required steps done', { done })}
        </Typography>
        {log.complete && <Typography variant="body2" sx={{ mt: 1 }}>{t('This day is complete. Well done.')}</Typography>}
      </CardContent>
    </Card>
  );
}

function ReadCard({ log, picked, onPick, onRead }: {
  log: DailyLog; picked: PickedVerse | null; onPick: (verse: PickedVerse | null) => void; onRead: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(!log.read);
  const [extraOpen, setExtraOpen] = useState(false);
  const extra = log.extraReading ?? [];
  // GW-FR-02: tap to choose, tap another to replace, tap the chosen one again to clear.
  const toggle = (line: ProverbLine) => {
    const same = picked?.chapter === log.chapter && picked.verse === line.verse;
    onPick(same ? null : { chapter: log.chapter, verse: line.verse, text: line.text });
  };
  return (
    <Card>
      <CardHeader title={t('1. Read: Proverbs {chapter}', { chapter: log.chapter })}
        subheader={t('One chapter for each day of the month (World English Bible)')} />
      <CardContent>
        <Disclosure label={t('Show the chapter')} open={open} onToggle={setOpen}>
          {!log.verseOfDay && (
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mb: 1 }}>
              {t('Tap a verse to capture it as your verse of the day.')}
            </Typography>
          )}
          <Stack spacing={0.5} sx={{ maxHeight: 360, overflowY: 'auto' }}>
            {log.chapterText.map((line) => {
              const chosen = picked?.chapter === log.chapter && picked.verse === line.verse;
              return log.verseOfDay ? (
                <Typography key={line.verse} variant="body2">
                  <sup>{line.verse}</sup> {line.text}
                </Typography>
              ) : (
                <Box key={line.verse} component="button" type="button" onClick={() => toggle(line)}
                  aria-pressed={chosen} aria-label={t('Verse {number}', { number: line.verse })}
                  sx={{
                    textAlign: 'left', font: 'inherit', fontSize: 'var(--font-body-sm)', color: 'inherit', cursor: 'pointer', minHeight: 44,
                    border: 1, borderRadius: 'var(--style-radius-control)', px: 1, py: 0.5,
                    borderColor: chosen ? 'primary.main' : 'transparent',
                    bgcolor: chosen ? 'action.selected' : 'transparent',
                  }}>
                  <sup>{line.verse}</sup> {line.text}
                </Box>
              );
            })}
          </Stack>
        </Disclosure>
        {/* V67 (GW-FR-01, BR-67-1): only on the last day of a short month; nothing is stored. */}
        {extra.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Disclosure label={t('Extra reading (optional)')} open={extraOpen} onToggle={setExtraOpen}
              hint={t('This month is short, so these chapters have no day of their own.')}>
              <Stack spacing={1}>
                {extra.map((chapter) => (
                  <ExtraChapterBlock key={chapter.chapter} chapter={chapter.chapter} lines={chapter.lines} />
                ))}
              </Stack>
            </Disclosure>
          </Box>
        )}
        <Box sx={{ mt: 2 }}><Button variant={log.read ? 'secondary' : 'primary'} disabled={log.read} onClick={onRead}>
          {log.read ? t('Read') : t('I have read it')}
        </Button></Box>
      </CardContent>
    </Card>
  );
}

function ExtraChapterBlock({ chapter, lines }: { chapter: number; lines: ProverbLine[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Disclosure label={t('Proverbs {chapter}', { chapter })} open={open} onToggle={setOpen}>
      <Stack spacing={0.5}>
        {lines.map((line) => (
          <Typography key={line.verse} variant="body2"><sup>{line.verse}</sup> {line.text}</Typography>
        ))}
      </Stack>
    </Disclosure>
  );
}

function VerseCard({ log, areas, token, picked, onPick, onAreasAdded, onSaved }: {
  log: DailyLog; areas: VisionArea[]; token: string | null; picked: PickedVerse | null;
  onPick: (verse: PickedVerse | null) => void; onAreasAdded: (added: VisionArea[]) => void; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [reference, setReference] = useState(`Proverbs ${log.chapter}:`);
  // GW-FR-02: a tapped verse fills the reference; typing by hand drops the link (a text-only reference, as before).
  useEffect(() => {
    if (picked) setReference(`Proverbs ${picked.chapter}:${picked.verse}`);
  }, [picked]);
  const [ownWords, setOwnWords] = useState('');
  const [areaId, setAreaId] = useState('');
  const [why, setWhy] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    try {
      await createVerse(token, { reference: reference.trim(), ownWords: ownWords.trim(), visionAreaId: areaId ? Number(areaId) : null,
        whyMatters: why.trim() || null, ofTheDay: true, verseDate: log.date,
        ...(picked ? { chapter: picked.chapter, verseNumber: picked.verse } : {}) });
      onPick(null);
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('Unable to save.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t('2. Capture: your verse of the day')} subheader={t('One verse a day, in your own words. Others go to the Verse Library.')} />
      <CardContent>
        {log.verseOfDay ? (
          <Stack spacing={0.5}>
            <Typography variant="subtitle2">{log.verseOfDay.reference}</Typography>
            {log.verseOfDay.verseText && (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>{log.verseOfDay.verseText}</Typography>
            )}
            <Typography variant="body2">{log.verseOfDay.ownWords}</Typography>
            {log.verseOfDay.visionAreaName && <Chip size="small" label={log.verseOfDay.visionAreaName} sx={{ alignSelf: 'flex-start' }} />}
            {log.verseOfDay.whyMatters && <Typography variant="caption">{log.verseOfDay.whyMatters}</Typography>}
          </Stack>
        ) : (
          <Stack component="form" spacing={2} onSubmit={handleSubmit} aria-label={t('Verse of the day')}>
            <TextField size="small" label={t('Reference')} value={reference} required
              onChange={(event) => {
                setReference(event.target.value);
                if (picked) onPick(null);
              }} />
            {picked && (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }} data-testid="picked-verse-text">
                {picked.text}
              </Typography>
            )}
            <TextField size="small" label={t('In my own words')} value={ownWords} multiline minRows={2}
              onChange={(event) => setOwnWords(event.target.value)} required />
            <LifeAreaSelect token={token} areas={areas} value={areaId} onChange={setAreaId} onAreasAdded={onAreasAdded} />
            <TextField size="small" label={t('Why it matters to me')} value={why} onChange={(event) => setWhy(event.target.value)} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" disabled={saving || !ownWords.trim() || !reference.trim()}>{t('Save verse')}</Button>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

function PlanCard({ log, dreamSteps, token, onSave }: {
  log: DailyLog; dreamSteps: VisionStep[]; token: string | null; onSave: (request: DailyEntryRequest) => void;
}) {
  const { t } = useI18n();
  const [action, setAction] = useState(log.entry?.actionText ?? '');
  const [minutes, setMinutes] = useState(log.entry?.minutes?.toString() ?? '');
  const chosen = log.entry?.topStep ?? null;
  const suggested = log.suggestedStep;

  return (
    <Card>
      <CardHeader title={t('3. Plan: one action, the Next dream step and your top 3')} />
      <CardContent>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField size="small" fullWidth label={t('One action for today from the verse')} value={action}
              onChange={(event) => setAction(event.target.value)} />
            <Button disabled={!action.trim() || action.trim() === (log.entry?.actionText ?? '')}
              onClick={() => onSave({ actionText: action.trim() })}>{t('Save action')}</Button>
          </Stack>
          {!log.currentDreamId && (
            <Alert severity="info">
              {t('Choose a current dream to get a dream step here.')}{' '}
              <Link component={RouterLink} to="/dreams">{t('Dream & Goals')}</Link>
            </Alert>
          )}
          {log.currentDreamId && (
            <Stack spacing={1}>
              <Typography variant="subtitle2">{t('Next dream step for {dream}', { dream: log.currentDreamTitle ?? '' })}</Typography>
              <Typography variant="caption" color="text.secondary">{t('Not one of your top 3.')}</Typography>
              {chosen ? (
                <Typography variant="body2">{chosen.code} {chosen.title} · {chosen.goalTitle}</Typography>
              ) : suggested ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2">{t('Suggested')}: {suggested.code} {suggested.title} · {suggested.goalTitle}</Typography>
                  <Button variant="secondary" onClick={() => onSave({ topStepId: suggested.id })}>{t('Use this step')}</Button>
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {t('No step is planned for this week. Plan one on Steps, or choose one below.')}
                </Typography>
              )}
              <TextField size="small" select label={t('Choose another step')} value=""
                onChange={(event) => onSave({ topStepId: Number(event.target.value) })}>
                {dreamSteps.map((step) => <MenuItem key={step.id} value={String(step.id)}>{step.code} {step.title}</MenuItem>)}
              </TextField>
              {chosen && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
                  <Button disabled={log.entry?.stepDone} onClick={() => onSave({ stepDone: true })}>
                    {log.entry?.stepDone ? t('Step done') : t('Mark the step done')}
                  </Button>
                  <TextField size="small" type="number" label={t('Minutes on the dream')} value={minutes}
                    slotProps={{ htmlInput: { min: 0, max: 1440 } }} onChange={(event) => setMinutes(event.target.value)} />
                  <Button variant="secondary" disabled={minutes === ''} onClick={() => onSave({ minutes: Number(minutes) })}>
                    {t('Save minutes')}
                  </Button>
                </Stack>
              )}
            </Stack>
          )}
          {token && log.date === log.today && <TopThreePlan token={token} date={log.date} />}
        </Stack>
      </CardContent>
    </Card>
  );
}

/**
 * V67 (GW-FR-05, D-67-1): Today's top 3 in the Plan step. The same list as on
 * Today, planned with the same dialog (a 4th item opens the Top 3 is full
 * choice); items chosen on Today are already here.
 */
function TopThreePlan({ token, date }: { token: string; date: string }) {
  const { t } = useI18n();
  const [top, setTop] = useState<TopThree | null>(null);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setTop(await getTopThree(token, date));
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to load your top 3.'));
    }
  }, [token, date, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openPlanner() {
    setError('');
    try {
      setPlan(await getDailyPlan(token, date));
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to load your day.'));
    }
  }

  return (
    <Stack spacing={1} component="section" aria-label={t("Today's top 3")}>
      <Typography variant="subtitle2">{t("Today's top 3")}</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {top && top.items.length === 0 && <Typography variant="body2" color="text.secondary">{t('No top 3 for today yet.')}</Typography>}
      {top && top.items.length > 0 && (
        <Box component="ol" sx={{ m: 0, pl: 3 }}>
          {top.items.map((item) => <li key={`${item.kind}-${item.id}`}><Typography variant="body2">{item.title}</Typography></li>)}
        </Box>
      )}
      <Box>
        <Button variant="secondary" onClick={() => void openPlanner()}>
          {top && top.items.length > 0 ? t('Change my top 3') : t('Plan my top 3')}
        </Button>
      </Box>
      {plan && (
        <PlanMyDayDialog date={date} groups={groupsOf(plan)} yesterdayFocus={plan.yesterdayFocus ?? []} dailyHours={plan.load?.dailyHours}
          onSave={async (items) => {
            await saveDailyFocus(token, date, items);
            await load();
          }}
          onClose={() => setPlan(null)} />
      )}
    </Stack>
  );
}

/**
 * V67 (GW-FR-05, BR-67-3): 4. Execute, optional. Each task of the top 3 gets
 * Right thing?, Quality and Finished?, saved as on Tasks; a step gets a Done
 * tick only. Nothing here changes whether the day is complete.
 */
function ExecuteCard({ token, date }: { token: string; date: string }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [top, setTop] = useState<TopThree | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setTop(await getTopThree(token, date));
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to load your top 3.'));
    }
  }, [token, date, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function score(item: TopItem, change: Partial<FocusScoreRequest>) {
    setError('');
    try {
      setTop(await scoreTopItem(token, date, {
        kind: item.kind, itemId: item.id, rightThing: item.rightThing ?? null, quality: item.quality ?? null,
        finished: item.finished ?? null, ...change,
      }));
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to save.'));
    }
  }

  async function stepDone(item: TopItem, done: boolean) {
    setError('');
    const before = item.status;
    try {
      await updateStepStatus(token, item.id, done ? 'COMPLETED' : 'IN_PROGRESS');
      await load();
      if (done) {
        showToast(t('Step marked done.'), { duration: 5000, action: { label: t('Undo'), onClick: () => {
          void updateStepStatus(token, item.id, before === 'COMPLETED' ? 'IN_PROGRESS' : before).then(load);
        } } });
      }
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to save.'));
    }
  }

  return (
    <Card>
      <CardHeader title={<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <span>{t('4. Execute: score your top 3')}</span>
        <Chip size="small" variant="outlined" label={t('Optional')} />
      </Stack>} subheader={t('Was it the right thing, how well was it done, and is it finished?')} />
      <CardContent>
        {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
        {top && top.items.length === 0 && <Typography variant="body2">{t('No top 3 for today. Add them in Plan.')}</Typography>}
        {top && top.items.length > 0 && (
          <Stack component="ol" spacing={2} sx={{ pl: 2, m: 0 }}>
            {top.items.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>{item.title}</Typography>
                {item.kind === 'STEP' ? (
                  <FormControlLabel sx={{ minHeight: 44 }} label={t('Done')}
                    control={<Checkbox checked={item.status === 'COMPLETED'} onChange={(event) => void stepDone(item, event.target.checked)} />} />
                ) : (
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 0.5, alignItems: { md: 'center' } }}>
                    <YesNo label={t('Right thing?')} value={item.rightThing} onChange={(value) => void score(item, { rightThing: value })} />
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Typography variant="body2">{t('Quality')}</Typography>
                      <ScaleButtons label={t('Quality of {title}', { title: item.title })} min={1} max={5} value={item.quality}
                        onChange={(value) => void score(item, { quality: value })} />
                    </Stack>
                    <YesNo label={t('Finished?')} value={item.finished} onChange={(value) => void score(item, { finished: value })} />
                  </Stack>
                )}
              </li>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

function YesNo({ label, value, onChange }: { label: string; value?: boolean | null; onChange: (value: boolean) => void }) {
  const { t } = useI18n();
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Typography variant="body2">{label}</Typography>
      <ToggleButtonGroup exclusive size="small" aria-label={label} value={value ?? null}
        onChange={(_, next: boolean | null) => {
          if (next !== null) onChange(next);
        }}>
        <ToggleButton value={true}>{t('Yes')}</ToggleButton>
        <ToggleButton value={false}>{t('No')}</ToggleButton>
      </ToggleButtonGroup>
    </Stack>
  );
}

function ReflectCard({ log, focused, onSave }: {
  log: DailyLog;
  /** V87 (FR-87-08): opened from the evening reminder, so this card comes into view with the focus on it. */
  focused: boolean;
  onSave: (request: DailyEntryRequest) => void;
}) {
  const { t } = useI18n();
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focused) return;
    card.current?.scrollIntoView?.({ block: 'start' });
    card.current?.focus({ preventScroll: true });
  }, [focused]);
  const [applied, setApplied] = useState<Applied | null>(log.entry?.applied ?? null);
  const [lesson, setLesson] = useState(log.entry?.lesson ?? '');
  const [whatHappened, setWhatHappened] = useState(log.entry?.whatHappened ?? '');
  const tooLong = whatHappened.length > MAX_WHAT_HAPPENED;
  // V71 (FR-71-18): the reflection survives a reload in this tab, until it is saved.
  const reflection = useMemo(() => ({ applied, lesson, whatHappened }), [applied, lesson, whatHappened]);
  const draft = useSessionDraft(`reflection:${log.date}`, reflection,
    (value) => !value.lesson.trim() && !value.whatHappened.trim());
  return (
    <Card ref={card} tabIndex={-1}>
      <CardHeader title={t('5. Reflect: this evening')} />
      <CardContent>
        <Stack spacing={2}>
          {draft.offer && (
            <DraftRestoreBar
              onRestore={() => {
                const found = draft.restore();
                if (!found) return;
                setApplied(found.applied);
                setLesson(found.lesson);
                setWhatHappened(found.whatHappened);
              }}
              onDiscard={draft.discard} />
          )}
          {log.verseOfDay && <Typography variant="body2">{t('Verse')}: {log.verseOfDay.reference}: {log.verseOfDay.ownWords}</Typography>}
          {log.entry?.actionText && <Typography variant="body2">{t('Action')}: {log.entry.actionText}</Typography>}
          <Typography variant="subtitle2" id="applied-label">{t('Did I live it out today?')}</Typography>
          <ToggleButtonGroup exclusive size="small" aria-labelledby="applied-label" value={applied}
            onChange={(_, next: Applied | null) => next && setApplied(next)}>
            <ToggleButton value="YES">{t('Yes')}</ToggleButton>
            <ToggleButton value="PARTLY">{t('Partly')}</ToggleButton>
            <ToggleButton value="NO">{t('No')}</ToggleButton>
          </ToggleButtonGroup>
          {/* V67 (GW-FR-09): optional; it does not change when a day counts as complete. */}
          <TextField size="small" label={t('What happened? (optional)')} value={whatHappened} multiline minRows={2}
            onChange={(event) => setWhatHappened(event.target.value)} error={tooLong}
            helperText={tooLong ? t('Keep it to 2,000 characters.') : `${whatHappened.length} / 2,000`} />
          <TextField size="small" label={t('Lesson')} value={lesson} multiline minRows={2} onChange={(event) => setLesson(event.target.value)} />
          <Button disabled={!applied || tooLong}
            onClick={() => {
              if (!applied) return;
              draft.clear();
              onSave({ applied, lesson: lesson.trim(), whatHappened: whatHappened.trim() });
            }}>{t('Save reflection')}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

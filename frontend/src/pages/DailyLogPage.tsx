import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import Link from '@mui/material/Link';
import { createVerse, getDailyLog, saveDailyLog, saveTimeZone } from '../api/growthApi';
import { listGoals } from '../api/goalApi';
import { listSteps } from '../api/stepApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { Disclosure } from '../components/common/Disclosure';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { Applied, DailyEntryRequest, DailyLog } from '../types/growth';
import type { Goal, VisionArea, VisionStep } from '../types/vision';
import { PageSection } from './PageSection';

const MAX_ROUTINE_SECONDS = 3600;

/**
 * V66 (GS-FR-08 to GS-FR-14, BR-01 to BR-03): the Daily Log. Morning: read the
 * Proverbs chapter for today's date, save a verse of the day in your own
 * words, write one action and choose one dream step. Evening: reflect.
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
      subtitle={t('Read, capture, plan and reflect: a few minutes each morning and evening')}
      actions={<Button variant="secondary" onClick={() => navigate('/verses')}>{t('Verse Library')}</Button>}
    >
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!log && !loadError && <Loading />}
      {log && (
        <Stack spacing={2}>
          <DayStatus log={log} />
          {saveError && <Alert severity="error">{saveError}</Alert>}
          <ReadCard log={log} onRead={() => void save({ readDone: true })} />
          <VerseCard log={log} areas={areas} token={token} onSaved={() => void load()} />
          <PlanCard log={log} dreamSteps={dreamSteps} onSave={(request) => void save(request)} />
          <ReflectCard log={log} onSave={(request) => void save(request)} />
        </Stack>
      )}
    </PageSection>
  );
}

function DayStatus({ log }: { log: DailyLog }) {
  const { t } = useI18n();
  const parts: [boolean, string][] = [[log.read, 'Read'], [log.captured, 'Captured'], [log.planned, 'Planned'], [log.reflected, 'Reflected']];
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
        {log.complete && <Typography variant="body2" sx={{ mt: 1 }}>{t('This day is complete. Well done.')}</Typography>}
      </CardContent>
    </Card>
  );
}

function ReadCard({ log, onRead }: { log: DailyLog; onRead: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(!log.read);
  return (
    <Card>
      <CardHeader title={t('1. Read: Proverbs {chapter}', { chapter: log.chapter })}
        subheader={t('One chapter for each day of the month (World English Bible)')} />
      <CardContent>
        <Disclosure label={t('Show the chapter')} open={open} onToggle={setOpen}>
          <Stack spacing={0.5} sx={{ maxHeight: 360, overflowY: 'auto' }}>
            {log.chapterText.map((line) => (
              <Typography key={line.verse} variant="body2">
                <sup>{line.verse}</sup> {line.text}
              </Typography>
            ))}
          </Stack>
        </Disclosure>
        <Box sx={{ mt: 2 }}><Button variant={log.read ? 'secondary' : 'primary'} disabled={log.read} onClick={onRead}>
          {log.read ? t('Read') : t('I have read it')}
        </Button></Box>
      </CardContent>
    </Card>
  );
}

function VerseCard({ log, areas, token, onSaved }: { log: DailyLog; areas: VisionArea[]; token: string | null; onSaved: () => void }) {
  const { t } = useI18n();
  const [reference, setReference] = useState(`Proverbs ${log.chapter}:`);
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
        whyMatters: why.trim() || null, ofTheDay: true, verseDate: log.date });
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
            <Typography variant="body2">{log.verseOfDay.ownWords}</Typography>
            {log.verseOfDay.visionAreaName && <Chip size="small" label={log.verseOfDay.visionAreaName} sx={{ alignSelf: 'flex-start' }} />}
            {log.verseOfDay.whyMatters && <Typography variant="caption">{log.verseOfDay.whyMatters}</Typography>}
          </Stack>
        ) : (
          <Stack component="form" spacing={2} onSubmit={handleSubmit} aria-label={t('Verse of the day')}>
            <TextField size="small" label={t('Reference')} value={reference} onChange={(event) => setReference(event.target.value)} required />
            <TextField size="small" label={t('In my own words')} value={ownWords} multiline minRows={2}
              onChange={(event) => setOwnWords(event.target.value)} required />
            <TextField size="small" select label={t('Life area')} value={areaId} onChange={(event) => setAreaId(event.target.value)}>
              <MenuItem value="">{t('None')}</MenuItem>
              {areas.map((area) => <MenuItem key={area.id} value={String(area.id)}>{area.name}</MenuItem>)}
            </TextField>
            <TextField size="small" label={t('Why it matters to me')} value={why} onChange={(event) => setWhy(event.target.value)} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" disabled={saving || !ownWords.trim() || !reference.trim()}>{t('Save verse')}</Button>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

function PlanCard({ log, dreamSteps, onSave }: { log: DailyLog; dreamSteps: VisionStep[]; onSave: (request: DailyEntryRequest) => void }) {
  const { t } = useI18n();
  const [action, setAction] = useState(log.entry?.actionText ?? '');
  const [minutes, setMinutes] = useState(log.entry?.minutes?.toString() ?? '');
  const chosen = log.entry?.topStep ?? null;
  const suggested = log.suggestedStep;

  return (
    <Card>
      <CardHeader title={t('3. Plan: one action and one dream step')} />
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
              <Typography variant="subtitle2">{t('Top dream step for {dream}', { dream: log.currentDreamTitle ?? '' })}</Typography>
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
        </Stack>
      </CardContent>
    </Card>
  );
}

function ReflectCard({ log, onSave }: { log: DailyLog; onSave: (request: DailyEntryRequest) => void }) {
  const { t } = useI18n();
  const [applied, setApplied] = useState<Applied | null>(log.entry?.applied ?? null);
  const [lesson, setLesson] = useState(log.entry?.lesson ?? '');
  return (
    <Card>
      <CardHeader title={t('4. Reflect: this evening')} />
      <CardContent>
        <Stack spacing={2}>
          {log.verseOfDay && <Typography variant="body2">{t('Verse')}: {log.verseOfDay.reference}: {log.verseOfDay.ownWords}</Typography>}
          {log.entry?.actionText && <Typography variant="body2">{t('Action')}: {log.entry.actionText}</Typography>}
          <Typography variant="subtitle2" id="applied-label">{t('Did I live it out today?')}</Typography>
          <ToggleButtonGroup exclusive size="small" aria-labelledby="applied-label" value={applied}
            onChange={(_, next: Applied | null) => next && setApplied(next)}>
            <ToggleButton value="YES">{t('Yes')}</ToggleButton>
            <ToggleButton value="PARTLY">{t('Partly')}</ToggleButton>
            <ToggleButton value="NO">{t('No')}</ToggleButton>
          </ToggleButtonGroup>
          <TextField size="small" label={t('Lesson')} value={lesson} multiline minRows={2} onChange={(event) => setLesson(event.target.value)} />
          <Button disabled={!applied} onClick={() => applied && onSave({ applied, lesson: lesson.trim() })}>{t('Save reflection')}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { createGratitudeEntry } from '../../api/gratitudeEntryApi';
import { getDailyLog, saveDailyLog } from '../../api/growthApi';
import { createReview, getReview, updateReview } from '../../api/reviewApi';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { useSessionDraft } from '../../hooks/useSessionDraft';
import { tr } from '../../i18n/translate';
import type { Applied, DailyLog } from '../../types/growth';
import type { Review, ReviewRequest } from '../../types/vision';
import { Button } from '../common/Button';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { Modal } from '../common/Modal';
import { Loading } from '../common/Loading';
import { SaveState, type SaveStatus } from '../common/SaveState';
import { draftDailyReview, type DayRecord } from './todayModel';
import { personNow } from '../../utils/localDate';
import { useSaveNumber } from '../../hooks/useSaveNumber';
import { failureText } from '../../utils/formErrors';

type Answers = ReturnType<typeof draftDailyReview>;

/** FR-52-18: the five daily review questions (CLAUDE.md Review Page), in the order they are asked. */
const QUESTIONS: { field: keyof Answers; label: string }[] = [
  { field: 'completedTasks', label: 'What did I complete today?' },
  { field: 'summary', label: 'What task moved forward?' },
  { field: 'delayedTasks', label: 'What is delayed?' },
  { field: 'blockedTasks', label: 'What is blocked?' },
  { field: 'nextActions', label: 'What is the next action tomorrow?' },
];

/** The Daily Log's limit for "What happened?" (V67 GW-FR-09). */
const MAX_WHAT_HAPPENED = 2000;
const MAX_GRATITUDE = 1000;

/** V71 (FR-71-04): the Daily Log reflection, as on the Daily Log page. */
export type Reflection = { applied: Applied | null; whatHappened: string; lesson: string };

type Part = 'review' | 'reflection' | 'gratitude';
type Sheet = { answers: Answers; reflection: Reflection; gratitude: string };

/** A review sent back as a request: everything but what the server works out. */
function requestFrom(review: Review): ReviewRequest {
  // V81: the top three and dream decisions are left out, so saving a day keeps them as they are.
  const { id: _id, archived: _archived, diligenceScorePercent: _score, topItems: _top, dreamDecisions: _decisions, ...rest } =
    review as Review & { archived?: boolean };
  return rest;
}

function nowOn(date: string) {
  const now = personNow();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

const EMPTY_REFLECTION: Reflection = { applied: null, whatHappened: '', lesson: '' };

function reflectionFrom(log: DailyLog | null): Reflection {
  const entry = log?.entry;
  return { applied: entry?.applied ?? null, whatHappened: entry?.whatHappened ?? '', lesson: entry?.lesson ?? '' };
}

function sameReflection(a: Reflection, b: Reflection) {
  return a.applied === b.applied && a.whatHappened.trim() === b.whatHappened.trim() && a.lesson.trim() === b.lesson.trim();
}

/**
 * V52 (FR-52-18, BR-52-13, BR-52-15): Close the day. The answers are drafted
 * from the day's records (no AI) and stay editable. Saving creates the Daily
 * review shown on Reviews, or updates today's when the day is already closed.
 *
 * V71 (FR-71-04, FR-71-05, BR-71-02): one sheet in three parts: the daily
 * review, the Daily Log reflection (only while the wisdom features show) and
 * an optional gratitude note (Q-71-05: for everyone). One Save saves each part
 * to the records the Reviews, Daily Log and gratitude pages already use. A
 * part that fails says so next to it, keeps its text and offers Try again for
 * that part only; the parts that saved stay saved.
 */
export function CloseDayDialog({ token, date, reviewId, day, onClose, onSaved }: Readonly<{
  token: string; date: string; reviewId?: number | null; day: DayRecord;
  onClose: () => void; onSaved: (review: Review) => void;
}>) {
  const { hidden: hideWisdom } = useHideWisdom(token);
  const [answers, setAnswers] = useState<Answers | null>(reviewId ? null : draftDailyReview(day));
  const [existing, setExisting] = useState<Review | null>(null);
  const [log, setLog] = useState<DailyLog | null>(null);
  const [reflection, setReflection] = useState<Reflection>(EMPTY_REFLECTION);
  const [gratitude, setGratitude] = useState('');
  const [status, setStatus] = useState<Record<Part, SaveStatus>>({ review: 'idle', reflection: 'idle', gratitude: 'idle' });
  const [errors, setErrors] = useState<Partial<Record<Part, string>>>({});
  const [savedReview, setSavedReview] = useState<Review | null>(null);
  const sheet = useMemo(() => (answers ? { answers, reflection, gratitude } : null), [answers, reflection, gratitude]);
  // V111 (FR-111-27): what the sheet opened with, so every changed answer is kept, and only a changed one.
  const drafted = useRef<Answers | null>(answers);
  const loadedReflection = reflectionFrom(log);
  const draft = useSessionDraft<Sheet | null>(`close-day:${date}`, sheet, (kept) => !kept || (!kept.gratitude.trim()
    && sameReflection(kept.reflection, loadedReflection) && kept.reflection.applied === loadedReflection.applied
    && drafted.current !== null && QUESTIONS.every(({ field }) => kept.answers[field] === drafted.current?.[field])));

  useEffect(() => {
    if (!reviewId) return;
    getReview(token, reviewId)
      .then((review) => {
        setExisting(review);
        setSavedReview(review);
        const saved = {
          completedTasks: review.completedTasks ?? '',
          summary: review.summary ?? '',
          delayedTasks: review.delayedTasks ?? '',
          blockedTasks: review.blockedTasks ?? '',
          nextActions: review.nextActions ?? '',
        };
        drafted.current = saved;
        setAnswers(saved);
      })
      .catch(() => {
        drafted.current = draftDailyReview(day);
        setAnswers(drafted.current);
      });
    // Loads once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, reviewId]);

  // FR-71-04: what the Daily Log already holds for the day fills the reflection.
  useEffect(() => {
    if (hideWisdom) return;
    getDailyLog(token, date, { khmer: false })
      .then((found) => {
        setLog(found);
        setReflection(reflectionFrom(found));
      })
      .catch(() => setLog(null));
  }, [token, date, hideWisdom]);

  const showReflection = !hideWisdom && log !== null;
  const reflectionChanged = showReflection && reflection.applied !== null && !sameReflection(reflection, reflectionFrom(log));
  const tooLong = reflection.whatHappened.length > MAX_WHAT_HAPPENED;
  const saveNumber = useSaveNumber();
  // The same moment in every press, so a second one is not a changed form.
  const [closedAt] = useState(() => nowOn(date));
  const saving = Object.values(status).includes('saving');
  const failed = (Object.keys(status) as Part[]).filter((part) => status[part] === 'error');

  const mark = (part: Part, next: SaveStatus, message?: string) => {
    setStatus((current) => ({ ...current, [part]: next }));
    setErrors((current) => ({ ...current, [part]: message }));
  };
  const reason = (error: unknown) => failureText(error, tr('Unable to save this.'));

  async function saveReview(): Promise<Review | null> {
    if (!answers) return null;
    mark('review', 'saving');
    try {
      const fields = Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, value.trim() || undefined])) as Partial<Answers>;
      const target = savedReview ?? existing;
      const saved = target
        ? await updateReview(token, target.id, { ...requestFrom(target), ...fields })
        : await createReview(token, { reviewType: 'DAILY', reviewDate: closedAt, ...fields }, saveNumber.of('review'));
      setSavedReview(saved);
      mark('review', 'saved');
      return saved;
    } catch (error) {
      mark('review', 'error', reason(error));
      return null;
    }
  }

  async function saveReflection(): Promise<boolean> {
    if (!log || !reflection.applied) return true;
    mark('reflection', 'saving');
    try {
      const next = await saveDailyLog(token, log.date, {
        applied: reflection.applied, lesson: reflection.lesson.trim(), whatHappened: reflection.whatHappened.trim(),
      });
      setLog(next);
      mark('reflection', 'saved');
      return true;
    } catch (error) {
      mark('reflection', 'error', reason(error));
      return false;
    }
  }

  async function saveGratitude(): Promise<boolean> {
    const note = gratitude.trim();
    if (!note) return true;
    mark('gratitude', 'saving');
    try {
      await createGratitudeEntry(token, { category: 'OTHER', description: note }, saveNumber.of('gratitude'));
      saveNumber.renew('gratitude');
      setGratitude('');
      mark('gratitude', 'saved');
      return true;
    } catch (error) {
      mark('gratitude', 'error', reason(error));
      return false;
    }
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!answers || tooLong) return;
    // Each part saves on its own; one failing never stops the others (FR-71-05).
    const [review, reflected, grateful] = await Promise.all([
      status.review === 'saved' && savedReview ? Promise.resolve(savedReview) : saveReview(),
      reflectionChanged ? saveReflection() : Promise.resolve(true),
      saveGratitude(),
    ]);
    if (review && reflected && grateful) {
      draft.clear();
      onSaved(review);
    }
  }

  const retry: Record<Part, () => void> = {
    review: () => void saveReview().then((review) => review && failed.length === 1 && finish(review)),
    reflection: () => void saveReflection().then((ok) => ok && failed.length === 1 && savedReview && finish(savedReview)),
    gratitude: () => void saveGratitude().then((ok) => ok && failed.length === 1 && savedReview && finish(savedReview)),
  };
  function finish(review: Review) {
    draft.clear();
    onSaved(review);
  }

  const footer = answers ? (
    <>
      {failed.length > 0 && savedReview && (
        <Button variant="text" onClick={() => finish(savedReview)} disabled={saving}>{tr('Close without the rest')}</Button>
      )}
      <Button variant="secondary" onClick={onClose} disabled={saving}>{tr('Cancel')}</Button>
      <Button type="submit" form="close-day-form" disabled={saving || tooLong}>
        {existing ? tr('Save changes') : tr('Save and close the day')}
      </Button>
    </>
  ) : undefined;

  return (
    <Modal title={tr('Close the day')} onClose={onClose} footer={footer} fullScreenOnPhone>
      {!answers ? <Loading /> : (
        <form id="close-day-form" onSubmit={(event) => void save(event)}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {draft.offer && (
              <DraftRestoreBar
                onRestore={() => {
                  const sheet = draft.restore();
                  if (!sheet) return;
                  setAnswers(sheet.answers);
                  setReflection(sheet.reflection);
                  setGratitude(sheet.gratitude);
                }}
                onDiscard={draft.discard} />
            )}
            {!existing && <Alert severity="info">{tr('Drafted from your day. Change anything, then save.')}</Alert>}

            <Box component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
              <Typography component="legend" variant="subtitle2" sx={{ mb: 1 }}>{tr('1. Your day')}</Typography>
              <Stack spacing={2}>
                {QUESTIONS.map((question) => (
                  <TextField key={question.field} multiline minRows={2} size="small" label={tr(question.label)}
                    value={answers[question.field]}
                    onChange={(event) => setAnswers({ ...answers, [question.field]: event.target.value.slice(0, 4000) })} />
                ))}
                <SaveState status={status.review} message={errors.review} label={tr('Daily review')} onRetry={retry.review} />
              </Stack>
            </Box>

            {showReflection && (
              <Box component="fieldset" sx={{ border: 0, p: 0, m: 0 }} data-testid="close-day-reflection">
                <Typography component="legend" variant="subtitle2" sx={{ mb: 1 }}>{tr('2. Reflect (Daily Log)')}</Typography>
                <Stack spacing={2}>
                  {log?.verseOfDay && (
                    <Typography variant="body2">{tr('Verse')}: {log.verseOfDay.reference}: {log.verseOfDay.ownWords}</Typography>
                  )}
                  <Typography variant="body2" id="close-day-applied">{tr('Did I live it out today?')}</Typography>
                  <ToggleButtonGroup exclusive size="small" aria-labelledby="close-day-applied" value={reflection.applied}
                    onChange={(_, next: Applied | null) => next && setReflection({ ...reflection, applied: next })}>
                    <ToggleButton value="YES" sx={{ minWidth: 44, minHeight: 44 }}>{tr('Yes')}</ToggleButton>
                    <ToggleButton value="PARTLY" sx={{ minWidth: 44, minHeight: 44 }}>{tr('Partly')}</ToggleButton>
                    <ToggleButton value="NO" sx={{ minWidth: 44, minHeight: 44 }}>{tr('No')}</ToggleButton>
                  </ToggleButtonGroup>
                  <TextField size="small" label={tr('What happened? (optional)')} value={reflection.whatHappened} multiline minRows={2}
                    onChange={(event) => setReflection({ ...reflection, whatHappened: event.target.value })} error={tooLong}
                    helperText={tooLong ? tr('Keep it to 2,000 characters.') : `${reflection.whatHappened.length} / 2,000`} />
                  <TextField size="small" label={tr('Lesson')} value={reflection.lesson} multiline minRows={2}
                    onChange={(event) => setReflection({ ...reflection, lesson: event.target.value })} />
                  <SaveState status={status.reflection} message={errors.reflection} label={tr('Reflection')} onRetry={retry.reflection} />
                </Stack>
              </Box>
            )}

            <Box component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
              <Typography component="legend" variant="subtitle2" sx={{ mb: 1 }}>
                {showReflection ? tr('3. Gratitude (optional)') : tr('2. Gratitude (optional)')}
              </Typography>
              <Stack spacing={1}>
                <TextField size="small" multiline minRows={2} label={tr('One thing I am grateful for today')} value={gratitude}
                  onChange={(event) => setGratitude(event.target.value.slice(0, MAX_GRATITUDE))} />
                <SaveState status={status.gratitude} message={errors.gratitude} label={tr('Gratitude')} onRetry={retry.gratitude} />
              </Stack>
            </Box>

            {failed.length > 0 && (
              <Alert severity="warning" role="alert">
                {tr('Some of this was not saved. What did save stays saved; try the rest again.')}
              </Alert>
            )}
          </Stack>
        </form>
      )}
    </Modal>
  );
}

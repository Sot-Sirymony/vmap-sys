import { useEffect, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { createReview, getReview, updateReview } from '../../api/reviewApi';
import { tr } from '../../i18n/translate';
import type { Review, ReviewRequest } from '../../types/vision';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Loading } from '../common/Loading';
import { draftDailyReview, type DayRecord } from './todayModel';

type Answers = ReturnType<typeof draftDailyReview>;

/** FR-52-18: the five daily review questions (CLAUDE.md Review Page), in the order they are asked. */
const QUESTIONS: { field: keyof Answers; label: string }[] = [
  { field: 'completedTasks', label: 'What did I complete today?' },
  { field: 'summary', label: 'What task moved forward?' },
  { field: 'delayedTasks', label: 'What is delayed?' },
  { field: 'blockedTasks', label: 'What is blocked?' },
  { field: 'nextActions', label: 'What is the next action tomorrow?' },
];

/** A review sent back as a request: everything but what the server works out. */
function requestFrom(review: Review): ReviewRequest {
  const { id: _id, archived: _archived, diligenceScorePercent: _score, ...rest } = review as Review & { archived?: boolean };
  return rest;
}

function nowOn(date: string) {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

/**
 * V52 (FR-52-18, BR-52-13, BR-52-15): Close the day. The answers are drafted
 * from the day's records (no AI) and stay editable. Saving creates the Daily
 * review shown on Reviews, or updates today's when the day is already closed.
 */
export function CloseDayDialog({ token, date, reviewId, day, onClose, onSaved }: Readonly<{
  token: string; date: string; reviewId?: number | null; day: DayRecord;
  onClose: () => void; onSaved: (review: Review) => void;
}>) {
  const [answers, setAnswers] = useState<Answers | null>(reviewId ? null : draftDailyReview(day));
  const [existing, setExisting] = useState<Review | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!reviewId) return;
    getReview(token, reviewId)
      .then((review) => {
        setExisting(review);
        setAnswers({
          completedTasks: review.completedTasks ?? '',
          summary: review.summary ?? '',
          delayedTasks: review.delayedTasks ?? '',
          blockedTasks: review.blockedTasks ?? '',
          nextActions: review.nextActions ?? '',
        });
      })
      .catch(() => setAnswers(draftDailyReview(day)));
    // Loads once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, reviewId]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!answers) return;
    setSaving(true);
    setError('');
    try {
      const fields = Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, value.trim() || undefined])) as Partial<Answers>;
      const saved = existing
        ? await updateReview(token, existing.id, { ...requestFrom(existing), ...fields })
        : await createReview(token, { reviewType: 'DAILY', reviewDate: nowOn(date), ...fields });
      onSaved(saved);
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.'));
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('Close the day')} onClose={onClose}>
      {!answers ? <Loading /> : (
        <form onSubmit={(event) => void save(event)}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {!existing && <Alert severity="info">{tr('Drafted from your day. Change anything, then save.')}</Alert>}
            {QUESTIONS.map((question) => (
              <TextField key={question.field} multiline minRows={2} size="small" label={tr(question.label)}
                value={answers[question.field]}
                onChange={(event) => setAnswers({ ...answers, [question.field]: event.target.value.slice(0, 4000) })} />
            ))}
            {error && <Alert severity="error">{error}</Alert>}
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={onClose} disabled={saving}>{tr('Cancel')}</Button>
              <Button type="submit" disabled={saving}>{existing ? tr('Save changes') : tr('Save and close the day')}</Button>
            </Stack>
          </Stack>
        </form>
      )}
    </Modal>
  );
}

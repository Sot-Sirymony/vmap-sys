import { useState } from 'react';
import Alert from '@mui/material/Alert';
import MuiButton from '@mui/material/Button';
import { Link as RouterLink } from 'react-router';
import { answerRequest, undoAnswer, type AnswerTarget } from '../../api/answerApi';
import { UNDO_IN_WINDOW, useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { AnswerResult, RequestAnswer } from '../../types/vision';
import { addDays } from '../../utils/growthContent';
import { localDateIso } from '../../utils/localDate';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { changeNote } from './changeNotes';
import { showDay } from './storyLine';

/** V106 (FR-106-01): the request someone answered, and what may be offered afterwards. */
export type AnswerAbout = {
  target: AnswerTarget;
  who: string;
  /** What the request was about, shown at the top. */
  about?: string | null;
  partnerId?: number | null;
  obstacleId?: number | null;
  /** FR-106-09: asked after a status was set by hand, so the window says why it opened. */
  askOnce?: boolean;
};

const WEEKS = [1, 2, 4];

/**
 * V106 (FR-106-02 to FR-106-07): "They answered". Three answers and one optional line; one press saves the message,
 * the person and the partner together, says what changed, and offers Undo. The window stays for what may follow a
 * yes, so it lives with the page and not with the row, which leaves the list at once.
 */
export function useAnswerDialog(token: string | null, onChanged: () => void) {
  const [open, setOpen] = useState<AnswerAbout | null>(null);
  const dialog = open && token
    ? <AnswerDialog key={JSON.stringify(open.target)} token={token} request={open} onChanged={onChanged} onClose={() => setOpen(null)} />
    : null;
  return { answer: setOpen, dialog };
}

function AnswerDialog({ token, request, onChanged, onClose }: Readonly<{
  token: string;
  request: AnswerAbout;
  onChanged: () => void;
  onClose: () => void;
}>) {
  const { showToast } = useToast();
  const [note, setNote] = useState('');
  const [later, setLater] = useState(false);
  const [date, setDate] = useState(() => addDays(localDateIso(), 14));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ answer: RequestAnswer; result: AnswerResult } | null>(null);

  async function save(answer: RequestAnswer, followUpDate?: string) {
    setSaving(true);
    setError('');
    try {
      const result = await answerRequest(token, request.target, { answer, note: note.trim() || undefined, followUpDate });
      setDone({ answer, result });
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not save the answer.'));
    } finally {
      setSaving(false);
    }
  }

  async function undo(result: AnswerResult) {
    setSaving(true);
    setError('');
    try {
      await undoAnswer(token, request.target, result.undo);
      showToast(tr('Undone.'), { kind: 'info' });
      onChanged();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not undo.'));
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('{name} answered', { name: request.who || tr('them') })} onClose={onClose} locked={saving}>
      <div className="form-grid">
        {request.about && <p className="field-full"><strong>{request.about}</strong></p>}
        {error && <Alert severity="error" className="field-full">{error}</Alert>}
        {done ? (
          <>
            <Alert severity="success" className="field-full" role="status">
              {outcome(done.answer, request.who, date, done.result)}
            </Alert>
            <div className="field-full row-actions dialog-actions">
              <Button variant="secondary" disabled={saving} data-undo={UNDO_IN_WINDOW} onClick={() => void undo(done.result)}>{tr('Undo')}</Button>
              {done.answer === 'WILL_HELP' && request.partnerId && (
                <MuiButton size="small" component={RouterLink} to={`/partners/${request.partnerId}?log=1`} onClick={onClose}>
                  {tr('Write down what was agreed')}
                </MuiButton>
              )}
              {done.answer === 'WILL_HELP' && request.obstacleId && (
                <MuiButton size="small" component={RouterLink} to={`/obstacles?close=${request.obstacleId}`} onClick={onClose}>
                  {tr('Close the obstacle')}
                </MuiButton>
              )}
              <Button variant="text" onClick={onClose}>{tr('Done')}</Button>
            </div>
          </>
        ) : (
          <>
            {request.askOnce && <p className="field-full">{tr('You still have them as Asked. What did they answer?')}</p>}
            <label className="field-full">
              {tr('What did they say? (optional)')}
              <Input value={note} maxLength={2000} onChange={(event) => setNote(event.target.value)} />
            </label>
            <div className="field-full row-actions" role="group" aria-label={tr('Their answer')}>
              <Button variant="secondary" disabled={saving} onClick={() => void save('WILL_HELP')}>{tr('Will help')}</Button>
              <Button variant="secondary" disabled={saving} aria-expanded={later} onClick={() => setLater(true)}>{tr('Not now')}</Button>
              <Button variant="secondary" disabled={saving} onClick={() => void save('CANNOT_HELP')}>{tr('Cannot help')}</Button>
            </div>
            {later && (
              <div className="field-full row-actions" role="group" aria-label={tr('Ask again')}>
                <span>{tr('Ask again in')}</span>
                {WEEKS.map((weeks) => (
                  <Button key={weeks} variant="secondary" disabled={saving}
                    onClick={() => { const next = addDays(localDateIso(), weeks * 7); setDate(next); void save('NOT_NOW', next); }}>
                    {weeks === 1 ? tr('1 week') : tr('{count} weeks', { count: weeks })}
                  </Button>
                ))}
                <Input type="date" aria-label={tr('Ask again on')} value={date} min={addDays(localDateIso(), 1)}
                  onChange={(event) => setDate(event.target.value)} />
                <Button variant="text" disabled={saving || !date} onClick={() => void save('NOT_NOW', date)}>{tr('Use this date')}</Button>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

function outcome(answer: RequestAnswer, who: string, date: string, result: AnswerResult): string {
  const name = who || tr('them');
  const changed = changeNote(result.changes);
  switch (answer) {
    case 'WILL_HELP':
      return `${tr('{name} is helping.', { name })} ${changed}`;
    case 'NOT_NOW':
      return tr('Nothing will remind you before {date}.', { date: showDay(date) });
    default:
      return `${tr('{name} cannot help with this. The obstacle offers the next person.', { name })} ${changed}`;
  }
}

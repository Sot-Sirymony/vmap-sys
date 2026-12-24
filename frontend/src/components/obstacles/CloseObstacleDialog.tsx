import { FormEvent, useState } from 'react';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { updateObstacle } from '../../api/obstacleApi';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { tr } from '../../i18n/translate';
import type { Obstacle } from '../../types/vision';
import { CONFLICT_CHECKLIST_QUESTIONS, type ConflictChecklistKey } from '../../utils/enumLabels';
import { obstacleRequestFrom } from './obstacleRequest';
import { toFailure, type FormFailure } from '../../utils/formErrors';

/** BR-26: accepting needs this many other ways forward. */
const WAYS_NEEDED = 3;

type Choice = 'SOLVED' | 'ACCEPT';

/**
 * V80 (FR-80-20 to FR-80-23, D-80-4): close an obstacle with a short check, asked at the moment it is needed. Solved
 * asks for the real cause (and, for a conflict with a person, the four questions); Accept asks for three other ways
 * forward. The rules are the server's (BR-25, BR-26, BR-51); a refusal shows here and nothing typed is lost.
 */
export function CloseObstacleDialog({ token, obstacle, onClose, onClosed }: Readonly<{
  token: string;
  obstacle: Obstacle;
  onClose: () => void;
  onClosed: (closed: Obstacle) => void;
}>) {
  const [choice, setChoice] = useState<Choice>('SOLVED');
  const [cause, setCause] = useState(obstacle.rootCause ?? '');
  const [ways, setWays] = useState(obstacle.creativeAlternatives ?? '');
  const [answers, setAnswers] = useState<Record<ConflictChecklistKey, boolean | null>>({
    conflictNoCharacterAttacks: obstacle.conflictNoCharacterAttacks ?? null,
    conflictStayedOnIncident: obstacle.conflictStayedOnIncident ?? null,
    conflictNoThreatsOrSarcasm: obstacle.conflictNoThreatsOrSarcasm ?? null,
    conflictDefinedWinWin: obstacle.conflictDefinedWinWin ?? null,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FormFailure | string>('');
  const conflict = obstacle.obstacleType === 'PARTNER';
  const wayCount = ways.split('\n').filter((line) => line.trim()).length;
  const ready = choice === 'SOLVED'
    ? Boolean(cause.trim()) && (!conflict || Object.values(answers).every((answer) => answer !== null))
    : wayCount >= WAYS_NEEDED;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      const base = obstacleRequestFrom(obstacle);
      const closed = await updateObstacle(token, obstacle.id, choice === 'SOLVED'
        ? { ...base, status: 'RESOLVED', rootCause: cause.trim(), ...(conflict ? answersOrUndefined(answers) : {}) }
        : { ...base, status: 'ACCEPTED', creativeAlternatives: ways.trim() });
      onClosed(closed);
    } catch (closeError) {
      setError(toFailure(closeError, tr('Unable to close this obstacle.')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('Close: {title}', { title: obstacle.title })} onClose={onClose}>
      <Box component="form" onSubmit={(event: FormEvent) => void submit(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <RadioGroup value={choice} onChange={(event) => setChoice(event.target.value as Choice)} aria-label={tr('How did it end?')}>
          <FormControlLabel value="SOLVED" control={<Radio />} label={tr('Solved it')} />
          <FormControlLabel value="ACCEPT" control={<Radio />} label={tr('Accept it and move on')} />
        </RadioGroup>
        {choice === 'SOLVED' ? (
          <>
            <label>
              {tr('What was the real cause?')}
              <Textarea value={cause} onChange={(event) => setCause(event.target.value)} autoFocus />
              <span className="field-hint">{tr('Why it happened, not only how you got around it, so you can spot it next time.')}</span>
            </label>
            {conflict && CONFLICT_CHECKLIST_QUESTIONS.map((question) => (
              <Box key={question.key}>
                <Typography variant="body2">{question.label}</Typography>
                <ToggleButtonGroup exclusive size="small" aria-label={question.label}
                  value={answers[question.key] === null ? null : String(answers[question.key])}
                  onChange={(_event, value: string | null) => setAnswers((current) => ({ ...current, [question.key]: value === null ? null : value === 'true' }))}>
                  <ToggleButton value="true">{tr('Yes')}</ToggleButton>
                  <ToggleButton value="false">{tr('No')}</ToggleButton>
                </ToggleButtonGroup>
              </Box>
            ))}
          </>
        ) : (
          <label>
            {tr('Three other ways forward, one per line')}
            <Textarea value={ways} onChange={(event) => setWays(event.target.value)} />
            <span className="field-hint">{tr('{count} of 3. Trying other ways first means giving up is never the first choice.', { count: wayCount })}</span>
          </label>
        )}
        <FormError failure={error} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" disabled={saving || !ready}>{saving ? tr('Saving…') : choice === 'SOLVED' ? tr('Mark solved') : tr('Accept it')}</Button>
          <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}

function answersOrUndefined(answers: Record<ConflictChecklistKey, boolean | null>) {
  return Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, value ?? undefined]));
}

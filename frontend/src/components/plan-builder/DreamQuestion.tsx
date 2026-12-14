import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { ClarifyField } from '../../types/vision';
import { Button } from '../common/Button';
import { PART_LABELS } from './dreamClarity';

type Props = {
  /** The question, in the AI's words (FR-56-07) or the method's (FR-56-10). */
  question: string;
  /** The part the answer can fill; none for a question kept only as a note. */
  field?: ClarifyField | null;
  /** "Question {n} of up to 3", for AI questions only. */
  counter?: { number: number; max: number };
  /** FR-56-08: Use as {part} starts ticked when the part is Missing or Could be clearer. */
  useAsDefault: boolean;
  /** Without AI the answer always fills the part, so there is no tick box. */
  alwaysFill?: boolean;
  busy: boolean;
  /** Already translated. */
  answerLabel?: string;
  onAnswer: (answer: string, useAs: boolean) => void;
  onEnough?: () => void;
  onCancel?: () => void;
};

/**
 * V56 (FR-56-07, FR-56-08, FR-56-10): one question, shown under the part it is
 * about, with its answer box. Focus moves to the answer box when it opens
 * (NFR-56-02). A When question uses a date picker.
 */
export function DreamQuestion({ question, field, counter, useAsDefault, alwaysFill = false, busy, answerLabel, onAnswer,
  onEnough, onCancel }: Readonly<Props>) {
  const [answer, setAnswer] = useState('');
  const [useAs, setUseAs] = useState(useAsDefault);
  const input = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  useEffect(() => {
    input.current?.focus();
  }, [question]);
  useEffect(() => {
    setAnswer('');
    setUseAs(useAsDefault);
  }, [question, useAsDefault]);

  return (
    <Box sx={{ mt: 1, p: 1.5, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover', display: 'grid', gap: 1 }} data-testid="dream-question">
      {counter && (
        <Typography variant="caption" color="text.secondary">
          {tr('Question {number} of up to {max}', { number: counter.number, max: counter.max })}
        </Typography>
      )}
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{question}</Typography>
      {field === 'TARGET_DATE' ? (
        <TextField size="small" type="date" label={tr('Your answer')} value={answer} inputRef={input}
          onChange={(event) => setAnswer(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} sx={{ maxWidth: 240 }} />
      ) : (
        <TextField size="small" label={tr('Your answer')} value={answer} multiline minRows={2} inputRef={input}
          slotProps={{ htmlInput: { maxLength: field === 'TITLE' ? 220 : 1000 } }} onChange={(event) => setAnswer(event.target.value)} />
      )}
      {field && !alwaysFill && (
        <FormControlLabel
          control={<Checkbox checked={useAs} onChange={(event) => setUseAs(event.target.checked)} />}
          label={tr('Use as {part}', { part: tr(PART_LABELS[field]) })}
        />
      )}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button disabled={busy || !answer.trim()} onClick={() => onAnswer(answer.trim(), alwaysFill || useAs)}>{answerLabel ?? tr('Answer')}</Button>
        {onEnough && <Button variant="secondary" disabled={busy} onClick={onEnough}>{tr("That's enough questions")}</Button>}
        {onCancel && <Button variant="text" disabled={busy} onClick={onCancel}>{tr('Cancel')}</Button>}
      </Box>
    </Box>
  );
}

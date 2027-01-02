import { useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { saveAttitudeCheckIn } from '../../api/dailyPlanApi';
import { tr } from '../../i18n/translate';
import type { AttitudeCheckIn } from '../../types/vision';
import { Input } from '../common/Input';

/** FR-52-14: a word under each number (Q-52-5: words to confirm with the Khmer reviewer). */
export const ATTITUDE_WORDS: Record<number, string> = { 1: 'Low', 2: 'Flat', 3: 'Steady', 4: 'Good', 5: 'Great' };

/**
 * V52 (FR-52-14): how the day feels. A tap on a score saves it; the note
 * saves on its own when the field is left, with or without a score.
 */
export function CheckInBlock({ token, date, attitude, onSaved }: Readonly<{
  token: string; date: string; attitude?: AttitudeCheckIn | null; onSaved: (saved: AttitudeCheckIn) => void;
}>) {
  const [note, setNote] = useState(attitude?.note ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    setNote(attitude?.note ?? '');
  }, [attitude?.note, date]);

  async function save(score: number | null | undefined, nextNote: string) {
    setState('saving');
    setError('');
    try {
      const saved = await saveAttitudeCheckIn(token, date, { score: score ?? undefined, note: nextNote.trim() || undefined });
      onSaved(saved);
      setState('saved');
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.'));
      setState('error');
    }
  }

  return (
    <Card component="section" aria-label={tr('Check-in')}>
      <CardHeader title={tr('Check-in')} subheader={tr('How is your attitude today? Tap a word to save.')} />
      <CardContent>
        <Stack spacing={1.5}>
          <ToggleButtonGroup
            exclusive
            size="small"
            aria-label={tr('Attitude score')}
            value={attitude?.score ?? null}
            onChange={(_event, score: number | null) => {
              if (score !== null) void save(score, note);
            }}
            sx={{ flexWrap: 'wrap' }}
            fullWidth
          >
            {[1, 2, 3, 4, 5].map((score) => (
              <ToggleButton value={score} key={score} aria-label={`${score} ${tr(ATTITUDE_WORDS[score])}`}
                sx={{ minWidth: 44, minHeight: 48, flex: 1, px: 0.5, flexDirection: 'column', lineHeight: 1.1 }}>
                {/* The space keeps "4 Good" two words for assistive tools. */}
                <span>{score}</span>{' '}
                <Typography component="span" variant="caption">{tr(ATTITUDE_WORDS[score])}</Typography>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Input
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setState('idle');
            }}
            onBlur={() => {
              if (note.trim() !== (attitude?.note ?? '').trim()) void save(attitude?.score, note);
            }}
            placeholder={tr('Optional note')}
            aria-label={tr('Attitude note')}
          />
          <Typography variant="caption" role="status" color={state === 'error' ? 'error' : 'text.secondary'}>
            {state === 'saving' && tr('Saving…')}
            {state === 'saved' && tr('Saved')}
            {state === 'error' && error}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

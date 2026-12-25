import { type FormEvent, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ratePitch } from '../../../api/cohortApi';
import { formatDate } from '../../../i18n/formatDate';
import { tr } from '../../../i18n/translate';
import type { PitchReview } from '../../../types/vision';
import { Button } from '../../common/Button';

/** V9 (v0.1 FR-11): the participant's saved pitch and the coach's rating of it. */
export function PitchCard({ pitch, token, userId, onRated }: Readonly<{
  pitch: PitchReview; token: string; userId: number; onRated: (pitch: PitchReview) => void;
}>) {
  const [rating, setRating] = useState(pitch.coachRating ?? 3);
  const [feedback, setFeedback] = useState(pitch.coachFeedback ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onRated(await ratePitch(token, userId, rating, feedback));
    } catch (rateError) {
      setError(rateError instanceof Error ? tr(rateError.message) : tr('Unable to save this rating.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card component="section" aria-label={tr('Pitch')}>
      <CardHeader title={tr('Pitch')} subheader={tr('From module 11, Make a Clear Ask')} />
      <CardContent>
        <Stack spacing={1.5}>
          {pitch.rows.map((row, index) => (
            <Box key={index} sx={{ borderLeft: 3, borderColor: 'divider', pl: 1.5 }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{row.pitch}</Typography>
              {row.practice && <Typography variant="caption" color="text.secondary">{tr('Practised: {text}', { text: row.practice })}</Typography>}
              {row.rating && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{tr('Their own rating: {score} of 5', { score: row.rating })}</Typography>}
            </Box>
          ))}
          {pitch.coachRating != null && (
            <Alert severity="info">
              {tr('You rated it {score} of 5', { score: pitch.coachRating })}
              {pitch.coachRatedAt ? ` · ${formatDate(new Date(pitch.coachRatedAt))}` : ''}
            </Alert>
          )}
          <Box component="form" onSubmit={(event) => void handleSubmit(event)} sx={{ display: 'grid', gap: 1 }}>
            <Select size="small" value={rating} onChange={(event) => setRating(Number(event.target.value))} SelectDisplayProps={{ 'aria-label': tr('Your rating') }}>
              {[1, 2, 3, 4, 5].map((score) => <MenuItem key={score} value={score}>{tr('{score} of 5', { score })}</MenuItem>)}
            </Select>
            <TextField
              multiline
              minRows={2}
              size="small"
              label={tr('Feedback on clarity, benefit and the ask')}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 2000 } }}
            />
            {error && <Alert severity="error">{error}</Alert>}
            <Box><Button type="submit" variant="secondary" disabled={busy}>{pitch.coachRating != null ? tr('Update rating') : tr('Save rating')}</Button></Box>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

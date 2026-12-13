import { useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { FollowUp } from '../../types/vision';
import { Button } from '../common/Button';
import { RelativeDate } from '../common/RelativeDate';
import { FollowUpSourceIcon, sourceSentence } from '../follow-ups/FollowUpSource';

type Reminder = { kind: 'STEP' | 'TASK'; id: number; code: string; title: string };

/**
 * V52 (FR-52-13): follow-ups due within three days (BRD 42) and Streamline
 * reminders (BRD 32) in one list. Each opens its record; Done completes it,
 * with the same Undo as a row on Today when it is also there.
 */
export function AlsoToday({ followUps, reminders, onOpen, onDone }: Readonly<{
  followUps: FollowUp[];
  reminders: Reminder[];
  onOpen: (kind: 'STEP' | 'TASK', id: number) => void;
  onDone: (kind: 'STEP' | 'TASK', id: number, title: string) => Promise<void>;
}>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  if (followUps.length === 0 && reminders.length === 0) return null;

  const done = (kind: 'STEP' | 'TASK', id: number, title: string) => {
    setBusy(`${kind}-${id}`);
    setError('');
    onDone(kind, id, title)
      .catch((doneError: unknown) => setError(doneError instanceof Error ? tr(doneError.message) : tr('Unable to save this.')))
      .finally(() => setBusy(null));
  };
  const row = (key: string, kind: 'STEP' | 'TASK', id: number, title: string, detail: ReactNode, icon?: ReactNode) => (
    <Box key={key} component="li" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', py: 0.5 }}>
      {icon}
      <Box component="button" type="button" onClick={() => onOpen(kind, id)}
        sx={{ all: 'unset', cursor: 'pointer', fontWeight: 600, color: 'primary.main', '&:hover': { textDecoration: 'underline' },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
        {title}
      </Box>
      <Typography component="span" variant="caption" color="text.secondary" sx={{ flex: 1 }}>{detail}</Typography>
      <Button variant="text" disabled={busy === `${kind}-${id}`} onClick={() => done(kind, id, title)}
        aria-label={tr('Mark {title} done', { title })}>{tr('Done')}</Button>
    </Box>
  );

  return (
    <Card component="section" aria-label={tr('Also today')} data-testid="also-today">
      <CardHeader title={tr('Also today')} subheader={tr('Follow-ups due soon and the reminders you asked for')} />
      <CardContent>
        {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {followUps.map((followUp) => row(`f-${followUp.id}`, followUp.kind, followUp.recordId, followUp.title,
            <>{sourceSentence(followUp)} · {tr('Due')} <RelativeDate date={followUp.date ?? undefined} /></>,
            <FollowUpSourceIcon followUp={followUp} />))}
          {reminders.map((reminder) => row(`r-${reminder.kind}-${reminder.id}`, reminder.kind, reminder.id, reminder.title,
            <>{tr('Reminder')} · {reminder.kind === 'STEP' ? tr('Step') : tr('Task')} {reminder.code}</>))}
        </Box>
      </CardContent>
    </Card>
  );
}

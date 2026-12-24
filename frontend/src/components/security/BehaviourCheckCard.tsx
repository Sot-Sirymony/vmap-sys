import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  agreeToBehaviourCheck, getBehaviourStatus, pauseBehaviourCheck, restartBehaviourCheck, withdrawBehaviourCheck,
} from '../../api/behaviourCheckApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { BehaviourStatus } from '../../types/behaviourCheck';
import { hasKeyboardAndMouse } from '../../utils/rhythm/device';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { FormError } from '../common/FormError';

/** FR-92-15: the five points, read before anything is turned on. */
export const BEHAVIOUR_CONSENT_POINTS = [
  'What is measured: how long you hold keys, the time between them, pauses and how often you correct, and how your mouse moves and clicks.',
  'What is never collected: what you type, which keys you press, your passwords and codes, or where your mouse is on the screen.',
  'What it is used for: only to notice when someone else seems to be using your open session. Never to grade, coach or watch your work.',
  'How long it is kept: summary numbers for 14 days, and your usual rhythm until you turn it off, or 30 days after it is turned off for you.',
  'It can be wrong: your typing changes when you are tired, hurt or on a new keyboard. It never signs you in and never blocks your account.',
];

/** FR-92-16: the state in words. */
export function behaviourStateText(status: BehaviourStatus) {
  switch (status.state) {
    case 'LEARNING':
      return tr('Learning ({percent}%)', { percent: status.learningPercent });
    case 'READY':
      return tr('Ready');
    case 'PAUSED':
      return status.pausedUntil
        ? tr('Paused until {date}', { date: formatDate(new Date(status.pausedUntil)) })
        : tr('Paused');
    case 'TURNED_OFF_BY_ADMIN':
      return tr('Turned off by your administrator');
    default:
      return tr('Off');
  }
}

/**
 * V92 (BRD V92.0.0, FR-92-14 to FR-92-19): a person's own behaviour check on
 * Settings, Security. Shown only to people the switches allow, or who still
 * have saved data. Nothing is ticked in advance and no reason is asked;
 * saying no changes nothing else (FR-92-18).
 */
export function BehaviourCheckCard({ token }: Readonly<{ token: string | null }>) {
  const [status, setStatus] = useState<BehaviourStatus | null>(null);
  const [reading, setReading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const deletion = useDialogAction({ keepsText: false });

  const load = useCallback(() => {
    if (!token) return;
    getBehaviourStatus(token)
      .then(setStatus)
      .catch((caught: unknown) => setError(caught instanceof Error ? tr(caught.message) : tr('Could not load the behaviour check.')));
  }, [token]);

  useEffect(load, [load]);

  if (!token || !status?.visible) return error ? <ErrorMessage message={error} /> : null;

  const run = async (action: (token: string) => Promise<BehaviourStatus>) => {
    setBusy(true);
    setError('');
    try {
      setStatus(await action(token));
      setReading(false);
    } catch (caught) {
      setError(caught instanceof Error ? tr(caught.message) : tr('Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const closeDelete = () => {
    deletion.close();
    setConfirmDelete(false);
  };

  /** V94: the dialog shows a refusal and closes only once the data is gone. */
  const deleteData = async () => {
    if (await deletion.run(async () => setStatus(await withdrawBehaviourCheck(token)), tr('Something went wrong. Try again.'))) {
      setError('');
      setReading(false);
      setConfirmDelete(false);
    }
  };

  const agreed = status.state !== 'OFF';
  const canTurnOn = status.state === 'OFF' && status.available;

  return (
    <Card component="section" aria-labelledby="behaviour-check-own-heading" sx={{ maxWidth: 520 }}>
      <CardContent>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Typography id="behaviour-check-own-heading" variant="h6" component="h2">{tr('Behaviour check')}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }} data-testid="behaviour-state">{behaviourStateText(status)}</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {tr('Notices when someone else seems to be using your open session, from the rhythm of your typing. It is an extra check, never a way to sign in.')}
          </Typography>
          {!hasKeyboardAndMouse() && (
            <Alert severity="info">{tr('This works on a computer with a keyboard.')}</Alert>
          )}
          {status.collect && !status.sessionLearns && (
            <Alert severity="info">{tr('This session does not teach your usual rhythm yet. It learns only after two-step sign-in or "Verify it\'s you".')}</Alert>
          )}
          {error && <ErrorMessage message={error} />}

          {canTurnOn && !reading && (
            <Box><Button variant="secondary" onClick={() => setReading(true)}>{tr('Read and turn on')}</Button></Box>
          )}
          {canTurnOn && reading && (
            <Box role="group" aria-labelledby="behaviour-consent-heading">
              <Typography id="behaviour-consent-heading" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
                {tr('Before you turn it on')}
              </Typography>
              <Box component="ol" sx={{ pl: 3, my: 1 }}>
                {BEHAVIOUR_CONSENT_POINTS.map((point) => <li key={point}><Typography variant="body2">{tr(point)}</Typography></li>)}
              </Box>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button disabled={busy} onClick={() => void run(agreeToBehaviourCheck)}>{tr('I agree, turn it on')}</Button>
                <Button variant="secondary" disabled={busy} onClick={() => setReading(false)}>{tr('Not now')}</Button>
              </Stack>
            </Box>
          )}

          {agreed && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {status.state !== 'PAUSED' && status.state !== 'TURNED_OFF_BY_ADMIN' && (
                <Button variant="secondary" disabled={busy} onClick={() => void run(pauseBehaviourCheck)}>{tr('Pause for 7 days')}</Button>
              )}
              {status.state !== 'TURNED_OFF_BY_ADMIN' && (
                <Button variant="secondary" disabled={busy} onClick={() => void run(restartBehaviourCheck)}>{tr('Start learning again')}</Button>
              )}
              <Button variant="text" disabled={busy} onClick={() => setConfirmDelete(true)}>{tr('Turn off and delete my data')}</Button>
            </Stack>
          )}
          {!agreed && !status.available && (
            <Stack direction="row" spacing={1}>
              <Button variant="text" disabled={busy} onClick={() => setConfirmDelete(true)}>{tr('Delete my saved data')}</Button>
            </Stack>
          )}
        </Stack>
      </CardContent>

      {confirmDelete && (
        <Dialog open onClose={deletion.locked ? undefined : closeDelete} aria-labelledby="behaviour-delete-title">
          <DialogTitle id="behaviour-delete-title">{tr('Turn off and delete your data?')}</DialogTitle>
          <DialogContent>
            <Typography variant="body2">
              {tr('Your usual rhythm and every saved block are deleted now. You can turn it on again later and it starts learning from the beginning.')}
            </Typography>
          </DialogContent>
          <div className="dialog-error"><FormError failure={deletion.failure} slow={deletion.slow} /></div>
          <DialogActions>
            <Button variant="danger" disabled={deletion.running} onClick={() => void deleteData()}>{deletion.running ? tr('Deleting...') : tr('Delete')}</Button>
            <Button variant="secondary" disabled={deletion.locked} onClick={closeDelete}>{tr('Cancel')}</Button>
          </DialogActions>
        </Dialog>
      )}
    </Card>
  );
}

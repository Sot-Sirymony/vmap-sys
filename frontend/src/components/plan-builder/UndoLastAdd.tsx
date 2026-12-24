import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { getLastPlanAdd, undoLastPlanAdd } from '../../api/aiPlanApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { LastPlanAdd } from '../../types/vision';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import type { PageNotice } from '../common/PageNotices';
import { Sheet } from './Sheet';

/**
 * V76 (FR-76-52, FR-76-53): Undo for the last plan added to a dream. When the
 * Dream Coach made the dream for this plan, it asks first what to take back.
 */
export function UndoPlanButton({ dreamId, dreamTitle, coachDream, token, disabled, onUndone, onError }: Readonly<{
  dreamId: number;
  dreamTitle: string;
  coachDream: boolean;
  token: string;
  disabled?: boolean;
  /** dreamToo: the dream was archived with the plan. */
  onUndone: (dreamToo: boolean) => void;
  onError: (message: string) => void;
}>) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const action = useDialogAction({ keepsText: false });

  /** V94: chosen in the sheet, which shows a refusal and closes only once the plan is taken back. */
  async function undoInSheet(dreamToo: boolean) {
    onError('');
    if (await action.run(() => undoLastPlanAdd(token, dreamId, dreamToo), tr('Unable to undo.'))) {
      setAsking(false);
      onUndone(dreamToo);
    }
  }

  function closeSheet() {
    action.close();
    setAsking(false);
  }

  /** The dream was there before the plan, so nothing is asked and a refusal is shown on the page. */
  async function undo(dreamToo: boolean) {
    setBusy(true);
    onError('');
    try {
      await undoLastPlanAdd(token, dreamId, dreamToo);
      onUndone(dreamToo);
    } catch (undoError) {
      onError(undoError instanceof Error ? tr(undoError.message) : tr('Unable to undo.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="secondary" disabled={disabled || busy} onClick={() => (coachDream ? setAsking(true) : void undo(false))}>{tr('Undo')}</Button>
      {asking && (
        <Sheet title={tr('Undo this plan?')} locked={action.locked} onClose={closeSheet}>
          <Typography variant="body2" sx={{ mb: 2 }}>
            {tr('This also archives the dream "{title}", made for this plan.', { title: dreamTitle })}
          </Typography>
          <Box sx={{ mb: 1 }}><FormError failure={action.failure} slow={action.slow} /></Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', pb: 2 }}>
            <Button disabled={action.running} onClick={() => void undoInSheet(true)}>{tr('Undo all')}</Button>
            <Button variant="secondary" disabled={action.running} onClick={() => void undoInSheet(false)}>{tr('Undo plan only')}</Button>
          </Box>
        </Sheet>
      )}
    </>
  );
}

const when = (value: string) => {
  const date = new Date(value);
  return `${formatDate(date)}, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

/**
 * FR-76-52: "Plan added {time} · Undo", for 7 days on the dream's page and in
 * Build my plan. null when there is nothing to undo. refresh: read it again.
 */
export function useLastPlanNotice({ dreamId, dreamTitle, token, refresh, onUndone }: {
  dreamId?: number;
  dreamTitle: string;
  token: string | null;
  refresh?: unknown;
  onUndone: (dreamToo: boolean) => void;
}): PageNotice | null {
  const [last, setLast] = useState<LastPlanAdd | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setLast(null);
    setError('');
    if (!token || !dreamId) {
      return undefined;
    }
    let live = true;
    Promise.resolve(getLastPlanAdd(token, dreamId)).then((found) => live && setLast(found ?? null)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [token, dreamId, refresh]);

  if (!last || !token || !dreamId) {
    return null;
  }
  return {
    key: 'last-plan',
    text: error || tr('Plan added {time}', { time: when(last.addedAt) }),
    action: (
      <UndoPlanButton dreamId={dreamId} dreamTitle={dreamTitle} coachDream={last.coachDream} token={token} onError={setError}
        onUndone={(dreamToo) => {
          setLast(null);
          onUndone(dreamToo);
        }} />
    ),
  };
}

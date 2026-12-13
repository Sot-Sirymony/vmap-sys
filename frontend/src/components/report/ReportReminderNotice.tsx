import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { useNavigate } from 'react-router';
import { getReportReminder } from '../../api/savedReportApi';
import { useStoredState } from '../../hooks/useStoredState';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { ReportReminderStatus } from '../../types/vision';
import { prepareFromReminder, preparePath, reminderPeriodKey } from '../../utils/prepareReport';
import { Button } from '../common/Button';

/** V50 FR-50-13: the period whose reminder the user set aside with Not this time. */
export const REMINDER_DISMISSED_KEY = 'vision-map:report-reminder-dismissed';

/**
 * V19 (RM-FR-49): the in-app report reminder. V50 (FR-50-13): wherever it
 * shows, Prepare this month's report makes the report ready (a copy of the
 * latest final report for this period, or the first report) and opens it
 * with the four-step panel; Not this time hides it until the next period.
 * Shows nothing when no reminder is due.
 */
export function ReportReminderNotice({ token }: Readonly<{ token: string | null }>) {
  const navigate = useNavigate();
  const { language } = useI18n();
  const [status, setStatus] = useState<ReportReminderStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dismissed, setDismissed] = useStoredState<string>(REMINDER_DISMISSED_KEY, '');

  useEffect(() => {
    if (!token) return;
    let active = true;
    getReportReminder(token).then((next) => active && setStatus(next)).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [token]);

  if (!token || !status?.due) return null;
  const period = reminderPeriodKey(status.cadence);
  if (dismissed === period) return null;

  async function prepare() {
    if (!token || !status) return;
    setBusy(true);
    setError('');
    try {
      navigate(preparePath(await prepareFromReminder(token, status, language)));
    } catch (prepareError) {
      setError(prepareError instanceof Error ? tr(prepareError.message) : tr('Unable to start the report.'));
      setBusy(false);
    }
  }

  const monthly = status.cadence === 'MONTHLY';
  return (
    <Alert severity="info" role="status" action={(
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Button variant="secondary" disabled={busy} onClick={() => void prepare()}>
          {busy ? tr('Preparing…') : monthly ? tr("Prepare this month's report") : tr("Prepare this week's report")}
        </Button>
        <Button variant="text" onClick={() => setDismissed(period)}>{tr('Not this time')}</Button>
      </Stack>
    )}>
      {monthly ? tr('It is time to prepare your monthly report.') : tr('It is time to prepare your weekly report.')}
      {status.latestFinalName && ` ${tr('It starts from your latest final report: {name}.', { name: status.latestFinalName })}`}
      {error && <div>{error}</div>}
    </Alert>
  );
}

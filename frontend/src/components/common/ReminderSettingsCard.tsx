import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { getReminderSettings, sendTestReminder, updateReminderSettings, type ReminderOptions } from '../../api/accountApi';
import { getReminderDevices, type ReminderDevices, type ReminderPlace } from '../../api/reminderDeviceApi';
import { useAuth } from '../../context/AuthContext';
import type { ReminderSettings, ReportReminderCadence } from '../../types/vision';
import { useI18n } from '../../i18n/I18nContext';
import { ReminderDevicesList } from '../reminders/ReminderDevicesList';
import { ReminderExampleDialog } from '../reminders/ReminderExampleDialog';
import { lastReminderText } from '../reminders/lastReminder';
import { DEVICE_TEST, EMAIL_TEST } from '../reminders/reminderTexts';
import { addDaysIso } from '../today/todayModel';
import { formatDate } from '../../i18n/formatDate';
import { failureText } from '../../utils/formErrors';
import { localDateIso } from '../../utils/localDate';
import { Button } from './Button';
import { Input } from './Input';
import { SaveState, type SaveStatus } from './SaveState';
import { Select } from './Select';
import { TimeZonePicker } from './TimeZonePicker';
import { useTopicDirty } from '../settings/topicDirty';
import { isStepUpCancelled, useStepUp } from '../step-up/useStepUp';

/** 1 = Monday to 7 = Sunday, as the server stores them (RM-FR-49). */
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** V67 (GW-FR-13): 00:00 to 23:00. */
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** V118 (FR-118-28): "Pause for a week". */
const PAUSE_DAYS = 7;

/** V118 (NFR-118-06): a control and its words, high enough for a finger. */
const ROW = { display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', minHeight: 44, typography: 'body2', '& select': { minHeight: 44 } } as const;

/** V118 (FR-118-14, FR-118-15, FR-118-22): the save of one control, said beside that control. */
type Saving = { control: string; status: SaveStatus; message?: string; retry?: () => void };

function Group({ title, beside, children }: { title: string; /** Stands in the line of the title, such as the time. */ beside?: ReactNode; children: ReactNode }) {
  return (
    <Box component="section" aria-label={title} sx={{ display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Typography variant="subtitle2" component="h3">{title}</Typography>
        {beside}
      </Box>
      {children}
    </Box>
  );
}

/**
 * FR-77 and V87 (FR-87-30): the reminders a person gets, when, and where. Shown
 * on the Dashboard and in Account settings, so both read and save the same settings.
 */
export function ReminderSettingsCard({ token }: { token: string | null }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [reminders, setReminders] = useState<ReminderSettings | null>(null);
  const [devices, setDevices] = useState<ReminderDevices | null>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [testLines, setTestLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<Saving | null>(null);
  const [example, setExample] = useState(false);
  const stepUp = useStepUp(token);

  function show(settings: ReminderSettings) {
    setReminders(settings);
    setEmail(settings.reminderEmail ?? '');
  }

  function load() {
    if (!token) {
      return;
    }
    setError('');
    getReminderSettings(token)
      .then(show)
      .catch((loadError: unknown) => setError(failureText(loadError, t('Unable to load your reminder settings.'))));
    // Without this answer the card still works for email.
    getReminderDevices(token).then(setDevices).catch(() => setDevices(null));
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [token]);

  function clearMessages() {
    setError('');
    setNotice('');
    setTestLines([]);
    setSaving(null);
  }

  /** `control` is where the result is said; the address has its own button and says it at the top. */
  async function save(enabled: boolean, reminderEmail: string, control: string | null, options?: ReminderOptions) {
    if (!token) {
      return;
    }
    setBusy(true);
    clearMessages();
    if (control) setSaving({ control, status: 'saving' });
    try {
      const address = reminderEmail.trim();
      // V20 SV-FR-04: a new address needs the account check, then a code sent to that address. Other changes need none.
      show(await stepUp.protect('CHANGE_REMINDER_EMAIL', (account) => stepUp.protect('CONFIRM_REMINDER_EMAIL',
        (confirm) => updateReminderSettings(token, enabled, address, options, { account, confirm }), address)));
      if (control) setSaving({ control, status: 'saved' });
      else setNotice(t('Reminder email saved.'));
    } catch (saveError) {
      setSaving(null);
      if (isStepUpCancelled(saveError)) return;
      const message = failureText(saveError, t('Unable to save your reminder settings.'));
      if (control) setSaving({ control, status: 'error', message, retry: () => void save(enabled, reminderEmail, control, options) });
      else setError(message);
    } finally {
      setBusy(false);
    }
  }

  function handleEmailSubmit(event: FormEvent) {
    event.preventDefault();
    if (reminders) {
      void save(reminders.enabled, email, null);
    }
  }

  async function handleTest() {
    if (!token) {
      return;
    }
    setBusy(true);
    clearMessages();
    try {
      const settings = await sendTestReminder(token);
      setTestLines([
        settings.test?.email && t(EMAIL_TEST[settings.test.email], { email: settings.sendsTo }),
        settings.test?.device && t(DEVICE_TEST[settings.test.device]),
      ].filter((line): line is string => Boolean(line)));
    } catch (testError) {
      setError(failureText(testError, t('Unable to send a test.')));
    } finally {
      setBusy(false);
    }
  }

  function showDevices(next: ReminderDevices) {
    setDevices(next);
    // Turning on a device adds it to where reminders go.
    setReminders((settings) => settings && { ...settings, place: next.place });
    clearMessages();
  }

  /** Every setting but the address saves at once and keeps the saved address. */
  const change = (control: string, options: ReminderOptions, enabled = reminders?.enabled) => {
    if (reminders) void save(Boolean(enabled), reminders.reminderEmail ?? '', control, options);
  };
  const saved = (control: string) => saving?.control === control && (
    <SaveState status={saving.status} message={saving.message} onRetry={saving.retry} />
  );

  /** RM-FR-49: a weekly reminder starts on Friday until another day is chosen. */
  const saveReport = (cadence: ReportReminderCadence, day: number | null) => change('report',
    { reportReminder: cadence, reportReminderDay: cadence === 'WEEKLY' ? day ?? 5 : null });

  const unsavedEmail = reminders !== null && email.trim() !== (reminders.reminderEmail ?? '');
  useTopicDirty(unsavedEmail);
  const place: ReminderPlace = reminders?.place ?? 'EMAIL';
  const canUseDevices = Boolean(devices?.available);
  const canTest = place === 'EMAIL' ? Boolean(reminders?.emailConfigured) : true;

  const hourSelect = (label: string, key: 'morningHour' | 'eveningHour', hour: number) => (
    <Box sx={ROW}>
      {saved(key)}
      <Select aria-label={label} disabled={busy} value={hour} onChange={(event) => change(key, { [key]: Number(event.target.value) })}>
        {HOURS.map((value) => <option key={value} value={value}>{`${String(value).padStart(2, '0')}:00`}</option>)}
      </Select>
    </Box>
  );

  const toggle = (label: string, control: string, checked: boolean, options: (on: boolean) => ReminderOptions, turn?: (on: boolean) => boolean) => (
    <Box sx={ROW}>
      <FormControlLabel label={label} sx={{ minHeight: 44, mr: 0 }}
        control={<Switch checked={checked} disabled={busy} onChange={(event) => change(control, options(event.target.checked), turn?.(event.target.checked))} />} />
      {saved(control)}
    </Box>
  );

  const anyOn = Boolean(reminders && (reminders.enabled || reminders.morning || reminders.evening || reminders.planWeek || reminders.weeklyReview
    || (reminders.reportReminder ?? 'NONE') !== 'NONE'));

  return (
    <Card>
      <CardHeader
        title={t('Reminders')}
        subheader={t('At most one message in the morning and one in the evening. Nothing is sent on a day with nothing to say.')}
      />
      <CardContent>
        <Stack spacing={2.5}>
          {error && (
            <Alert severity="error" action={!reminders && <Button variant="text" onClick={load}>{t('Try again')}</Button>}>{error}</Alert>
          )}
          {notice && <Alert severity="success">{notice}</Alert>}
          {testLines.length > 0 && <Alert severity="info">{testLines.map((line) => <div key={line}>{line}</div>)}</Alert>}
          {reminders && (
            <>
              {/* V118 (FR-118-18, FR-118-19, FR-118-28): what became of the last one, and a pause. */}
              {(anyOn || reminders.last) && (
                <Box sx={{ display: 'grid', gap: 0.5 }}>
                  {reminders.last && !reminders.pausedUntil && (
                    <Typography variant="body2" color={reminders.last.result === 'FAILED' ? 'warning.dark' : 'text.secondary'}>
                      {lastReminderText(reminders.last)}
                    </Typography>
                  )}
                  {anyOn && (
                    <Box sx={ROW}>
                      {reminders.pausedUntil ? (
                        <>
                          <span>{t('Paused until {date}', { date: formatDate(new Date(`${reminders.pausedUntil}T00:00:00`)) })}</span>
                          <Button type="button" variant="secondary" disabled={busy} onClick={() => change('pause', { pausedUntil: localDateIso() })}>{t('Start again now')}</Button>
                        </>
                      ) : (
                        <Button type="button" variant="secondary" disabled={busy}
                          onClick={() => change('pause', { pausedUntil: addDaysIso(localDateIso(), PAUSE_DAYS) })}>{t('Pause for a week')}</Button>
                      )}
                      {saved('pause')}
                    </Box>
                  )}
                </Box>
              )}

              {/* V118 (FR-118-23): by message, with its time beside it. */}
              <Group title={t('Morning message')}
                beside={hourSelect(t('Morning time'), 'morningHour', reminders.morningHour ?? reminders.defaultMorningHour ?? reminders.sendHour)}>
                {toggle(t('Due work, your focus and reviews'), 'enabled', reminders.enabled, () => ({}), (on) => on)}
                {toggle(t('Read, capture and plan in the Daily Log'), 'morning', reminders.morning ?? false, (morning) => ({ morning }))}
                {toggle(t('A weekly Streamline suggestion in the morning message and on the Dashboard'), 'streamline', reminders.streamlineNudges ?? true,
                  (streamlineNudges) => ({ streamlineNudges }))}
                {toggle(t('Plan your week, on Mondays'), 'planWeek', reminders.planWeek ?? false, (planWeek) => ({ planWeek }))}
                {toggle(t('Your weekly review, on Sundays'), 'weeklyReview', reminders.weeklyReview ?? false, (weeklyReview) => ({ weeklyReview }))}
                <Box sx={ROW}>
                  <Select aria-label={t('Remind me to prepare a report')} disabled={busy} value={reminders.reportReminder ?? 'NONE'}
                    onChange={(event) => saveReport(event.target.value as ReportReminderCadence, reminders.reportReminderDay ?? null)}>
                    <option value="NONE">{t('No report reminder')}</option>
                    <option value="WEEKLY">{t('Report reminder: weekly')}</option>
                    <option value="MONTHLY">{t('Report reminder: monthly, on the last working day')}</option>
                  </Select>
                  {reminders.reportReminder === 'WEEKLY' && (
                    <Select aria-label={t('Weekday')} disabled={busy} value={reminders.reportReminderDay ?? 5}
                      onChange={(event) => saveReport('WEEKLY', Number(event.target.value))}>
                      {WEEKDAYS.map((day, index) => <option key={day} value={index + 1}>{t(day)}</option>)}
                    </Select>
                  )}
                  {saved('report')}
                </Box>
              </Group>

              <Group title={t('Evening message')}
                beside={hourSelect(t('Evening time'), 'eveningHour', reminders.eveningHour ?? reminders.defaultEveningHour ?? 19)}>
                {toggle(t('Reflect on the day and close it'), 'evening', reminders.evening ?? false, (evening) => ({ evening }))}
              </Group>

              {/* V111 (FR-111-04, FR-111-05): its own setting; no other one here changes it. */}
              <TimeZonePicker token={token} />

              <Group title={t('Where')}>
                {canUseDevices && (
                  <Box sx={ROW}>
                    <span aria-hidden="true">{t('Send my reminders to')}</span>
                    <Select aria-label={t('Send my reminders to')} disabled={busy} value={place}
                      onChange={(event) => change('place', { place: event.target.value as ReminderPlace })}>
                      <option value="EMAIL">{t('Email')}</option>
                      <option value="DEVICE">{t('My devices')}</option>
                      <option value="BOTH">{t('Email and my devices')}</option>
                    </Select>
                    {saved('place')}
                  </Box>
                )}
                {(place !== 'DEVICE' || !canUseDevices) && (
                  <Box component="form" onSubmit={handleEmailSubmit} sx={{ display: 'grid', gap: 1 }}>
                    <label>
                      {t('Email address')}
                      <Input
                        type="email"
                        autoComplete="email"
                        aria-label={t('Send reminders to')}
                        placeholder={reminders.sendsTo}
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </label>
                    <Typography variant="caption" color="text.secondary">
                      {t('Leave blank to use your login email. Reminders now go to {email}.', { email: reminders.sendsTo })}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {t("To use a new address, we'll email a code to you and one to that address.")}
                    </Typography>
                    <Box>
                      <Button type="submit" variant="secondary" disabled={busy || !unsavedEmail}>{t('Save email')}</Button>
                    </Box>
                  </Box>
                )}
                {!reminders.emailConfigured && place !== 'DEVICE' && (
                  <Alert severity="warning">
                    {t('This server has no mail server set up, so no reminder emails can be sent yet, even with this turned on.')}
                  </Alert>
                )}
                {token && user && devices && canUseDevices && (
                  <>
                    <ReminderDevicesList token={token} userId={user.id} devices={devices} onChange={showDevices} />
                    {(place !== 'EMAIL' || devices.devices.length > 0) && (
                      <Box>
                        {toggle(t('Show task names'), 'showTitles', reminders.showTitles ?? false, (showTitles) => ({ showTitles }))}
                        <Typography variant="body2" color="text.secondary">
                          {t('Off, a notification shows only numbers, for example "2 tasks are due today", so nobody can read your plan on a locked screen.')}
                        </Typography>
                      </Box>
                    )}
                  </>
                )}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button type="button" variant="secondary" disabled={busy || unsavedEmail || !canTest} onClick={() => void handleTest()}>
                    {t('Send a test')}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setExample(true)}>{t('See an example')}</Button>
                </Box>
              </Group>
            </>
          )}
        </Stack>
      </CardContent>
      {stepUp.dialog}
      {example && token && <ReminderExampleDialog token={token} onClose={() => setExample(false)} />}
    </Card>
  );
}

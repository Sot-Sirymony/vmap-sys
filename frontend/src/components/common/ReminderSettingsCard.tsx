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
import type { ReminderSettings, ReminderTestState, ReportReminderCadence } from '../../types/vision';
import { useI18n } from '../../i18n/I18nContext';
import { ReminderDevicesList } from '../reminders/ReminderDevicesList';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { isStepUpCancelled, useStepUp } from '../step-up/useStepUp';

/** 1 = Monday to 7 = Sunday, as the server stores them (RM-FR-49). */
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** V67 (GW-FR-13): 00:00 to 23:00. */
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** FR-87-24: what happened in one place, in words. */
const EMAIL_TEST: Record<ReminderTestState, string> = {
  SENT: 'Email: sent to {email}. Check your inbox and spam folder.',
  ON_ITS_WAY: 'Email: on its way to {email}. Check your inbox and spam folder.',
  FAILED: 'Email: not sent. The mail server did not take it.',
  NOT_SET_UP: 'Email: not sent. This server has no mail server set up.',
  NO_DEVICE: '',
};
const DEVICE_TEST: Record<ReminderTestState, string> = {
  SENT: 'Device: sent.',
  ON_ITS_WAY: 'Device: on its way.',
  FAILED: 'Device: not sent. Try again in a minute.',
  NOT_SET_UP: 'Device: not sent. Notifications are not set up on this server yet.',
  NO_DEVICE: 'Device: not sent. No device is turned on.',
};

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" aria-label={title} sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="subtitle2" component="h3">{title}</Typography>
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
  const stepUp = useStepUp(token);

  function show(settings: ReminderSettings) {
    setReminders(settings);
    setEmail(settings.reminderEmail ?? '');
  }

  useEffect(() => {
    if (!token) {
      return;
    }
    getReminderSettings(token)
      .then(show)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : t('Unable to load your reminder settings.')));
    // Without this answer the card still works for email.
    getReminderDevices(token).then(setDevices).catch(() => setDevices(null));
  }, [token]);

  function clearMessages() {
    setError('');
    setNotice('');
    setTestLines([]);
  }

  async function save(enabled: boolean, reminderEmail: string, savedNotice: string, options?: ReminderOptions) {
    if (!token) {
      return;
    }
    setBusy(true);
    clearMessages();
    try {
      const address = reminderEmail.trim();
      // V20 SV-FR-04: a new address needs the account check, then a code sent to that address. Other changes need none.
      show(await stepUp.protect('CHANGE_REMINDER_EMAIL', (account) => stepUp.protect('CONFIRM_REMINDER_EMAIL',
        (confirm) => updateReminderSettings(token, enabled, browserTimeZone(), address, options, { account, confirm }), address)));
      setNotice(savedNotice);
    } catch (saveError) {
      if (isStepUpCancelled(saveError)) return;
      setError(saveError instanceof Error ? t(saveError.message) : t('Unable to save your reminder settings.'));
    } finally {
      setBusy(false);
    }
  }

  function handleEmailSubmit(event: FormEvent) {
    event.preventDefault();
    if (reminders) {
      void save(reminders.enabled, email, t('Reminder email saved.'));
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
      setError(testError instanceof Error ? t(testError.message) : t('Unable to send a test.'));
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
  const change = (options: ReminderOptions, savedNotice = t('Reminder setting saved.')) => {
    if (reminders) void save(reminders.enabled, reminders.reminderEmail ?? '', savedNotice, options);
  };

  /** RM-FR-49: a weekly reminder starts on Friday until another day is chosen. */
  const saveReport = (cadence: ReportReminderCadence, day: number | null) => change(
    { reportReminder: cadence, reportReminderDay: cadence === 'WEEKLY' ? day ?? 5 : null }, t('Report reminder saved.'));

  const unsavedEmail = reminders !== null && email.trim() !== (reminders.reminderEmail ?? '');
  const place: ReminderPlace = reminders?.place ?? 'EMAIL';
  const canUseDevices = Boolean(devices?.available);
  const canTest = place === 'EMAIL' ? Boolean(reminders?.emailConfigured) : true;

  const hourSelect = (label: string, key: 'morningHour' | 'eveningHour', hour: number) => (
    <Box component="label" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', typography: 'body2' }}>
      {label}
      <Select aria-label={label} disabled={busy} value={hour}
        onChange={(event) => change({ [key]: Number(event.target.value) }, t('Reminder time saved.'))}>
        {HOURS.map((value) => <option key={value} value={value}>{`${String(value).padStart(2, '0')}:00`}</option>)}
      </Select>
    </Box>
  );

  const toggle = (label: string, checked: boolean, options: (on: boolean) => ReminderOptions, savedNotice?: string) => (
    <FormControlLabel label={label}
      control={<Switch checked={checked} disabled={busy} onChange={(event) => change(options(event.target.checked), savedNotice)} />} />
  );

  return (
    <Card>
      <CardHeader
        title={t('Reminders')}
        subheader={t('At most one message in the morning and one in the evening. Nothing is sent on a day with nothing to say.')}
      />
      <CardContent>
        <Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {testLines.length > 0 && <Alert severity="info">{testLines.map((line) => <div key={line}>{line}</div>)}</Alert>}
          {reminders && (
            <>
              <Group title={t('What')}>
                <FormControlLabel
                  control={(
                    <Switch
                      checked={reminders.enabled}
                      disabled={busy}
                      onChange={(event) => void save(event.target.checked, reminders.reminderEmail ?? '', '')}
                    />
                  )}
                  label={t('Morning: due work, your focus and reviews')}
                />
                {toggle(t('Morning: read, capture and plan in the Daily Log'), reminders.morning ?? false, (morning) => ({ morning }))}
                {toggle(t('Plan your week (Mondays)'), reminders.planWeek ?? false, (planWeek) => ({ planWeek }))}
                {toggle(t('Sunday: your weekly review is open'), reminders.weeklyReview ?? false, (weeklyReview) => ({ weeklyReview }))}
                {toggle(t('A weekly Streamline suggestion in the morning message and on the Dashboard'), reminders.streamlineNudges ?? true,
                  (streamlineNudges) => ({ streamlineNudges }), t('Streamline suggestion setting saved.'))}
                {toggle(t('Evening: reflect on the day'), reminders.evening ?? false, (evening) => ({ evening }))}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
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
                </Box>
              </Group>

              <Group title={t('When')}>
                {hourSelect(t('Morning time'), 'morningHour', reminders.morningHour ?? reminders.defaultMorningHour ?? reminders.sendHour)}
                {hourSelect(t('Evening time'), 'eveningHour', reminders.eveningHour ?? reminders.defaultEveningHour ?? 19)}
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography variant="body2" color="text.secondary">
                    {t('Times are in your time zone: {zone}.', { zone: reminders.timeZone ?? browserTimeZone() })}
                  </Typography>
                  {reminders.timeZone && reminders.timeZone !== browserTimeZone() && (
                    <Button variant="text" disabled={busy}
                      onClick={() => void save(reminders.enabled, reminders.reminderEmail ?? '', t('Time zone saved.'))}>
                      {t('Change to {zone}', { zone: browserTimeZone() })}
                    </Button>
                  )}
                </Stack>
              </Group>

              <Group title={t('Where')}>
                {canUseDevices && (
                  <Box component="label" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', typography: 'body2' }}>
                    {t('Send my reminders to')}
                    <Select aria-label={t('Send my reminders to')} disabled={busy} value={place}
                      onChange={(event) => change({ place: event.target.value as ReminderPlace })}>
                      <option value="EMAIL">{t('Email')}</option>
                      <option value="DEVICE">{t('My devices')}</option>
                      <option value="BOTH">{t('Email and my devices')}</option>
                    </Select>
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
                        {toggle(t('Show task names'), reminders.showTitles ?? false, (showTitles) => ({ showTitles }))}
                        <Typography variant="body2" color="text.secondary">
                          {t('Off, a notification shows only numbers, for example "2 tasks are due today", so nobody can read your plan on a locked screen.')}
                        </Typography>
                      </Box>
                    )}
                  </>
                )}
                <Box>
                  <Button type="button" variant="secondary" disabled={busy || unsavedEmail || !canTest} onClick={() => void handleTest()}>
                    {t('Send a test')}
                  </Button>
                </Box>
              </Group>
            </>
          )}
        </Stack>
      </CardContent>
      {stepUp.dialog}
    </Card>
  );
}

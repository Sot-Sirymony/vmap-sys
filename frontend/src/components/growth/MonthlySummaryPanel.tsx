import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { checkVision, getMonthlySummary, saveMonthFocus } from '../../api/growthApi';
import { listDreams, updateDream } from '../../api/dreamApi';
import { useI18n } from '../../i18n/I18nContext';
import type { MonthlySummary, VisionCheck } from '../../types/growth';
import type { DreamRequest } from '../../types/vision';
import { formatDay } from '../../utils/formatDay';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';

const FOCUS_MAX = 500;

function shiftMonth(month: string, by: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + by, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * V66 (GS-FR-31): the generated monthly summary above the monthly review:
 * verses by life area, diligence, steps done, complete days, retake dates and
 * the goals that changed this month.
 */
export function MonthlySummaryPanel({ token, onStartReview }: { token: string; onStartReview: () => void }) {
  const { t } = useI18n();
  const [month, setMonth] = useState<string | undefined>(undefined);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setError('');
    getMonthlySummary(token, month)
      .then((next) => {
        if (live) setSummary(next);
      })
      .catch((failure: unknown) => {
        if (live) setError(failure instanceof Error ? failure.message : t('Unable to load the monthly summary.'));
      });
    return () => {
      live = false;
    };
  }, [token, month, t]);

  if (error) return <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>;
  if (!summary) return <Loading />;

  return (
    <Card component="section" aria-label={t('Monthly summary')} sx={{ mb: 2 }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{ mr: 1 }}>{t('Month {month}', { month: summary.month })}</Typography>
          <Button variant="text" onClick={() => setMonth(shiftMonth(summary.month, -1))}>{t('Previous month')}</Button>
          <Button variant="text" onClick={() => setMonth(shiftMonth(summary.month, 1))}>{t('Next month')}</Button>
        </Stack>
        {summary.visionCheck && (
          <UpdateYourVision token={token} month={summary.month} check={summary.visionCheck} onSaved={setSummary} />
        )}
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          <Typography variant="body2">{t('Complete Daily Log days: {count}', { count: summary.completeDays })}</Typography>
          <Typography variant="body2">
            {t('Task diligence: {value}', { value: summary.taskDiligencePercent == null ? t('Not scored yet') : `${summary.taskDiligencePercent}%` })}
          </Typography>
          <Typography variant="body2">{t('Dream steps done: {count}', { count: summary.stepsDone })}</Typography>
          <Typography variant="body2">
            {t('Verses by life area')}:{' '}
            {summary.versesByLifeArea.length === 0
              ? t('none yet')
              : summary.versesByLifeArea.map((area) => `${area.name ?? t('No life area')} (${area.count})`).join(', ')}
          </Typography>
        </Stack>
        {summary.goalUpdates.length > 0 && (
          <>
            <Typography variant="body2" sx={{ mt: 2 }} color="text.secondary">{t('Goals that changed this month')}</Typography>
            <Stack component="ul" spacing={0.25} sx={{ pl: 2, m: 0 }}>
              {summary.goalUpdates.map((goal) => (
                <li key={goal.id}>
                  <Typography variant="body2">
                    {goal.title}: {goal.status}{goal.progressPercent == null ? '' : `, ${Math.round(Number(goal.progressPercent))}%`}
                  </Typography>
                </li>
              ))}
            </Stack>
          </>
        )}
        {summary.profileRetakeDue && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t('Your profile assessment is open to take.')} <Link component={RouterLink} to="/profile-assessment">{t('Take it')}</Link>
          </Alert>
        )}
        {summary.chainRetakeDue && (
          <Alert severity="info" sx={{ mt: 1 }}>
            {t('Your full chain check is open to take.')} <Link component={RouterLink} to="/assessment">{t('Take it')}</Link>
          </Alert>
        )}
        {summary.visionCheck && (
          <FocusNextMonth token={token} month={summary.month} check={summary.visionCheck} onSaved={setSummary} />
        )}
        <Stack direction="row" sx={{ mt: 2 }}>
          <Button onClick={onStartReview}>{t('Write this month\'s review')}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

type CheckProps = { token: string; month: string; check: VisionCheck; onSaved: (summary: MonthlySummary) => void };

/**
 * V67 (GW-FR-11, D-67-9): the one vision check of the month. It opens on the
 * month's last day; past months are open. Editing the dream records "updated"
 * only once the dream is saved; cancelling records nothing.
 */
function UpdateYourVision({ token, month, check, onSaved }: CheckProps) {
  const { t } = useI18n();
  const [changing, setChanging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!check.dreamId) {
    return (
      <Alert severity="info" sx={{ mt: 2 }} aria-label={t('Update your vision')}>
        {t('Choose a current dream to review your vision.')} <Link component={RouterLink} to="/dreams">{t('Go to Dreams')}</Link>
      </Alert>
    );
  }

  async function record(stillFits: boolean) {
    setBusy(true);
    setError('');
    try {
      onSaved(await checkVision(token, month, stillFits));
      setChanging(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    } finally {
      setBusy(false);
    }
  }

  const done = check.stillFits !== null && check.stillFits !== undefined && !changing;
  return (
    <Card component="section" variant="outlined" aria-label={t('Update your vision')} sx={{ mt: 2 }}>
      <CardContent>
        <Typography variant="subtitle2" component="h3">{t('Update your vision')}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>{check.dreamTitle}</Typography>
        {check.description && <Typography variant="body2">{check.description}</Typography>}
        <Typography variant="body2" color="text.secondary">
          {t('Success looks like')}: {check.successDefinition || t('Not written yet')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('Target date')}: {check.targetDate ? formatDay(check.targetDate) : t('No date yet')}
        </Typography>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
        {done ? (
          <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center' }}>
            <Typography variant="body2">
              {check.stillFits
                ? t('You confirmed your vision on {date}.', { date: formatDay(check.checkedOn) })
                : t('You updated your vision on {date}.', { date: formatDay(check.checkedOn) })}
            </Typography>
            <Button variant="text" onClick={() => setChanging(true)}>{t('Change')}</Button>
          </Stack>
        ) : (
          <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            <Button disabled={!check.open || busy} onClick={() => void record(true)}>{t('It still fits')}</Button>
            <Button variant="secondary" disabled={!check.open || busy} onClick={() => setEditing(true)}>{t('Edit the dream')}</Button>
            {!check.open && (
              <Typography variant="body2" color="text.secondary">{t('Opens on {date}', { date: formatDay(check.opensOn) })}</Typography>
            )}
          </Stack>
        )}
      </CardContent>
      {editing && (
        <EditDreamDialog token={token} dreamId={check.dreamId} onClose={() => setEditing(false)}
          onSaved={async () => {
            setEditing(false);
            await record(false);
          }} />
      )}
    </Card>
  );
}

/** V67 (GW-FR-11): the dream's vision fields, saved with the dream's other fields as they are. */
function EditDreamDialog({ token, dreamId, onClose, onSaved }: { token: string; dreamId: number; onClose: () => void; onSaved: () => Promise<void> }) {
  const { t } = useI18n();
  const [request, setRequest] = useState<DreamRequest | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    listDreams(token)
      .then((dreams) => {
        const dream = dreams.find((item) => item.id === dreamId);
        if (!live) return;
        if (dream) setRequest({ ...(dream as unknown as DreamRequest) });
        else setError(t('This dream is no longer available.'));
      })
      .catch((failure: unknown) => {
        if (live) setError(failure instanceof Error ? failure.message : t('Unable to load this page.'));
      });
    return () => {
      live = false;
    };
  }, [token, dreamId, t]);

  async function save() {
    if (!request) return;
    setSaving(true);
    setError('');
    try {
      await updateDream(token, dreamId, request);
      await onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="edit-dream-title">
      <DialogTitle id="edit-dream-title">{t('Edit the dream')}</DialogTitle>
      <DialogContent>
        {!request && !error && <Loading />}
        {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
        {request && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField required label={t('Dream')} value={request.title}
              onChange={(event) => setRequest({ ...request, title: event.target.value })} />
            <TextField multiline minRows={2} label={t('Description')} value={request.description ?? ''}
              onChange={(event) => setRequest({ ...request, description: event.target.value })} />
            <TextField multiline minRows={2} label={t('What will success look like?')} value={request.successDefinition ?? ''}
              onChange={(event) => setRequest({ ...request, successDefinition: event.target.value })} />
            <TextField type="date" label={t('Target date')} value={request.targetDate ?? ''}
              onChange={(event) => setRequest({ ...request, targetDate: event.target.value })}
              slotProps={{ inputLabel: { shrink: true } }} />
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
        <Button disabled={!request || !request.title.trim() || saving} onClick={() => void save()}>{saving ? t('Saving...') : t('Save')}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** V67 (GW-FR-16): one optional line for next month, with the same opening rule as the vision check. */
function FocusNextMonth({ token, month, check, onSaved }: CheckProps) {
  const { t } = useI18n();
  const [text, setText] = useState(check.nextMonthFocus ?? '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const tooLong = text.length > FOCUS_MAX;
  const changed = text.trim() !== (check.nextMonthFocus ?? '');

  useEffect(() => {
    setText(check.nextMonthFocus ?? '');
  }, [check.nextMonthFocus, month]);

  async function save() {
    setError('');
    setSaved(false);
    try {
      onSaved(await saveMonthFocus(token, month, text.trim()));
      setSaved(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  return (
    <Stack spacing={1} sx={{ mt: 2 }}>
      <TextField label={t('Focus next month (optional)')} value={text} multiline minRows={2} disabled={!check.open}
        onChange={(event) => {
          setText(event.target.value);
          setSaved(false);
        }}
        error={tooLong}
        helperText={!check.open ? t('Opens on {date}', { date: formatDay(check.opensOn) })
          : tooLong ? t('Keep it to {count} characters.', { count: FOCUS_MAX }) : `${text.length} / ${FOCUS_MAX}`} />
      {error && <Alert severity="error">{error}</Alert>}
      {check.open && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button variant="secondary" disabled={tooLong || !changed} onClick={() => void save()}>{t('Save focus')}</Button>
          {saved && <Typography variant="body2" color="text.secondary">{t('Saved')}</Typography>}
        </Stack>
      )}
    </Stack>
  );
}

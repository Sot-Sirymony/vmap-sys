import { useEffect, useState, type ReactNode } from 'react';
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
import type { Engines, MonthlySummary, VisionCheck } from '../../types/growth';
import type { DreamRequest, WorkStatus } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { formatDay } from '../../utils/formatDay';
import { localDateIso } from '../../utils/localDate';
import { monthWords } from '../reviews/reviewTime';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { EditDreamDialog } from './EditDreamDialog';
import { ENGINES } from './engines';

const FOCUS_MAX = 500;

/** V69 (DC-FR-09, D-69-8): how many engines ran this month, and which. */
function enginesLine(engines: Engines, t: ReturnType<typeof useI18n>['t']): string {
  if (engines.used === 0) return t('No engines used yet this month.');
  const names = ENGINES.filter(([key]) => engines[key]).map(([, label]) => t(label)).join(', ');
  return `${t('Engines used this month: {used} of {total}', { used: engines.used, total: engines.total })} (${names})`;
}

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
export function MonthlySummaryPanel({ token, reviewAction }: {
  token: string;
  /** V110 (FR-110-20): the button for the review of the month shown. */
  reviewAction: (month: string) => ReactNode;
}) {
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
          <Typography variant="subtitle1" component="h2" sx={{ mr: 1 }}>{monthWords(summary.month)}</Typography>
          <Button variant="text" onClick={() => setMonth(shiftMonth(summary.month, -1))}>{t('Previous month')}</Button>
          <Button variant="text" onClick={() => setMonth(shiftMonth(summary.month, 1))}
            disabled={summary.month >= localDateIso().slice(0, 7)}>{t('Next month')}</Button>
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
          {summary.enginesThisMonth && <Typography variant="body2">{enginesLine(summary.enginesThisMonth, t)}</Typography>}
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
                    {goal.title}: {workStatusLabels[goal.status as WorkStatus] ?? goal.status}{goal.progressPercent == null ? '' : `, ${Math.round(Number(goal.progressPercent))}%`}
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
            {t('Your full check is open to take.')} <Link component={RouterLink} to="/assessment">{t('Take it')}</Link>
          </Alert>
        )}
        {summary.visionCheck && (
          <FocusNextMonth token={token} month={summary.month} check={summary.visionCheck} onSaved={setSummary} />
        )}
        <Stack direction="row" spacing={2} sx={{ mt: 2, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          {reviewAction(summary.month)}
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
        // The date it opens on is information, so it stays readable while the field is closed.
        sx={{ '& .MuiFormHelperText-root.Mui-disabled': { color: 'text.secondary' } }}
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

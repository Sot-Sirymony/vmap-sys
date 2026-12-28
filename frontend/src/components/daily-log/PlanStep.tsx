import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getDailyPlan, saveDailyFocus } from '../../api/dailyPlanApi';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyEntryRequest, DailyLog } from '../../types/growth';
import type { DailyPlan, VisionStep } from '../../types/vision';
import { Button } from '../common/Button';
import { PlanMyDayDialog } from '../today/PlanMyDayDialog';
import { groupsOf } from '../today/todayModel';
import type { TopState } from './steps';

/** 3. Plan: one action, the Next dream step and Today's top 3. */
export function PlanStep({ log, primary, dreamSteps, token, top, onSave, onTopChanged }: Readonly<{
  log: DailyLog;
  /** This step has the page's blue button. */
  primary: boolean;
  dreamSteps: VisionStep[]; token: string | null; top: TopState;
  onSave: (request: DailyEntryRequest) => void; onTopChanged: () => Promise<void>;
}>) {
  const { t } = useI18n();
  const [action, setAction] = useState(log.entry?.actionText ?? '');
  const [minutes, setMinutes] = useState(log.entry?.minutes?.toString() ?? '');
  const chosen = log.entry?.topStep ?? null;
  const suggested = log.suggestedStep;

  return (
    <Stack spacing={2}>
      <TextField size="small" fullWidth label={t('One action for today from the verse')} value={action}
        onChange={(event) => setAction(event.target.value)} />
      {!log.currentDreamId && (
        <Alert severity="info">
          {t('Choose a current dream to get a dream step here.')}{' '}
          <Link component={RouterLink} to="/dreams">{t('Dream & Goals')}</Link>
        </Alert>
      )}
      {log.currentDreamId && (
        <Stack spacing={1}>
          <Typography variant="subtitle2">{t('Next dream step for {dream}', { dream: log.currentDreamTitle ?? '' })}</Typography>
          <Typography variant="caption" color="text.secondary">{t('Not one of your top 3.')}</Typography>
          {chosen ? (
            <Typography variant="body2">{chosen.code} {chosen.title} · {chosen.goalTitle}</Typography>
          ) : suggested ? (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2">
                {t('Suggested')}: {suggested.code} {suggested.title} · {suggested.goalTitle}
                {log.suggestedPlanned === false && ` · ${t('Not planned for this week')}`}
              </Typography>
              <Button variant="secondary" onClick={() => onSave({ topStepId: suggested.id })}>{t('Use this step')}</Button>
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {t('No step is planned for this week. Plan one on Steps, or choose one below.')}
            </Typography>
          )}
          <TextField size="small" select label={t('Choose another step')} value=""
            onChange={(event) => onSave({ topStepId: Number(event.target.value) })}>
            {dreamSteps.map((step) => <MenuItem key={step.id} value={String(step.id)}>{step.code} {step.title}</MenuItem>)}
          </TextField>
          {chosen && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
              <Button variant="secondary" disabled={log.entry?.stepDone} onClick={() => onSave({ stepDone: true })}>
                {log.entry?.stepDone ? t('Step done') : t('Mark the step done')}
              </Button>
              <TextField size="small" type="number" label={t('Minutes on the dream')} value={minutes}
                slotProps={{ htmlInput: { min: 0, max: 1440 } }} onChange={(event) => setMinutes(event.target.value)} />
              <Button variant="secondary" disabled={minutes === ''} onClick={() => onSave({ minutes: Number(minutes) })}>
                {t('Save minutes')}
              </Button>
            </Stack>
          )}
        </Stack>
      )}
      {token && log.date === log.today && <TopThreePlan token={token} date={log.date} top={top} onChanged={onTopChanged} />}
      {/* V101 (FR-101-09): last, because saving the action closes the step. */}
      <Button variant={primary ? 'primary' : 'secondary'} disabled={!action.trim() || action.trim() === (log.entry?.actionText ?? '')}
        onClick={() => onSave({ actionText: action.trim() })}>{t('Save action')}</Button>
    </Stack>
  );
}

/**
 * V67 (GW-FR-05, D-67-1): Today's top 3 in the Plan step. The same list as on
 * Today, planned with the same dialog (a 4th item opens the Top 3 is full
 * choice); items chosen on Today are already here.
 */
function TopThreePlan({ token, date, top, onChanged }: Readonly<{
  token: string; date: string; top: TopState; onChanged: () => Promise<void>;
}>) {
  const { t } = useI18n();
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [error, setError] = useState('');

  async function openPlanner() {
    setError('');
    try {
      setPlan(await getDailyPlan(token, date));
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to load your day.'));
    }
  }

  return (
    <Stack spacing={1} component="section" aria-label={t("Today's top 3")}>
      <Typography variant="subtitle2">{t("Today's top 3")}</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {top && top.items.length === 0 && <Typography variant="body2" color="text.secondary">{t('No top 3 for today yet.')}</Typography>}
      {top && top.items.length > 0 && (
        <Box component="ol" sx={{ m: 0, pl: 3 }}>
          {top.items.map((item) => <li key={`${item.kind}-${item.id}`}><Typography variant="body2">{item.title}</Typography></li>)}
        </Box>
      )}
      <Box>
        <Button variant="secondary" onClick={() => void openPlanner()}>
          {top && top.items.length > 0 ? t('Change my top 3') : t('Plan my top 3')}
        </Button>
      </Box>
      {plan && (
        <PlanMyDayDialog date={date} groups={groupsOf(plan)} yesterdayFocus={plan.yesterdayFocus ?? []} dailyHours={plan.load?.dailyHours}
          onSave={async (items) => {
            await saveDailyFocus(token, date, items);
            await onChanged();
          }}
          onClose={() => setPlan(null)} />
      )}
    </Stack>
  );
}

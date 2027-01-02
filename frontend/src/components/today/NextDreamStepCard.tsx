import { useCallback, useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getNextDreamStep, saveDailyLog } from '../../api/growthApi';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyEntryRequest, NextDreamStep } from '../../types/growth';
import { failureText } from '../../utils/formErrors';
import { Button } from '../common/Button';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V69 (DC-FR-05, D-69-5, D-69-9): the current dream's next step, first on Today. The server picks it, the same as
 * in the Daily Log (BR-69-4). It is never one of the top 3 (BR-69-6). A card that cannot load stays away.
 */
export function NextDreamStepCard({ token, reloadOn, onChanged }: Readonly<{
  token: string;
  /** Anything that changes when the day is read again, so a step done elsewhere on the page leaves the card. */
  reloadOn: unknown;
  onChanged: () => void;
}>) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [next, setNext] = useState<NextDreamStep | null>(null);
  const [choosing, setChoosing] = useState<HTMLElement | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setNext(await getNextDreamStep(token));
    } catch {
      setNext(null);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load, reloadOn]);

  async function save(date: string, request: DailyEntryRequest): Promise<boolean> {
    setBusy(true);
    try {
      await saveDailyLog(token, date, request);
      await load();
      return true;
    } catch (failure) {
      showToast(failureText(failure, t('Unable to save this.')), { kind: 'error' });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function done(date: string, id: number, title: string) {
    if (!await save(date, { topStepId: id, stepDone: true })) return;
    onChanged();
    showToast(t('Step done: {title}', { title }), {
      untilPageChange: true,
      action: {
        label: t('Undo'),
        // The day still holds this step, so unticking puts its status back.
        onClick: () => void save(date, { stepDone: false }).then((undone) => undone && onChanged()),
      },
    });
  }

  // A shape that is not the answer asked for shows nothing.
  if (!next?.openSteps) return null;
  const { step } = next;

  return (
    <Card component="section" aria-labelledby="next-dream-step-heading" data-testid="next-dream-step" className="today-next">
      <CardContent className="today-next__content">
        {/* BRD 131 (FR-131-11): the highlighted recommendation. */}
        <span className="today-next__mark" aria-hidden="true"><Lightbulb size={ICON_SIZE.bar} /></span>
        <div className="today-next__text">
        <Typography id="next-dream-step-heading" variant="h6" component="h2">{t('Next dream step')}</Typography>
        {!next.dreamId && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            <Link component={RouterLink} to="/dreams">{t('Choose your current dream to see your next step.')}</Link>
          </Typography>
        )}
        {next.dreamId && !step && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            <Link component={RouterLink} to={`/dreams/${next.dreamId}`}>
              {next.hasSteps
                ? t('Every step of {dream} is done. Add the next step.', { dream: next.dreamTitle ?? '' })
                : t('{dream} has no steps yet. Add the first one.', { dream: next.dreamTitle ?? '' })}
            </Link>
          </Typography>
        )}
        {step && (
          <Box sx={{ mt: 1 }}>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>{step.code} {step.title}</Typography>
            <Typography variant="body2" color="text.secondary">{next.goalTitle} · {next.dreamTitle}</Typography>
            {!next.plannedThisWeek && !next.chosen && (
              <Typography variant="body2" color="text.secondary">{t('Not planned for this week')}</Typography>
            )}
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
              <Button variant="secondary" disabled={busy} onClick={() => void done(next.date, step.id, step.title)}>{t('Done')}</Button>
              <Button variant="text" disabled={busy} aria-haspopup="menu" onClick={(event) => setChoosing(event.currentTarget)}>
                {t('Choose another')}
              </Button>
            </Stack>
            <Menu anchorEl={choosing} open={choosing !== null} onClose={() => setChoosing(null)}>
              {next.openSteps.map((open) => (
                <MenuItem key={open.id} selected={open.id === step.id} sx={{ whiteSpace: 'normal' }} onClick={() => {
                  setChoosing(null);
                  void save(next.date, { topStepId: open.id });
                }}>
                  {open.code} {open.title} · {open.goalTitle}
                </MenuItem>
              ))}
            </Menu>
          </Box>
        )}
        </div>
      </CardContent>
    </Card>
  );
}

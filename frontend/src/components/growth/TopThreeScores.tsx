import { useCallback, useEffect, useId, useState } from 'react';
import Alert from '@mui/material/Alert';
import ButtonBase from '@mui/material/ButtonBase';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { ChevronDown } from 'lucide-react';
import { Link as RouterLink } from 'react-router';
import { getTopThree, scoreTopItem } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import { ICON_SIZE } from '../../design/sizes';
import type { FocusScoreRequest, TopItem, TopThree } from '../../types/growth';
import { ScaleButtons } from './ScaleButtons';

/**
 * V66 (GS-FR-15, GS-FR-17, BR-05): today's top 3 (the daily focus) scored for
 * diligence: was it the right thing, how well was it done (1 to 5), and was it
 * finished. Task diligence is right-thing items finished over right-thing
 * items, Monday to Sunday.
 *
 * V98 (FR-98-04): one line above the task list; its button opens the scores.
 */
export function TopThreeScores({ token }: { token: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<TopThree | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const scoresId = useId();

  const load = useCallback(async () => {
    try {
      setData(await getTopThree(token));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load your top 3.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function score(item: TopItem, change: Partial<FocusScoreRequest>) {
    if (!data) return;
    setError('');
    try {
      setData(await scoreTopItem(token, data.date, {
        kind: item.kind,
        itemId: item.id,
        rightThing: item.rightThing ?? null,
        quality: item.quality ?? null,
        finished: item.finished ?? null,
        ...change,
      }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  if (!data) return error ? <Alert severity="error">{error}</Alert> : null;

  return (
    <section aria-label={t("Today's top 3")}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="subtitle2" component="h2">{t("Today's top 3")}</Typography>
          <Typography variant="body2" color="text.secondary">
            {data.taskDiligencePercent == null
              ? t('Task diligence this week: not scored yet')
              : t('Task diligence this week: {percent}% ({finished} of {count} right things finished)', {
                percent: data.taskDiligencePercent, finished: data.rightThingFinished, count: data.rightThingCount,
              })}
          </Typography>
          {data.items.length === 0 ? (
            <Typography variant="body2">
              {t('No top 3 for today yet.')} <Link component={RouterLink} to="/today">{t('Plan my day on Today')}</Link>
            </Typography>
          ) : (
            <ButtonBase className="top-three-toggle" aria-expanded={open} aria-controls={scoresId} onClick={() => setOpen((current) => !current)}>
              {t(open ? 'Hide the scores' : 'Score today')}
              <ChevronDown size={ICON_SIZE.control} aria-hidden className={`filter-panel-chevron${open ? ' filter-panel-chevron--open' : ''}`} />
            </ButtonBase>
          )}
        </Stack>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
        {open && data.items.length > 0 && (
          <Stack component="ol" id={scoresId} spacing={2} sx={{ pl: 2, mt: 1, mb: 0 }}>
            {data.items.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>{item.title}</Typography>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 0.5, alignItems: { md: 'center' } }}>
                  <YesNo label={t('Right thing?')} value={item.rightThing} onChange={(value) => void score(item, { rightThing: value })} />
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="body2">{t('Quality')}</Typography>
                    <ScaleButtons label={t('Quality of {title}', { title: item.title })} min={1} max={5} value={item.quality}
                      onChange={(value) => void score(item, { quality: value })} />
                  </Stack>
                  <YesNo label={t('Finished?')} value={item.finished} onChange={(value) => void score(item, { finished: value })} />
                </Stack>
              </li>
            ))}
          </Stack>
        )}
    </section>
  );
}

function YesNo({ label, value, onChange }: { label: string; value?: boolean | null; onChange: (value: boolean) => void }) {
  const { t } = useI18n();
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Typography variant="body2">{label}</Typography>
      <ToggleButtonGroup exclusive size="small" aria-label={label} value={value ?? null}
        onChange={(_, next: boolean | null) => {
          if (next !== null) onChange(next);
        }}>
        <ToggleButton value={true}>{t('Yes')}</ToggleButton>
        <ToggleButton value={false}>{t('No')}</ToggleButton>
      </ToggleButtonGroup>
    </Stack>
  );
}

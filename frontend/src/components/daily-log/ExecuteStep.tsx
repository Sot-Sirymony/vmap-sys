import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { scoreTopItem } from '../../api/growthApi';
import { updateStepStatus } from '../../api/stepApi';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/I18nContext';
import type { FocusScoreRequest, TopItem, TopThree } from '../../types/growth';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { ScaleButtons } from '../growth/ScaleButtons';
import type { TopState } from './steps';

/**
 * V67 (GW-FR-05, BR-67-3): 4. Execute, optional. Each task of the top 3 gets
 * Right thing?, Quality and Finished?, saved as on Tasks; a step gets a Done
 * tick only. Nothing here changes whether the day is complete.
 */
export function ExecuteStep({ token, date, primary, top, onTop, onReload, onDone }: Readonly<{
  token: string; date: string;
  /** This step has the page's blue button. */
  primary: boolean;
  top: TopState;
  onTop: (top: TopThree) => void;
  onReload: () => Promise<void>;
  /** The person goes on to the next step, also when not everything is scored: this step is optional. */
  onDone: () => void;
}>) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [error, setError] = useState('');

  async function score(item: TopItem, change: Partial<FocusScoreRequest>) {
    setError('');
    try {
      onTop(await scoreTopItem(token, date, {
        kind: item.kind, itemId: item.id, rightThing: item.rightThing ?? null, quality: item.quality ?? null,
        finished: item.finished ?? null, ...change,
      }));
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to save.'));
    }
  }

  async function stepDone(item: TopItem, done: boolean) {
    setError('');
    const before = item.status;
    try {
      await updateStepStatus(token, item.id, done ? 'COMPLETED' : 'IN_PROGRESS');
      await onReload();
      if (done) {
        showToast(t('Step marked done.'), { duration: 5000, action: { label: t('Undo'), onClick: () => {
          void updateStepStatus(token, item.id, before === 'COMPLETED' ? 'IN_PROGRESS' : before).then(onReload);
        } } });
      }
    } catch (failure) {
      setError(failure instanceof Error ? t(failure.message) : t('Unable to save.'));
    }
  }

  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {t('Optional')}. {t('Was it the right thing, how well was it done, and is it finished?')}
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {top === null && <ErrorMessage message={t('Unable to load your top 3.')} onRetry={() => void onReload()} />}
      {top && top.items.length === 0 && <Typography variant="body2">{t('No top 3 for today. Add them in Plan.')}</Typography>}
      {top && top.items.length > 0 && (
        <Stack component="ol" spacing={2} sx={{ pl: 2, m: 0 }}>
          {top.items.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>{item.title}</Typography>
              {item.kind === 'STEP' ? (
                <FormControlLabel sx={{ minHeight: 44 }} label={t('Done')}
                  control={<Checkbox checked={item.status === 'COMPLETED'} onChange={(event) => void stepDone(item, event.target.checked)} />} />
              ) : (
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 0.5, alignItems: { md: 'center' } }}>
                  <YesNo label={t('Right thing?')} value={item.rightThing} onChange={(value) => void score(item, { rightThing: value })} />
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="body2">{t('Quality')}</Typography>
                    <ScaleButtons label={t('Quality of {title}', { title: item.title })} min={1} max={5} value={item.quality}
                      onChange={(value) => void score(item, { quality: value })} />
                  </Stack>
                  <YesNo label={t('Finished?')} value={item.finished} onChange={(value) => void score(item, { finished: value })} />
                </Stack>
              )}
            </li>
          ))}
        </Stack>
      )}
      {top && top.items.length > 0 && (
        <Box><Button variant={primary ? 'primary' : 'secondary'} onClick={onDone}>{t('Done scoring')}</Button></Box>
      )}
    </Stack>
  );
}

function YesNo({ label, value, onChange }: Readonly<{ label: string; value?: boolean | null; onChange: (value: boolean) => void }>) {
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

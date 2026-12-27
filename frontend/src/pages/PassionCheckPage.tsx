import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getPassionCheck, savePassionCheck } from '../api/growthApi';
import { WhenToUse } from '../components/growth/WhenToUse';
import { Button } from '../components/common/Button';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { PrivacyLine } from '../components/growth/PrivacyLine';
import { ScaleButtons } from '../components/growth/ScaleButtons';
import { useAuth } from '../context/AuthContext';
import { failed } from '../hooks/useArchiveUndo';
import { useFormDraft } from '../hooks/useFormDraft';
import { useI18n } from '../i18n/I18nContext';
import type { PassionCheck } from '../types/growth';
import { PageSection } from './PageSection';

/**
 * V66 (GS-FR-27, BR-15): once a week, how much energy the current dream gives
 * (1 to 5) and why it still matters. Two low weeks in a row suggest revisiting
 * the dream; nothing is changed for the user.
 */
export function PassionCheckPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [data, setData] = useState<PassionCheck | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [why, setWhy] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const unsaved = useFormDraft({ name: 'passion', id: data?.weekStart ?? null, open: Boolean(data?.currentDreamId), values: { energy, why },
    onRestore: (kept) => { setEnergy(kept.energy); setWhy(kept.why); } });

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      const next = await getPassionCheck(token);
      setData(next);
      setEnergy(next.thisWeek?.energy ?? null);
      setWhy(next.thisWeek?.whyMatters ?? '');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load the passion check.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!token || energy === null) return;
    setSaveError('');
    setSaved(false);
    const settled = unsaved.saving();
    try {
      setData(await savePassionCheck(token, energy, why.trim()));
      settled();
      setSaved(true);
    } catch (error) {
      setSaveError(failed(t('This check could not be saved.'), error));
    }
  }

  return (
    <PageSection title={t('Passion Check')} subtitle={t('Once a week: does your dream still give you energy?')}>
      <WhenToUse page="passion-check" />
      <PrivacyLine kind="plan" />
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!data && !loadError && <Loading />}
      {data && (
        <Stack spacing={2}>
          {data.revisitPrompt && (
            <Alert severity="warning">
              {t('Your energy has been low two weeks in a row. It may be time to revisit this dream: make it bolder, change it, or pause it.')}{' '}
              {data.currentDreamId && <Link component={RouterLink} to={`/dreams/${data.currentDreamId}`}>{t('Open the dream')}</Link>}
            </Alert>
          )}
          {!data.currentDreamId ? (
            <Alert severity="info">
              {t('Choose a current dream first.')} <Link component={RouterLink} to="/dreams">{t('Go to Dreams')}</Link>
            </Alert>
          ) : (
            <Card>
              <CardContent>
                <Typography variant="subtitle1" component="h2">{data.currentDreamTitle}</Typography>
                {data.currentDreamWhy && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {t('Why you said it matters')}: {data.currentDreamWhy}
                  </Typography>
                )}
                {unsaved.offered && <Box sx={{ mt: 2 }}><DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} /></Box>}
                <Typography variant="body1" sx={{ mt: 2 }}>
                  {t('Week of {date}: how much energy does this dream give you? (1 = none, 5 = a lot)', { date: data.weekStart })}
                </Typography>
                <ScaleButtons label={t('Energy from this dream')} min={1} max={5} value={energy} onChange={setEnergy} />
                <TextField multiline minRows={2} fullWidth sx={{ mt: 2 }} label={t('Why it still matters (or not)')}
                  value={why} onChange={(event) => setWhy(event.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
                {saveError && <Alert severity="error" sx={{ mt: 2 }}>{saveError}</Alert>}
                <Stack direction="row" spacing={2} sx={{ mt: 2, alignItems: 'center' }}>
                  <Button onClick={() => void save()} disabled={energy === null}>
                    {data.thisWeek ? t('Update this week') : t('Save this week')}
                  </Button>
                  {saved && <Typography variant="body2" role="status">{t('Saved.')}</Typography>}
                </Stack>
              </CardContent>
            </Card>
          )}
          {data.history.length > 0 && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle1" component="h2">{t('Earlier weeks')}</Typography>
                <Stack component="ul" spacing={0.5} sx={{ pl: 2, m: 0 }}>
                  {data.history.map((check) => (
                    <li key={check.id}>
                      <Typography variant="body2">
                        {t('Week of {date}: energy {energy} of 5', { date: check.weekStart, energy: check.energy })}
                        {check.whyMatters ? ` · ${check.whyMatters}` : ''}
                      </Typography>
                    </li>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          )}
        </Stack>
      )}
    </PageSection>
  );
}

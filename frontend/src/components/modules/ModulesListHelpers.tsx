import { useEffect, useState } from 'react';
import { aiOnFor } from '../ai/aiFocus';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { getAiStatus } from '../../api/aiApi';
import { getModuleJourney, suggestNextModule } from '../../api/aiModuleApi';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { ModuleJourney, ModuleNext, ModuleStage } from '../../types/vision';
import { Button } from '../common/Button';
import { SuggestionRating } from '../ai/SuggestionRating';

const STAGE_LABELS: Record<ModuleStage, string> = { BREAK_CHAINS: 'Break barriers', BOOST: 'Build momentum', LAUNCH: 'Launch' };

/**
 * V15 (AH-FR-13), V107 (FR-107-29): with AI on, why this lesson is the next one, from the participant's own data. The
 * server never names a lesson that is locked or done.
 */
export function WhyThisOne({ token }: Readonly<{ token: string }>) {
  const { language } = useI18n();
  const [aiOn, setAiOn] = useState(false);
  const [next, setNext] = useState<ModuleNext | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAiStatus(token).then((status) => setAiOn(aiOnFor(status, 'MODULES'))).catch(() => setAiOn(false));
  }, [token]);

  if (!aiOn) return null;

  async function ask() {
    setBusy(true);
    setError('');
    try {
      setNext(await suggestNextModule(token, language));
    } catch (askError) {
      setError(askError instanceof Error ? tr(askError.message) : tr('AI help is temporarily unavailable.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box component="section" aria-label={tr('Why this one?')} sx={{ flexBasis: next || error ? '100%' : undefined }}>
      {!next && (
        <Button variant="text" disabled={busy} onClick={() => void ask()}>
          {busy ? tr('The Dream Coach is thinking…') : tr('Why this one?')}
        </Button>
      )}
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      {next && (
        <Box aria-live="polite" sx={{ display: 'grid', gap: 1 }}>
          <Chip size="small" label={tr('AI suggestion')} sx={{ justifySelf: 'start' }} />
          <Typography variant="body2">{next.title ? `${next.title}: ${next.reason}` : next.reason}</Typography>
          <SuggestionRating token={token} requestId={next.requestId} />
        </Box>
      )}
    </Box>
  );
}

/** V15 (AH-FR-15): how far the participant has come. A summary of their own data, with no AI. */
export function JourneyCard({ token }: Readonly<{ token: string }>) {
  const { language } = useI18n();
  const [journey, setJourney] = useState<ModuleJourney | null>(null);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      setJourney(await getModuleJourney(token, language));
    } catch (loadError) {
      setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load your journey.'));
    }
  }

  const changes = journey?.chains.filter((chain) => chain.latest !== chain.first) ?? [];

  return (
    <Box component="section" aria-label={tr('How far have I come')}>
      <Button variant="secondary" onClick={() => void load()}>{tr('How far have I come?')}</Button>
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      {journey && (
        <Card variant="outlined" sx={{ mt: 1 }} aria-live="polite">
          <CardContent sx={{ display: 'grid', gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {tr('{done} of {total} modules done', { done: journey.done, total: journey.total })}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {journey.stages.map((stage) => (
                <li key={stage.stage}>
                  <Typography variant="body2">
                    {tr('{stage}: {done} of {total}', { stage: tr(STAGE_LABELS[stage.stage]), done: stage.done, total: stage.total })}
                  </Typography>
                </li>
              ))}
            </Box>
            {journey.assessments < 2 && (
              <Typography variant="body2" color="text.secondary">
                {journey.assessments === 0
                  ? tr('Take the assessment to see how your barriers change.')
                  : tr('Retake the assessment later to see how your barriers change.')}
              </Typography>
            )}
            {journey.assessments >= 2 && changes.length === 0 && (
              <Typography variant="body2">{tr('Your barrier scores are the same as at your first assessment.')}</Typography>
            )}
            {changes.length > 0 && (
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {changes.map((chain) => (
                  <li key={chain.key}>
                    <Typography variant="body2">
                      {tr('{label}: {first} to {latest} of 5', { label: tr(chain.label), first: chain.first, latest: chain.latest })}
                    </Typography>
                  </li>
                ))}
              </Box>
            )}
            <Typography variant="body2">
              {journey.nextStage
                ? tr('Next stage to finish: {stage}', { stage: tr(STAGE_LABELS[journey.nextStage]) })
                : tr('You have finished every stage.')}
            </Typography>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}

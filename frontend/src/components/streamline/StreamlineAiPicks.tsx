import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { pickStreamlineCandidates } from '../../api/streamlineApi';
import { currentLanguage, tr } from '../../i18n/translate';
import { surface } from '../../design/surface';
import type { StreamlinePick } from '../../types/streamline';
import { AiFailed, AiLeftLine, AiStateLine } from '../ai/AiStateLine';
import { aiFailureText, useAiOfferHidden, useAiState } from '../ai/aiState';
import { Button } from '../common/Button';
import { StreamlineSizeWords } from './StreamlineSizeWords';

/**
 * V30 (D-30-4, SA-FR-01): AI reads the user's open goals and steps and suggests
 * the ones a Streamline review would help most, best first. Suggestions only:
 * nothing starts until the user chooses Start review.
 */
export function StreamlineAiPicks({ token, onStart }: { token: string; onStart: (pick: StreamlinePick) => void }) {
  const aiState = useAiState(token);
  const [offerHidden] = useAiOfferHidden();
  const [picks, setPicks] = useState<StreamlinePick[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function ask() {
    setBusy(true);
    setError('');
    try {
      setPicks((await pickStreamlineCandidates(token, currentLanguage())).candidates);
    } catch (askError) {
      setError(aiFailureText(askError));
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  // V113 (FR-113-13): with AI switched off, or not wanted, there is no card at all.
  const reason = aiState.status?.reason;
  if (!aiState.known || reason === 'OFF' || (reason === 'NO_CONSENT' && offerHidden)) return null;

  return (
    <Box component="section" aria-label={tr('AI picks')} sx={{ ...surface('card'), display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="h3">{tr('AI picks')}</Typography>
        {aiState.ready && (
          <Button variant="secondary" disabled={busy} onClick={() => void ask()}>
            {busy ? tr('Thinking…') : picks ? tr('Ask again') : tr('Ask AI which to streamline')}
          </Button>
        )}
      </Box>
      <AiStateLine token={token} state={aiState} />
      <AiLeftLine status={aiState.status} />
      {error && aiState.ready && <AiFailed message={error} onRetry={() => void ask()} busy={busy} />}
      {picks && picks.length === 0 && (
        <Typography variant="body2">{tr('Nothing stands out right now. Your open goals and steps look lean.')}</Typography>
      )}
      {picks?.map((pick, index) => (
        <Box key={`${pick.anchorType}-${pick.anchorId}`} sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 0.5 }}
          aria-label={tr('AI pick {rank}: {title}', { rank: index + 1, title: pick.title })}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>#{index + 1}</Typography>
            <Chip size="small" variant="outlined" label={pick.anchorType === 'GOAL' ? tr('Goal') : tr('Step')} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{pick.code} · {pick.title}</Typography>
          </Box>
          {pick.reason && <Typography variant="body2">{pick.reason}</Typography>}
          <StreamlineSizeWords sizes={pick.size} />
          <Box>
            <Button variant="secondary" onClick={() => onStart(pick)}>{tr('Start review')}</Button>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

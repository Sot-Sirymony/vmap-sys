import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { getSavedStreamlineSuggestions, suggestStreamline } from '../../api/streamlineApi';
import { surface } from '../../design/surface';
import { currentLanguage, tr } from '../../i18n/translate';
import type { StreamlineSuggestion } from '../../types/streamline';
import { AiFailed, AiLeftLine, AiStateLine } from '../ai/AiStateLine';
import { aiFailureText, useAiState } from '../ai/aiState';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';

/** V82: Boil it down's AI cards are saved as "stage 0" (FR-82-30). */
export const GROUND_STAGE = 0;

/**
 * V82 (FR-82-28 to FR-82-30): Suggest beliefs to check (Part 2) or Suggest
 * parts (Part 3). Nothing is added until the user picks a card; a belief is
 * added as Not sure and a part without a cost. When AI cannot run, the stage
 * says why and works fully without it.
 */
export function GroundSuggestions({ token, reviewId, kind, onAdd }: {
  token: string;
  reviewId: number;
  kind: 'BELIEF' | 'PART';
  /** Adds the card's text; resolves true once saved. */
  onAdd: (card: StreamlineSuggestion) => Promise<boolean>;
}) {
  const aiState = useAiState(token);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [cards, setCards] = useState<StreamlineSuggestion[] | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    setLoadFailed(false);
    // D-32-1: saved cards show at once, with no new request.
    getSavedStreamlineSuggestions(token, reviewId, GROUND_STAGE)
      .then((saved) => current && saved && setCards(saved.suggestions))
      .catch(() => current && setLoadFailed(true));
    return () => {
      current = false;
    };
  }, [token, reviewId, attempt]);

  async function ask() {
    setBusy(true);
    setError('');
    try {
      setCards((await suggestStreamline(token, reviewId, GROUND_STAGE, currentLanguage())).suggestions);
      setHidden([]);
    } catch (failure) {
      setError(aiFailureText(failure));
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  const label = kind === 'BELIEF' ? tr('Suggest beliefs to check') : tr('Suggest parts');
  const shown = (cards ?? []).filter((card) => card.action === kind && !hidden.includes(card.detail));
  // Saved cards can still be added while AI cannot be used.
  if (!aiState.ready && shown.length === 0 && !loadFailed) {
    return <AiStateLine token={token} state={aiState} />;
  }
  return (
    <Box sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 1 }} role="region" aria-label={label}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="body2">
          {kind === 'BELIEF'
            ? tr('AI can suggest beliefs worth checking. Each one arrives as Not sure: only you can check a fact.')
            : tr('AI can suggest what this is made of. You type the costs.')}
        </Typography>
        {aiState.ready && <Button variant="secondary" disabled={busy} onClick={() => void ask()}>{busy ? tr('Thinking…') : label}</Button>}
      </Box>
      <AiStateLine token={token} state={aiState} />
      <AiLeftLine status={aiState.status} />
      {loadFailed && <ErrorMessage message={tr('Saved suggestions could not be loaded.')} tryAgain onRetry={() => setAttempt((current) => current + 1)} />}
      {error && aiState.ready && <AiFailed message={error} onRetry={() => void ask()} busy={busy} />}
      {cards && shown.length === 0 && <Typography variant="body2">{tr('No suggestions left.')}</Typography>}
      {shown.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}>
          {shown.map((card) => (
            <Box component="li" key={card.detail} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }} data-testid="ground-suggestion">
              <Typography variant="body2" sx={{ flex: '1 1 220px' }}>
                {card.detail}
                {kind === 'BELIEF' && <Typography component="span" variant="caption" sx={{ color: 'var(--text-secondary)' }}> · {tr('Not sure')}</Typography>}
                {card.code && <Typography component="span" variant="caption" sx={{ color: 'var(--text-secondary)' }}> · {card.code}</Typography>}
              </Typography>
              <Button variant="text" aria-label={tr('Add "{text}"', { text: card.detail })}
                onClick={() => void onAdd(card).then((saved) => saved && setHidden((current) => [...current, card.detail]))}>{tr('Add')}</Button>
              <Button variant="text" aria-label={tr('Not this one: "{text}"', { text: card.detail })}
                onClick={() => setHidden((current) => [...current, card.detail])}>{tr('Not this one')}</Button>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

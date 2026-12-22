import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { getAiStatus } from '../../api/aiApi';
import { getSavedStreamlineSuggestions, suggestStreamline } from '../../api/streamlineApi';
import { surface } from '../../design/surface';
import { currentLanguage, tr } from '../../i18n/translate';
import type { StreamlineSuggestion } from '../../types/streamline';
import type { AiStatus } from '../../types/vision';
import { Button } from '../common/Button';
import { aiUnavailableMessage } from './StreamlineSuggestionsPanel';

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
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [cards, setCards] = useState<StreamlineSuggestion[] | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    getAiStatus(token).then((loaded) => current && setStatus(loaded)).catch(() => current && setStatus(null));
    // D-32-1: saved cards show at once, with no new request.
    getSavedStreamlineSuggestions(token, reviewId, GROUND_STAGE)
      .then((saved) => current && saved && setCards(saved.suggestions))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [token, reviewId]);

  async function ask() {
    setBusy(true);
    setError('');
    try {
      setCards((await suggestStreamline(token, reviewId, GROUND_STAGE, currentLanguage())).suggestions);
      setHidden([]);
    } catch (failure) {
      setError(failure instanceof Error ? tr(failure.message) : tr('AI help is temporarily unavailable.'));
    } finally {
      setBusy(false);
    }
  }

  const label = kind === 'BELIEF' ? tr('Suggest beliefs to check') : tr('Suggest parts');
  const shown = (cards ?? []).filter((card) => card.action === kind && !hidden.includes(card.detail));
  if (status && !status.available) {
    return <Alert severity="info" data-testid="ground-ai-off">{aiUnavailableMessage(status.reason)}</Alert>;
  }
  return (
    <Box sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 1 }} role="region" aria-label={label}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="body2">
          {kind === 'BELIEF'
            ? tr('AI can suggest beliefs worth checking. Each one arrives as Not sure: only you can check a fact.')
            : tr('AI can suggest what this is made of. You type the costs.')}
        </Typography>
        <Button variant="secondary" disabled={busy || !status} onClick={() => void ask()}>{busy ? tr('Thinking…') : label}</Button>
      </Box>
      {error && <Alert severity="warning">{error}</Alert>}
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

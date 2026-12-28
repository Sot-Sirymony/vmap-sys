import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import type { ChainScoreKey } from '../../types/vision';
import { CHAIN_LABELS } from '../../utils/chains';

/**
 * V69 (DC-FR-01, D-69-1, BR-69-1): a barrier's change since the first full check, with every score oldest first.
 * A high score means it holds the person back, so the words say that lower is better. Nothing shows before a
 * second take.
 */
export function ChainChange({ chainKey, history }: Readonly<{ chainKey: ChainScoreKey; history: readonly number[] }>) {
  const { t } = useI18n();
  if (history.length < 2) return null;
  const chain = t(CHAIN_LABELS[chainKey]);
  const first = history[0];
  const latest = history[history.length - 1];
  const values = { chain, first, latest, n: Math.abs(latest - first) };
  let line = t('{chain}: {latest} · Same as your first check.', values);
  if (latest < first) line = t('{chain}: {first} → {latest} · {n} points lower. This barrier is losing its hold.', values);
  if (latest > first) line = t('{chain}: {first} → {latest} · {n} points higher. Worth a look in your plan.', values);

  return (
    <Box>
      <Typography variant="body2">{line}</Typography>
      {/* DC-NFR-03: the row of scores has its words for a screen reader. */}
      <Typography variant="caption" color="text.secondary" role="img" aria-label={`${chain}: ${history.join(', ')}`} component="p">
        {history.join(' · ')}
      </Typography>
    </Box>
  );
}

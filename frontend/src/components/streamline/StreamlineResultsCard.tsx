import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { getParticipantStreamlineResults, getStreamlineResults } from '../../api/streamlineApi';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import { ErrorMessage } from '../common/ErrorMessage';
import type { StreamlineResults } from '../../types/streamline';
import { hours } from './streamlineLabels';

/**
 * V45 (FR-45-03, FR-45-04): what completed Streamline reviews achieved. A result
 * is fixed 90 days after a review is completed; until then its figures can still
 * change. "Estimated hours removed" is never called time saved.
 */
export function StreamlineResultsCard({ token, participantId }: { token: string; participantId?: number }) {
  const [results, setResults] = useState<StreamlineResults | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const load = participantId === undefined ? getStreamlineResults(token) : getParticipantStreamlineResults(token, participantId);
    load.then((found) => { setResults(found); setFailed(false); }).catch(() => setFailed(true));
  }, [token, participantId, attempt]);

  // V104 (FR-104-22): the coach is told; the person's own page stays as quiet as before.
  if (failed && participantId !== undefined) {
    return <ErrorMessage message={tr('Streamline results could not be loaded.')} tryAgain onRetry={() => setAttempt((current) => current + 1)} />;
  }

  if (!results || results.completed === 0) return null;
  const figures: [string, string][] = [
    [tr('Reviews completed'), String(results.completed)],
    [tr('Items removed'), tr('{net} ({cut} cut, {back} brought back)', { net: results.netRemoved, cut: results.cut, back: results.broughtBack })],
    [tr('Estimated hours removed'), hours(results.hoursRemoved)],
    [tr('After 90 days'), tr('{faster} faster · {slower} slower · {same} the same · {noData} not enough data',
      { faster: results.faster, slower: results.slower, same: results.same, noData: results.noData })],
  ];
  // V82 (FR-82-23): only once a new answer from Boil it down has been tried.
  if ((results.optionsTried ?? 0) > 0) {
    figures.push([tr('New answers tried'), tr('{tried} tried · {finished} tests finished', { tried: results.optionsTried ?? 0, finished: results.testsFinished ?? 0 })]);
  }
  return (
    <Box component="section" aria-label={participantId === undefined ? tr('Your Streamline results') : tr('Streamline results')}
      sx={{ ...surface('card'), display: 'grid', gap: 1.5 }}>
      <Typography variant="h2">{participantId === undefined ? tr('Your Streamline results') : tr('Streamline results')}</Typography>
      <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1 }}>
        {figures.map(([label, value]) => (
          <Box key={label} sx={{ ...surface('inset'), p: 1.25 }}>
            <Typography component="dt" variant="caption" sx={{ color: 'var(--text-secondary)' }}>{label}</Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>{value}</Typography>
          </Box>
        ))}
      </Box>
      {results.pending > 0 && (
        <Alert severity="info">
          {tr('{count} of these reviews finished less than 90 days ago. Their figures can still change, and faster or slower is shown once 90 days have passed.', { count: results.pending })}
        </Alert>
      )}
    </Box>
  );
}

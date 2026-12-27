import { useEffect, useState } from 'react';
import { PlaceLink } from '../in-place/PlaceLink';
import { aiOnFor } from '../ai/aiFocus';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { getAiStatus } from '../../api/aiApi';
import { communicationHelp, getDraftPriority } from '../../api/communicationHelpApi';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { RankedMessage } from '../../types/vision';
import { Button } from '../common/Button';
import { SuggestionRating } from '../ai/SuggestionRating';

function useAiOn(token: string) {
  const [aiOn, setAiOn] = useState(false);
  useEffect(() => {
    getAiStatus(token).then((status) => setAiOn(aiOnFor(status, 'COMMUNICATION'))).catch(() => setAiOn(false));
  }, [token]);
  return aiOn;
}

const SHOWN = 5;

/**
 * V15 (AH-FR-66): which draft to send first. The order is a rule: a blocked
 * linked task first, then the linked task's due date, then how long the draft
 * has waited. With AI, the top three also get a reason.
 */
export function DraftPriorityCard({ token }: Readonly<{ token: string }>) {
  const { language } = useI18n();
  const aiOn = useAiOn(token);
  const [ranking, setRanking] = useState<RankedMessage[] | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function rank() {
    setBusy(true);
    setError('');
    try {
      if (aiOn) {
        try {
          const answer = await communicationHelp(token, language, { mode: 'PRIORITISE' });
          setRanking(answer.ranking);
          setRequestId(answer.requestId);
          return;
        } catch {
          // Fall back to the rule order below.
        }
      }
      setRanking(await getDraftPriority(token));
      setRequestId(null);
    } catch (rankError) {
      setError(rankError instanceof Error ? tr(rankError.message) : tr('Unable to sort your messages.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box component="section" aria-label={tr('Which message first')} sx={{ mb: 2 }}>
      <Button variant="secondary" disabled={busy} onClick={() => void rank()}>
        {busy ? tr('Sorting…') : tr('Which message should I send first?')}
      </Button>
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      {ranking && (
        <Box aria-live="polite" sx={{ mt: 1 }}>
          {ranking.length === 0 && <Typography variant="body2" color="text.secondary">{tr('You have no draft messages.')}</Typography>}
          {ranking.length > 0 && (
            <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
              {ranking.slice(0, SHOWN).map((item) => (
                <li key={item.id}>
                  <Typography variant="body2">
                    {/* V109 (FR-109-24): each draft opens its message. */}
                    <PlaceLink to={`/communication?open=${item.id}`}><strong>{item.subject || tr('(no subject)')}</strong></PlaceLink>
                    {item.partnerName ? ` – ${item.partnerName}` : ''}
                    {item.taskBlocked ? `, ${tr('its task is blocked')}` : ''}
                    {item.taskDueDate ? `, ${tr('task due {date}', { date: item.taskDueDate })}` : ''}
                    {`, ${tr('waiting {days} day(s)', { days: item.daysWaiting })}`}
                  </Typography>
                  {item.reason && (
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Chip size="small" label={tr('AI suggestion')} />
                      <Typography variant="body2" color="text.secondary">{item.reason}</Typography>
                    </Box>
                  )}
                </li>
              ))}
            </Box>
          )}
          {!requestId && ranking.length > 0 && (
            <Typography variant="caption" color="text.secondary">
              {tr('Sorted with blocked tasks first, then by task due date, then by how long each draft has waited.')}
            </Typography>
          )}
          <SuggestionRating token={token} requestId={requestId} />
        </Box>
      )}
    </Box>
  );
}

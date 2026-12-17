import { useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { getStageHistory } from '../../api/growthApi';
import { tr } from '../../i18n/translate';
import type { StageHistory } from '../../types/growth';
import { PARTNER_STAGE_LABELS } from '../../utils/growthContent';

/**
 * V68 (GM-FR-07, D-68-3): when the partner moved from one stage to another,
 * newest first. Status changes inside one stage (Active to Completed) are not
 * stage changes, so they are not listed.
 */
export function StageHistoryCard({ token, partnerId, status }: { token: string; partnerId: number; status: string }) {
  const [history, setHistory] = useState<StageHistory | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    getStageHistory(token, partnerId)
      .then((data) => { if (current) { setHistory(data); setError(''); } })
      .catch((loadError) => { if (current) setError(loadError instanceof Error ? loadError.message : tr('Unable to load stage history.')); });
    return () => { current = false; };
    // The status is a dependency so a status change reloads the history.
  }, [token, partnerId, status]);

  return (
    <Card component="section" aria-label={tr('Stage history')}>
      <CardHeader title={tr('Stage history')} />
      <CardContent>
        {error && <Typography variant="body2" color="error">{error}</Typography>}
        {history && history.changes.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            {history.since
              ? tr('No stage changes since {date}.', { date: history.since.slice(0, 10) })
              : tr('No stage changes yet.')}
          </Typography>
        )}
        {history && history.changes.length > 0 && (
          <ul className="week-plan-list">
            {history.changes.map((change) => (
              <li key={change.changedAt}>
                <Typography variant="body2">
                  {tr('{date}: {from} → {to}', {
                    date: change.changedAt.slice(0, 10),
                    from: tr(PARTNER_STAGE_LABELS[change.fromStage]),
                    to: tr(PARTNER_STAGE_LABELS[change.toStage]),
                  })}
                </Typography>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { getCoachNextActions } from '../../api/followUpApi';
import { tr } from '../../i18n/translate';
import { ErrorMessage } from '../common/ErrorMessage';
import type { ReportPart } from './participant/types';
import type { CoachNextActions } from '../../types/vision';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { sourceSentence } from '../follow-ups/FollowUpSource';

/**
 * V44 (FR-34) — the participant's next actions, read-only for their coach:
 * how many obstacles and partners have no next action, and each follow-up
 * with what it acts on and its status. No convert, log or prompt controls,
 * and no links into the participant's own pages.
 */
export function CoachNextActionsCard({ token, participantId, onPart }: { token: string; participantId: number; onPart?: ReportPart }) {
  const [data, setData] = useState<CoachNextActions | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    getCoachNextActions(token, participantId)
      .then((found) => {
        setData(found);
        setFailed(false);
        onPart?.('nextActions', found.followUps.length === 0 && found.obstaclesWithoutNextAction === 0 && found.partnersWithoutNextAction === 0);
      })
      .catch(() => setFailed(true));
  }, [token, participantId, onPart, attempt]);

  if (failed) {
    return <ErrorMessage message={tr('Next actions could not be loaded.')} tryAgain onRetry={() => setAttempt((current) => current + 1)} />;
  }
  if (!data || (onPart && data.followUps.length === 0 && data.obstaclesWithoutNextAction === 0 && data.partnersWithoutNextAction === 0)) {
    return null;
  }
  const open = data.followUps.filter((row) => row.open);
  return (
    <Card data-testid="coach-next-actions">
      <CardHeader title={tr('Next actions')} subheader={tr('What the participant has planned for obstacles, partners and messages. Read-only.')} />
      <CardContent>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
          {data.obstaclesWithoutNextAction > 0 && (
            <span className="no-next-action">{tr('{n} open obstacles have no next action', { n: data.obstaclesWithoutNextAction })}</span>
          )}
          {data.partnersWithoutNextAction > 0 && (
            <span className="no-next-action">{tr('{n} partners need a follow-up', { n: data.partnersWithoutNextAction })}</span>
          )}
        </Box>
        {data.followUps.length === 0 ? (
          <Typography variant="body2">{tr('No next actions yet.')}</Typography>
        ) : (
          <>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              {tr('{open} open of {count} in all', { open: open.length, count: data.followUps.length })}
            </Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
              {data.followUps.slice(0, 20).map((row) => (
                <Box component="li" key={row.id}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.title}</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>
                    <span>{row.sourceType === 'REVIEW' ? tr('From a review') : sourceSentence(row)}</span>
                    <StatusBadge status={row.status} />
                    {row.date && <RelativeDate date={row.date} completed={row.status === 'COMPLETED'} />}
                  </Box>
                </Box>
              ))}
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );
}

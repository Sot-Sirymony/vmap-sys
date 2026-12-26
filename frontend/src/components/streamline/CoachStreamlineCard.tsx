import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { listParticipantStreamlineReviews } from '../../api/streamlineApi';
import { tr } from '../../i18n/translate';
import { ErrorMessage } from '../common/ErrorMessage';
import type { ReportPart } from '../coaching/participant/types';
import type { StreamlineListItem } from '../../types/streamline';
import { STAGE_NAMES, STATUS_LABELS } from './streamlineLabels';

/** V27 D-27-10: a participant's Streamline reviews, read-only, for their coach. */
export function CoachStreamlineCard({ token, userId, onPart, linkState }: { token: string; userId: number; onPart?: ReportPart; linkState?: unknown }) {
  const [reviews, setReviews] = useState<StreamlineListItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const names = STAGE_NAMES();

  useEffect(() => {
    listParticipantStreamlineReviews(token, userId)
      .then((found) => {
        setReviews(found);
        setFailed(false);
        onPart?.('streamline', found.length === 0);
      })
      .catch(() => setFailed(true));
  }, [token, userId, onPart, attempt]);

  if (failed) {
    return <ErrorMessage message={tr('Streamline reviews could not be loaded.')} tryAgain onRetry={() => setAttempt((current) => current + 1)} />;
  }

  if (!reviews || reviews.length === 0) return null;
  return (
    <Card>
      <CardHeader title={tr('Streamline reviews')} subheader={tr('How they trimmed their plan, read-only')} />
      <CardContent>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {reviews.map((review) => (
            <li key={review.id}>
              <Link to={`/coach/participants/${userId}/streamline/${review.id}`} state={linkState}>{review.anchorTitle}</Link>{' '}
              <Typography component="span" variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                {review.status === 'OPEN'
                  ? tr('Stage {number}: {name}', { number: review.currentStage, name: names[review.currentStage - 1] })
                  : STATUS_LABELS()[review.status]}
                {' · '}
                {tr('Steps {before} → {after} · {cut} cut · {back} brought back', { before: review.stepsBefore, after: review.stepsAfter, cut: review.deleted, back: review.addedBack })}
              </Typography>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

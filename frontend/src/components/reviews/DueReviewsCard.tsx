import { useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { listDueReviews } from '../../api/reviewApi';
import { tr } from '../../i18n/translate';
import type { DueReview, ReviewType } from '../../types/vision';
import { reviewTypeLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';

/**
 * V31 (DC-FR-50): reviews a dream's rhythm makes due. `type` shows only that
 * type's; `refreshKey` reloads the list after a review is saved.
 */
export function DueReviewsCard({ token, type, refreshKey, onStart }: Readonly<{
  token: string; type?: ReviewType; refreshKey: unknown; onStart: (review: DueReview) => void;
}>) {
  const [due, setDue] = useState<DueReview[]>([]);

  useEffect(() => {
    let cancelled = false;
    listDueReviews(token).then((next) => !cancelled && setDue(next ?? [])).catch(() => !cancelled && setDue([]));
    return () => {
      cancelled = true;
    };
  }, [token, refreshKey]);

  const shown = type ? due.filter((review) => review.reviewType === type) : due;
  if (shown.length === 0) return null;
  return (
    <Card sx={{ mb: 2 }} component="section" aria-label={tr('Reviews due')}>
      <CardContent>
        <strong>{tr('Reviews due')}</strong>
        <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
          {shown.map((review) => (
            <li key={`${review.dreamId}:${review.reviewType}`} style={{ marginBottom: 6 }}>
              {tr('{type} review of "{dream}"', { type: reviewTypeLabels[review.reviewType], dream: review.dreamTitle })}{' '}
              <Button variant="secondary" onClick={() => onStart(review)}>{tr('Start this review')}</Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

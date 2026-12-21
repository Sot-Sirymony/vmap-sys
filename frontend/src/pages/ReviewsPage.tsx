import { useEffect, useState } from 'react';
import { Link as RouterLink, Navigate, useSearchParams } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { listDreams } from '../api/dreamApi';
import { listReviews } from '../api/reviewApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { MonthlySummaryPanel } from '../components/growth/MonthlySummaryPanel';
import { WeeklySummaryPanel } from '../components/growth/WeeklySummaryPanel';
import { DueReviewsCard } from '../components/reviews/DueReviewsCard';
import { useGuidedReviews } from '../components/reviews/useGuidedReviews';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translate';
import type { Dream, Review } from '../types/vision';
import { PageSection } from './PageSection';
import { reviewDay } from './ReviewsHistoryPage';

const RECENT = 3;

/** One line of a past review: the first line of its summary, or of what moved. */
function firstLine(review: Review) {
  const text = review.summary || review.completedTasks || review.lessonsLearned || '';
  return text.split('\n').map((line) => line.trim()).find(Boolean) ?? '';
}

/**
 * V66 (GS-FR-30, GS-FR-31) and V81 (FR-81-23, FR-81-24, D-81-6): the weekly or
 * monthly review page: its summary, the reviews due, and the last three
 * reviews of its type, one line each, with a link to every past review.
 * `/reviews` without a type opens the past reviews page.
 */
export function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get('type');
  if (type !== 'WEEKLY' && type !== 'MONTHLY') {
    return <Navigate to={type ? `/reviews/history?type=${type}` : '/reviews/history'} replace />;
  }
  return <ReviewTypePage type={type} week={searchParams.get('week') ?? undefined}
    onWeekChange={(week) => setSearchParams({ type: 'WEEKLY', week })} />;
}

function ReviewTypePage({ type, week, onWeekChange }: Readonly<{
  type: 'WEEKLY' | 'MONTHLY'; week?: string; onWeekChange: (week: string) => void;
}>) {
  const { token } = useAuth();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [error, setError] = useState('');
  const [reloads, setReloads] = useState(0);
  const guided = useGuidedReviews({ token, reviews: reviews ?? [], dreams, onSaved: () => setReloads((count) => count + 1) });

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    listReviews(token)
      .then((next) => {
        if (!live) return;
        setReviews(next);
        setError('');
      })
      .catch((failure: unknown) => live && setError(failure instanceof Error ? tr(failure.message) : tr('Unable to load reviews.')));
    return () => {
      live = false;
    };
  }, [token, reloads]);

  useEffect(() => {
    if (!token) return;
    listDreams(token).then(setDreams).catch(() => setDreams([]));
  }, [token]);

  const recent = (reviews ?? [])
    .filter((review) => review.reviewType === type && !review.archived)
    .sort((a, b) => b.reviewDate.localeCompare(a.reviewDate))
    .slice(0, RECENT);
  const weekly = type === 'WEEKLY';

  return (
    <PageSection title={weekly ? tr('Weekly Review') : tr('Monthly Review')}
      subtitle={weekly ? tr('Look back at your week and choose next week\'s top 3.') : tr('Look back at your month and decide on each dream.')}>
      {token && weekly && (
        <WeeklySummaryPanel token={token} weekStart={week} onWeekChange={onWeekChange}
          onStartReview={(summary) => guided.startWeek(summary.weekStart)} />
      )}
      {token && !weekly && <MonthlySummaryPanel token={token} onStartReview={(summary) => guided.startMonth(summary.month)} />}
      {token && <DueReviewsCard token={token} type={type} refreshKey={reloads} onStart={(due) => guided.startDue(due)} />}
      {guided.dialogs}
      <Card component="section" aria-labelledby="recent-reviews-heading">
        <CardContent>
          <Typography id="recent-reviews-heading" variant="subtitle1" component="h2">
            {weekly ? tr('Your last weekly reviews') : tr('Your last monthly reviews')}
          </Typography>
          {error && <ErrorMessage message={error} onRetry={() => setReloads((count) => count + 1)} />}
          {!error && reviews === null && <Loading />}
          {reviews !== null && recent.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{tr('No reviews yet.')}</Typography>
          )}
          {recent.length > 0 && (
            <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1, p: 0 }}>
              {recent.map((review) => (
                <Box component="li" key={review.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', py: 0.5 }}>
                  <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>
                    <strong>{reviewDay(review)}</strong>
                    {' · '}{review.draft ? tr('Unfinished') : tr('Finished')}
                    {firstLine(review) ? ` · ${firstLine(review)}` : ''}
                  </Typography>
                  <Button variant="text" onClick={() => guided.open(review)}
                    aria-label={review.draft ? tr('Continue the review of {date}', { date: reviewDay(review) })
                      : tr('Open the review of {date}', { date: reviewDay(review) })}>
                    {review.draft ? tr('Continue') : tr('Open')}
                  </Button>
                </Box>
              ))}
            </Box>
          )}
          <Typography variant="body2" sx={{ mt: 1 }}>
            <Link component={RouterLink} to={`/reviews/history?type=${type}`}>{tr('Past reviews')}</Link>
          </Typography>
        </CardContent>
      </Card>
    </PageSection>
  );
}

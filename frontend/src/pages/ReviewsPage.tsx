import { useEffect, useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate, useSearchParams } from 'react-router';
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
import { PeriodReviewButton } from '../components/reviews/PeriodReviewButton';
import { reviewTime, reviewTimeOrder, usefulLine } from '../components/reviews/reviewTime';
import { useGuidedReviews } from '../components/reviews/useGuidedReviews';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translate';
import type { Dream, Review } from '../types/vision';
import { PageSection } from './PageSection';

const RECENT = 3;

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
  const navigate = useNavigate();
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
    .sort((a, b) => reviewTimeOrder(b).localeCompare(reviewTimeOrder(a)))
    .slice(0, RECENT);
  const weekly = type === 'WEEKLY';

  function reviewButton(of: 'WEEKLY' | 'MONTHLY', start: string) {
    return (
      <PeriodReviewButton type={of} start={start} reviews={reviews} onContinue={guided.open}
        onWrite={() => (of === 'WEEKLY' ? guided.startWeek(start) : guided.startMonth(start.slice(0, 7)))} />
    );
  }

  return (
    <PageSection title={weekly ? tr('Weekly Review') : tr('Monthly Review')}
      subtitle={weekly ? tr('Look back at your week and choose next week\'s top 3.') : tr('Look back at your month and decide on each dream.')}>
      {token && weekly && (
        <WeeklySummaryPanel token={token} weekStart={week} onWeekChange={onWeekChange}
          reviewAction={(start) => reviewButton('WEEKLY', start)} />
      )}
      {token && !weekly && <MonthlySummaryPanel token={token} reviewAction={(month) => reviewButton('MONTHLY', `${month}-01`)} />}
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
                    <strong>{reviewTime(review)}</strong>
                    {' · '}{review.draft ? tr('Unfinished') : tr('Finished')}
                    {usefulLine(review) ? ` · ${usefulLine(review)}` : ''}
                  </Typography>
                  {/* V108 (FR-108-12): a finished review opens for reading, an unfinished one in its form. */}
                  <Button variant="text" onClick={() => (review.draft ? guided.open(review) : navigate(`/reviews/${review.id}`))}
                    aria-label={review.draft ? tr('Continue the review of {date}', { date: reviewTime(review) })
                      : tr('Open the review of {date}', { date: reviewTime(review) })}>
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

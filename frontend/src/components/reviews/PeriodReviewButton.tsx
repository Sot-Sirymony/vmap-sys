import { useNavigate } from 'react-router';
import { tr } from '../../i18n/translate';
import type { Review } from '../../types/vision';
import { Button } from '../common/Button';
import { spanOf, spanWords } from './reviewTime';

type Period = 'WEEKLY' | 'MONTHLY';

/** V110 (FR-110-20): the review of a week or month: the unfinished one first, else the newest finished one. */
export function reviewOfPeriod(reviews: Review[], type: Period, start: string): Review | null {
  const written = reviews.filter((review) => review.reviewType === type && !review.archived && spanOf(review).start === start);
  return written.find((review) => review.draft) ?? written.sort((a, b) => b.id - a.id)[0] ?? null;
}

/** V110 (FR-110-20, D-110-4): the one button of the summary. It names the time shown and what it does. */
export function PeriodReviewButton({ type, start, reviews, onWrite, onContinue }: Readonly<{
  type: Period;
  /** The first day of the week or month shown. */
  start: string;
  /** Null until VMS knows which reviews exist. */
  reviews: Review[] | null;
  onWrite: () => void;
  onContinue: (review: Review) => void;
}>) {
  const navigate = useNavigate();
  const time = spanWords(spanOf({ reviewType: type, reviewDate: start, weekStart: type === 'WEEKLY' ? start : undefined }));
  const written = reviews && reviewOfPeriod(reviews, type, start);
  if (written?.draft) {
    return <Button onClick={() => onContinue(written)}>{tr('Continue the review of {date}', { date: time })}</Button>;
  }
  if (written) {
    return (
      <>
        <Button onClick={() => navigate(`/reviews/${written.id}`)}>{tr('Open the review of {date}', { date: time })}</Button>
        <Button variant="text" onClick={onWrite}>{tr('Write another')}</Button>
      </>
    );
  }
  return <Button disabled={reviews === null} onClick={onWrite}>{tr('Write the review of {date}', { date: time })}</Button>;
}

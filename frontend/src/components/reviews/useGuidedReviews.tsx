import { useState } from 'react';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { DueReview, Dream, Review } from '../../types/vision';
import { GuidedMonthlyReview } from './GuidedMonthlyReview';
import { GuidedWeeklyReview } from './GuidedWeeklyReview';
import { draftOfMonth, monthOf } from './monthlyReviewModel';
import { draftOfWeek, localToday, mondayOf } from './weeklyReviewModel';

type Open = { existing: Review | null; dreamId?: number; areaId?: number };

/**
 * V81 (FR-81-08, FR-81-17, FR-81-25): the guided weekly and monthly reviews,
 * shared by the review pages and the past reviews page. A new review of a
 * period continues that period's unfinished one; any saved weekly or monthly
 * review, old or new, opens in its guided review.
 */
export function useGuidedReviews({ token, reviews, dreams, onSaved }: {
  token: string | null;
  reviews: Review[];
  dreams: Dream[];
  onSaved: () => void;
}) {
  const [week, setWeek] = useState<(Open & { weekStart: string }) | null>(null);
  const [month, setMonth] = useState<(Open & { month: string }) | null>(null);

  const { showToast } = useOptionalToast();

  /** V110 (FR-110-19): a review saved unfinished says where to go on with it. */
  function saved(review: Review, finished: boolean, quietly = false) {
    if (!finished && !quietly) {
      showToast(review.reviewType === 'WEEKLY' ? tr('Your review is saved, not finished. Continue it on Weekly Review or in Past reviews.')
        : tr('Your review is saved, not finished. Continue it on Monthly Review or in Past reviews.'));
    }
    onSaved();
  }

  function startWeek(weekStart: string, dreamId?: number) {
    const areaId = dreams.find((dream) => dream.id === dreamId)?.visionAreaId;
    setWeek({ weekStart, existing: draftOfWeek(reviews, weekStart), dreamId, areaId });
  }

  function startMonth(monthKey: string, dreamId?: number) {
    const areaId = dreams.find((dream) => dream.id === dreamId)?.visionAreaId;
    setMonth({ month: monthKey, existing: draftOfMonth(reviews, monthKey), dreamId, areaId });
  }

  /** DC-FR-50: a review a dream's rhythm makes due, for this week or month. False for other types. */
  function startDue(due: DueReview) {
    if (due.reviewType === 'WEEKLY') {
      startWeek(mondayOf(localToday()), due.dreamId);
      return true;
    }
    if (due.reviewType === 'MONTHLY') {
      startMonth(localToday().slice(0, 7), due.dreamId);
      return true;
    }
    return false;
  }

  /** Opens a saved weekly or monthly review; false for other types. */
  function open(review: Review) {
    if (review.reviewType === 'WEEKLY') {
      setWeek({ weekStart: review.weekStart ?? mondayOf(review.reviewDate), existing: review });
      return true;
    }
    if (review.reviewType === 'MONTHLY') {
      setMonth({ month: monthOf(review), existing: review });
      return true;
    }
    return false;
  }

  const dialogs = token ? (
    <>
      {week && (
        <GuidedWeeklyReview token={token} weekStart={week.weekStart} existing={week.existing}
          relatedDreamId={week.dreamId} relatedVisionAreaId={week.areaId}
          onClose={() => setWeek(null)}
          onSaved={(review, finished, quietly) => {
            setWeek(null);
            saved(review, finished, quietly);
          }} />
      )}
      {month && (
        <GuidedMonthlyReview token={token} month={month.month} existing={month.existing}
          relatedDreamId={month.dreamId} relatedVisionAreaId={month.areaId}
          onClose={() => setMonth(null)}
          onSaved={(review, finished, quietly) => {
            setMonth(null);
            saved(review, finished, quietly);
          }} />
      )}
    </>
  ) : null;

  return { startWeek, startMonth, startDue, open, dialogs };
}

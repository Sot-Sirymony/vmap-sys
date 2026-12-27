import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate, useParams } from 'react-router';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listVerses } from '../api/growthApi';
import { getReview } from '../api/reviewApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { isMissing } from '../components/common/MissingRecord';
import { codesIn, ReviewReading, type RecordPaths } from '../components/reviews/ReviewReading';
import { reviewTime } from '../components/reviews/reviewTime';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import type { Review } from '../types/vision';
import { reviewTypeLabels } from '../utils/enumLabels';
import { PageSection } from './PageSection';

/** Only the lists its codes need; without them the review reads the same, only without links. */
async function pathsOf(token: string, codes: string[]): Promise<RecordPaths> {
  const has = (letter: string) => codes.some((code) => code.startsWith(`${letter}-`));
  const none = Promise.resolve([] as { id: number; code: string }[]);
  const [dreams, goals, steps, tasks] = await Promise.all([
    has('D') ? listDreams(token) : none, has('G') ? listGoals(token) : none, has('S') ? listSteps(token) : none, has('T') ? listTasks(token) : none,
  ]);
  const entries = (items: { id: number; code: string }[], path: string) => items.map(({ id, code }) => [code, `${path}${id}`] as const);
  return new Map([...entries(dreams, '/dreams/'), ...entries(goals, '/goals/'), ...entries(steps, '/steps?open='), ...entries(tasks, '/tasks?open=')]);
}

/** V108 (FR-108-12 to FR-108-14): one review to read, at an address of its own. Change leads to its form. */
export function ReviewReadPage() {
  const id = Number(useParams().reviewId);
  const { token } = useAuth();
  const navigate = useNavigate();
  const [review, setReview] = useState<Review | null>(null);
  const [problem, setProblem] = useState('');
  const [missing, setMissing] = useState(false);
  const [paths, setPaths] = useState<RecordPaths>(new Map());
  const [verse, setVerse] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setProblem('');
    try {
      const next = await getReview(token, id);
      setReview(next);
      const codes = codesIn(next);
      if (codes.length > 0) pathsOf(token, codes).then(setPaths).catch(() => undefined);
      if (next.topVerseId) {
        listVerses(token).then((verses) => {
          const found = verses.find((item) => item.id === next.topVerseId);
          if (found) setVerse(`${found.reference}: ${found.verseText}`);
        }).catch(() => undefined);
      }
    } catch (error) {
      if (isMissing(error)) setMissing(true);
      else setProblem(error instanceof Error ? tr(error.message) : tr('Unable to load this review.'));
    }
  }, [token, id]);

  useEffect(() => {
    void load();
  }, [load]);

  // V110 (FR-110-05): the list opens and says that the review is gone.
  if (missing) return <Navigate to="/reviews/history" replace state={{ missingReview: true }} />;

  const back = <Link component={RouterLink} to="/reviews/history" className="no-print">{tr('All past reviews')}</Link>;
  if (!review) {
    return (
      <PageSection title={tr('Review')} subtitle="">
        {problem ? <ErrorMessage message={problem} tryAgain onRetry={() => void load()} /> : <Loading />}
        <Box>{back}</Box>
      </PageSection>
    );
  }
  return (
    <PageSection
      title={tr('{type} review: {time}', { type: tr(reviewTypeLabels[review.reviewType]), time: reviewTime(review) })}
      subtitle={tr('Written on {date}', { date: formatDate(new Date(review.reviewDate), { year: true }) })}
      actions={(
        <>
          <Button variant="secondary" onClick={() => window.print()}>{tr('Print')}</Button>
          {!review.archived && <Button onClick={() => navigate(`/reviews/history?edit=${review.id}`)}>{tr('Change this review')}</Button>}
        </>
      )}
    >
      {(review.draft || review.archived || review.letterRank) && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          {review.draft && <Chip size="small" label={tr('Unfinished')} />}
          {review.archived && <Chip size="small" label={tr('Archived')} />}
          {review.letterRank && <Typography variant="body2">{tr('Rank')}: {review.letterRank}</Typography>}
        </Box>
      )}
      <ReviewReading review={review} paths={paths} verse={verse} />
      <Box>{back}</Box>
    </PageSection>
  );
}

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { dismissStreamlineCandidates, listStreamlineCandidates, listStreamlineReviews, startStreamlineReview } from '../api/streamlineApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { CANDIDATE_REASONS, STAGE_NAMES } from '../components/streamline/streamlineLabels';
import { RepeatingTasksCard } from '../components/streamline/RepeatingTasksCard';
import { StreamlineReportCard } from '../components/streamline/StreamlineReportCard';
import { StreamlineResultsCard } from '../components/streamline/StreamlineResultsCard';
import { StreamlineAiPicks } from '../components/streamline/StreamlineAiPicks';
import { useAuth } from '../context/AuthContext';
import { surface } from '../design/surface';
import { tr } from '../i18n/translate';
import type { StreamlineCandidate, StreamlineListItem, StreamlineOrigin } from '../types/streamline';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';

// V32 D-32-12: dismissals were kept in the browser before V32; they move to the server once.
const DISMISS_KEY = 'vms-streamline-dismissed';
const OLD_DISMISS_DAYS = 30;

function oldDismissals(): Record<string, number> {
  try {
    const stored = JSON.parse(localStorage.getItem(DISMISS_KEY) ?? '{}') as Record<string, number>;
    const cutoff = Date.now() - OLD_DISMISS_DAYS * 24 * 3600 * 1000;
    return Object.fromEntries(Object.entries(stored).filter(([, at]) => at > cutoff));
  } catch {
    return {};
  }
}

function forgetOldDismissals() {
  try {
    localStorage.removeItem(DISMISS_KEY);
  } catch {
    // Storage unavailable: nothing to move.
  }
}

const keyOf = (candidate: StreamlineCandidate) => `${candidate.anchorType}-${candidate.anchorId}`;

/**
 * The suggestion cards (§6.2), shared by this page and the dashboard card.
 * V32 D-32-12: "Not now" is saved on the server for 90 days, so it holds on
 * every device; the server already leaves dismissed candidates out.
 */
export function StreamlineCandidates({ token, candidates, onStart, limit, title }: {
  token: string | null;
  candidates: StreamlineCandidate[];
  onStart: (candidate: StreamlineCandidate) => void;
  limit?: number;
  title?: string;
}) {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set(Object.keys(oldDismissals())));
  const reasons = CANDIDATE_REASONS();

  // The one-time move: old browser dismissals for candidates still shown are saved with their rule, then removed.
  useEffect(() => {
    const old = oldDismissals();
    if (!token || candidates.length === 0 || Object.keys(old).length === 0) return;
    const moving = candidates.filter((candidate) => old[keyOf(candidate)])
      .map((candidate) => ({ anchorType: candidate.anchorType, anchorId: candidate.anchorId, rule: candidate.reason }));
    (moving.length > 0 ? dismissStreamlineCandidates(token, moving) : Promise.resolve())
      .then(() => forgetOldDismissals())
      .catch(() => undefined);
  }, [token, candidates]);

  function notNow(candidate: StreamlineCandidate) {
    setHidden((current) => new Set(current).add(keyOf(candidate)));
    if (token) {
      void dismissStreamlineCandidates(token, [{ anchorType: candidate.anchorType, anchorId: candidate.anchorId, rule: candidate.reason }])
        .catch(() => undefined);
    }
  }

  const visible = candidates.filter((candidate) => !hidden.has(keyOf(candidate))).slice(0, limit ?? candidates.length);
  if (visible.length === 0) return null;
  return (
    <Box sx={{ display: 'grid', gap: 1 }} role="region" aria-label={title ?? tr('Worth streamlining')}>
      {title && <Typography variant="subtitle2" component="h3">{title}</Typography>}
      {visible.map((candidate) => {
        const key = keyOf(candidate);
        return (
          <Box key={key} sx={{ ...surface('inset'), p: 1.25, display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {candidate.anchorType === 'GOAL' ? tr('Goal') : tr('Step')} {candidate.code} · {candidate.title}
              </Typography>
              <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                {reasons[candidate.reason] ?? candidate.reason} — {candidate.detail}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button onClick={() => onStart(candidate)}>{tr('Run a Streamline review')}</Button>
              <Button variant="secondary" onClick={() => notNow(candidate)}>{tr('Not now')}</Button>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/** V27 SR-FR-11: open and completed Streamline reviews, and goals or steps worth streamlining. */
export function StreamlineListPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  // V45 (FR-45-01): arriving from the monthly review's link counts every start here as from the monthly review.
  const [params] = useSearchParams();
  const fromMonthly = params.get('from') === 'MONTHLY_REVIEW';
  const [reviews, setReviews] = useState<StreamlineListItem[] | null>(null);
  const [candidates, setCandidates] = useState<StreamlineCandidate[]>([]);
  const [error, setError] = useState('');
  const [startError, setStartError] = useState('');
  const names = STAGE_NAMES();

  useEffect(() => {
    if (!token) return;
    listStreamlineReviews(token).then(setReviews).catch((loadError: unknown) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Could not load reviews.')));
    listStreamlineCandidates(token).then(setCandidates).catch(() => setCandidates([]));
  }, [token]);

  async function start(anchor: { goalId?: number; stepId?: number }, origin: StreamlineOrigin, originRule?: string) {
    if (!token) return;
    setStartError('');
    try {
      const review = await startStreamlineReview(token, fromMonthly
        ? { ...anchor, origin: 'MONTHLY_REVIEW' }
        : { ...anchor, origin, originRule: origin === 'RULE' ? originRule : undefined });
      navigate(`/streamline/${review.id}`);
    } catch (startFailure) {
      setStartError(startFailure instanceof Error ? tr(startFailure.message) : tr('Could not start the review.'));
    }
  }

  return (
    <PageSection
      title={tr('Streamline')}
      subtitle={tr('Trim a goal or a step in five stages: question, delete, simplify, speed up, then automate. Start from the Streamline action on any goal or step.')}
    >
      {startError && <Alert severity="warning">{startError}</Alert>}
      {/* V30 (D-30-4): AI picks first; the rule cards below still work without AI. */}
      {token && <StreamlineAiPicks token={token} onStart={(pick) => void start(pick.anchorType === 'GOAL' ? { goalId: pick.anchorId } : { stepId: pick.anchorId }, 'AI_PICK')} />}
      <StreamlineCandidates token={token} candidates={candidates} onStart={(candidate) => void start(candidate.anchorType === 'GOAL' ? { goalId: candidate.anchorId } : { stepId: candidate.anchorId }, 'RULE', candidate.reason)} />
      {/* V45 (FR-45-03): what completed reviews achieved. */}
      {token && <StreamlineResultsCard token={token} />}
      {error && <ErrorMessage message={error} />}
      {!reviews && !error && <Loading />}
      {reviews && reviews.length === 0 && (
        <EmptyState>{tr('No Streamline reviews yet. Open a goal or step and choose Streamline.')}</EmptyState>
      )}
      {reviews && reviews.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
          {reviews.map((review) => (
            <Box component="li" key={review.id}>
              <Box component={Link} to={`/streamline/${review.id}`} sx={{ ...surface('card', { interactive: true }), display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', color: 'inherit', textDecoration: 'none' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{review.anchorTitle}</Typography>
                  <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                    {review.code} · {review.anchorType === 'GOAL' ? tr('Goal') : tr('Step')} · {new Date(review.startedAt).toLocaleDateString()}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                    {tr('Steps {before} → {after} · {cut} cut · {back} brought back', { before: review.stepsBefore, after: review.stepsAfter, cut: review.deleted, back: review.addedBack })}
                  </Typography>
                  <Chip size="small" label={review.status === 'OPEN' ? tr('Stage {number}: {name}', { number: review.currentStage, name: names[review.currentStage - 1] }) : review.status === 'COMPLETED' ? tr('Completed') : tr('Abandoned')}
                    // Outlined chips draw the colour as text, and MUI's success green is a fill colour that fails 4.5:1 as text.
                    color={review.status === 'OPEN' ? 'primary' : 'default'} variant="outlined" />
                </Box>
              </Box>
            </Box>
          ))}
        </Box>
      )}
      {token && <RepeatingTasksCard token={token} />}
      {/* V45 (FR-45-05): counts only, for holders of "View Streamline report". */}
      {token && can(user, 'VIEW_STREAMLINE_REPORT') && <StreamlineReportCard token={token} />}
    </PageSection>
  );
}

/** /streamline/new?goalId= or ?stepId=: starts a review and opens it (SR-FR-01). */
export function StreamlineStartPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    const goalId = params.get('goalId');
    const stepId = params.get('stepId');
    // V45 (FR-45-01): where the link came from, and the rule of a suggestion card.
    const from = params.get('from') as StreamlineOrigin | null;
    const origin: StreamlineOrigin = from && ['PLAN', 'RULE', 'AI_PICK', 'NUDGE', 'MONTHLY_REVIEW'].includes(from) ? from : 'OTHER';
    const originRule = origin === 'RULE' ? params.get('rule') ?? undefined : undefined;
    let cancelled = false;
    startStreamlineReview(token, { ...(goalId ? { goalId: Number(goalId) } : { stepId: Number(stepId) }), origin, originRule })
      .then((review) => !cancelled && navigate(`/streamline/${review.id}`, { replace: true }))
      .catch((startError: unknown) => !cancelled && setError(startError instanceof Error ? tr(startError.message) : tr('Could not start the review.')));
    return () => {
      cancelled = true;
    };
  }, [token, params, navigate]);

  return (
    <PageSection title={tr('Streamline')} subtitle="">
      {error ? (
        <Alert severity="warning" action={<Button variant="secondary" onClick={() => navigate('/streamline')}>{tr('All reviews')}</Button>}>{error}</Alert>
      ) : <Loading />}
    </PageSection>
  );
}

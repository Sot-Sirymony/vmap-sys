import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useState } from 'react';
import MuiButton from '@mui/material/Button';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { dismissStreamlineCandidates, listStreamlineCandidates, listStreamlineReviews, undoStreamlineDismissals } from '../api/streamlineApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { CANDIDATE_REASONS, STAGE_NAMES, STATUS_LABELS } from '../components/streamline/streamlineLabels';
import { previewPath, StreamlineAnchorPicker, StreamlinePreviewPanel, type StreamlineAnchor } from '../components/streamline/StreamlineStart';
import { RepeatingTasksCard } from '../components/streamline/RepeatingTasksCard';
import { StreamlineReportCard } from '../components/streamline/StreamlineReportCard';
import { StreamlineResultsCard } from '../components/streamline/StreamlineResultsCard';
import { StreamlineAiPicks } from '../components/streamline/StreamlineAiPicks';
import { useAuth } from '../context/AuthContext';
import { useOptionalToast } from '../context/ToastContext';
import { surface } from '../design/surface';
import { tr } from '../i18n/translate';
import { shortDate } from '../i18n/formatDate';
import type { StreamlineCandidate, StreamlineListItem, StreamlineOrigin } from '../types/streamline';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';
import { StreamlineSizeWords } from '../components/streamline/StreamlineSizeWords';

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
  const { showToast } = useOptionalToast();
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

  const hide = (candidate: StreamlineCandidate) => setHidden((current) => new Set(current).add(keyOf(candidate)));
  const show = (candidate: StreamlineCandidate) => setHidden((current) => {
    const next = new Set(current);
    next.delete(keyOf(candidate));
    return next;
  });

  /** V113 (FR-113-25): says for how long, with Undo; a suggestion that could not be hidden comes back with the reason. */
  async function notNow(candidate: StreamlineCandidate) {
    hide(candidate);
    if (!token) return;
    const dismissal = [{ anchorType: candidate.anchorType, anchorId: candidate.anchorId, rule: candidate.reason }];
    const key = `streamline-not-now-${keyOf(candidate)}`;
    try {
      await dismissStreamlineCandidates(token, dismissal);
    } catch (failure) {
      show(candidate);
      showToast(failure instanceof Error ? tr(failure.message) : tr('This suggestion could not be hidden. Try again.'), { kind: 'error', key });
      return;
    }
    async function undo() {
      show(candidate);
      try {
        await undoStreamlineDismissals(token as string, dismissal);
      } catch (failure) {
        hide(candidate);
        showToast(failure instanceof Error ? tr(failure.message) : tr('Unable to undo.'), { kind: 'error', key });
      }
    }
    showToast(tr('Hidden for 90 days.'), { key, untilPageChange: true, action: { label: tr('Undo'), onClick: () => void undo() } });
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
              {/* V82 (FR-82-12): the same size words as the start preview. */}
              <StreamlineSizeWords sizes={candidate.size} />
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {/* V78 (FR-78-08): a list repeats this button, so it is an outline button. */}
              <Button variant="secondary" onClick={() => onStart(candidate)}>{tr('Run a Streamline review')}</Button>
              <Button variant="secondary" onClick={() => void notNow(candidate)}>{tr('Not now')}</Button>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * V27 SR-FR-11: Streamline reviews and goals or steps worth streamlining.
 * V46: open reviews come first as Continue cards (FR-46-01), then suggestions,
 * then Past reviews. Every start goes through the preview (FR-46-02), and the
 * page itself offers Choose a goal or step (FR-46-18).
 */
export function StreamlineListPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  // V45 (FR-45-01): arriving from the monthly review's link counts every start here as from the monthly review.
  const [params] = useSearchParams();
  const fromMonthly = params.get('from') === 'MONTHLY_REVIEW';
  const [reviews, setReviews] = useState<StreamlineListItem[] | null>(null);
  const [candidates, setCandidates] = useState<StreamlineCandidate[]>([]);
  const [error, setError] = useState('');
  const [candidatesFailed, setCandidatesFailed] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const names = STAGE_NAMES();
  const statuses = STATUS_LABELS();

  const loadReviews = useCallback(() => {
    if (!token) return;
    setError('');
    listStreamlineReviews(token).then(setReviews).catch((loadError: unknown) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Could not load reviews.')));
  }, [token]);
  const loadCandidates = useCallback(() => {
    if (!token) return;
    setCandidatesFailed(false);
    listStreamlineCandidates(token).then(setCandidates).catch(() => setCandidatesFailed(true));
  }, [token]);

  useEffect(() => {
    loadReviews();
    loadCandidates();
  }, [loadReviews, loadCandidates]);

  /** FR-46-02: every start opens the preview; the origin is recorded only when Start review is pressed. */
  function preview(anchor: StreamlineAnchor, origin: StreamlineOrigin, originRule?: string) {
    navigate(fromMonthly ? previewPath(anchor, 'MONTHLY_REVIEW') : previewPath(anchor, origin, originRule));
  }

  const open = (reviews ?? []).filter((review) => review.status === 'OPEN');
  const past = (reviews ?? []).filter((review) => review.status !== 'OPEN');
  const chooseButton = <Button variant="secondary" onClick={() => setChoosing(true)}>{tr('Choose a goal or step')}</Button>;

  return (
    <PageSection
      title={tr('Streamline')}
      subtitle={tr('Trim a goal or a step in five stages: question, delete, simplify, speed up, then automate.')}
      actions={token ? chooseButton : undefined}
    >
      {/* FR-46-01: an open review is one click away, above everything else. */}
      {open.length > 0 && (
        <Box component="section" aria-labelledby="streamline-continue" sx={{ display: 'grid', gap: 1 }}>
          <Typography id="streamline-continue" variant="subtitle2" component="h2">{tr('Continue where you left off')}</Typography>
          {open.map((review, index) => (
            <Box key={review.id} sx={{ ...surface('card'), display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }} data-testid="continue-card">
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>{review.anchorTitle}</Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {tr('Stage {number} of 5: {name}', { number: review.currentStage, name: names[review.currentStage - 1] })}
                  {review.currentStage <= 2 && (review.stageLeft ?? 0) > 0 ? ` · ${tr('{count} left', { count: review.stageLeft ?? 0 })}` : ''}
                </Typography>
              </Box>
              {/* V78 (FR-78-08): only the first open review gets the solid button. */}
              <MuiButton variant={index === 0 ? 'contained' : 'outlined'} component={Link} to={`/streamline/${review.id}`}>{tr('Continue')}</MuiButton>
            </Box>
          ))}
        </Box>
      )}
      {/* V30 (D-30-4): AI picks first; the rule cards below still work without AI. */}
      {token && <StreamlineAiPicks token={token} onStart={(pick) => preview(pick.anchorType === 'GOAL' ? { goalId: pick.anchorId } : { stepId: pick.anchorId }, 'AI_PICK')} />}
      {candidatesFailed && <ErrorMessage message={tr('The suggestions could not be loaded.')} tryAgain onRetry={loadCandidates} />}
      <StreamlineCandidates token={token} candidates={candidates} onStart={(candidate) => preview(candidate.anchorType === 'GOAL' ? { goalId: candidate.anchorId } : { stepId: candidate.anchorId }, 'RULE', candidate.reason)} />
      {/* V45 (FR-45-03): what completed reviews achieved. */}
      {token && <StreamlineResultsCard token={token} />}
      {error && <ErrorMessage message={error} tryAgain onRetry={loadReviews} />}
      {!reviews && !error && <Loading />}
      {reviews && reviews.length === 0 && (
        // FR-46-18: start from here instead of being sent away.
        <EmptyState action={token ? chooseButton : undefined} headline={tr('No Streamline reviews yet')}>
          {tr('Choose a goal or step to see what a review would cover before you start.')}
        </EmptyState>
      )}
      {past.length > 0 && (
        <Box component="section" aria-labelledby="streamline-past" sx={{ display: 'grid', gap: 1 }}>
          <Typography id="streamline-past" variant="subtitle2" component="h2">{tr('Past reviews')}</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
            {past.map((review) => (
              <Box component="li" key={review.id}>
                <Box component={Link} to={`/streamline/${review.id}`} sx={{ ...surface('card', { interactive: true }), display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', color: 'inherit', textDecoration: 'none' }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>{review.anchorTitle}</Typography>
                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
                      {review.code} · {review.anchorType === 'GOAL' ? tr('Goal') : tr('Step')} · {shortDate(review.startedAt)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                      {tr('Steps {before} → {after} · {cut} cut · {back} brought back', { before: review.stepsBefore, after: review.stepsAfter, cut: review.deleted, back: review.addedBack })}
                    </Typography>
                    {/* Outlined chips draw the colour as text, and MUI's success green is a fill colour that fails 4.5:1 as text. */}
                    <Chip size="small" label={statuses[review.status]} color="default" variant="outlined" />
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      )}
      {token && <RepeatingTasksCard token={token} />}
      {/* V45 (FR-45-05): counts only, for holders of "View Streamline report". */}
      {token && can(user, 'VIEW_STREAMLINE_REPORT') && <StreamlineReportCard token={token} />}
      {choosing && token && (
        <StreamlineAnchorPicker token={token} onClose={() => setChoosing(false)}
          onChoose={(anchor) => { setChoosing(false); preview(anchor, 'OTHER'); }} />
      )}
    </PageSection>
  );
}

/**
 * /streamline/new?goalId= or ?stepId=: V46 (FR-46-02) the start preview. The
 * review is created only when Start review is pressed (SR-FR-01), with the
 * origin from the link (V45 FR-45-01).
 */
export function StreamlineStartPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const goalId = Number(params.get('goalId')) || undefined;
  const stepId = goalId ? undefined : Number(params.get('stepId')) || undefined;
  const from = params.get('from') as StreamlineOrigin | null;
  const origin: StreamlineOrigin = from && ['PLAN', 'RULE', 'AI_PICK', 'NUDGE', 'MONTHLY_REVIEW'].includes(from) ? from : 'OTHER';
  const originRule = origin === 'RULE' ? params.get('rule') ?? undefined : undefined;
  // Not now goes back to where the user came from, or to the Streamline page when the preview was opened directly.
  const notNow = () => (location.key === 'default' ? navigate('/streamline') : navigate(-1));

  return (
    <PageSection title={tr('Streamline')} subtitle={tr('See what a review covers before you start.')}>
      {!token || (!goalId && !stepId) ? (
        <Alert severity="warning" action={<Button variant="secondary" onClick={() => navigate('/streamline')}>{tr('All reviews')}</Button>}>
          {tr('Choose a goal or a step to streamline (one, not both).')}
        </Alert>
      ) : (
        <StreamlinePreviewPanel token={token} anchor={{ goalId, stepId }} origin={origin} originRule={originRule}
          onOpen={(id) => navigate(`/streamline/${id}`, { replace: true })} onNotNow={notNow} />
      )}
    </PageSection>
  );
}

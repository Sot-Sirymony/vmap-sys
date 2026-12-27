import Alert from '@mui/material/Alert';
import { inViewOnly } from '../../utils/visibility';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useMemo, useState } from 'react';
import { listGoals } from '../../api/goalApi';
import { listSteps } from '../../api/stepApi';
import { ApiError } from '../../api/apiClient';
import { previewStreamlineReview, startStreamlineReview } from '../../api/streamlineApi';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { StreamlineOrigin, StreamlinePreview } from '../../types/streamline';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { Modal } from '../common/Modal';
import { worthBoilingDown } from './groundLabels';
import { StreamlineSizeWords } from './StreamlineSizeWords';
import { hours } from './streamlineLabels';

/** A goal or a step to streamline. */
export type StreamlineAnchor = { goalId?: number; stepId?: number };

/** V46 (FR-46-02): the link to the start preview, with where it was started from (V45 FR-45-01). */
export function previewPath(anchor: StreamlineAnchor, origin: StreamlineOrigin, rule?: string): string {
  const target = anchor.goalId ? `goalId=${anchor.goalId}` : `stepId=${anchor.stepId}`;
  return `/streamline/new?${target}&from=${origin}${origin === 'RULE' && rule ? `&rule=${rule}` : ''}`;
}

/**
 * V46 (FR-46-02, FR-46-03): what a review would cover, before anything is
 * created. Start review creates it and records the origin; Not now leaves.
 * When the goal or step already has an open review, the preview offers it.
 */
export function StreamlinePreviewPanel({ token, anchor, origin, originRule, onOpen, onNotNow }: {
  token: string;
  anchor: StreamlineAnchor;
  origin: StreamlineOrigin;
  originRule?: string;
  /** Opens a review: the new one, or the one already open. */
  onOpen: (reviewId: number) => void;
  onNotNow: () => void;
}) {
  const [preview, setPreview] = useState<StreamlinePreview | null>(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { goalId, stepId } = anchor;

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setError('');
    previewStreamlineReview(token, { goalId, stepId })
      .then((loaded) => {
        if (cancelled) return;
        setPreview(loaded);
        setOpenId(loaded.openReviewId);
      })
      .catch((loadError: unknown) => !cancelled && setError(loadError instanceof Error ? tr(loadError.message) : tr('Could not load this goal or step.')));
    return () => {
      cancelled = true;
    };
  }, [token, goalId, stepId, attempt]);

  /** V82 (FR-82-11): Start review opens Boil it down for a big, new or stuck problem, else stage 1. */
  async function start(boilItDown: boolean) {
    setStarting(true);
    setError('');
    try {
      const review = await startStreamlineReview(token, { goalId, stepId, origin, originRule: origin === 'RULE' ? originRule : undefined, boilItDown });
      onOpen(review.id);
    } catch (startError) {
      // FR-46-03: never a dead end; the refusal names the open review.
      if (startError instanceof ApiError && startError.openReviewId) {
        setOpenId(startError.openReviewId);
      } else {
        setError(startError instanceof Error ? tr(startError.message) : tr('Could not start the review.'));
      }
    } finally {
      setStarting(false);
    }
  }

  if (error && !preview) return <ErrorMessage message={error} tryAgain onRetry={() => setAttempt((current) => current + 1)} />;
  if (!preview) return <Loading />;
  const kind = preview.anchorType === 'GOAL' ? tr('Goal') : tr('Step');
  const worth = worthBoilingDown(preview.size);
  const facts: [string, string][] = [
    [tr('Steps'), String(preview.steps)],
    [tr('Tasks'), String(preview.tasks)],
    [tr('Estimated hours'), hours(preview.estimatedHours)],
    [tr('Time it takes'), preview.minutes > 0 ? tr('About {minutes} minutes', { minutes: preview.minutes }) : '—'],
  ];
  return (
    <Box component="section" aria-labelledby="streamline-preview-title" sx={{ ...surface('card'), display: 'grid', gap: 1.5 }} data-testid="streamline-preview">
      <Box>
        <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>{kind} {preview.anchorCode}</Typography>
        <Typography id="streamline-preview-title" variant="h2">{preview.anchorTitle}</Typography>
      </Box>
      {/* Simplified (§7.6): counts and one time estimate, no charts and no item list. */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' }, gap: 1 }}>
        {facts.map(([label, value]) => (
          <Box key={label} sx={{ ...surface('inset'), p: 1.25 }}>
            <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block' }}>{label}</Typography>
            <Typography variant="body1" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
          </Box>
        ))}
      </Box>
      {/* V82 (FR-82-10, FR-82-11): the size in words, and what it means for the start. */}
      <StreamlineSizeWords sizes={preview.size} reasons={preview.sizeReasons} />
      {preview.size && preview.size.length > 0 && (
        <Typography variant="body2" data-testid="streamline-size-advice">
          {worth ? tr('Worth boiling it down first. Start with what you are sure is true.') : tr('A small problem: the usual five stages are enough.')}
        </Typography>
      )}
      <Typography variant="body2">
        {worth
          ? tr('You will first boil it down, then go through five stages in order: question, delete, simplify, speed up, then automate. Your answers are saved as you go, so you can stop and come back.')
          : tr('You will go through five stages in order: question, delete, simplify, speed up, then automate. Your answers are saved as you go, so you can stop and come back.')}
      </Typography>
      <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
        {tr('The time is a rough guide, not a promise.')}
      </Typography>
      {error && <Alert severity="warning">{error}</Alert>}
      {openId !== null ? (
        <>
          <Alert severity="info">{tr('This already has an open Streamline review. Continue it where you left off.')}</Alert>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button onClick={() => onOpen(openId)}>{tr('Continue review')}</Button>
            <Button variant="secondary" onClick={onNotNow}>{tr('Not now')}</Button>
          </Box>
        </>
      ) : (
        <>
          {!preview.startable && preview.reason && <Alert severity="info">{tr(preview.reason)}</Alert>}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {preview.startable && <Button onClick={() => void start(worth)} disabled={starting}>{starting ? tr('Starting…') : tr('Start review')}</Button>}
            <Button variant="secondary" onClick={onNotNow}>{tr('Not now')}</Button>
            {preview.startable && !worth && (
              <Button variant="text" onClick={() => void start(true)} disabled={starting}>{tr('Boil it down first')}</Button>
            )}
          </Box>
        </>
      )}
    </Box>
  );
}

type Choice = { key: string; anchor: StreamlineAnchor; label: string; title: string };

/**
 * V46 (FR-46-18): start from the Streamline page. A searchable list of the
 * user's open goals and steps; choosing one opens its preview.
 */
export function StreamlineAnchorPicker({ token, onChoose, onClose }: {
  token: string;
  onChoose: (anchor: StreamlineAnchor) => void;
  onClose: () => void;
}) {
  const [choices, setChoices] = useState<Choice[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError('');
    Promise.all([listGoals(token), listSteps(token)])
      .then(([allGoals, allSteps]) => {
        if (cancelled) return;
        const goals = inViewOnly(allGoals);
        const steps = inViewOnly(allSteps);
        const open = (status: string, archived?: boolean) => status !== 'COMPLETED' && !archived;
        setChoices([
          ...goals.filter((goal) => open(goal.status, goal.archived))
            .map((goal) => ({ key: `G${goal.id}`, anchor: { goalId: goal.id }, label: `${tr('Goal')} ${goal.code}`, title: goal.title })),
          ...steps.filter((step) => open(step.status, step.archived))
            .map((step) => ({ key: `S${step.id}`, anchor: { stepId: step.id }, label: `${tr('Step')} ${step.code}`, title: step.title })),
        ]);
      })
      .catch((loadError: unknown) => !cancelled && setError(loadError instanceof Error ? tr(loadError.message) : tr('Could not load your goals and steps.')));
    return () => {
      cancelled = true;
    };
  }, [token, attempt]);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return (choices ?? []).filter((choice) => !words || `${choice.label} ${choice.title}`.toLowerCase().includes(words)).slice(0, 50);
  }, [choices, query]);

  return (
    <Modal title={tr('Choose a goal or step')} onClose={onClose}>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        <TextField size="small" label={tr('Search by title or code')} value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
        {error && <ErrorMessage message={error} tryAgain onRetry={() => setAttempt((current) => current + 1)} />}
        {!choices && !error && <Loading />}
        {choices && shown.length === 0 && <Typography variant="body2">{tr('No open goals or steps match.')}</Typography>}
        {shown.length > 0 && (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5, maxHeight: 360, overflowY: 'auto' }} aria-label={tr('Open goals and steps')}>
            {shown.map((choice) => (
              <li key={choice.key}>
                <Box component="button" type="button" onClick={() => onChoose(choice.anchor)}
                  sx={{ ...surface('inset'), width: '100%', textAlign: 'left', p: 1, cursor: 'pointer', font: 'inherit', color: 'inherit', border: 'none', '&:hover': { outline: '1px solid var(--divider)' } }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block' }}>{choice.label}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{choice.title}</Typography>
                </Box>
              </li>
            ))}
          </Box>
        )}
      </Box>
    </Modal>
  );
}

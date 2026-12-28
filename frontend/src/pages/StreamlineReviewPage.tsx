import Alert from '@mui/material/Alert';
import MuiButton from '@mui/material/Button';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Step from '@mui/material/Step';
import StepButton from '@mui/material/StepButton';
import Stepper from '@mui/material/Stepper';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router';
import { ApiError } from '../api/apiClient';
import { listPartners } from '../api/partnerApi';
import {
  abandonStreamlineReview, adviseStreamlineSummary, bulkQuestionStreamline, cancelStreamlineReview, completeStreamlineStage, deleteStreamlineItem, getParticipantStreamlineReview, getStreamlineReview, listStreamlineCandidates, mergeStreamlineItem, repeatStreamlineItem, restoreStreamlineItem, setStreamlineTarget, simplifyStreamlineItem, skipStreamlineStage, updateStreamlineItem,
} from '../api/streamlineApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { isMissing, MissingRecord } from '../components/common/MissingRecord';
import { FormError } from '../components/common/FormError';
import { Loading } from '../components/common/Loading';
import { Modal } from '../components/common/Modal';
import {
  AutomateStage,
  BeforeAfter,
  DeleteStage,
  QuestionStage,
  rowId,
  SimplifyStage,
  SpeedStage,
  type RowFailure,
  type StageActions,
} from '../components/streamline/StreamlineStages';
import { GroundStepLink, StreamlineGround } from '../components/streamline/StreamlineGround';
import { StreamlineOnePage, StreamlineRealLimits } from '../components/streamline/StreamlineOnePage';
import { previewPath } from '../components/streamline/StreamlineStart';
import { type SuggestionCount, StreamlineSuggestionsPanel } from '../components/streamline/StreamlineSuggestionsPanel';
import { AiFailed, AiLeftLine, AiStateLine } from '../components/ai/AiStateLine';
import { aiFailureText, useAiOfferHidden, useAiState } from '../components/ai/aiState';
import { PageAssistantProvider, PageHelpButton } from '../components/ai/page-assistant/PageAssistant';
import { days, hours, NO_SPEED_DATA_REASON, PROGRESS_LABELS, STAGE_INTROS, STAGE_NAMES, STAGE_PROMPTS, STATE_LABELS, STATUS_LABELS } from '../components/streamline/streamlineLabels';
import { useAuth } from '../context/AuthContext';
import { useDialogAction } from '../hooks/useDialogAction';
import { useToast } from '../context/ToastContext';
import { surface } from '../design/surface';
import { currentLanguage, tr } from '../i18n/translate';
import type { StreamlineAdvice, StreamlineCandidate, StreamlineItem, StreamlineReview, StreamlineStage } from '../types/streamline';
import { PageSection } from './PageSection';
import { ICON_SIZE } from '../design/sizes';

/** BR-27-8: the server refuses to empty a goal or step without confirmation; this is how the page recognises it. */
function needsEmptyConfirmation(error: unknown): boolean {
  return error instanceof ApiError && /no open (steps|tasks)/i.test(error.message);
}

/** V46 (FR-46-10): whether the AI panel is open is kept for the browser session. */
const AI_OPEN_KEY = 'vms-streamline-ai-open';

function readAiOpen(): boolean {
  try {
    return sessionStorage.getItem(AI_OPEN_KEY) === '1';
  } catch {
    return false;
  }
}

function writeAiOpen(open: boolean) {
  try {
    sessionStorage.setItem(AI_OPEN_KEY, open ? '1' : '0');
  } catch {
    // A private window may refuse; the panel then starts closed, which is harmless.
  }
}

/** V46 (FR-46-09): the page-level save status. */
type SaveState = 'idle' | 'saving' | 'saved';

/**
 * V27 (BRD 27): the Streamline review page — five stages that unlock in order
 * (D-27-3), the stage panels, AI suggestions (SR-FR-14) and the summary. A
 * coach sees the same page read-only (D-27-10).
 *
 * V46 (BRD 46): stage progress and Show what's left (FR-46-05, 06), a save
 * status with errors on their row (FR-46-09), the AI panel and tips collapsed
 * (FR-46-10, 11), Skip this stage (FR-46-12, 13), Cancel for an untouched
 * review (FR-46-04), a finish screen (FR-46-14), the way back (FR-46-16), a
 * phone stage header (FR-46-17) and a reassurance line (FR-46-19).
 */
export function StreamlineReviewPage({ coach = false }: { coach?: boolean }) {
  const params = useParams();
  const navigate = useNavigate();
  const from = useLocation().state as { fromParticipant?: boolean; participantName?: string } | null;
  const { token } = useAuth();
  const { showToast } = useToast();
  const phone = useMediaQuery('(max-width:599.95px)');
  const reviewId = Number(coach ? params.reviewId : params.id);
  const participantId = Number(params.userId);
  const [review, setReview] = useState<StreamlineReview | null>(null);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [doneError, setDoneError] = useState('');
  const [rowErrors, setRowErrors] = useState<Record<number, RowFailure>>({});
  const [pending, setPending] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  /** Done was pressed: 'waiting' for the answers to save, then 'sent' until the server answers. */
  const [done, setDone] = useState<'idle' | 'waiting' | 'sent'>('idle');
  const [viewStage, setViewStage] = useState<number | null>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [skipOpen, setSkipOpen] = useState(false);
  const [skipReason, setSkipReason] = useState('');
  const skipAction = useDialogAction();
  const [confirmEmpty, setConfirmEmpty] = useState<(() => Promise<StreamlineReview>) | null>(null);
  const [stopOpen, setStopOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [partners, setPartners] = useState<{ id: number; name: string }[]>([]);
  const [aiOpen, setAiOpen] = useState(readAiOpen);
  const [aiCount, setAiCount] = useState<SuggestionCount>(null);
  const aiState = useAiState(coach ? null : token);
  // V113 (FR-113-13): with nothing saved and no AI, the panel is one small sentence, or nothing before the state is known.
  const aiLine = typeof aiCount === 'string' || Number(aiCount) > 0 || aiState.ready;
  const [tipsOpen, setTipsOpen] = useState<boolean | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [next, setNext] = useState<StreamlineCandidate | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setError('');
      const loaded = coach ? await getParticipantStreamlineReview(token, participantId, reviewId) : await getStreamlineReview(token, reviewId);
      setReview(loaded);
    } catch (loadError) {
      setMissing(isMissing(loadError));
      setError(loadError instanceof Error ? tr(loadError.message) : tr('Could not load this review.'));
    }
  }, [token, coach, participantId, reviewId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token || coach) return;
    listPartners(token, 0, 100).then((page) => setPartners(page.content.map((partner) => ({ id: partner.id, name: partner.name })))).catch(() => setPartners([]));
  }, [token, coach]);

  // FR-46-14: Streamline another offers the top suggestion once the review is completed.
  const completed = review?.status === 'COMPLETED';
  useEffect(() => {
    if (!token || coach || !completed) return;
    listStreamlineCandidates(token).then((candidates) => setNext(candidates[0] ?? null)).catch(() => setNext(null));
  }, [token, coach, completed]);

  const readOnly = coach || !review || review.status !== 'OPEN';

  /** Counts a change as being saved. A change that fails or needs a question first also cancels a waiting Done. */
  const track = useCallback(async (action: () => Promise<StreamlineReview>) => {
    setPending((count) => count + 1);
    try {
      return await action();
    } catch (failure) {
      setDone((current) => (current === 'waiting' ? 'idle' : current));
      throw failure;
    } finally {
      setPending((count) => count - 1);
    }
  }, []);

  /**
   * Runs one review action and shows the updated review. FR-46-09: a failure on
   * an item shows on its row with Try again; other failures show above the items.
   * Resolves after the review is updated; rejects on failure, so V30 bulk apply can stop.
   */
  const run = useCallback(async (action: () => Promise<StreamlineReview>, options: {
    after?: (updated: StreamlineReview) => void; itemId?: number; retry?: () => void;
    /** V94: started in a dialog, which shows the refusal itself. */
    inDialog?: boolean;
  } = {}) => {
    setActionError('');
    setSaveState('saving');
    try {
      const updated = await track(action);
      setReview(updated);
      if (options.itemId !== undefined) {
        const itemId = options.itemId;
        setRowErrors((current) => {
          if (!(itemId in current)) return current;
          const rest = { ...current };
          delete rest[itemId];
          return rest;
        });
      }
      options.after?.(updated);
    } catch (runError) {
      const message = runError instanceof Error ? tr(runError.message) : tr('That did not work. Try again.');
      if (options.itemId !== undefined && options.retry) {
        const failure: RowFailure = { message, retry: options.retry };
        setRowErrors((current) => ({ ...current, [options.itemId as number]: failure }));
      } else if (!options.inDialog) {
        setActionError(message);
      }
      throw runError;
    }
  }, [track]);
  useEffect(() => {
    if (pending === 0 && saveState === 'saving') setSaveState('saved');
  }, [pending, saveState]);
  const quiet = (promise: Promise<void>) => promise.catch(() => undefined);

  const actions = useMemo<StageActions | null>(() => {
    if (!token || !review) return null;
    const id = review.id;
    const undoToast = (item: StreamlineItem, verb: string) =>
      showToast(tr('{code} {verb}. You can bring it back.', { code: item.code, verb }), {
        action: { label: tr('Undo'), onClick: () => void run(() => restoreStreamlineItem(token, id, item.id)) },
      });
    const updateItem: StageActions['updateItem'] = (itemId, update) =>
      run(() => updateStreamlineItem(token, id, itemId, update), { itemId, retry: () => void quiet(updateItem(itemId, update) as Promise<void>) });
    return {
      updateItem,
      bulkQuestion: (itemIds, answers) => quiet(run(() => bulkQuestionStreamline(token, id, { itemIds, ...answers }))),
      deleteItem: (item) => {
        const attempt = (confirm: boolean) => deleteStreamlineItem(token, id, item.id, confirm);
        setActionError('');
        return track(() => attempt(false))
          .then((updated) => { setReview(updated); undoToast(item, tr('deleted')); })
          .catch((deleteError) => {
            if (needsEmptyConfirmation(deleteError)) {
              setConfirmEmpty(() => () => attempt(true).then((updated) => { undoToast(item, tr('deleted')); return updated; }));
            } else {
              setActionError(deleteError instanceof Error ? tr(deleteError.message) : tr('That did not work. Try again.'));
              throw deleteError;
            }
          });
      },
      restoreItem: (item) => quiet(run(() => restoreStreamlineItem(token, id, item.id), { after: () => showToast(tr('{code} is back.', { code: item.code })) })),
      mergeItem: (item, targetItemId) => {
        const attempt = (confirm: boolean) => mergeStreamlineItem(token, id, item.id, targetItemId, confirm);
        setActionError('');
        return track(() => attempt(false))
          .then((updated) => { setReview(updated); undoToast(item, tr('combined')); })
          .catch((mergeError) => {
            if (needsEmptyConfirmation(mergeError)) {
              setConfirmEmpty(() => () => attempt(true));
            } else {
              setActionError(mergeError instanceof Error ? tr(mergeError.message) : tr('That did not work. Try again.'));
              throw mergeError;
            }
          });
      },
      simplify: (item, body) => run(() => simplifyStreamlineItem(token, id, item.id, body), { itemId: item.id, retry: () => void quiet(run(() => simplifyStreamlineItem(token, id, item.id, body), { itemId: item.id })) }),
      setTarget: (value) => quiet(run(() => setStreamlineTarget(token, id, value))),
      repeat: (item, cadence) => run(() => repeatStreamlineItem(token, id, item.id, cadence), { after: () => showToast(tr('{code} will repeat.', { code: item.code })) }),
    };
  }, [token, review, run, track, showToast]);

  // The stage panels get actions that never reject (errors are already shown); only bulk apply needs to know of failures.
  const safeActions = useMemo<StageActions | null>(() => {
    if (!actions) return null;
    const calm = <A extends unknown[]>(action: (...args: A) => void | Promise<void>) => (...args: A) => {
      void Promise.resolve(action(...args)).catch(() => undefined);
    };
    return {
      updateItem: calm(actions.updateItem), bulkQuestion: calm(actions.bulkQuestion), deleteItem: calm(actions.deleteItem),
      restoreItem: calm(actions.restoreItem), mergeItem: calm(actions.mergeItem), simplify: calm(actions.simplify),
      setTarget: calm(actions.setTarget), repeat: calm(actions.repeat),
    };
  }, [actions]);

  // V82 (FR-82-13): viewStage 0 is Boil it down; an open review with it not started opens on it.
  const showGround = !!review?.ground && (viewStage === 0 || (viewStage === null && review.status === 'OPEN' && review.ground.state === 'PENDING'));
  const stage = review ? (viewStage || null) ?? (review.status === 'OPEN' ? review.currentStage : 5) : 1;
  // A new stage starts with the full list and no refusal.
  useEffect(() => {
    setShowLeft(false);
    setDoneError('');
    setDone((current) => (current === 'waiting' ? 'idle' : current));
  }, [stage]);

  /**
   * The server judges Done on the answers it has, so Done waits until every change is saved.
   * FR-46-06: a refused Done keeps the stage, shows only what is left, puts the reason by the button and focuses the first item left.
   */
  useEffect(() => {
    if (done !== 'waiting' || pending > 0 || !token || !review) return;
    setDone('sent');
    const left = review.stages[stage - 1].left ?? [];
    completeStreamlineStage(token, review.id, stage)
      .then((updated) => { setReview(updated); setViewStage(null); })
      .catch((refusal: unknown) => {
        setDoneError(refusal instanceof Error ? tr(refusal.message) : tr('That did not work. Try again.'));
        if (left.length > 0) {
          setShowLeft(true);
          window.setTimeout(() => document.getElementById(rowId(left[0]))?.focus(), 0);
        }
      })
      .finally(() => setDone('idle'));
  }, [done, pending, token, review, stage]);

  const toggleAi = useCallback(() => {
    setAiOpen((open) => {
      writeAiOpen(!open);
      return !open;
    });
  }, []);

  if (missing && !coach) return <PageSection title={tr('Streamline review')} subtitle=""><MissingRecord kind="review" /></PageSection>;
  if (error) return <PageSection title={tr('Streamline review')} subtitle=""><ErrorMessage message={error} onRetry={() => void load()} /></PageSection>;
  if (!review || !actions || !safeActions || !token) return <PageSection title={tr('Streamline review')} subtitle=""><Loading /></PageSection>;

  const names = STAGE_NAMES();
  const statuses = STATUS_LABELS();
  const current: StreamlineStage = review.stages[stage - 1];
  const isCurrent = review.status === 'OPEN' && stage === review.currentStage;
  const left = current.left ?? [];
  const only = showLeft ? new Set(left) : null;
  const stageProps = { review, readOnly: readOnly || !current.unlocked, actions: safeActions, partners, only, errors: rowErrors };
  const anchor = review.anchorType === 'GOAL' ? tr('Goal') : tr('Step');
  const anchorPath = review.anchorType === 'GOAL' ? `/goals/${review.goalId}` : `/steps/${review.stepId}`;
  const firstReview = !review.hasCompletedReview;
  const tipsShown = tipsOpen ?? firstReview;
  // FR-46-13: nothing in the scope has a start and a finish time.
  const noSpeedData = stage === 4 && review.currentCycleDays === null && !review.items.some((item) => item.cycleTimeDays !== null);
  const finished = review.status === 'COMPLETED';
  const failedRows = Object.keys(rowErrors).length;

  function closeSkip() {
    skipAction.close();
    setSkipOpen(false);
  }

  function openSkip(reason = '') {
    setSkipReason(reason);
    setSkipOpen(true);
  }

  const stageList = (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <GroundStepLink review={review} selected={showGround} onChoose={() => setViewStage(0)} />
      <StageNavigation review={review} stage={stage} phone={phone} onChoose={(number) => setViewStage(number)} />
    </Box>
  );
  const groundPanel = review.ground ? (
    <StreamlineGround token={token} review={review} readOnly={readOnly} onReview={setReview} onFinished={() => setViewStage(null)} ai={!coach} />
  ) : null;

  const stagePanel = (
    <Box component="section" aria-labelledby="stage-title" sx={{ ...surface('card'), display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'grid', gap: 0.75 }}>
        <Typography id="stage-title" variant="h2">{tr('Stage {number}: {name}', { number: stage, name: names[stage - 1] })}</Typography>
        <Typography variant="body1">{STAGE_INTROS()[stage - 1]}</Typography>
        {/* FR-46-19: until the first completed review. */}
        {!coach && firstReview && review.status === 'OPEN' && (
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }} data-testid="streamline-reassurance">
            {tr('Your answers are saved as you go. You can leave and come back.')}
          </Typography>
        )}
        {/* FR-46-11: the two prompts sit under Tips, open on a first review. */}
        <Box>
          <MuiButton size="small" variant="text" aria-expanded={tipsShown} aria-controls="streamline-tips" onClick={() => setTipsOpen(!tipsShown)}>
            {tipsShown ? tr('Hide tips') : tr('Tips')}
          </MuiButton>
          <Box component="ul" id="streamline-tips" hidden={!tipsShown} sx={{ m: 0, pl: 2.5, color: 'var(--text-secondary)' }}>
            {STAGE_PROMPTS()[stage - 1].map((prompt) => <Typography component="li" variant="body2" key={prompt}>{prompt}</Typography>)}
          </Box>
        </Box>
        {current.state === 'NOT_NEEDED' && (
          <Alert severity="info">{tr('Skipped: {reason}', { reason: current.reason ?? '' })}</Alert>
        )}
      </Box>

      {/* FR-46-05: the count comes from the server's own rule. FR-46-09: the save status. Both are announced politely. */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          {current.total !== undefined && (
            <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid="stage-progress">
              {tr(PROGRESS_LABELS()[stage - 1], { handled: current.handled ?? 0, total: current.total })}
              {!current.required && ` ${tr('(optional)')}`}
            </Typography>
          )}
          {(left.length > 0 || showLeft) && (
            <FormControlLabel control={<Switch size="small" checked={showLeft} onChange={(event) => setShowLeft(event.target.checked)} />}
              label={tr("Show what's left")} />
          )}
        </Box>
        {!coach && (
          <Typography variant="body2" role="status" aria-live="polite" sx={{ color: 'var(--text-secondary)' }} data-testid="save-status">
            {pending > 0 ? tr('Saving…') : failedRows > 0 ? tr('Some changes were not saved') : saveState === 'saved' ? tr('All changes saved') : ''}
          </Typography>
        )}
      </Box>

      {/* FR-46-10: one line above the items. V113 (FR-113-21): it says what a press will use. */}
      {isCurrent && !readOnly && (
        <Box sx={{ display: 'grid', gap: 1 }}>
          {aiLine && <Box sx={{ ...surface('inset'), p: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="body2">
              {suggestionLine(aiCount)}
            </Typography>
            <MuiButton size="small" variant="text" aria-expanded={aiOpen} aria-controls="streamline-ai-panel" onClick={toggleAi}>
              {aiOpen ? tr('Hide') : tr('Show')}
            </MuiButton>
          </Box>}
          <Box id="streamline-ai-panel" hidden={aiLine && !aiOpen}>
            <StreamlineSuggestionsPanel token={token} review={review} stage={stage} actions={actions} onReview={setReview} onCount={setAiCount} />
          </Box>
        </Box>
      )}
      {actionError && <Alert severity="error" onClose={() => setActionError('')}>{actionError}</Alert>}

      {/* FR-46-13: nothing to measure; offer the skip with a reason the user can edit. */}
      {noSpeedData && isCurrent && !readOnly && (
        <Alert severity="info" action={<Button variant="secondary" onClick={() => openSkip(NO_SPEED_DATA_REASON())}>{tr('Skip this stage')}</Button>}>
          {tr('No task here has a start and a finish time yet, so there is nothing to measure. You can skip this stage.')}
        </Alert>
      )}

      {/* V82 (FR-82-21): stages 2 to 5 are weighed against the checked limits. */}
      {stage >= 2 && <StreamlineRealLimits review={review} />}
      {showLeft && left.length === 0 && <Typography variant="body2">{tr('Nothing left in this stage.')}</Typography>}
      {stage === 1 && <QuestionStage {...stageProps} />}
      {stage === 2 && <DeleteStage {...stageProps} />}
      {stage === 3 && <SimplifyStage {...stageProps} />}
      {stage === 4 && <SpeedStage {...stageProps} />}
      {stage === 5 && <AutomateStage {...stageProps} />}

      {isCurrent && !readOnly && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--divider)', pt: 2 }}>
          <Button aria-disabled={done !== 'idle'} onClick={() => { if (done === 'idle') { setDoneError(''); setDone('waiting'); } }}>{stage === 5 ? tr('Finish the review') : tr('Done, next stage')}</Button>
          <Button variant="secondary" onClick={() => openSkip()}>{tr('Skip this stage…')}</Button>
          {/* FR-46-06, BR-46-09: the reason sits next to the button that caused it. */}
          {doneError && <Alert severity="warning" role="alert" sx={{ flexBasis: '100%' }} data-testid="done-refused">{doneError}</Alert>}
        </Box>
      )}
    </Box>
  );

  const page = (
    <PageSection
      title={tr('Streamline: {title}', { title: review.anchorTitle })}
      subtitle={tr('{code} · {anchor} {anchorCode} · {status}', {
        code: review.code,
        anchor,
        anchorCode: review.anchorCode,
        status: review.status !== 'OPEN' ? statuses[review.status]
          : review.ground?.state === 'PENDING' ? tr('Before you start: Boil it down') : tr('Stage {stage} of 5', { stage: review.currentStage }),
      })}
      actions={
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {/* V104 (FR-104-23): a coach goes back to the person, by name and at the same place. */}
          <MuiButton size="small" variant="outlined" component={Link} to={coach ? `/coach/participants/${participantId}` : '/streamline'}
            state={coach ? from : undefined}
            onClick={coach && from?.fromParticipant ? (event: MouseEvent) => { event.preventDefault(); void navigate(-1); } : undefined}>
            {coach && from?.participantName ? tr('Back to {name}', { name: from.participantName }) : tr('All reviews')}
          </MuiButton>
          {/* FR-46-04: Cancel while nothing changed; Stop this review once something has. */}
          {!coach && review.status === 'OPEN' && (review.cancellable
            ? <Button variant="secondary" onClick={() => setCancelOpen(true)}>{tr('Cancel this review')}</Button>
            : <Button variant="secondary" onClick={() => setStopOpen(true)}>{tr('Stop this review')}</Button>)}
          {/* V30 (D-30-10): ask the AI about this review. */}
          {!coach && <PageHelpButton />}
        </Box>
      }
    >
      {/* FR-46-16: the way back to the goal or step. */}
      {!coach && (
        <Typography variant="body2">
          <Link to={anchorPath} data-testid="streamline-anchor-link">
            {tr('{anchor} {code}: {title}', { anchor, code: review.anchorCode, title: review.anchorTitle })}
          </Link>
        </Typography>
      )}
      {coach && <Alert severity="info">{tr("You are viewing a participant's review. Coaches can read it but not change it.")}</Alert>}

      {finished ? (
        <>
          {/* FR-46-14: the finish screen — the summary first, then what to do next. */}
          <SummaryCard review={review} token={token} advice={!coach} />
          <StreamlineOnePage review={review} />
          {!coach && (
            <Box component="section" aria-label={tr('What next')} sx={{ ...surface('card'), display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }} data-testid="finish-actions">
              <MuiButton variant="contained" component={Link} to={anchorPath}>{review.anchorType === 'GOAL' ? tr('Open the goal') : tr('Open the step')}</MuiButton>
              {next && (
                <Button variant="secondary" onClick={() => navigate(previewPath(next.anchorType === 'GOAL' ? { goalId: next.anchorId } : { stepId: next.anchorId }, 'RULE', next.reason))}>
                  {tr('Streamline another: {title}', { title: next.title })}
                </Button>
              )}
              <MuiButton variant="outlined" component={Link} to="/streamline">{tr('See all reviews')}</MuiButton>
            </Box>
          )}
          <Box>
            <MuiButton variant="text" aria-expanded={detailsOpen} aria-controls="streamline-stage-details" onClick={() => setDetailsOpen((open) => !open)}>
              {detailsOpen ? tr('Hide the stages') : tr('See what you did in each stage')}
            </MuiButton>
          </Box>
          <Box id="streamline-stage-details" hidden={!detailsOpen} sx={{ display: 'grid', gap: 2 }}>
            {detailsOpen && stageList}
            {detailsOpen && (showGround ? groundPanel : stagePanel)}
          </Box>
        </>
      ) : (
        <>
          {stageList}
          {review.status !== 'OPEN' && <SummaryCard review={review} token={token} advice={false} />}
          {/* FR-82-22, FR-82-24: On one page once the review has ended, and for a coach at any time. */}
          {(review.status !== 'OPEN' || coach) && <StreamlineOnePage review={review} />}
          {showGround ? groundPanel : stagePanel}
        </>
      )}

      {skipOpen && (
      <Modal onClose={closeSkip} locked={skipAction.locked} title={tr('Why skip this stage?')}>
        <Box component="form" sx={{ display: 'grid', gap: 2 }} onSubmit={(event) => {
          event.preventDefault();
          void skipAction.run(() => run(() => skipStreamlineStage(token, review.id, stage, skipReason), { inDialog: true }), tr('That did not work. Try again.'))
            .then((skipped) => {
              if (!skipped) return;
              setSkipOpen(false);
              setViewStage(null);
            });
        }}>
          <TextField multiline minRows={2} label={tr('Reason (at least 10 characters)')} value={skipReason} onChange={(event) => setSkipReason(event.target.value)} autoFocus />
          <FormError failure={skipAction.failure} slow={skipAction.slow} />
          <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
            <Button type="submit" disabled={skipAction.running || skipReason.trim().length < 10}>{tr('Skip this stage')}</Button>
            <Button variant="secondary" disabled={skipAction.locked} onClick={closeSkip}>{tr('Cancel')}</Button>
          </Box>
        </Box>
      </Modal>
      )}

      {confirmEmpty !== null && (
      <ConfirmDialog
        title={review.anchorType === 'GOAL' ? tr('Leave the goal with no open steps?') : tr('Leave the step with no open tasks?')}
        message={tr('Confirm only if it is finished or no longer needed. You can bring items back afterwards.')}
        confirmLabel={tr('Yes, it is finished or not needed')}
        onClose={() => setConfirmEmpty(null)}
        danger
        onConfirm={() => run(confirmEmpty, { inDialog: true })}
      />
      )}
      {stopOpen && (
      <ConfirmDialog
        title={tr('Stop this review?')}
        message={tr('What you already changed stays changed. The review stops at stage {stage}.', { stage: review.currentStage })}
        confirmLabel={tr('Stop this review')}
        onClose={() => setStopOpen(false)}
        onConfirm={() => run(() => abandonStreamlineReview(token, review.id), { inDialog: true })}
      />
      )}
      {cancelOpen && (
      <ConfirmDialog
        title={tr('Cancel this review?')}
        message={tr('Nothing has changed yet, so the review is removed from your lists. You can start a new one at any time.')}
        confirmLabel={tr('Cancel this review')}
        cancelLabel={tr('Keep it')}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => run(() => cancelStreamlineReview(token, review.id), { inDialog: true, after: () => {
          showToast(tr('Review cancelled.'));
          navigate('/streamline');
        } })}
      />
      )}
    </PageSection>
  );
  // D-30-11: a coach's read-only view has no AI controls.
  return coach ? page : <PageAssistantProvider page="STREAMLINE" itemId={review.id}>{page}</PageAssistantProvider>;
}

/**
 * The five stages. On a laptop, a stepper; V46 (FR-46-17) below 600 px,
 * "Stage 2 of 5: Delete" with previous and next and the stage list in a menu.
 * Locked stages show as locked either way.
 */
function StageNavigation({ review, stage, phone, onChoose }: {
  review: StreamlineReview; stage: number; phone: boolean; onChoose: (stage: number) => void;
}) {
  const names = STAGE_NAMES();
  const states = STATE_LABELS();
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const label = (item: StreamlineStage) => (item.unlocked ? states[item.state] : tr('Locked'));
  if (phone) {
    const previous = review.stages[stage - 2];
    const following = review.stages[stage];
    return (
      <Box sx={{ ...surface('card'), display: 'grid', gap: 1 }} role="navigation" aria-label={tr('Stages')} data-testid="phone-stages">
        <Typography variant="subtitle1" component="p" sx={{ fontWeight: 600 }}>
          {tr('Stage {number} of 5: {name}', { number: stage, name: names[stage - 1] })}
          <Typography component="span" variant="body2" sx={{ color: 'var(--text-secondary)' }}> · {label(review.stages[stage - 1])}</Typography>
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'space-between' }}>
          <MuiButton size="small" variant="outlined" startIcon={<ChevronLeft size={ICON_SIZE.control} aria-hidden="true" />} disabled={!previous} onClick={() => onChoose(stage - 1)}>
            {tr('Previous')}
          </MuiButton>
          <MuiButton size="small" variant="text" aria-haspopup="menu" aria-expanded={menu !== null} onClick={(event) => setMenu(event.currentTarget)}>
            {tr('All stages')}
          </MuiButton>
          <MuiButton size="small" variant="outlined" endIcon={following && !following.unlocked ? <Lock size={ICON_SIZE.inline} aria-hidden="true" /> : <ChevronRight size={ICON_SIZE.control} aria-hidden="true" />}
            disabled={!following || !following.unlocked} onClick={() => onChoose(stage + 1)}>
            {following && !following.unlocked ? tr('Next: Locked') : tr('Next')}
          </MuiButton>
        </Box>
        <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
          {review.stages.map((item) => (
            <MenuItem key={item.number} disabled={!item.unlocked} selected={item.number === stage}
              onClick={() => { setMenu(null); onChoose(item.number); }}>
              {tr('Stage {number}: {name}', { number: item.number, name: names[item.number - 1] })} · {label(item)}
            </MenuItem>
          ))}
        </Menu>
      </Box>
    );
  }
  return (
    <Box sx={{ ...surface('card'), overflowX: 'auto' }}>
      <Stepper nonLinear activeStep={stage - 1} alternativeLabel aria-label={tr('Stages')}>
        {review.stages.map((item) => (
          <Step key={item.number} completed={item.state !== 'PENDING'} disabled={!item.unlocked}>
            <StepButton
              onClick={() => item.unlocked && onChoose(item.number)}
              icon={item.unlocked ? undefined : <Lock size={ICON_SIZE.nav} aria-hidden="true" />}
              // WCAG 2.5.3: the visible name, stage state included, is the accessible name.
              optional={<Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>{label(item)}</Typography>}
            >
              {names[item.number - 1]}
            </StepButton>
          </Step>
        ))}
      </Stepper>
    </Box>
  );
}

/** BRD 27 §2.4: cut / added back / simpler / faster / automated. Counts, never percentages (Q-27-7). */
function SummaryCard({ review, token, advice }: { review: StreamlineReview; token: string; advice: boolean }) {
  const { summary } = review;
  const cutCount = summary.deleted + summary.merged;
  return (
    <Box component="section" aria-label={tr('Summary')} sx={{ ...surface('card'), display: 'grid', gap: 1.5 }}>
      <Typography variant="h2">{review.status === 'COMPLETED' ? tr('Review finished') : tr('Summary')}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, gap: 1 }}>
        <Stat label={tr('Cut')} value={tr('{deleted} deleted · {merged} combined · {kept} kept', { deleted: summary.deleted, merged: summary.merged, kept: summary.kept })} />
        <Stat label={tr('Brought back')} value={tr('{count} of {cut}', { count: summary.addedBack, cut: cutCount })} />
        <Stat label={tr('Faster')} value={tr('{before} → target {target} · now {now}', { before: days(summary.cycleBefore), target: days(summary.cycleTarget), now: days(summary.cycleNow) })} />
        <Stat label={tr('Automated')} value={tr('{repeat} repeating · {remind} reminders · {delegate} delegated', { repeat: summary.repeating, remind: summary.reminders, delegate: summary.delegated })} />
      </Box>
      <BeforeAfter review={review} />
      <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }}>
        {tr('Estimated hours: {before} → {after}. Items cut here can be restored for 90 days and still count as brought back.', { before: hours(summary.hoursBefore), after: hours(summary.hoursAfter) })}
      </Typography>
      {/* V45 (FR-45-09): a hint, not a rule, when fewer than 1 in 10 cut items came back. Counts, never a percentage. */}
      {summary.addBackHint && (
        <Alert severity="info" data-testid="add-back-hint">
          {tr('You cut {cut} and brought back {back}. If fewer than about 1 in 10 come back, you may be able to cut more next time.', { cut: cutCount, back: summary.addedBack })}
        </Alert>
      )}
      {advice && <SummaryAdvice token={token} reviewId={review.id} />}
    </Box>
  );
}

/** FR-113-21: what the closed line says. A press on Show opens the panel; only its button asks AI. */
function suggestionLine(count: SuggestionCount) {
  if (count === 'FAILED') return tr('Saved suggestions could not be loaded.');
  if (count) return tr(count === 1 ? '1 suggestion' : '{count} suggestions', { count });
  return tr('Ask AI for this stage · uses 1 request');
}

/** V30 (D-30-9, SA-FR-07): 2 to 4 points on what to do next. Advice only. */
function SummaryAdvice({ token, reviewId }: { token: string; reviewId: number }) {
  const aiState = useAiState(token);
  const [offerHidden] = useAiOfferHidden();
  const [points, setPoints] = useState<StreamlineAdvice['points'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function ask() {
    setBusy(true);
    setError('');
    try {
      setPoints((await adviseStreamlineSummary(token, reviewId, currentLanguage())).points);
    } catch (adviceError) {
      setError(aiFailureText(adviceError));
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  // V113 (FR-113-13): with AI switched off, or not wanted, no advice is offered.
  const reason = aiState.status?.reason;
  if (!points && (!aiState.known || reason === 'OFF' || (reason === 'NO_CONSENT' && offerHidden))) return null;

  return (
    <Box sx={{ ...surface('inset'), p: 1.5, display: 'grid', gap: 1 }} role="region" aria-label={tr('AI advice')}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="subtitle2">{tr('AI advice')}</Typography>
        {aiState.ready && (
          <Button variant="secondary" disabled={busy} onClick={() => void ask()}>
            {busy ? tr('Thinking…') : points ? tr('Ask again') : tr('Get AI advice')}
          </Button>
        )}
      </Box>
      <AiStateLine token={token} state={aiState} />
      <AiLeftLine status={aiState.status} />
      {error && aiState.ready && <AiFailed message={error} onRetry={() => void ask()} busy={busy} />}
      {points && points.length === 0 && <Typography variant="body2">{tr('No advice this time.')}</Typography>}
      {points && points.length > 0 && (
        <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 0.5 }}>
          {points.map((point, index) => (
            <li key={index}>
              <Typography variant="body2">{point.itemCode && <strong>{point.itemCode}: </strong>}{point.text}</Typography>
            </li>
          ))}
        </Box>
      )}
    </Box>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ ...surface('inset'), p: 1.25 }}>
      <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block' }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
    </Box>
  );
}

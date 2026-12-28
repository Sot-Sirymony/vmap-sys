import { useEffect, useMemo, useRef, useState } from 'react';
import { inViewOnly } from '../../utils/visibility';
import { useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { listDreams } from '../../api/dreamApi';
import { listGoals } from '../../api/goalApi';
import { getMonthlySummary } from '../../api/growthApi';
import { createReview, getReviewPeriod, updateReview } from '../../api/reviewApi';
import { listSteps } from '../../api/stepApi';
import { listVisionAreas } from '../../api/visionAreaApi';
import { tr } from '../../i18n/translate';
import type { MonthlySummary } from '../../types/growth';
import type { Dream, Goal, Review, ReviewPeriod, VisionArea } from '../../types/vision';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Disclosure } from '../common/Disclosure';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { Loading } from '../common/Loading';
import { Modal } from '../common/Modal';
import { DreamWizard } from '../forms/DreamWizard';
import { EditDreamDialog } from '../growth/EditDreamDialog';
import { previewPath } from '../streamline/StreamlineStart';
import { MONTHLY_SECTION_TITLES, StreamlineSection, WhatIsMissingSection, YourDreamsSection } from './MonthlyReviewSections';
import { useFormDraft } from '../../hooks/useFormDraft';
import { monthWords } from './reviewTime';
import { ReviewOutcome } from './ReviewOutcome';
import { useReviewTasks } from './useReviewTasks';
import {
  DECISION_LABELS, initialMonthlyAnswers, MONTHLY_SECTION_COUNT, monthlyRequestFrom, reviewDreams, streamlineCandidates,
  type MonthlyAnswers, type ReviewDream, type StreamlineCandidate,
} from './monthlyReviewModel';
import { GoDeeperSection } from './WeeklyReviewSections';
import { diligenceComplete, isLive, localToday } from './weeklyReviewModel';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { useSaveNumber } from '../../hooks/useSaveNumber';

type Props = {
  token: string;
  /** The reviewed month, YYYY-MM. */
  month: string;
  /** A saved review (finished or a draft) to continue; null writes a new one. */
  existing: Review | null;
  /** The dream of a due review it was started from (V31). */
  relatedDreamId?: number;
  relatedVisionAreaId?: number;
  onClose: () => void;
  /** Called once the dialog is done with a save; `finished` is false for Save and finish later. `quietly`: it was kept only for a task made from it. */
  onSaved: (review: Review, finished: boolean, quietly?: boolean) => void;
};

/** The day saved as the review's date: now for this month, otherwise noon on the month's last day. */
function reviewDateFor(month: string) {
  if (localToday().startsWith(month)) return undefined;
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return `${month}-${String(lastDay).padStart(2, '0')}T12:00:00`;
}

/**
 * V81 phase 4 (FR-81-17 to FR-81-21, D-81-4): the monthly review as a short
 * guided path: decide on each dream, see what is missing, pick one thing to
 * streamline, then the optional parts. Pause acts on the dream when the review
 * is finished; Revise and Streamline are offered right after it.
 */
export function GuidedMonthlyReview({ token, month, existing, relatedDreamId, relatedVisionAreaId, onClose, onSaved }: Props) {
  const navigate = useNavigate();
  const [section, setSection] = useState(0);
  const [period, setPeriod] = useState<ReviewPeriod | null>(null);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [allDreams, setAllDreams] = useState<Dream[] | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [candidates, setCandidates] = useState<StreamlineCandidate[] | null>(null);
  const [answers, setAnswers] = useState<MonthlyAnswers | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState<FormFailure | string>('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmPause, setConfirmPause] = useState<ReviewDream | null>(null);
  const [numbersOpen, setNumbersOpen] = useState(false);
  const [areas, setAreas] = useState<VisionArea[] | null>(null);
  const [addingDream, setAddingDream] = useState(false);
  const [reviewId, setReviewId] = useState<number | null>(existing?.id ?? null);
  const [draft, setDraft] = useState<boolean>(existing ? Boolean(existing.draft) : true);
  // After finishing: the saved review, then the dreams to revise and the Streamline review to start.
  const [finished, setFinished] = useState<Review | null>(null);
  // V108: saved unfinished by Make a task, so the page behind reads its list again when this closes.
  const [keptQuietly, setKeptQuietly] = useState<Review | null>(null);
  const [revising, setRevising] = useState<ReviewDream | null>(null);
  const [revised, setRevised] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const live = isLive(existing);

  useEffect(() => {
    let current = true;
    const fail = (failure: unknown) => current && setLoadError(failure instanceof Error ? tr(failure.message) : tr('Unable to load your month.'));
    getReviewPeriod(token, 'MONTHLY', `${month}-01`)
      .then((next) => {
        if (!current) return;
        setPeriod(next);
        setAnswers(initialMonthlyAnswers(existing, next));
      })
      .catch(fail);
    getMonthlySummary(token, month).then((next) => current && setSummary(next)).catch(() => undefined);
    Promise.all([listDreams(token), listGoals(token), listSteps(token)])
      .then(([dreams, goalList, steps]) => {
        if (!current) return;
        setAllDreams(dreams);
        setGoals(goalList);
        setCandidates(streamlineCandidates(inViewOnly(goalList), inViewOnly(steps)));
      })
      .catch(fail);
    return () => {
      current = false;
    };
    // The review being written does not change while the dialog is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, month]);

  // NFR-81-04: focus moves to the section title on Next and Back.
  useEffect(() => {
    heading.current?.focus();
  }, [section, period, finished]);

  const dreams = allDreams ? reviewDreams(allDreams, goals, (existing?.dreamDecisions ?? []).map((decision) => decision.dreamId)) : null;

  // V110 (FR-110-22): what is not saved yet survives a reload, and is offered when this review opens again.
  const typed = useMemo(() => ({ answers }), [answers]);
  const unsaved = useFormDraft({
    name: `monthly-review:${month}`, id: existing?.id ?? null, savedAs: reviewId, open: answers !== null && finished === null, values: typed,
    onRestore: (found) => {
      setAnswers(found.answers);
      setDirty(true);
    },
  });

  function update(patch: Partial<MonthlyAnswers>) {
    setAnswers((current) => (current ? { ...current, ...patch } : current));
    setDirty(true);
    setError('');
  }

  function request(asDraft: boolean) {
    return monthlyRequestFrom(answers!, period, {
      draft: asDraft, live, existing, dreams: dreams!,
      reviewDate: existing ? undefined : reviewDateFor(month),
      relatedDreamId: existing?.relatedDreamId ?? relatedDreamId,
      relatedVisionAreaId: existing?.relatedVisionAreaId ?? relatedVisionAreaId,
    });
  }

  const saveNumber = useSaveNumber();

  /** V108 (FR-108-02): a task names its review, so an unfinished one is saved as it is now. A finished one stays as it is. */
  async function savedReviewId() {
    if (reviewId !== null && !draft) return reviewId;
    const saved = reviewId === null ? await createReview(token, request(true), saveNumber.of()) : await updateReview(token, reviewId, request(true));
    setReviewId(saved.id);
    setKeptQuietly(saved);
    return saved.id;
  }
  const tasks = useReviewTasks({ token, saved: existing?.followUps ?? [], reviewId: savedReviewId });

  async function save(finish: boolean) {
    if (!answers || !dreams) return;
    if (!diligenceComplete(answers)) {
      setSection(MONTHLY_SECTION_COUNT - 1);
      setError(tr('Answer every diligence question, or skip the whole checklist.'));
      return;
    }
    setSaving(true);
    setError('');
    const forgetUnsaved = unsaved.saving();
    const finishing = finish && (draft || reviewId === null);
    try {
      const saved = reviewId === null ? await createReview(token, request(!finish), saveNumber.of()) : await updateReview(token, reviewId, request(!finish));
      setReviewId(saved.id);
      setDraft(Boolean(saved.draft));
      forgetUnsaved();
      setDirty(false);
      // V108 (FR-108-08): finishing always ends with what came out of the review.
      if (finishing) {
        setFinished(saved);
      } else {
        onSaved(saved, finish);
      }
    } catch (failure) {
      // The refusal is shown here and every answer stays as typed.
      setError(toFailure(failure, tr('The review could not be saved. Try again.')));
    } finally {
      setSaving(false);
    }
  }

  function close() {
    if (keptQuietly) onSaved(keptQuietly, false, true);
    else onClose();
  }

  function requestClose() {
    if (finished) {
      onSaved(finished, true);
    } else if (dirty) {
      setConfirmClose(true);
    } else {
      close();
    }
  }

  function openAddDream() {
    setAddingDream(true);
    if (areas === null) {
      listVisionAreas(token).then(setAreas).catch(() => setAreas([]));
    }
  }

  const streamlineChoice = answers?.streamline ? candidates?.find((item) => item.line === answers.streamline) : undefined;

  function startStreamline() {
    if (!finished || !streamlineChoice) return;
    onSaved(finished, true);
    navigate(previewPath(streamlineChoice.anchor, 'MONTHLY_REVIEW'));
  }

  const last = section === MONTHLY_SECTION_COUNT - 1;
  const ready = answers && period && dreams;
  let footer;
  if (finished) {
    footer = streamlineChoice
      ? (
        <>
          <Button variant="text" onClick={() => onSaved(finished, true)}>{tr('Not now')}</Button>
          <Button onClick={startStreamline}>{tr('Start the Streamline review')}</Button>
        </>
      )
      : <Button onClick={() => onSaved(finished, true)}>{tr('Done')}</Button>;
  } else if (ready) {
    footer = (
      <>
        <FormError failure={error} />
        {section > 0 && <Button variant="text" onClick={() => setSection(section - 1)} disabled={saving}>{tr('Back')}</Button>}
        {(draft || reviewId === null) && (
          <Button variant="secondary" onClick={() => void save(false)} disabled={saving}>{tr('Save and finish later')}</Button>
        )}
        {last
          ? (
            <Button onClick={() => void save(true)} disabled={saving}>
              {saving ? tr('Saving...') : draft || reviewId === null ? tr('Finish review') : tr('Save changes')}
            </Button>
          )
          : <Button onClick={() => setSection(section + 1)} disabled={saving}>{tr('Next')}</Button>}
      </>
    );
  }

  const decided = finished && dreams && answers ? dreams.filter((dream) => answers.decisions[dream.id]?.decision) : [];
  const toRevise = finished && dreams && answers ? dreams.filter((dream) => answers.decisions[dream.id]?.decision === 'REVISE') : [];

  return (
    <>
      <Modal title={tr('Monthly review: {time}', { time: monthWords(month) })} onClose={requestClose} footer={footer} fullScreenOnPhone>
        {loadError && <Alert severity="error">{loadError}</Alert>}
        {!loadError && !ready && <Loading />}
        {ready && finished && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="h6" component="h3" tabIndex={-1} ref={heading} sx={{ outline: 'none' }}>{tr('Review finished')}</Typography>
            {decided.length > 0 && (
              <section aria-label={tr('Your decisions')}>
                <Typography variant="subtitle2" component="h4">{tr('Your decisions')}</Typography>
                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                  {decided.map((dream) => (
                    <li key={dream.id}>{dream.code} {dream.title}: {tr(DECISION_LABELS[answers.decisions[dream.id].decision!])}</li>
                  ))}
                </Box>
              </section>
            )}
            {(decided.length === 0 || tasks.made.length > 0 || answers.nextActions.trim()) && (
              <ReviewOutcome made={tasks.made} nextActions={answers.nextActions} onMake={(line) => void tasks.start(line)} undoOf={tasks.undoOf} />
            )}
            {toRevise.length > 0 && (
              <div>
                <Typography variant="body2">{tr('You chose to revise these dreams. Change each one now, or later from Dreams.')}</Typography>
                <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                  {toRevise.map((dream) => (
                    <li key={dream.id}>
                      {revised.includes(dream.id)
                        ? <Typography variant="body2" sx={{ py: 1 }}>{tr('{dream}: revised', { dream: `${dream.code} ${dream.title}` })}</Typography>
                        : <Button variant="text" onClick={() => setRevising(dream)}>{tr('Revise {dream}', { dream: `${dream.code} ${dream.title}` })}</Button>}
                    </li>
                  ))}
                </Box>
              </div>
            )}
            {streamlineChoice && (
              <Typography variant="body2">{tr('Next, the Streamline review of {item}.', { item: streamlineChoice.line })}</Typography>
            )}
            {tasks.notice}
          </Stack>
        )}
        {ready && !finished && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            {unsaved.offered && <DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} />}
            {section === 0 && summary && (
              <Disclosure label={tr('Your month in numbers')} open={numbersOpen} onToggle={setNumbersOpen}>
                <ul>
                  <li>{tr('Complete Daily Log days: {count}', { count: summary.completeDays })}</li>
                  <li>{tr('Task diligence: {value}', { value: summary.taskDiligencePercent == null ? tr('Not scored yet') : `${summary.taskDiligencePercent}%` })}</li>
                  <li>{tr('Dream steps done: {count}', { count: summary.stepsDone })}</li>
                  <li>{tr('Goals that changed this month')}: {summary.goalUpdates.length}</li>
                </ul>
              </Disclosure>
            )}
            <div>
              <Typography variant="body2" color="text.secondary">
                {tr('{current} of {total}', { current: section + 1, total: MONTHLY_SECTION_COUNT })}
              </Typography>
              <Typography variant="h6" component="h3" tabIndex={-1} ref={heading} sx={{ outline: 'none' }}>
                {tr(MONTHLY_SECTION_TITLES[section])}
              </Typography>
            </div>
            {section === 0 && (
              <YourDreamsSection dreams={dreams} answers={answers} update={update} onPause={setConfirmPause} onAddDream={openAddDream} />
            )}
            {section === 1 && <WhatIsMissingSection period={period} answers={answers} update={update} live={live} tasks={tasks} />}
            {section === 2 && <StreamlineSection answers={answers} update={update} candidates={candidates} />}
            {section === 3 && <GoDeeperSection token={token} reviewId={reviewId} answers={answers} update={update} />}
            {tasks.notice}
          </Stack>
        )}
      </Modal>
      {tasks.dialog}
      {confirmPause && answers && (
        <ConfirmDialog
          title={tr('Pause {dream}?', { dream: `${confirmPause.code} ${confirmPause.title}` })}
          message={tr('The dream is set to Paused when you finish this review. You can make it active again from Dreams.')}
          confirmLabel={tr('Pause the dream')}
          cancelLabel={tr('Keep it as it is')}
          onConfirm={() => {
            const current = answers.decisions[confirmPause.id] ?? { decision: null, note: '' };
            update({ decisions: { ...answers.decisions, [confirmPause.id]: { ...current, decision: 'PAUSE' } } });
            setConfirmPause(null);
          }}
          onClose={() => setConfirmPause(null)} />
      )}
      {addingDream && areas !== null && (
        <DreamWizard token={token} visionAreas={areas} onClose={() => setAddingDream(false)}
          onCreated={(dream) => {
            setAllDreams((current) => (current ? [...current, dream] : [dream]));
            setAddingDream(false);
          }} />
      )}
      {revising && (
        <EditDreamDialog token={token} dreamId={revising.id} onClose={() => setRevising(null)}
          onSaved={async () => {
            setRevised((current) => [...current, revising.id]);
            setRevising(null);
          }} />
      )}
      {confirmClose && (
        <ConfirmDialog
          title={tr('Close this review?')}
          message={tr('Your latest answers are not saved. Save and finish later keeps them.')}
          confirmLabel={tr('Close without saving')}
          cancelLabel={tr('Keep writing')}
          danger
          onConfirm={() => {
            setConfirmClose(false);
            close();
          }}
          onClose={() => setConfirmClose(false)} />
      )}
    </>
  );
}

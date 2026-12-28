import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { inViewOnly } from '../../utils/visibility';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getAiStatus } from '../../api/aiApi';
import { draftWeeklyReview } from '../../api/aiDailyApi';
import { getWeeklySummary } from '../../api/growthApi';
import { saveInnerBlockerCheckins } from '../../api/innerBlockerApi';
import { createReview, getReviewPeriod, updateReview } from '../../api/reviewApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { currentLanguage, tr } from '../../i18n/translate';
import type { WeeklySummary } from '../../types/growth';
import type { AiStatus, Review, ReviewFollowUp, ReviewPeriod } from '../../types/vision';
import { WhenAiOn } from '../ai/WhenAiOn';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Disclosure } from '../common/Disclosure';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { Loading } from '../common/Loading';
import { Modal } from '../common/Modal';
import { useFormDraft } from '../../hooks/useFormDraft';
import { LastWeekPlan } from './LastWeekPlan';
import { ReviewOutcome } from './ReviewOutcome';
import { spanWords } from './reviewTime';
import { ReviewWithAssistant } from './ReviewWithAssistant';
import { useLateWork } from './useLateWork';
import { useReviewTasks } from './useReviewTasks';
import type { CheckinAnswers } from '../inner-blockers/WeeklyInnerBlockerCheckins';
import {
  GoDeeperSection, SECTION_TITLES, TopThreeSection, WhatILearnedSection, WhatIsStuckSection, WhatMovedSection,
} from './WeeklyReviewSections';
import {
  addDays, diligenceComplete, initialAnswers, isLive, itemKey, localToday, requestFrom, SECTION_COUNT, topCandidates,
  type TopCandidate, type WeeklyAnswers,
} from './weeklyReviewModel';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { useSaveNumber } from '../../hooks/useSaveNumber';

type Props = {
  token: string;
  /** The Monday of the reviewed week. */
  weekStart: string;
  /** A saved review (finished or a draft) to continue; null writes a new one. */
  existing: Review | null;
  /** The dream of a due review it was started from (V31). */
  relatedDreamId?: number;
  relatedVisionAreaId?: number;
  onClose: () => void;
  /** Called after each save; `finished` is false for Save and finish later. `quietly`: it was kept only for a task made from it. */
  onSaved: (review: Review, finished: boolean, quietly?: boolean) => void;
};

/**
 * V81 phase 3 (FR-81-08 to FR-81-16, D-81-1 option A): the weekly review as a
 * short guided path, one section per screen. It starts from what the plan says
 * about the week, can be saved unfinished and continued, and keeps every review
 * field as text so older readers of reviews are unchanged.
 */
export function GuidedWeeklyReview({ token, weekStart, existing, relatedDreamId, relatedVisionAreaId, onClose, onSaved }: Props) {
  const [section, setSection] = useState(0);
  const [period, setPeriod] = useState<ReviewPeriod | null>(null);
  const [week, setWeek] = useState<WeeklySummary | null>(null);
  const [candidates, setCandidates] = useState<TopCandidate[] | null>(null);
  const [answers, setAnswers] = useState<WeeklyAnswers | null>(null);
  const [checkins, setCheckins] = useState<CheckinAnswers>({});
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState<FormFailure | string>('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [numbersOpen, setNumbersOpen] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [reviewId, setReviewId] = useState<number | null>(existing?.id ?? null);
  const [draft, setDraft] = useState<boolean>(existing ? Boolean(existing.draft) : true);
  // V108 (FR-108-08): the review just finished, shown with what came out of it.
  const [finished, setFinished] = useState<Review | null>(null);
  // V108: saved unfinished by Make a task, so the page behind reads its list again when this closes.
  const [keptQuietly, setKeptQuietly] = useState<Review | null>(null);
  const [stepOfTask, setStepOfTask] = useState<ReadonlyMap<number, number>>(new Map());
  // V84 (FR-84-12, FR-84-18): with the assistant's tools on, the review can be done with it; otherwise the V9 draft.
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [withAssistant, setWithAssistant] = useState(false);

  useEffect(() => {
    getAiStatus(token).then(setAiStatus).catch(() => setAiStatus(null));
  }, [token]);
  const assistantOn = aiStatus?.assistantTools === true && aiStatus.reason !== 'OFF';
  const heading = useRef<HTMLHeadingElement>(null);
  const live = isLive(existing);

  useEffect(() => {
    let current = true;
    getReviewPeriod(token, 'WEEKLY', weekStart)
      .then((next) => {
        if (!current) return;
        setPeriod(next);
        setAnswers(initialAnswers(existing, next));
      })
      .catch((failure: unknown) => current && setLoadError(failure instanceof Error ? tr(failure.message) : tr('Unable to load your week.')));
    getWeeklySummary(token, weekStart).then((next) => current && setWeek(next)).catch(() => undefined);
    Promise.all([listTasks(token), listSteps(token)])
      .then(([tasks, steps]) => {
        if (!current) return;
        setCandidates(topCandidates(inViewOnly(tasks), inViewOnly(steps), localToday()));
        setStepOfTask(new Map(tasks.map((task) => [task.id, task.stepId])));
      })
      .catch(() => current && setCandidates([]));
    return () => {
      current = false;
    };
    // The review being written does not change while the dialog is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, weekStart]);

  // NFR-81-04: focus moves to the section title on Next and Back.
  useEffect(() => {
    heading.current?.focus();
  }, [section, period, finished]);

  // V110 (FR-110-22): what is not saved yet survives a reload, and is offered when this review opens again.
  const typed = useMemo(() => ({ answers, checkins }), [answers, checkins]);
  const unsaved = useFormDraft({
    name: `weekly-review:${weekStart}`, id: existing?.id ?? null, savedAs: reviewId, open: answers !== null && finished === null, values: typed,
    onRestore: (found) => {
      setAnswers(found.answers);
      setCheckins(found.checkins);
      setDirty(true);
    },
  });

  function update(patch: Partial<WeeklyAnswers>) {
    setAnswers((current) => (current ? { ...current, ...patch } : current));
    setDirty(true);
    setError('');
  }

  function changeCheckins(next: CheckinAnswers) {
    setCheckins(next);
  }

  const late = useLateWork(token, live ? period?.overdue ?? [] : []);

  function request(current: WeeklyAnswers, asDraft: boolean) {
    return requestFrom(current, period, {
      draft: asDraft, live, weekStart, sundayOpen: Boolean(week?.sundayOpen),
      relatedDreamId: existing?.relatedDreamId ?? relatedDreamId,
      relatedVisionAreaId: existing?.relatedVisionAreaId ?? relatedVisionAreaId,
    });
  }

  const saveNumber = useSaveNumber();

  /** V108 (FR-108-02): a task names its review, so an unfinished one is saved as it is now. A finished one stays as it is. */
  async function savedReviewId() {
    if (reviewId !== null && !draft) return reviewId;
    const saved = reviewId === null ? await createReview(token, request(answers!, true), saveNumber.of()) : await updateReview(token, reviewId, request(answers!, true));
    setReviewId(saved.id);
    setKeptQuietly(saved);
    return saved.id;
  }

  const dropFromTop = useCallback((gone: ReviewFollowUp[]) => {
    const keys = new Set(gone.map((item) => `${item.kind}:${item.recordId}`));
    setAnswers((current) => (current ? { ...current, top: current.top.filter((item) => !keys.has(itemKey(item))) } : current));
  }, []);
  const tasks = useReviewTasks({ token, saved: existing?.followUps ?? [], reviewId: savedReviewId, onUndone: dropFromTop });

  async function save(finish: boolean) {
    if (!answers) return;
    if (!diligenceComplete(answers)) {
      setSection(SECTION_COUNT - 1);
      setError(tr('Answer every diligence question, or skip the whole checklist.'));
      return;
    }
    setSaving(true);
    setError('');
    const forgetUnsaved = unsaved.saving();
    const finishing = finish && (draft || reviewId === null);
    try {
      const saved = reviewId === null ? await createReview(token, request(answers, !finish), saveNumber.of()) : await updateReview(token, reviewId, request(answers, !finish));
      setReviewId(saved.id);
      setDraft(Boolean(saved.draft));
      // Only answers the user gave are sent, so a section left closed never clears saved check-ins.
      if (Object.keys(checkins).length > 0) {
        await saveInnerBlockerCheckins(token, saved.id, Object.entries(checkins)
          .map(([innerBlockerId, answer]) => ({ innerBlockerId: Number(innerBlockerId), answer })));
      }
      forgetUnsaved();
      setDirty(false);
      if (finishing) setFinished(saved);
      else onSaved(saved, finish);
    } catch (failure) {
      // FR-81-23-style: the refusal is shown here and every answer stays as typed.
      setError(toFailure(failure, tr('The review could not be saved. Try again.')));
    } finally {
      setSaving(false);
    }
  }

  /** FR-81-15: the AI draft fills sections 1 to 4 as before; the user checks each one. */
  async function draftWithAi() {
    setAiDrafting(true);
    setError('');
    try {
      const ai = await draftWeeklyReview(token, currentLanguage());
      update({
        summary: ai.summary ?? '',
        extraMoved: ai.completedTasks ?? '',
        inTheWay: [ai.blockedTasks, ai.delayedTasks].filter(Boolean).join('\n'),
        lessons: ai.lessonsLearned ?? '',
        nextActions: ai.nextActions ?? '',
      });
    } catch (failure) {
      setError(toFailure(failure, tr('AI help is temporarily unavailable.')));
    } finally {
      setAiDrafting(false);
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

  const last = section === SECTION_COUNT - 1;
  const footer = finished ? <Button onClick={() => onSaved(finished, true)}>{tr('Done')}</Button> : answers && period ? (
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
  ) : undefined;

  const title = tr('Weekly review: {time}', { time: spanWords({ type: 'WEEKLY', start: weekStart, end: addDays(weekStart, 6) }) });

  return (
    <>
      <Modal title={title} onClose={requestClose} footer={footer} fullScreenOnPhone>
        {loadError && <Alert severity="error">{loadError}</Alert>}
        {!loadError && (!answers || !period) && <Loading />}
        {finished && answers && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="h6" component="h3" tabIndex={-1} ref={heading} sx={{ outline: 'none' }}>{tr('Review finished')}</Typography>
            <ReviewOutcome made={tasks.made} late={late.outcomes} top={answers.top} nextActions={answers.nextActions}
              onMake={(line) => void tasks.start(line)} undoOf={tasks.undoOf} />
            {tasks.notice}
          </Stack>
        )}
        {answers && period && !finished && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            {unsaved.offered && <DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} />}
            {section === 0 && week && (
              <Disclosure label={tr('Your week in numbers')} open={numbersOpen} onToggle={setNumbersOpen}>
                <ul>
                  <li>{tr('Complete Daily Log days')}: {tr('{count} of 7', { count: week.daysComplete })}</li>
                  <li>{tr('Tasks done %')}: {week.tasksDonePercent == null ? tr('No tasks planned') : `${week.tasksDonePercent}%`}</li>
                  <li>{tr('Steps done %')}: {week.stepsDonePercent == null ? tr('No steps planned') : `${week.stepsDonePercent}%`}</li>
                  <li>{tr('Requests sent')}: {week.requests}</li>
                </ul>
              </Disclosure>
            )}
            <div>
              <Typography variant="body2" color="text.secondary">
                {tr('{current} of {total}', { current: section + 1, total: SECTION_COUNT })}
              </Typography>
              <Typography variant="h6" component="h3" tabIndex={-1} ref={heading} sx={{ outline: 'none' }}>
                {tr(SECTION_TITLES[section])}
              </Typography>
            </div>
            {assistantOn && aiStatus && !withAssistant && (
              <div>
                <Button type="button" variant="text" onClick={() => setWithAssistant(true)}>{tr('Review my week with the assistant')}</Button>
              </div>
            )}
            {assistantOn && aiStatus && withAssistant && (
              <ReviewWithAssistant token={token} status={aiStatus} onStatusChange={setAiStatus} weekStart={weekStart}
                candidates={candidates} update={update} onSection={setSection} />
            )}
            {section === 0 && !assistantOn && (
              <WhenAiOn token={token}>
                <div>
                  <Button type="button" variant="secondary" disabled={aiDrafting} onClick={() => void draftWithAi()}>
                    {aiDrafting ? tr('The assistant is thinking…') : tr('Draft with AI')}
                  </Button>
                  <span className="field-hint">{tr('Fills the review from your last seven days. Check each section before you finish.')}</span>
                </div>
              </WhenAiOn>
            )}
            {section === 0 && live && period.previous && <LastWeekPlan previous={period.previous} answers={answers} update={update} />}
            {section === 0 && <WhatMovedSection period={period} answers={answers} update={update} />}
            {section === 1 && <WhatIsStuckSection period={period} answers={answers} update={update} live={live} late={late} stepOf={(taskId) => stepOfTask.get(taskId)} />}
            {section === 2 && <WhatILearnedSection answers={answers} update={update} />}
            {section === 3 && (
              <TopThreeSection answers={answers} update={update} candidates={candidates} sundayOpen={Boolean(week?.sundayOpen)} tasks={tasks} />
            )}
            {section === 4 && (
              <GoDeeperSection token={token} reviewId={reviewId} answers={answers} update={update} verses={week?.verses ?? []}
                sundayOpen={Boolean(week?.sundayOpen)} checkins={checkins} onCheckins={changeCheckins} />
            )}
            {tasks.notice}
          </Stack>
        )}
      </Modal>
      {tasks.dialog}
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

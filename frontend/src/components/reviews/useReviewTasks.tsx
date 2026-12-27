import { useEffect, useRef, useState, type ReactNode } from 'react';
import Typography from '@mui/material/Typography';
import { createFollowUp, undoFollowUp } from '../../api/followUpApi';
import { listGoals } from '../../api/goalApi';
import { getReview } from '../../api/reviewApi';
import { listSteps } from '../../api/stepApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { FollowUp, Goal, ReviewFollowUp, VisionStep } from '../../types/vision';
import { inViewOnly } from '../../utils/visibility';
import { ActionDialog } from '../obstacles/HelperAction';
import { endOfNextWeek, LINE_LIMIT } from './nextActions';
import { localToday } from './weeklyReviewModel';

const TITLE_LIMIT = 220;
/** The server takes an action back for two minutes; the button goes a little earlier. */
const UNDO_FOR = 110_000;

/**
 * V108 (FR-108-02 to FR-108-04): Make a task from a line of a review, the way
 * obstacles and partners make theirs, with the same Undo. The Undo stands beside
 * the line and what happened is said inside the dialog: a message of the app is
 * outside it, out of reach for a keyboard or a screen reader. A review that is
 * not saved yet is saved unfinished first, because the task names its review.
 */
export function useReviewTasks({ token, saved, reviewId, onUndone }: {
  token: string;
  /** The tasks the review has already. */
  saved: ReviewFollowUp[];
  /** The id of the review, saved now when it has none. Rejects when that fails. */
  reviewId: () => Promise<number>;
  /** Tasks taken back with Undo, so a choice made with them can go too. */
  onUndone?: (gone: ReviewFollowUp[]) => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [made, setMade] = useState<ReviewFollowUp[]>(saved);
  const [line, setLine] = useState<string | null>(null);
  const [places, setPlaces] = useState<{ goals: Goal[]; steps: VisionStep[] } | null>(null);
  const id = useRef<number | null>(null);
  const known = useRef(made);

  const [undoable, setUndoable] = useState<ReadonlySet<number>>(new Set());
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  /** The tasks as the server has them. Without an answer the list stays, with `added` in it, so nothing is made twice. */
  async function reload(added?: ReviewFollowUp) {
    const before = known.current;
    const next = await getReview(token, id.current!).then((review) => review.followUps ?? [])
      .catch(() => (added ? [...before, added] : before));
    known.current = next;
    setMade(next);
  }

  function setUndo(followUp: number, on: boolean) {
    setUndoable((current) => {
      const next = new Set(current);
      if (on) next.add(followUp);
      else next.delete(followUp);
      return next;
    });
  }

  async function make(request: Parameters<typeof createFollowUp>[1]) {
    const created = await createFollowUp(token, request);
    await reload(asMade(created, request.sourceText ?? created.title));
    setUndo(created.id, true);
    timers.current.add(setTimeout(() => setUndo(created.id, false), UNDO_FOR));
    setNotice({ text: tr('{what} created from {source}.', { what: created.kind === 'STEP' ? tr('Step') : tr('Task'), source: tr('your review') }) });
  }

  async function undo(item: ReviewFollowUp) {
    setUndo(item.id, false);
    try {
      await undoFollowUp(token, item.id);
      known.current = known.current.filter((other) => other.id !== item.id);
      setMade(known.current);
      onUndone?.([item]);
      setNotice({ text: tr('Undone.') });
    } catch (failure) {
      setNotice({ text: failure instanceof Error ? tr(failure.message) : tr('Could not undo.'), error: true });
    }
  }

  async function start(text: string) {
    try {
      const [goals, steps] = await Promise.all([listGoals(token), listSteps(token)]);
      setPlaces({ goals: inViewOnly(goals), steps: inViewOnly(steps) });
      setLine(text);
    } catch (failure) {
      showToast(failure instanceof Error ? tr(failure.message) : tr('Unable to load your plan.'), { kind: 'error' });
    }
  }

  const dialog: ReactNode = line !== null && places && (
    <ActionDialog
      heading={tr('Make a task')}
      kind="TASK"
      initialTitle={line.slice(0, TITLE_LIMIT)}
      initialDate={endOfNextWeek(localToday())}
      defaultOwner={user?.fullName ?? ''}
      allowChecklist
      places={places}
      followText={tr('The line stays in your review and shows the state of the task.')}
      onClose={() => setLine(null)}
      submit={async (request) => {
        id.current = await reviewId();
        await make({ ...request, sourceType: 'REVIEW', sourceId: id.current, sourceText: line.slice(0, LINE_LIMIT).trim() });
        setLine(null);
      }} />
  );

  return {
    made,
    start,
    dialog,
    undoOf: (item: ReviewFollowUp) => (undoable.has(item.id) ? () => void undo(item) : undefined),
    /** Always on the page, so that a change in it is read out. */
    notice: (
      <Typography role="status" variant="body2" color={notice?.error ? 'error' : 'text.secondary'}>{notice?.text}</Typography>
    ) as ReactNode,
  };
}

function asMade(created: FollowUp, line: string): ReviewFollowUp {
  return {
    id: created.id, line, kind: created.kind, recordId: created.recordId, code: created.recordCode ?? null, title: created.title,
    status: created.status, date: created.date ?? null, done: false, archived: false,
  };
}

export type ReviewTasks = ReturnType<typeof useReviewTasks>;

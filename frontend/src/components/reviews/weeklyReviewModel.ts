import type {
  Priority, Review, ReviewItemKind, ReviewPeriod, ReviewPeriodItem, ReviewRequest, TaskItem, VisionStep,
} from '../../types/vision';
import { DILIGENCE_QUESTIONS, EMPTY_DILIGENCE, type DiligenceKey } from './diligence';
import { personNow } from '../../utils/localDate';

/**
 * V81 phase 3 (FR-81-08 to FR-81-16): the guided weekly review's answers, and
 * how they become the review's text fields. The text fields stay the record of
 * the review (FR-81-04), so the Excel export, the plan PDF and the connector
 * read a guided review exactly like one written before V81.
 */

export const SECTION_COUNT = 5;
export const TOP_LIMIT = 3;

export type TopChoice = { kind: ReviewItemKind; id: number; code?: string | null; title: string; done?: boolean };

export type WeeklyAnswers = {
  /** Keys (`TASK:12`) of completed items kept in What moved. */
  ticked: string[];
  /** Anything else that moved; also holds a saved review's lines that are not in the plan list. */
  extraMoved: string;
  /** What is in the way; also holds a saved review's lines that are not stuck work. */
  inTheWay: string;
  lessons: string;
  nextActions: string;
  nextWeekFocus: string;
  topVerseId: string;
  top: TopChoice[];
  diligence: Record<DiligenceKey, boolean | null>;
  diligenceNote: string;
  gratitude: string;
  summary: string;
  /** A finished review's delayed work, kept as written; a live review writes today's overdue work instead. */
  delayed: string;
};

export function itemKey(item: { kind: ReviewItemKind; id: number }) {
  return `${item.kind}:${item.id}`;
}

/** The line saved for a stuck item: its code and title, then why it is stuck. */
export function stuckLine(item: ReviewPeriodItem) {
  return item.reason ? `${item.line}: ${item.reason}` : item.line;
}

function lines(text: string | undefined | null) {
  return (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
}

/**
 * The answers for a new review, or for a saved one. A saved review's lines that
 * match a completed item of its week are ticked again; every other line stays in
 * its box, so nothing written before V81 is lost (FR-81-25).
 */
export function initialAnswers(existing: Review | null, period: ReviewPeriod | null): WeeklyAnswers {
  const completed = period?.completed ?? [];
  if (!existing) {
    return {
      ticked: completed.map(itemKey), extraMoved: '', inTheWay: '', lessons: '', nextActions: '', nextWeekFocus: '',
      topVerseId: '', top: [], diligence: { ...EMPTY_DILIGENCE }, diligenceNote: '', gratitude: '', summary: '', delayed: '',
    };
  }
  const savedCompleted = lines(existing.completedTasks);
  const byLine = new Map(completed.map((item) => [item.line, item]));
  const ticked = savedCompleted.filter((line) => byLine.has(line)).map((line) => itemKey(byLine.get(line)!));
  const live = isLive(existing);
  const stuckLines = new Set((period?.stuck ?? []).map(stuckLine));
  const savedBlocked = lines(existing.blockedTasks);
  return {
    ticked,
    extraMoved: savedCompleted.filter((line) => !byLine.has(line)).join('\n'),
    inTheWay: (live ? savedBlocked.filter((line) => !stuckLines.has(line)) : savedBlocked).join('\n'),
    lessons: existing.lessonsLearned ?? '',
    nextActions: existing.nextActions ?? '',
    nextWeekFocus: existing.nextWeekFocus ?? '',
    topVerseId: existing.topVerseId ? String(existing.topVerseId) : '',
    top: (existing.topItems ?? []).map((item) => ({ kind: item.kind, id: item.id, code: item.code, title: item.title, done: item.done })),
    diligence: Object.fromEntries(DILIGENCE_QUESTIONS.map((question) => [question.key, existing[question.key] ?? null])) as WeeklyAnswers['diligence'],
    diligenceNote: existing.diligenceNote ?? '',
    gratitude: '',
    summary: existing.summary ?? '',
    delayed: existing.delayedTasks ?? '',
  };
}

/** A new review or a draft is written from the plan as it is today; a finished review keeps what it said then. */
export function isLive(existing: Review | null) {
  return !existing || Boolean(existing.draft);
}

export function diligenceAnswered(answers: Pick<WeeklyAnswers, 'diligence'>) {
  return DILIGENCE_QUESTIONS.filter((question) => answers.diligence[question.key] !== null).length;
}

/** FR-53 / FR-81-07: the checkup is all ten or none. */
export function diligenceComplete(answers: Pick<WeeklyAnswers, 'diligence'>) {
  const answered = diligenceAnswered(answers);
  return answered === 0 || answered === DILIGENCE_QUESTIONS.length;
}

function joined(...parts: string[]) {
  return parts.map((part) => part.trim()).filter(Boolean).join('\n');
}

export type SaveOptions = {
  draft: boolean;
  live: boolean;
  weekStart: string;
  sundayOpen: boolean;
  relatedDreamId?: number;
  relatedVisionAreaId?: number;
};

/** The review request for the answers (FR-81-04: ticked items are saved as one line each, with their code). */
export function requestFrom(answers: WeeklyAnswers, period: ReviewPeriod | null, options: SaveOptions): ReviewRequest {
  const ticked = new Set(answers.ticked);
  const moved = (period?.completed ?? []).filter((item) => ticked.has(itemKey(item))).map((item) => item.line);
  const stuck = options.live ? (period?.stuck ?? []).map(stuckLine) : [];
  const delayed = options.live ? (period?.overdue ?? []).map((item) => item.line).join('\n') : answers.delayed;
  const includeChecklist = diligenceAnswered(answers) === DILIGENCE_QUESTIONS.length;
  const request: ReviewRequest = {
    reviewType: 'WEEKLY',
    draft: options.draft,
    weekStart: options.weekStart,
    relatedDreamId: options.relatedDreamId,
    relatedVisionAreaId: options.relatedVisionAreaId,
    summary: answers.summary.trim() || undefined,
    completedTasks: joined(...moved, answers.extraMoved),
    blockedTasks: joined(...stuck, answers.inTheWay),
    delayedTasks: delayed,
    lessonsLearned: answers.lessons.trim(),
    nextActions: answers.nextActions.trim(),
    topItems: answers.top.map((item) => ({ kind: item.kind, id: item.id })),
    diligenceNote: includeChecklist ? answers.diligenceNote.trim() || undefined : undefined,
    // FR-59.3: the gratitude note logs an entry on every save it is in, so it is sent once, when the review is finished.
    gratitudeNote: !options.draft && answers.gratitude.trim() ? answers.gratitude.trim() : undefined,
  };
  for (const question of DILIGENCE_QUESTIONS) {
    request[question.key] = includeChecklist ? answers.diligence[question.key] : undefined;
  }
  if (options.sundayOpen) {
    request.topVerseId = Number(answers.topVerseId || 0);
    request.nextWeekFocus = answers.nextWeekFocus.trim();
  }
  return request;
}

const PRIORITY_ORDER: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export type TopCandidate = TopChoice & { due?: string | null; priority: Priority; overdue: boolean; dueSoon: boolean };

/**
 * FR-81-12: open tasks and steps to choose next week's top three from: overdue
 * first, then due in the next seven days, then by priority, then by date.
 */
export function topCandidates(tasks: TaskItem[], steps: VisionStep[], today: string): TopCandidate[] {
  const weekAhead = addDays(today, 7);
  const open = (status: string, archived: boolean) => !archived && status !== 'COMPLETED';
  const candidates: TopCandidate[] = [
    ...tasks.filter((task) => open(task.status, task.archived)).map((task) => candidate('TASK', task.id, task.code, task.title, task.dueDate, task.priority)),
    ...steps.filter((step) => open(step.status, step.archived)).map((step) => candidate('STEP', step.id, step.code, step.title, step.targetDate, step.priority)),
  ];
  function candidate(kind: ReviewItemKind, id: number, code: string, title: string, due: string | undefined, priority: Priority): TopCandidate {
    return { kind, id, code, title, due: due ?? null, priority, overdue: Boolean(due && due < today), dueSoon: Boolean(due && due >= today && due <= weekAhead) };
  }
  const group = (item: TopCandidate) => (item.overdue ? 0 : item.dueSoon ? 1 : 2);
  return candidates.sort((a, b) => group(a) - group(b)
    || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    || (a.due ?? '9999').localeCompare(b.due ?? '9999')
    || a.title.localeCompare(b.title));
}

export function addDays(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

/** Today as YYYY-MM-DD in the browser's time zone. */
export function localToday() {
  const now = personNow();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The Monday of the week holding `date` (YYYY-MM-DD). */
export function mondayOf(date: string) {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return addDays(date.slice(0, 10), weekday === 0 ? -6 : 1 - weekday);
}

/** FR-81-06: the user's unfinished weekly review of a week, to continue instead of starting another. */
export function draftOfWeek(reviews: Review[], weekStart: string) {
  return reviews.find((review) => review.reviewType === 'WEEKLY' && review.draft && !review.archived
    && (review.weekStart ?? mondayOf(review.reviewDate)) === weekStart) ?? null;
}

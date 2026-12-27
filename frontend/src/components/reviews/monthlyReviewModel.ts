import { tr } from '../../i18n/translate';
import type {
  Dream, DreamDecision, Goal, Review, ReviewMissingItem, ReviewPeriod, ReviewRequest, VisionStep,
} from '../../types/vision';
import { DILIGENCE_QUESTIONS, EMPTY_DILIGENCE, type DiligenceKey } from './diligence';
import { diligenceAnswered, isLive } from './weeklyReviewModel';

/**
 * V81 phase 4 (FR-81-17 to FR-81-21, D-81-4): the guided monthly review's
 * answers, and how they become the review. The dream decisions are saved as
 * links (FR-81-05) and also as lines of the summary, like every other part of
 * a review, so the Excel export, the plan PDF and the connector read a guided
 * monthly review like one written before V81.
 */

export const MONTHLY_SECTION_COUNT = 4;

export type DecisionAnswer = { decision: DreamDecision | null; note: string };

export type MonthlyAnswers = {
  decisions: Record<number, DecisionAnswer>;
  /** What else is missing; also holds a saved review's lines that are not in the plan's list. */
  elseMissing: string;
  /** V108 (FR-108-01): the next actions, one line each, without the line for Streamline. */
  nextActions: string;
  /** The goal or step to streamline, as its line ("G-002 Publish the paper"); empty for none. */
  streamline: string;
  diligence: Record<DiligenceKey, boolean | null>;
  diligenceNote: string;
  gratitude: string;
  /** A saved review's summary lines that are not dream decisions, kept as written. */
  summaryRest: string;
};

export const DECISION_LABELS: Record<DreamDecision, string> = { KEEP: 'Keep', REVISE: 'Revise', PAUSE: 'Pause' };

export type StreamlineCandidate = { line: string; anchor: { goalId?: number; stepId?: number }; label: string; title: string };

function lines(text: string | undefined | null) {
  return (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
}

function joined(...parts: string[]) {
  return parts.map((part) => part.trim()).filter(Boolean).join('\n');
}

export function codeLine(code: string | null | undefined, title: string) {
  return code ? `${code} ${title}` : title;
}

/** The summary line saved for a decision: "D-001 Run a marathon: Keep (still the right goal)". */
export function decisionLine(code: string | null | undefined, title: string, decision: DreamDecision, note: string) {
  const words = `${codeLine(code, title)}: ${tr(DECISION_LABELS[decision])}`;
  return note.trim() ? `${words} (${note.trim()})` : words;
}

/** The line saved for something missing: its title, and the dream for a gap. */
export function missingLine(item: ReviewMissingItem) {
  const what = item.kind === 'GAP' ? tr('Gap') : tr('Obstacle with no helper');
  return item.dreamTitle ? `${what}: ${item.title} (${item.dreamTitle})` : `${what}: ${item.title}`;
}

export function streamlineLine(line: string) {
  return `${tr('Streamline')}: ${line}`;
}

/**
 * The answers for a new monthly review, or for a saved one. Saved decisions
 * come back from the review's links; every line of its text that this review
 * did not write stays in a box, so nothing written before V81 is lost.
 */
export function initialMonthlyAnswers(existing: Review | null, period: ReviewPeriod | null): MonthlyAnswers {
  const empty: MonthlyAnswers = {
    decisions: {}, elseMissing: '', nextActions: '', streamline: '', diligence: { ...EMPTY_DILIGENCE }, diligenceNote: '', gratitude: '', summaryRest: '',
  };
  if (!existing) return empty;
  const decisions: MonthlyAnswers['decisions'] = {};
  const written = new Set<string>();
  for (const saved of existing.dreamDecisions ?? []) {
    decisions[saved.dreamId] = { decision: saved.decision, note: saved.note ?? '' };
    written.add(decisionLine(saved.dreamCode, saved.dreamTitle, saved.decision, saved.note ?? ''));
  }
  const missingLines = new Set(isLive(existing) ? (period?.missing ?? []).map(missingLine) : []);
  const prefix = `${tr('Streamline')}: `;
  const next = lines(existing.nextActions);
  const streamline = next.find((line) => line.startsWith(prefix));
  return {
    ...empty,
    decisions,
    elseMissing: lines(existing.blockedTasks).filter((line) => !missingLines.has(line)).join('\n'),
    nextActions: next.filter((line) => !line.startsWith(prefix)).join('\n'),
    streamline: streamline ? streamline.slice(prefix.length) : '',
    diligence: Object.fromEntries(DILIGENCE_QUESTIONS.map((question) => [question.key, existing[question.key] ?? null])) as MonthlyAnswers['diligence'],
    diligenceNote: existing.diligenceNote ?? '',
    summaryRest: lines(existing.summary).filter((line) => !written.has(line)).join('\n'),
  };
}

export type MonthlySaveOptions = {
  draft: boolean;
  live: boolean;
  /** The day the review is about: a day of the reviewed month. */
  reviewDate?: string;
  existing: Review | null;
  dreams: ReviewDream[];
  relatedDreamId?: number;
  relatedVisionAreaId?: number;
};

/** The monthly review request for the answers. Text this review does not ask about is sent back as saved. */
export function monthlyRequestFrom(answers: MonthlyAnswers, period: ReviewPeriod | null, options: MonthlySaveOptions): ReviewRequest {
  const chosen = options.dreams.flatMap((dream) => {
    const answer = answers.decisions[dream.id];
    return answer?.decision ? [{ dream, decision: answer.decision, note: answer.note.trim() }] : [];
  });
  const missing = options.live ? (period?.missing ?? []).map(missingLine) : [];
  const includeChecklist = diligenceAnswered(answers) === DILIGENCE_QUESTIONS.length;
  const existing = options.existing;
  const request: ReviewRequest = {
    reviewType: 'MONTHLY',
    draft: options.draft,
    relatedDreamId: options.relatedDreamId,
    relatedVisionAreaId: options.relatedVisionAreaId,
    summary: joined(...chosen.map(({ dream, decision, note }) => decisionLine(dream.code, dream.title, decision, note)), answers.summaryRest),
    blockedTasks: joined(...missing, answers.elseMissing),
    nextActions: joined(answers.streamline ? streamlineLine(answers.streamline) : '', answers.nextActions),
    completedTasks: existing?.completedTasks ?? '',
    delayedTasks: existing?.delayedTasks ?? '',
    lessonsLearned: existing?.lessonsLearned ?? '',
    dreamDecisions: chosen.map(({ dream, decision, note }) => ({ dreamId: dream.id, decision, note: note || undefined })),
    topItems: [],
    diligenceNote: includeChecklist ? answers.diligenceNote.trim() || undefined : undefined,
    // FR-59.3: the gratitude note logs an entry on every save it is in, so it is sent once, when the review is finished.
    gratitudeNote: !options.draft && answers.gratitude.trim() ? answers.gratitude.trim() : undefined,
  };
  if (options.reviewDate) request.reviewDate = options.reviewDate;
  for (const question of DILIGENCE_QUESTIONS) {
    request[question.key] = includeChecklist ? answers.diligence[question.key] : undefined;
  }
  return request;
}

export type ReviewDream = { id: number; code: string; title: string; status: Dream['status']; progress: number };

/**
 * FR-81-18: the dreams to decide on: every active dream, and any dream this
 * review already decided on (a dream it paused is no longer active), with its
 * progress worked out like the Vision Map does.
 */
export function reviewDreams(dreams: Dream[], goals: Goal[], decided: number[]): ReviewDream[] {
  const keep = new Set(decided);
  return dreams
    .filter((dream) => !dream.archived && (dream.status === 'ACTIVE' || keep.has(dream.id)))
    .map((dream) => {
      const active = goals.filter((goal) => goal.dreamId === dream.id && !goal.archived);
      const progress = active.length === 0 || dream.progressCustom
        ? Number(dream.progressPercent ?? 0)
        : active.reduce((sum, goal) => sum + Number(goal.progressPercent), 0) / active.length;
      return { id: dream.id, code: dream.code, title: dream.title, status: dream.status, progress: Math.round(progress) };
    });
}

/** FR-81-20: open goals and steps to streamline. */
export function streamlineCandidates(goals: Goal[], steps: VisionStep[]): StreamlineCandidate[] {
  const open = (status: string, archived?: boolean) => status !== 'COMPLETED' && !archived;
  return [
    ...goals.filter((goal) => open(goal.status, goal.archived))
      .map((goal) => ({ line: codeLine(goal.code, goal.title), anchor: { goalId: goal.id }, label: tr('Goal'), title: goal.title })),
    ...steps.filter((step) => open(step.status, step.archived))
      .map((step) => ({ line: codeLine(step.code, step.title), anchor: { stepId: step.id }, label: tr('Step'), title: step.title })),
  ];
}

/** The month (YYYY-MM) a review is about. */
export function monthOf(review: Review) {
  return review.reviewDate.slice(0, 7);
}

/** FR-81-06: the user's unfinished monthly review of a month, to continue instead of starting another. */
export function draftOfMonth(reviews: Review[], month: string) {
  return reviews.find((review) => review.reviewType === 'MONTHLY' && review.draft && !review.archived && monthOf(review) === month) ?? null;
}

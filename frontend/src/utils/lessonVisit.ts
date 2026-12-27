import { draftKey, readDraft, removeDraft, writeDraft } from './sessionDrafts';

/** V107 (FR-107-32): the lesson the person left for another page, kept in this tab until they are back, close it or sign out. */
export type LessonVisit = { number: number; title: string };

type UserId = number | string | undefined | null;
const keyOf = (userId: UserId) => draftKey(userId, 'lesson-visit');

export function startLessonVisit(userId: UserId, lesson: LessonVisit) {
  writeDraft(keyOf(userId), { number: lesson.number, title: lesson.title });
}

export function lessonVisit(userId: UserId): LessonVisit | null {
  const found = readDraft<LessonVisit>(keyOf(userId));
  return found && typeof found.number === 'number' && typeof found.title === 'string' ? found : null;
}

export function endLessonVisit(userId: UserId) {
  removeDraft(keyOf(userId));
}

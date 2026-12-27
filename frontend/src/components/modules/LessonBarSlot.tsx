import { Suspense, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { endLessonVisit, lessonVisit } from '../../utils/lessonVisit';
import { lazyPart } from '../common/lazyPart';

// Read only while a lesson is open elsewhere: the app's frame stays light (V100).
const LessonBar = lazyPart(() => import('./LessonBar').then((module) => ({ default: module.LessonBar })));

/** V107 (FR-107-32): the place of the lesson's bar, above every page but the lessons themselves. */
export function LessonBarSlot() {
  const { token, user } = useAuth();
  const { pathname } = useLocation();
  const [, setClosed] = useState(0);
  const lesson = lessonVisit(user?.id);
  if (!token || !lesson || pathname.startsWith('/modules')) return null;
  return (
    <Suspense fallback={null}>
      <LessonBar key={lesson.number} token={token} lesson={lesson} onClose={() => {
        endLessonVisit(user?.id);
        setClosed((count) => count + 1);
      }} />
    </Suspense>
  );
}

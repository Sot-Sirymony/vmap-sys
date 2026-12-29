import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

/** How far from the end, in pixels, still counts as reading the end. */
const NEAR = 60;

/**
 * V132 (FR-132-28): keeps the end of the conversation in view while the person is there. Once they scroll up, nothing
 * moves, and `away` lets the chat offer Jump to latest. `box` is the scrolling part, or null when the page itself scrolls.
 */
export function useFollowEnd(end: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null> | null, content: unknown, shown: boolean) {
  const following = useRef(true);
  const [away, setAway] = useState(false);

  const toEnd = useCallback(() => {
    following.current = true;
    setAway(false);
    if (box?.current) {
      box.current.scrollTop = box.current.scrollHeight;
    } else {
      end.current?.scrollIntoView?.({ block: 'end' });
    }
  }, [box, end]);

  useEffect(() => {
    function look() {
      if (!end.current) return;
      const bottom = box?.current ? box.current.getBoundingClientRect().bottom : window.innerHeight;
      const near = end.current.getBoundingClientRect().top <= bottom + NEAR;
      following.current = near;
      setAway(!near);
    }
    // Capture: a scroll inside a side panel does not bubble.
    document.addEventListener('scroll', look, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', look, { capture: true });
  }, [box, end]);

  useEffect(() => {
    if (shown && following.current) toEnd();
  }, [content, shown, toEnd]);

  return { away: away && shown, toEnd };
}

import { useEffect, useState } from 'react';

/** Less than this is a browser bar that slides away, not a keyboard. */
const SMALLEST_KEYBOARD = 120;

function readInset(viewport: VisualViewport) {
  // Zoomed in, the visible part is small without a keyboard.
  const covered = viewport.scale > 1.01 ? 0 : window.innerHeight - viewport.height - viewport.offsetTop;
  return covered >= SMALLEST_KEYBOARD ? Math.round(covered) : 0;
}

/**
 * V99 (FR-99-01): the height in px that the on-screen keyboard of a phone lays
 * over the page, so a window can end above it. 0 where the browser makes the
 * page smaller itself, or does not tell.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) {
      return undefined;
    }
    const update = () => setInset(readInset(viewport));
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}

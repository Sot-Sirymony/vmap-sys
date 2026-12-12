import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useStoredState } from '../../../hooks/useStoredState';

const DEFAULT_LABEL_WIDTH = 300;
const MIN_LABEL_WIDTH = 200;
const MAX_LABEL_WIDTH = 720;

/**
 * The width of the Timeline's sticky title column: dragged or arrowed on the
 * divider, kept in this browser, and never wider than the box allows.
 */
export function useLabelWidth(viewportWidth: number) {
  const [storedLabelWidth, setStoredLabelWidth] = useStoredState<number>('vision-map:timeline-label-width', DEFAULT_LABEL_WIDTH);
  const maxLabelWidth = viewportWidth > 0
    ? Math.min(MAX_LABEL_WIDTH, Math.max(MIN_LABEL_WIDTH, viewportWidth - 240))
    : MAX_LABEL_WIDTH;
  const clampLabelWidth = (next: number) => Math.max(MIN_LABEL_WIDTH, Math.min(maxLabelWidth, Math.round(next)));
  const labelWidth = clampLabelWidth(Number.isFinite(storedLabelWidth) ? storedLabelWidth : DEFAULT_LABEL_WIDTH);
  const maxLabelWidthRef = useRef(maxLabelWidth);
  maxLabelWidthRef.current = maxLabelWidth;
  const [resizing, setResizing] = useState(false);
  const resizeOrigin = useRef({ x: 0, width: DEFAULT_LABEL_WIDTH });

  useEffect(() => {
    if (!resizing) return;
    const clamp = (next: number) => Math.max(MIN_LABEL_WIDTH, Math.min(maxLabelWidthRef.current, Math.round(next)));
    const onMove = (event: PointerEvent) => {
      setStoredLabelWidth(clamp(resizeOrigin.current.width + (event.clientX - resizeOrigin.current.x)));
    };
    const onStop = () => setResizing(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onStop);
    window.addEventListener('pointercancel', onStop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onStop);
      window.removeEventListener('pointercancel', onStop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resizing]);

  function onResizerPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    resizeOrigin.current = { x: event.clientX, width: labelWidth };
    setResizing(true);
  }

  function onResizerKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setStoredLabelWidth(clampLabelWidth(labelWidth - 20));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setStoredLabelWidth(clampLabelWidth(labelWidth + 20));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setStoredLabelWidth(DEFAULT_LABEL_WIDTH);
    }
  }

  return { labelWidth, resizing, onResizerPointerDown, onResizerKeyDown, resetLabelWidth: () => setStoredLabelWidth(DEFAULT_LABEL_WIDTH) };
}

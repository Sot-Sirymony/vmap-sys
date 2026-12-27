import { useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { TimelineRow } from '../../../utils/timeline';

export type ShiftMode = 'move' | 'start' | 'end';
export type Shift = { key: string; mode: ShiftMode; delta: number; moved: boolean };

/** A row's start and end with a drag or keyboard move applied. */
export function shiftedSpan(row: Pick<TimelineRow, 'key' | 'start' | 'end'>, shift: Shift | null): { start: number; end: number } {
  if (!shift || shift.key !== row.key) return { start: row.start, end: row.end };
  if (shift.mode === 'move') return { start: row.start + shift.delta, end: row.end + shift.delta };
  if (shift.mode === 'start') return { start: Math.min(row.start + shift.delta, row.end), end: row.end };
  return { start: row.start, end: Math.max(row.end + shift.delta, row.start) };
}

/**
 * Dragging and keyboard-moving bars while Move dates is on (TL-FR-39 to
 * TL-FR-43, FR-49-09, FR-49-10). A task moves whole or by either end; a step
 * or goal moves whole by its body, or by its end. `onCommit` saves (or asks
 * first); the bar shows the new dates until it returns.
 */
export function useBarShift({ enabled, pxPerDay, onCommit }: {
  enabled: boolean;
  pxPerDay: number;
  onCommit: (row: TimelineRow, shift: Shift) => Promise<void> | void;
}) {
  const [shift, setShift] = useState<Shift | null>(null);
  const origin = useRef(0);
  const suppressClick = useRef(false);

  function movable(row: TimelineRow) {
    return enabled && !row.archived && row.kind !== 'dream';
  }

  async function commit(row: TimelineRow, current = shift) {
    if (!current || current.key !== row.key || current.delta === 0) {
      setShift(null);
      return;
    }
    try {
      await onCommit(row, current);
    } finally {
      setShift(null);
    }
  }

  function onPointerDown(event: ReactPointerEvent<HTMLElement>, row: TimelineRow) {
    if (!movable(row) || event.button !== 0) return;
    const handle = (event.target as HTMLElement).dataset.handle as 'start' | 'end' | undefined;
    const mode: ShiftMode = handle ?? 'move';
    event.currentTarget.setPointerCapture?.(event.pointerId);
    origin.current = event.clientX;
    setShift({ key: row.key, mode, delta: 0, moved: false });
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>, row: TimelineRow) {
    if (!shift || shift.key !== row.key) return;
    const dx = event.clientX - origin.current;
    // TL-FR-42: a few pixels of wobble is still a click, not a drag.
    if (!shift.moved && Math.abs(dx) < 4) return;
    setShift({ ...shift, moved: true, delta: Math.round(dx / pxPerDay) });
  }

  function onPointerUp(row: TimelineRow) {
    if (!shift || shift.key !== row.key) return;
    if (shift.moved) {
      suppressClick.current = true;
      void commit(row);
    } else {
      setShift(null);
    }
  }

  /** True once after a drag, so the click that ends it does not open the record. */
  function consumeClick() {
    const was = suppressClick.current;
    suppressClick.current = false;
    return was;
  }

  /**
   * TL-FR-43: Shift + ← → moves a bar a day, Enter saves and Escape drops it.
   * V124 (FR-124-26): a goal or step moves whole too, as when it is dragged. Returns true when the key was used.
   */
  function onKey(event: KeyboardEvent<HTMLElement>, row: TimelineRow) {
    if (movable(row) && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const base = shift && shift.key === row.key ? shift.delta : 0;
      setShift({ key: row.key, mode: 'move', delta: base + step, moved: true });
      return true;
    }
    if (shift && shift.key === row.key && (event.key === 'Enter' || event.key === 'Escape')) {
      event.preventDefault();
      if (event.key === 'Enter') void commit(row);
      else setShift(null);
      return true;
    }
    return false;
  }

  return { shift, setShift, movable, onPointerDown, onPointerMove, onPointerUp, consumeClick, onKey };
}

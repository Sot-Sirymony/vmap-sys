import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export type BoardSide = 'left' | 'right';

/** Room left beside a column that was scrolled to, so the edge fade and button do not cover it. */
const PEEK = 48;
/** How long a card moved from its status menu stays highlighted. */
const HIGHLIGHT_MS = 1600;

const columnsOf = (board: HTMLElement) => [...board.querySelectorAll<HTMLElement>('[data-column]')];

/** Scrolls the board (never the page) until the whole column shows. CSS decides whether it glides or jumps. */
function showColumn(board: HTMLElement, column: HTMLElement) {
  const frame = board.getBoundingClientRect();
  const box = column.getBoundingClientRect();
  if (box.left < frame.left - 1) {
    board.scrollLeft += box.left - frame.left - PEEK;
  } else if (box.right > frame.right + 1) {
    board.scrollLeft += box.right - frame.right + PEEK;
  }
}

/** V88 (FR-88-18): which edges hide columns, and one step towards them. */
export function useBoardEdges(boardRef: RefObject<HTMLDivElement | null>, enabled: boolean, layoutKey: string) {
  const [edges, setEdges] = useState({ left: false, right: false });
  // A scroll button disappears at the end of the board; keyboard focus then goes to the other one.
  const focusNext = useRef<BoardSide | null>(null);

  const measure = useCallback(() => {
    const board = boardRef.current;
    const next = {
      left: enabled && !!board && board.scrollLeft > 1,
      right: enabled && !!board && board.scrollLeft + board.clientWidth < board.scrollWidth - 1,
    };
    const focused = (document.activeElement as HTMLElement | null)?.dataset?.boardEdge as BoardSide | undefined;
    if (focused && !next[focused] && board?.parentElement?.contains(document.activeElement)) {
      focusNext.current = focused === 'left' ? 'right' : 'left';
    }
    setEdges((current) => (current.left === next.left && current.right === next.right ? current : next));
  }, [boardRef, enabled]);

  useEffect(() => {
    measure();
    const board = boardRef.current;
    if (!enabled || !board) {
      return undefined;
    }
    board.addEventListener('scroll', measure, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(board);
    return () => {
      board.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [boardRef, enabled, layoutKey, measure]);

  useEffect(() => {
    if (focusNext.current) {
      boardRef.current?.parentElement?.querySelector<HTMLElement>(`[data-board-edge="${focusNext.current}"]`)?.focus();
      focusNext.current = null;
    }
  }, [boardRef, edges]);

  function step(side: BoardSide) {
    const board = boardRef.current;
    if (!board) {
      return;
    }
    const frame = board.getBoundingClientRect();
    const hidden = side === 'right'
      ? columnsOf(board).find((column) => column.getBoundingClientRect().right > frame.right + 1)
      : columnsOf(board).reverse().find((column) => column.getBoundingClientRect().left < frame.left - 1);
    if (hidden) {
      showColumn(board, hidden);
    }
  }

  return { edges, step };
}

/**
 * V88 (FR-88-21): after a move from a card's status menu, shows the card in its
 * new column and highlights it for a moment. The page reloads its items after a
 * move, so this waits until the card is really there.
 */
export function useRevealMovedCard(boardRef: RefObject<HTMLDivElement | null>, isIn: (id: number, column: string) => boolean) {
  const waiting = useRef<{ id: number; column: string } | null>(null);
  const [movedId, setMovedId] = useState<number | null>(null);

  useEffect(() => {
    const board = boardRef.current;
    if (!waiting.current || !board) {
      return;
    }
    const { id, column } = waiting.current;
    if (!isIn(id, column)) {
      return;
    }
    waiting.current = null;
    const target = columnsOf(board).find((candidate) => candidate.dataset.column === column);
    if (!target) {
      return;
    }
    showColumn(board, target);
    // A folded column has no cards to show; its count says the card arrived.
    const card = target.querySelector<HTMLElement>(`[data-row-id="${id}"]`);
    if (card) {
      const list = card.parentElement!;
      list.scrollTop += Math.min(0, card.getBoundingClientRect().top - list.getBoundingClientRect().top)
        || Math.max(0, card.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom);
      setMovedId(id);
      // The card was drawn again in another column, so the keyboard's place is put back on it.
      if (document.activeElement === document.body) {
        card.focus({ preventScroll: true });
      }
    }
  });

  useEffect(() => {
    if (movedId === null) {
      return undefined;
    }
    const timer = window.setTimeout(() => setMovedId(null), HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [movedId]);

  return { movedId, revealAfterMove: (id: number, column: string) => { waiting.current = { id, column }; } };
}

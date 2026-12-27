import { useEffect, useRef, useState, type DragEvent } from 'react';

/** Which siblings a row may be dragged among. Never across parents (§7.6). */
export type DragInfo = { kind: 'goal' | 'step' | 'task'; parentId: number; id: number; siblingIds: number[] };

type Options = {
  /** `target` is another row under the same parent. */
  onDrop: (dragged: DragInfo, target: DragInfo) => void;
  /** FR-115-09: let go over a row that cannot take it. */
  onRefused: (dragged: DragInfo) => void;
  /** FR-115-11: set while a filter or Find is on, when the siblings shown are not all of them. */
  onOff?: () => void;
};

/** What says which row is under the mouse during a drag. */
const WATCHED = ['dragenter', 'dragover'];

const keyOf = (drag: DragInfo) => `${drag.kind[0]}${drag.id}`;

/** FR-115-08: only a brother of the dragged row can take it. */
export function canTake(dragged: DragInfo, target: DragInfo): boolean {
  return dragged.kind === target.kind && dragged.parentId === target.parentId && dragged.id !== target.id;
}

/** Drag a row by its handle onto a sibling to move it there (native HTML5 drag and drop). */
export function useRowDrag(options: Options) {
  const [draggedKey, showDragged] = useState<string | null>(null);
  // Read by the handlers of every row, which are not drawn again when a drag starts.
  const dragged = useRef<DragInfo | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const latest = useRef(options);
  latest.current = options;
  // The key of the row under the mouse. The browser sends no drop to a row that refuses it.
  const under = useRef<string | null>(null);
  const watch = useRef((event: Event) => {
    under.current = (event.target as Element | null)?.closest?.<HTMLElement>('.map-goals [data-row-key]')?.dataset.rowKey ?? null;
  });
  useEffect(() => {
    const listener = watch.current;
    return () => WATCHED.forEach((name) => document.removeEventListener(name, listener, true));
  }, []);

  function start(drag: DragInfo) {
    dragged.current = drag;
    under.current = null;
    WATCHED.forEach((name) => document.addEventListener(name, watch.current, true));
    showDragged(keyOf(drag));
  }

  function end() {
    WATCHED.forEach((name) => document.removeEventListener(name, watch.current, true));
    dragged.current = null;
    showDragged(null);
    setDragOverKey(null);
  }

  /** V122 (FR-122-26): the drag starts from the handle, never from a control in the row. */
  function handleProps(drag: DragInfo) {
    return {
      draggable: true,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        const { onOff } = latest.current;
        if (onOff) {
          event.preventDefault();
          onOff();
          return;
        }
        event.dataTransfer.effectAllowed = 'move';
        const row = event.currentTarget.closest('.map-row');
        if (row) event.dataTransfer.setDragImage?.(row, 0, 0);
        start(drag);
      },
      onDragEnd: () => {
        const source = dragged.current;
        const over = under.current;
        end();
        // Its own parent and the row itself are no attempt to put it somewhere else.
        if (source && over && over !== keyOf(source) && over !== parentKey(source)) latest.current.onRefused(source);
      },
    };
  }

  function dropProps(target: DragInfo) {
    const key = keyOf(target);
    return {
      onDragOver: (event: DragEvent<HTMLDivElement>) => {
        // Without preventDefault the mouse shows that dropping is not possible.
        if (!dragged.current || !canTake(dragged.current, target)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDragOverKey(key);
      },
      onDragLeave: () => setDragOverKey((current) => (current === key ? null : current)),
      onDrop: (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const source = dragged.current;
        end();
        if (source && canTake(source, target)) latest.current.onDrop(source, target);
      },
    };
  }

  function dragClass(key: string): string {
    return `${draggedKey === key ? ' map-row--dragging' : ''}${dragOverKey === key ? ' map-row--drag-over' : ''}`;
  }

  return { handleProps, dropProps, dragClass };
}

function parentKey(drag: DragInfo): string {
  return `${{ goal: 'd', step: 'g', task: 's' }[drag.kind]}${drag.parentId}`;
}

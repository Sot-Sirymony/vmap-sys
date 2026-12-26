import { useRef, useState, type DragEvent } from 'react';

/** Which siblings a row may be dragged among. Never across parents (§7.6). */
export type DragInfo = { kind: 'goal' | 'step' | 'task'; parentId: number; id: number; siblingIds: number[] };

/**
 * Drag a row by its handle onto a sibling to move it there (native HTML5 drag and drop).
 * Off while the Tree is filtered, when the siblings shown are not all of them.
 */
export function useRowDrag(onDrop: (drag: DragInfo, draggedId: number) => void) {
  const [draggedKey, showDragged] = useState<string | null>(null);
  // Read by the handlers of every row, which are not drawn again when a drag starts.
  const dragged = useRef<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  function setDraggedKey(key: string | null) {
    dragged.current = key;
    showDragged(key);
  }

  function end() {
    setDraggedKey(null);
    setDragOverKey(null);
  }

  /** V122 (FR-122-26): the drag starts from the handle, never from a control in the row. */
  function handleProps(key: string) {
    return {
      draggable: true,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.dataTransfer.effectAllowed = 'move';
        const row = event.currentTarget.closest('.map-row');
        if (row) event.dataTransfer.setDragImage?.(row, 0, 0);
        setDraggedKey(key);
      },
      onDragEnd: end,
    };
  }

  function dropProps(key: string, drag: DragInfo) {
    return {
      onDragOver: (event: DragEvent<HTMLDivElement>) => {
        if (!dragged.current || dragged.current === key) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDragOverKey(key);
      },
      onDragLeave: () => setDragOverKey((current) => (current === key ? null : current)),
      onDrop: (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const source = dragged.current;
        end();
        if (source && source !== key) onDrop(drag, Number(source.slice(1)));
      },
    };
  }

  function dragClass(key: string): string {
    return `${draggedKey === key ? ' map-row--dragging' : ''}${dragOverKey === key ? ' map-row--drag-over' : ''}`;
  }

  return { handleProps, dropProps, dragClass };
}

import { useState, type DragEvent } from 'react';

/** Which siblings a row may be dragged among. Never across parents (§7.6). */
export type DragInfo = { kind: 'goal' | 'step' | 'task'; parentId: number; id: number; siblingIds: number[] };

/**
 * Drag a row onto a sibling to move it there (native HTML5 drag and drop).
 * Off while the Tree is filtered, when the siblings shown are not all of them.
 */
export function useRowDrag(onDrop: (drag: DragInfo, draggedId: number) => void) {
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  function end() {
    setDraggedKey(null);
    setDragOverKey(null);
  }

  function dragProps(key: string, drag: DragInfo) {
    return {
      draggable: true,
      onDragStart: (event: DragEvent<HTMLDivElement>) => {
        event.dataTransfer.effectAllowed = 'move';
        setDraggedKey(key);
      },
      onDragOver: (event: DragEvent<HTMLDivElement>) => {
        if (!draggedKey || draggedKey === key) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDragOverKey(key);
      },
      onDragLeave: () => setDragOverKey((current) => (current === key ? null : current)),
      onDrop: (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const source = draggedKey;
        end();
        if (source && source !== key) onDrop(drag, Number(source.slice(1)));
      },
      onDragEnd: end,
    };
  }

  function dragClass(key: string): string {
    return `${draggedKey === key ? ' map-row--dragging' : ''}${dragOverKey === key ? ' map-row--drag-over' : ''}`;
  }

  return { dragProps, dragClass };
}

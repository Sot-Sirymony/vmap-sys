import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, type LucideIcon } from 'lucide-react';
import { currentLanguage, tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import type { BoardSide } from './useBoardScroll';

/** V88 (FR-88-12): folds an open column, from its heading. */
export function BoardFoldButton({ label, onFold }: { label: string; onFold: () => void }) {
  const name = tr('Fold {status} column', { status: label });
  return (
    <button type="button" className="kanban-fold" data-fold="" aria-expanded aria-label={name} title={name} onClick={onFold}>
      <ChevronsLeft size={ICON_SIZE.control} aria-hidden="true" />
    </button>
  );
}

/** V88 (FR-88-12, FR-88-16): a folded column, one tall button with the status and its count. */
export function BoardFoldedColumn({ label, count, entityLabel, onOpen, icon: Icon }: { label: string; count: number; entityLabel: string; onOpen: () => void; icon?: LucideIcon }) {
  const name = tr('Open {status} column', { status: label });
  // Khmer has no plural; in English every board's noun ends in s.
  const items = count === 1 && currentLanguage() === 'en' ? entityLabel.replace(/s$/, '') : tr(entityLabel);
  return (
    <>
      {/* The button fills the strip; the words lie over it and let a press through. */}
      <button type="button" className="kanban-strip" data-fold="" aria-expanded={false} aria-label={name} title={name} onClick={onOpen}>
        <ChevronsRight size={ICON_SIZE.control} aria-hidden="true" />
      </button>
      <h2 className="kanban-strip-head">
        <span className="sr-only">{tr('{status}, {count} {items}, folded', { status: label, count, items })}</span>
        {Icon && <Icon className="kanban-column-icon" size={ICON_SIZE.control} aria-hidden="true" />}
        <span aria-hidden="true">{count}</span>
        <span aria-hidden="true" className="kanban-strip-name">{label}</span>
      </h2>
    </>
  );
}

/** V88 (FR-88-18): one column further, at an edge that hides columns. */
export function BoardEdgeButton({ side, onStep }: { side: BoardSide; onStep: (side: BoardSide) => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  const name = side === 'left' ? tr('Show earlier columns') : tr('Show more columns');
  return (
    <div className={`kanban-edge kanban-edge--${side}`}>
      <button type="button" data-board-edge={side} aria-label={name} title={name} onClick={() => onStep(side)}>
        <Icon size={ICON_SIZE.nav} aria-hidden="true" />
      </button>
    </div>
  );
}

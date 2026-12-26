import type { DragEvent, HTMLAttributes, ReactNode, Ref } from 'react';
import { GripVertical } from 'lucide-react';
import { ICON_SIZE } from '../../../design/sizes';
import { GoalsIcon, StepsIcon } from '../../common/concept-icons';

type Props = {
  kind: 'goal' | 'step' | 'task';
  className: string;
  rowProps: HTMLAttributes<HTMLDivElement> & { ref: Ref<HTMLDivElement> };
  /** Set when the row can be dragged among its siblings. */
  grip?: { draggable: boolean; onDragStart: (event: DragEvent<HTMLElement>) => void; onDragEnd: () => void };
  /** The fold arrow, the tick box or the select box. */
  lead: ReactNode;
  code: string;
  title: ReactNode;
  /** Words beside the title: moonshot, Complex, Late, counts, Saved. */
  chips: ReactNode;
  /** Lines below the title: owner, blocker reason, archive reason, errors. */
  below: ReactNode;
  values: ReactNode;
  status: ReactNode;
  progress: ReactNode;
  actions: ReactNode;
};

/** V122 (FR-122-12 to FR-122-18): one goal, step or task. Every level has the same columns, so each kind of value has one place. */
export function PlanRow({ kind, className, rowProps, grip, lead, code, title, chips, below, values, status, progress, actions }: Readonly<Props>) {
  const Icon = { goal: GoalsIcon, step: StepsIcon, task: null }[kind];
  return (
    <div className={className} {...rowProps}>
      {grip && <span className="map-grip" aria-hidden="true" {...grip}><GripVertical size={ICON_SIZE.inline} /></span>}
      <div className="map-item">
        {lead}
        {Icon && <span className={`map-level-icon map-level-icon--${kind}`} aria-hidden="true"><Icon size={ICON_SIZE.control} /></span>}
        <div className="map-main">
          <div className="map-line">
            <span className="map-code">{code}</span>
            {title}
            {chips}
          </div>
          {below}
        </div>
      </div>
      {values}
      {status}
      {progress}
      <div className="map-actions">{actions}</div>
    </div>
  );
}

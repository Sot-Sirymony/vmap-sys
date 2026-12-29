import type { ReactNode } from 'react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { DreamStatus, Priority } from '../../types/vision';
import { DreamsIcon } from '../common/concept-icons';
import type { RecordFrame } from '../common/Modal';
import { PriorityBadge } from '../common/PriorityBadge';
import { RecordCode } from '../common/RecordCode';
import { StatusBadge } from '../common/StatusBadge';
import type { useRecordLook } from '../record-detail/RecordLook';
import '../record-detail/record-window.css';

/** V135 (FR-135-15): the frame of the window in which a dream is changed: that of a goal, step or task. */
export function dreamFrame(look: ReturnType<typeof useRecordLook>): RecordFrame {
  return { icon: <DreamsIcon size={ICON_SIZE.control} aria-hidden />, ...look.surface };
}

/** V135 (FR-135-15): what the dream is on the left; its status, dates and picture in the side column. */
export function DreamColumns({ code, status, priority, main, details, picture }: Readonly<{
  code?: string;
  status: DreamStatus;
  priority: Priority;
  main: ReactNode;
  details: ReactNode;
  picture: ReactNode;
}>) {
  return (
    <>
      <div className="record-form-main">
        <div className="record-status">
          {code && <span className="record-status-code"><RecordCode code={code} /></span>}
          <StatusBadge status={status} />
          <PriorityBadge priority={priority} flag />
        </div>
        <div className="form-grid">{main}</div>
      </div>
      <aside className="record-form-side" aria-label={tr('Details')}>
        <section className="record-form-card">
          <h3>{tr('Details')}</h3>
          {details}
        </section>
        <section className="record-form-card">
          <h3>{tr('Moonshot and picture')}</h3>
          {picture}
        </section>
      </aside>
    </>
  );
}

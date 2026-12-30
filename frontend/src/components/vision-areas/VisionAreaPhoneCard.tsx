import type { CSSProperties, ReactNode } from 'react';
import type { AreaNumbersState } from '../../hooks/useAreaNumbers';
import { tr } from '../../i18n/translate';
import { visionAreaDotColor } from '../../theme';
import type { VisionArea } from '../../types/vision';
import { PhoneCard } from '../common/PhoneCard';
import { PriorityBadge } from '../common/PriorityBadge';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { dreamsText, NumberPlaceholder } from './AreaNumberParts';
import { areaDreamsPath } from './VisionAreaNameCell';

/** "3 dreams · Target in 12 days"; an unknown number is "—", never 0 (BR-95-2). */
function NumbersLine({ numbers }: { numbers: AreaNumbersState }) {
  if (numbers === 'loading') return <NumberPlaceholder />;
  if (numbers === null) return <>{tr('Dreams')} —</>;
  return (
    <>
      {dreamsText(numbers.dreams)}
      {numbers.nextTarget && <> · {tr('Target')} <RelativeDate date={numbers.nextTarget} /></>}
    </>
  );
}

/** V95 (FR-95-25, FR-95-26): one area on a phone, in the short card shared with goals, steps and tasks. */
export function VisionAreaPhoneCard({ area, numbers, menu, onEdit }: {
  area: VisionArea;
  numbers: AreaNumbersState;
  menu: ReactNode;
  /** V141 (FR-141-02): a tap on the name opens the area's edit window; an archived area has none. */
  onEdit: () => void;
}) {
  const known = typeof numbers === 'object' ? numbers : null;
  const highPriority = area.priority === 'HIGH' || area.priority === 'CRITICAL';
  return (
    <div className="area-phone-card" style={{ '--area-dot-color': visionAreaDotColor(area.id) } as CSSProperties}>
      <PhoneCard
        title={area.name}
        onOpen={area.archived ? undefined : onEdit}
        to={areaDreamsPath(area.id)}
        menu={menu}
        status={<StatusBadge status={area.status} />}
        progress={known?.progress ?? undefined}
        meta={(
          <>
            <NumbersLine numbers={numbers} />
            {highPriority && <> · <PriorityBadge priority={area.priority} /></>}
          </>
        )}
      />
    </div>
  );
}

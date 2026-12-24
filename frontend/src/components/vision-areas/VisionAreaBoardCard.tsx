import type { AreaNumbersState } from '../../hooks/useAreaNumbers';
import { tr } from '../../i18n/translate';
import type { VisionArea } from '../../types/vision';
import { PriorityBadge } from '../common/PriorityBadge';
import { RecordCode } from '../common/RecordCode';
import { RelativeDate } from '../common/RelativeDate';
import { AreaProgress, dreamsText, NumberPlaceholder } from './AreaNumberParts';
import { AreaDot } from './VisionAreaNameCell';

/** V95 (FR-95-27): one area on the board. */
export function VisionAreaBoardCard({ area, numbers }: { area: VisionArea; numbers: AreaNumbersState }) {
  const known = typeof numbers === 'object' ? numbers : null;
  return (
    <>
      <strong className="area-dot-label"><AreaDot areaId={area.id} />{area.name}</strong>
      <p>
        <RecordCode code={area.code} />
        {numbers === 'loading' && <> · <NumberPlaceholder /></>}
        {numbers === null && <> · {tr('Dreams')} —</>}
        {known && <> · {dreamsText(known.dreams)}</>}
        {known?.nextTarget && <> {tr('· Target')} <RelativeDate date={known.nextTarget} /></>}
      </p>
      <div className="inline-meta">
        <PriorityBadge priority={area.priority} />
      </div>
      {known && known.progress !== null && <AreaProgress numbers={known} />}
    </>
  );
}

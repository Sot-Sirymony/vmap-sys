import type { ReactNode } from 'react';
import type { AreaNumbersState } from '../../hooks/useAreaNumbers';
import { tr } from '../../i18n/translate';
import type { VisionArea } from '../../types/vision';
import { PriorityBadge } from '../common/PriorityBadge';
import { PlanCard } from '../planning/PlanCard';
import { AreaNextTarget, AreaProgress, dreamsText, NumberPlaceholder } from './AreaNumberParts';
import { AreaTitle } from './VisionAreaNameCell';

/** V95 (FR-95-27), V145 (FR-145-09): one area on the board. Numbers that are not known stay "—". */
export function VisionAreaBoardCard({ area, numbers, onOpen, status, menu }: Readonly<{
  area: VisionArea;
  numbers: AreaNumbersState;
  onOpen: () => void;
  status?: ReactNode;
  menu?: ReactNode;
}>) {
  let dreams: ReactNode = `${tr('Dreams')} —`;
  if (numbers === 'loading') dreams = <NumberPlaceholder />;
  else if (numbers) dreams = dreamsText(numbers.dreams);
  return (
    <PlanCard
      code={area.code}
      priority={<PriorityBadge priority={area.priority} />}
      menu={menu}
      title={<AreaTitle area={area} onOpen={onOpen} />}
      context={dreams}
      date={<AreaNextTarget numbers={numbers} />}
      progress={<p className="board-card-marks"><AreaProgress numbers={numbers} /></p>}
      status={status}
      view={{ label: tr('View vision area'), onClick: onOpen }}
    />
  );
}

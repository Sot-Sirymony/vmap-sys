import Tooltip from '@mui/material/Tooltip';
import { visionAreaDotColor } from '../../theme';
import type { VisionArea } from '../../types/vision';
import { EditTitleLink } from '../common/EditTitleLink';

/** The dreams of an area. */
export function areaDreamsPath(areaId: number) {
  return `/dreams?visionAreaId=${areaId}`;
}

/** The colour of an area, the same everywhere in the app. */
export function AreaDot({ areaId }: { areaId: number }) {
  return <span className="area-dot" style={{ backgroundColor: visionAreaDotColor(areaId) }} aria-hidden="true" />;
}

/**
 * V142 (FR-142-01): the area's dot and name, which open its window.
 */
export function AreaTitle({ area, onOpen }: Readonly<{ area: VisionArea; onOpen: () => void }>) {
  const name = <><AreaDot areaId={area.id} />{area.name}</>;
  return <EditTitleLink className="area-dot-label table-title-link" to={areaDreamsPath(area.id)} onEdit={onOpen}>{name}</EditTitleLink>;
}

/**
 * V95 (FR-95-03, FR-95-04): the area's title with the vision
 * statement below on one line. The full statement is in a tooltip, by mouse or keyboard.
 */
export function VisionAreaNameCell({ area, onOpen }: Readonly<{ area: VisionArea; onOpen: () => void }>) {
  const statement = area.visionStatement?.trim();
  return (
    <>
      <AreaTitle area={area} onOpen={onOpen} />
      {statement && (
        <Tooltip title={statement} describeChild arrow>
          <span className="area-statement" tabIndex={0}>{statement}</span>
        </Tooltip>
      )}
    </>
  );
}

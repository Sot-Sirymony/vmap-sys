import Tooltip from '@mui/material/Tooltip';
import { Link } from 'react-router';
import { visionAreaDotColor } from '../../theme';
import type { VisionArea } from '../../types/vision';

/** Where an area's name leads: its dreams (D-95-1). */
export function areaDreamsPath(areaId: number) {
  return `/dreams?visionAreaId=${areaId}`;
}

/** The colour of an area, the same everywhere in the app. */
export function AreaDot({ areaId }: { areaId: number }) {
  return <span className="area-dot" style={{ backgroundColor: visionAreaDotColor(areaId) }} aria-hidden="true" />;
}

/**
 * V95 (FR-95-03, FR-95-04): the area's dot and name, which open its dreams, with the vision
 * statement below on one line. The full statement is in a tooltip, by mouse or keyboard.
 */
export function VisionAreaNameCell({ area }: { area: VisionArea }) {
  const statement = area.visionStatement?.trim();
  return (
    <>
      {area.archived ? (
        <span className="area-dot-label"><AreaDot areaId={area.id} />{area.name}</span>
      ) : (
        <Link className="area-dot-label table-title-link" to={areaDreamsPath(area.id)}><AreaDot areaId={area.id} />{area.name}</Link>
      )}
      {statement && (
        <Tooltip title={statement} describeChild arrow>
          <span className="area-statement" tabIndex={0}>{statement}</span>
        </Tooltip>
      )}
    </>
  );
}

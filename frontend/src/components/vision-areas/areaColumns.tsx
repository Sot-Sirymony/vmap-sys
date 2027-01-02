import { PlaceLink } from '../in-place/PlaceLink';
import type { ReactNode } from 'react';
import { knownNumbers, type AreaNumbersState } from '../../hooks/useAreaNumbers';
import { tr } from '../../i18n/translate';
import type { VisionArea } from '../../types/vision';
import { priorityRank } from '../../utils/sortRank';
import type { DataTableColumn, RowTools } from '../common/DataTable';
import { PriorityBadge } from '../common/PriorityBadge';
import { RecordCode } from '../common/RecordCode';
import { StatusBadge } from '../common/StatusBadge';
import { ViewButton } from '../planning/ListCells';
import { AreaNextTarget, AreaProgress, goalsText, NumberPlaceholder } from './AreaNumberParts';
import { VisionAreaNameCell } from './VisionAreaNameCell';

/** FR-95-06: live dreams with the goals below, or the way to the first dream. */
function DreamsCell({ area, numbers }: { area: VisionArea; numbers: AreaNumbersState }) {
  if (numbers === 'loading') return <NumberPlaceholder />;
  if (numbers === null) return <>—</>;
  return (
    <>
      <span>{numbers.dreams}</span>
      <span className="area-cell-note">
        {numbers.dreams === 0
          ? <PlaceLink to={`/dreams?create=dream&parent=${area.id}`} aria-label={tr('Add dream: {name}', { name: area.name })}>{tr('Add dream')}</PlaceLink>
          : goalsText(numbers.goals)}
      </span>
    </>
  );
}

/** V95 WP1: the columns of the Vision Areas table. Unknown values ("—") have no sort value, so they sort last. */
export function areaColumns({ numbersOf, onOpen, renderActions }: {
  numbersOf: (area: VisionArea) => AreaNumbersState;
  onOpen: (area: VisionArea) => void;
  renderActions: (area: VisionArea, tools: RowTools) => ReactNode;
}): DataTableColumn<VisionArea>[] {
  return [
    {
      key: 'position',
      label: tr('Order'),
      sortValue: (area) => area.sortOrder,
      render: (area) => (area.sortOrder != null ? area.sortOrder + 1 : '—'),
    },
    {
      key: 'code',
      label: tr('Code'),
      sortValue: (area) => area.code,
      sx: { fontSize: 'var(--font-caption)', color: 'var(--text-label)' },
      render: (area) => <RecordCode code={area.code} />,
    },
    {
      key: 'name',
      label: tr('Vision area'),
      sortValue: (area) => area.name,
      sx: { fontWeight: 500 },
      render: (area) => <VisionAreaNameCell area={area} onOpen={() => onOpen(area)} />,
    },
    {
      key: 'priority',
      label: tr('Priority'),
      sortValue: (area) => priorityRank(area.priority),
      render: (area) => <PriorityBadge priority={area.priority} />,
    },
    {
      key: 'letterRank',
      label: tr('Rank'),
      sortValue: (area) => area.letterRank,
      render: (area) => area.letterRank ?? '—',
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (area) => area.status,
      render: (area) => <StatusBadge status={area.status} />,
    },
    {
      key: 'dreams',
      label: tr('Dreams'),
      sortValue: (area) => knownNumbers(numbersOf(area))?.dreams,
      render: (area) => <DreamsCell area={area} numbers={numbersOf(area)} />,
    },
    {
      key: 'progress',
      label: tr('Progress'),
      sortValue: (area) => knownNumbers(numbersOf(area))?.progress,
      render: (area) => <AreaProgress numbers={numbersOf(area)} />,
    },
    {
      key: 'nextTarget',
      label: tr('Next target'),
      sortValue: (area) => knownNumbers(numbersOf(area))?.nextTarget,
      render: (area) => <AreaNextTarget numbers={numbersOf(area)} />,
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (area, tools) => (
        <span className="planning-row-tools">
          <ViewButton label={tr('View vision area')} onClick={() => onOpen(area)} />
          {renderActions(area, tools)}
        </span>
      ),
    },
  ];
}

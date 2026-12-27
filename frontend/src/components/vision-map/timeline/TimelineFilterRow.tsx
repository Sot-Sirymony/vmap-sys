import type { ReactNode, RefObject } from 'react';
import Divider from '@mui/material/Divider';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import type { MapDensity } from '../../../hooks/useMapDensity';
import { useI18n } from '../../../i18n/I18nContext';
import type { TimelineMarkerType } from '../../../utils/timeline';
import {
  ChoiceChips, PageFilters, ViewMenu, densityItems, filterChoices, pageChoices, toggleItem, type Choice, type PageTools, type Then,
} from '../tree/PageTools';
import { FindBox, QUICK_LABELS } from '../tree/TreeToolbar';
import type { QuickFilter } from '../tree/treeModel';
import { MARKER_INFO } from './TimelineLegend';

/** The filters of the page that shows the Timeline; none on a shared plan. */
export type TimelineFilters = {
  page: PageTools;
  /** FR-124-06: the vision area is a filter of all dreams only. */
  withArea: boolean;
  /** Choices that are on and have no place in Filters, such as a dream named in an old link. */
  more?: Choice[];
  onClearAll: () => void;
};

type Props = {
  isPhone: boolean;
  /** Stands after View: on a phone, Date problems, which has no row of tools there. */
  extra?: ReactNode;
  find: string;
  onFindChange: (find: string) => void;
  findRef: RefObject<HTMLInputElement | null>;
  matchCount: number;
  matchIndex: number;
  onJump: (direction: 1 | -1) => void;
  quick: QuickFilter[];
  onToggleQuick: (filter: QuickFilter) => void;
  quickRef: RefObject<HTMLDivElement | null>;
  filters?: TimelineFilters;
  view: {
    density: MapDensity;
    onDensity: (density: MapDensity) => void;
    markerTypes: TimelineMarkerType[];
    hiddenMarkers: TimelineMarkerType[];
    onToggleMarker: (type: TimelineMarkerType) => void;
    /** The calendar is showing, so its band, keys and rows can be chosen. */
    calendar: boolean;
    busyOn: boolean;
    onToggleBusy: () => void;
    legendOpen: boolean;
    onToggleLegend: () => void;
    keysOpen: boolean;
    onToggleKeys: () => void;
    printable: boolean;
  };
};

/**
 * V124 (FR-124-05 to FR-124-07): one row with Find, the quick filters, Filters
 * and View, with the words and parts of the Map. Filters that are on stand
 * below it as chips.
 */
export function TimelineFilterRow({
  isPhone, extra, find, onFindChange, findRef, matchCount, matchIndex, onJump, quick, onToggleQuick, quickRef, filters, view,
}: Readonly<Props>) {
  const { t } = useI18n();

  function viewItems(then: Then): ReactNode[] {
    return [
      ...(view.calendar ? [
        <ListSubheader key="h-density" role="presentation">{t('Density')}</ListSubheader>,
        ...densityItems(view.density, (next) => then(() => view.onDensity(next))()),
        <Divider key="d-marks" />,
      ] : []),
      ...view.markerTypes.map((type) => toggleItem(type, t(MARKER_INFO[type].label), !view.hiddenMarkers.includes(type), () => view.onToggleMarker(type))),
      ...(view.calendar ? [
        toggleItem('busy', t('Busy band (Quarter and Year)'), view.busyOn, view.onToggleBusy),
      ] : []),
      ...(view.calendar || view.markerTypes.length > 0 ? [<Divider key="d-legend" />] : []),
      <MenuItem key="legend" onClick={then(view.onToggleLegend)}>{view.legendOpen ? t('Hide legend') : t('Legend')}</MenuItem>,
      ...(view.calendar ? [<MenuItem key="keys" onClick={then(view.onToggleKeys)}>{view.keysOpen ? t('Hide keys') : t('Keys')}</MenuItem>] : []),
      ...(view.printable ? [<MenuItem key="print" onClick={then(() => window.print())}>{t('Print')}</MenuItem>] : []),
    ];
  }

  const chips = filters ? [...(filters.more ?? []), ...pageChoices(filters.page)] : [];
  const canClear = filters !== undefined && filterChoices(filters.page).length + (filters.more?.length ?? 0) > 0;
  return (
    <div className="vm-timeline__toolbar vm-filter-row">
      <div className="map-toolbar" role="toolbar" aria-label={t('Find and filter')}>
        <FindBox find={find} onFindChange={onFindChange} findRef={findRef} matchCount={matchCount} matchIndex={matchIndex} onJump={onJump} isPhone={isPhone} />
        <div className="map-quick" role="group" aria-label={t('Quick filters')} ref={quickRef}>
          {(Object.keys(QUICK_LABELS) as QuickFilter[]).map((filter) => (
            <button key={filter} type="button" className={`map-quick-filter${quick.includes(filter) ? ' map-quick-filter--on' : ''}`}
              aria-pressed={quick.includes(filter)} onClick={() => onToggleQuick(filter)}>
              {t(QUICK_LABELS[filter])}
            </button>
          ))}
        </div>
        {filters && <PageFilters page={filters.page} withArea={filters.withArea} />}
        <ViewMenu page={filters?.page} own={viewItems} />
        {extra}
      </div>
      <ChoiceChips choices={chips} onClearAll={canClear ? filters?.onClearAll : undefined} />
    </div>
  );
}

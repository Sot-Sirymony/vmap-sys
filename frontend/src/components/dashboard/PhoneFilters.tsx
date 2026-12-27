import { useRef, useState } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { SlidersHorizontal } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { FilterSelect, type FilterOption } from '../common/FilterSelect';
import { tabular } from './surface';

export type DashboardFilters = {
  areaId: string;
  areas: FilterOption[];
  onArea: (value: string) => void;
  period: string;
  periods: FilterOption[];
  onPeriod: (value: string) => void;
  /** Puts both menus back: all areas, this month. */
  onClear: () => void;
};

/** The Vision Area and Period menus: in the page header from 600 px, in the Filters sheet on a phone. */
export function DashboardFilterFields({ filters }: Readonly<{ filters: DashboardFilters }>) {
  return (
    <>
      <FilterSelect label={tr('Vision Area')} value={filters.areaId} onChange={filters.onArea} options={filters.areas} allLabel={tr('All areas')} />
      <label>
        {tr('Period')}
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <Select SelectDisplayProps={{ 'aria-label': tr('Period') }} value={filters.period} onChange={(event) => filters.onPeriod(event.target.value)}>
            {filters.periods.map((option) => <MenuItem value={option.value} key={option.value}>{option.label}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
    </>
  );
}

/**
 * V89 (FR-89-02, D-89-2 A): on a phone both menus sit in a bottom sheet behind
 * one Filters button. `button` goes beside the greeting and `chip` under the
 * date; the chip says what is shown and shows only while a filter is on.
 */
export function usePhoneFilters(filters: DashboardFilters) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const area = filters.areas.find((option) => option.value === filters.areaId);
  const period = filters.periods.find((option) => option.value === filters.period);
  const areaOn = filters.areaId !== '';
  const periodOn = filters.period !== filters.periods[0].value;
  const count = Number(areaOn) + Number(periodOn);

  function close() {
    setOpen(false);
    // Always back to the Filters button: the chip is gone once the filters are cleared (NFR-89-02).
    window.setTimeout(() => buttonRef.current?.focus(), 0);
  }

  return {
    button: (
      <IconButton ref={buttonRef} className="dash-filter-button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        aria-label={count > 0 ? tr('Filters, {n} on', { n: count }) : tr('Filters')}>
        <SlidersHorizontal size={ICON_SIZE.bar} aria-hidden="true" />
        {count > 0 && <Box component="span" className="dash-filter-count" sx={tabular}>{count}</Box>}
      </IconButton>
    ),
    chip: count > 0 && (
      <button type="button" className="dash-filter-chip" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {/* An area that is not in the list yet still counts as a filter. */}
        <span>{[areaOn ? area?.label ?? tr('Vision Area') : tr('All areas'), period?.label].filter(Boolean).join(' · ')}</span>
      </button>
    ),
    sheet: (
      <BottomSheet open={open} title={tr('Filters')} onClose={close}>
        <div className="dash-filter-sheet">
          <DashboardFilterFields filters={filters} />
          <Button variant="secondary" disabled={count === 0} onClick={filters.onClear}>{tr('Clear')}</Button>
        </div>
      </BottomSheet>
    ),
  };
}

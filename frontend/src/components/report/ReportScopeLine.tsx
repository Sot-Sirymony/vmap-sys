import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import type { ReportFilter } from '../../api/reportApi';
import { surface } from '../../design/surface';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { priorityLabels } from '../../utils/enumLabels';
import { HEALTH_LABELS } from '../../utils/managementReport';
import { Button } from '../common/Button';
import { DreamsIcon } from '../common/concept-icons';
import './report.css';

/** One active extra filter as a chip, with what removing it changes. */
type FilterChip = { key: string; label: string; remove: ReportFilter };

/** V50 FR-50-01: the filters beyond scope and period, as removable chips. */
export function filterChips(filter: ReportFilter): FilterChip[] {
  const chips: FilterChip[] = [];
  (filter.priorities ?? []).forEach((priority) => chips.push({
    key: `priority-${priority}`,
    label: tr('Priority: {value}', { value: tr(priorityLabels[priority]) }),
    remove: { ...filter, priorities: (filter.priorities ?? []).filter((value) => value !== priority) },
  }));
  if (filter.owner) chips.push({ key: 'owner', label: tr('Owner: {value}', { value: filter.owner }), remove: { ...filter, owner: undefined } });
  (filter.healths ?? []).forEach((health) => chips.push({
    key: `health-${health}`,
    label: tr('Goal health: {value}', { value: tr(HEALTH_LABELS[health]) }),
    remove: { ...filter, healths: (filter.healths ?? []).filter((value) => value !== health) },
  }));
  if (filter.includeCompleted === false) {
    chips.push({ key: 'completed', label: tr('Completed goals left out'), remove: { ...filter, includeCompleted: undefined } });
  }
  return chips;
}

/**
 * V50 FR-50-01, V125 FR-125-02 to FR-125-04: one line, "{scope} · {period} · As of {date}", with Change, which opens the
 * controls (scope, period, compare with, then More filters), and the Summary / Details switch at the right end. Active
 * extra filters show as chips that remove themselves.
 */
export function ReportScopeLine({ scope, period, asOf, filter, onChange, controls, editable = true, end }: Readonly<{
  scope: string;
  period: string;
  /** The as-of date, already formatted; left out while loading. */
  asOf?: string;
  filter: ReportFilter;
  onChange: (next: ReportFilter) => void;
  /** The controls Change opens. */
  controls: ReactNode;
  /** False for a final report: its scope is fixed. */
  editable?: boolean;
  /** At the right end of the line, e.g. the Summary / Details switch. */
  end?: ReactNode;
}>) {
  const [open, setOpen] = useState(false);
  const chips = filterChips(filter);
  return (
    <Box component="section" aria-label={tr('What the report covers')} className="report-scope-line"
      sx={{ display: 'grid', gap: 1, mb: 2 }}>
      <div className="report-scope-bar">
        <div className="report-scope-bar__text">
          <DreamsIcon size={ICON_SIZE.nav} aria-hidden="true" />
          <Typography variant="body1" component="p" role="status" sx={{ m: 0, minWidth: 0 }}>
            <strong>{scope}</strong> · {period}{asOf ? ` · ${tr('As of {date}', { date: asOf })}` : ''}
          </Typography>
        </div>
        {editable && (
          <Button variant="secondary" aria-expanded={open} aria-controls="report-scope-controls" onClick={() => setOpen((current) => !current)}>
            {open ? tr('Done') : tr('Change')}
          </Button>
        )}
        {end}
      </div>
      {chips.length > 0 && (
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }} aria-label={tr('Filters in use')} role="group">
          {chips.map((chip) => (
            <Chip key={chip.key} size="small" label={chip.label} onDelete={editable ? () => onChange(chip.remove) : undefined}
              deleteIcon={editable ? <span aria-label={tr('Remove {filter}', { filter: chip.label })}>×</span> : undefined} />
          ))}
        </Box>
      )}
      {open && editable && (
        <Box id="report-scope-controls" sx={surface('card')}>
          {controls}
        </Box>
      )}
    </Box>
  );
}

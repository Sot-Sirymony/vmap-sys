import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import type { ReportFilter } from '../../api/reportApi';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import { priorityLabels } from '../../utils/enumLabels';
import { HEALTH_LABELS } from '../../utils/managementReport';
import { Button } from '../common/Button';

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
 * V50 FR-50-01: one sentence, "Reporting on {scope} · {period} · as of
 * {date}", with Change, which opens the controls (scope, period, compare
 * with, then More filters). Active extra filters show as chips that remove
 * themselves. Replaces the always-open controls card.
 */
export function ReportScopeLine({ scope, period, asOf, filter, onChange, controls, editable = true }: Readonly<{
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
}>) {
  const [open, setOpen] = useState(false);
  const chips = filterChips(filter);
  return (
    <Box component="section" aria-label={tr('What the report covers')} className="report-scope-line"
      sx={{ display: 'grid', gap: 1, mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography variant="body1" role="status" sx={{ flex: '1 1 260px' }}>
          {tr('Reporting on')} <strong>{scope}</strong> · <strong>{period}</strong>{asOf ? ` · ${tr('as of {date}', { date: asOf })}` : ''}
        </Typography>
        {editable && (
          <Button variant="secondary" aria-expanded={open} aria-controls="report-scope-controls" onClick={() => setOpen((current) => !current)}>
            {open ? tr('Done') : tr('Change')}
          </Button>
        )}
      </Box>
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

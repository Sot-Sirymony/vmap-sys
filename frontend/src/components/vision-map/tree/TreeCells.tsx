import { CheckCircle2, Circle, Flag } from 'lucide-react';
import Checkbox from '@mui/material/Checkbox';
import { useThemeSettings } from '../../../context/ThemeModeContext';
import { ICON_SIZE } from '../../../design/sizes';
import type { RowChange } from '../../../hooks/useRowChange';
import { tr } from '../../../i18n/translate';
import { priorityColor, type PriorityToken } from '../../../theme';
import { optionsFromLabels } from '../../common/FilterSelect';
import { DateCell, ValueCell } from '../../common/RowValue';
import { statusLabel } from '../../common/StatusChip';
import { priorityLabels } from '../../../utils/enumLabels';

/** V122 (FR-122-12): the names above the columns. Each control in a row says its own column, so these are for the eye only. */
export function ColumnNames() {
  return (
    <div className="map-columns" aria-hidden="true">
      <span>{tr('Plan item')}</span>
      <span>{tr('Priority')}</span>
      <span>{tr('Due date')}</span>
      <span>{tr('Status')}</span>
      <span>{tr('Progress')}</span>
      <span />
    </div>
  );
}

/** V122 (FR-122-16): the priority as a coloured flag with its word. */
export function PriorityFlag({ priority }: Readonly<{ priority: string }>) {
  const { settings, resolvedMode } = useThemeSettings();
  const hue = priorityColor(priority.toUpperCase() as PriorityToken, resolvedMode, settings.highContrast);
  // NFR-122-02: plain gold is too light on white; mixed with the text colour every flag has 3:1.
  const color = `color-mix(in srgb, ${hue} 65%, var(--foreground))`;
  return (
    <span className="map-flag">
      <Flag size={ICON_SIZE.inline} aria-hidden="true" style={{ color, fill: color }} />
      {statusLabel(priority)}
    </span>
  );
}

/** V122 (FR-122-20, D-122-4): the round box in front of a task; one press completes it, another opens it again. */
export function TickBox({ title, checked, onChange }: Readonly<{ title: string; checked: boolean; onChange: (checked: boolean) => void }>) {
  return (
    <Checkbox
      className="map-tick"
      checked={checked}
      icon={<Circle size={ICON_SIZE.bar} aria-hidden="true" />}
      checkedIcon={<CheckCircle2 size={ICON_SIZE.bar} aria-hidden="true" />}
      // Space ticks it; every other key stays a shortcut of the page.
      onKeyDown={(event) => { if (event.key === ' ') event.stopPropagation(); }}
      onChange={(event) => onChange(event.target.checked)}
      slotProps={{ input: { 'aria-label': tr('Mark {title} as done', { title }) } }}
    />
  );
}

type Valued = { id: number; title: string; priority: string; status: string; archived: boolean };

/** V122 (FR-122-24): the priority and the date of a row, changed where they stand. */
export function PlanValues({ row, record, date, task = false }: Readonly<{
  row: RowChange;
  record: Valued;
  date: string | null | undefined;
  /** A task must keep a date (business rule 5), so it is not offered "No date". */
  task?: boolean;
}>) {
  const completed = record.status === 'COMPLETED';
  const options = optionsFromLabels(priorityLabels);
  const dateLabel = task ? tr('Due date') : tr('Target date');
  const locked = completed || record.archived;
  return (
    <div className="map-values">
      <div className="map-cell map-cell--priority">
        {locked && <span className="sr-only">{`${tr('Priority')}: `}</span>}
        <ValueCell row={row} id={record.id} field="PRIORITY" label={tr('Priority')} title={record.title} value={record.priority}
          options={options} locked={locked} badge={(value) => <PriorityFlag priority={value} />} />
      </div>
      <div className="map-cell map-cell--date">
        {locked && <span className="sr-only">{`${dateLabel}: `}</span>}
        <DateCell row={row} id={record.id} label={dateLabel} title={record.title} date={date} completed={completed} archived={record.archived}
          optional={!task} priority={{ value: record.priority, options }}
          empty={<><span aria-hidden="true">–</span><span className="sr-only">{tr('No date')}</span></>} />
      </div>
    </div>
  );
}

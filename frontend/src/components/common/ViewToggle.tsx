import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { CalendarDays, Columns3, List } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

export type ViewMode = 'board' | 'list';
/** V68 GM-FR-03: Tasks also offers This week's plan. */
export type TaskViewMode = ViewMode | 'week';

export function ViewToggle<T extends string = ViewMode>({ value, onChange, label, weekPlan = false, icons = false }: {
  value: T;
  onChange: (mode: T) => void;
  label: string;
  /** Adds the This week's plan view (Tasks only). */
  weekPlan?: boolean;
  /** V144 (FR-144-01): an icon before each word (Tasks only). */
  icons?: boolean;
}) {
  return (
    <ToggleButtonGroup
      className="view-toggle"
      value={value}
      exclusive
      size="small"
      onChange={(_event, next) => {
        if (next) {
          onChange(next);
        }
      }}
      aria-label={label}
    >
      <ToggleButton value="board">{icons && <Columns3 size={ICON_SIZE.control} aria-hidden="true" />}{tr('Board')}</ToggleButton>
      <ToggleButton value="list">{icons && <List size={ICON_SIZE.control} aria-hidden="true" />}{tr('List')}</ToggleButton>
      {weekPlan && <ToggleButton value="week">{icons && <CalendarDays size={ICON_SIZE.control} aria-hidden="true" />}{tr("This week's plan")}</ToggleButton>}
    </ToggleButtonGroup>
  );
}

import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { tr } from '../../i18n/translate';

export type ViewMode = 'board' | 'list';
/** V68 GM-FR-03: Tasks also offers This week's plan. */
export type TaskViewMode = ViewMode | 'week';

export function ViewToggle<T extends string = ViewMode>({ value, onChange, label, weekPlan = false }: {
  value: T;
  onChange: (mode: T) => void;
  label: string;
  /** Adds the This week's plan view (Tasks only). */
  weekPlan?: boolean;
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
      <ToggleButton value="board">{tr('Board')}</ToggleButton>
      <ToggleButton value="list">{tr('List')}</ToggleButton>
      {weekPlan && <ToggleButton value="week">{tr("This week's plan")}</ToggleButton>}
    </ToggleButtonGroup>
  );
}

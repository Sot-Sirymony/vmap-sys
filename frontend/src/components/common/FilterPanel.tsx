import { useId, useRef, useState, type ReactNode } from 'react';
import Card from '@mui/material/Card';
import ButtonBase from '@mui/material/ButtonBase';
import { ChevronDown, ListFilter, X } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { Button } from './Button';

/** V98 (FR-98-02): one filter in use, such as "Status: In progress". */
export type FilterChip = { key: string; label: string; onRemove: () => void };

type FilterPanelProps = {
  children: ReactNode;
  /**
   * How many filters are currently narrowing the list. Shown on the collapsed
   * mobile toggle, so a filtered list never looks mysteriously short.
   */
  activeCount?: number;
  /**
   * FR-70-06: a control kept in view at every size, normally the search box.
   * With it, the other filters sit behind the "Filters" button on desktop too.
   */
  lead?: ReactNode;
  /** V78 (FR-78-05): view controls that share the search row, so the list starts higher. */
  tail?: ReactNode;
  /** V98 (FR-98-02): the filters in use, each with a button to remove it. The line is left out when there is none. */
  chips?: FilterChip[];
  onClearAll?: () => void;
  /** V99 (FR-99-23): the list is empty and nothing filters it, so there is nothing to choose. */
  emptyList?: boolean;
};

/**
 * The list-page filter card. On desktop it renders as the always-open card it
 * has always been; below the md breakpoint the controls collapse behind a
 * "Filters" toggle, so the content itself — not a wall of empty dropdowns —
 * is what a phone shows above the fold. The toggle is display:none on
 * desktop, which is also what keeps the open/closed state harmless there.
 */
export function FilterPanel({ children, activeCount = 0, lead, tail, chips, onClearAll, emptyList = false }: FilterPanelProps) {
  // FR-70-06: a compact panel starts open when a filter is already narrowing the list. V98: chips say
  // which filters those are, so with them the panel stays closed and the list starts higher.
  const [open, setOpen] = useState(Boolean(lead) && !chips && activeCount > 0);
  const contentId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  if (emptyList) return null;

  /** The button pressed goes away with its chip, so the focus moves to one that stays. */
  function leave(action: () => void) {
    toggleRef.current?.focus();
    action();
  }

  const toggle = (
      <ButtonBase
        ref={toggleRef}
        className="filter-panel-toggle"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={contentId}
      >
        <ListFilter size={ICON_SIZE.control} aria-hidden />
        <span>{tr('Filters')}</span>
        {activeCount > 0 && <span className="filter-panel-count">{activeCount}</span>}
        <ChevronDown
          size={ICON_SIZE.control}
          aria-hidden
          className={`filter-panel-chevron${open ? ' filter-panel-chevron--open' : ''}`}
        />
      </ButtonBase>
  );
  return (
    <Card className={lead ? 'filter-panel filter-panel--compact' : 'filter-panel'}>
      {lead ? <div className="filter-panel-head">{lead}{toggle}{tail}</div> : toggle}
      <div id={contentId} className={`filter-bar flex-row${open ? '' : ' filter-bar--collapsed'}`}>
        {children}
      </div>
      {chips && chips.length > 0 && (
        <div className="filter-chips">
          <ul aria-label={tr('Filters in use')}>
            {chips.map((chip) => (
              <li key={chip.key}>
                <span className="filter-chip">
                  {chip.label}
                  <button type="button" aria-label={tr('Remove filter {name}', { name: chip.label })} onClick={() => leave(chip.onRemove)}>
                    <X size={ICON_SIZE.control} aria-hidden />
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {onClearAll && <Button variant="text" onClick={() => leave(onClearAll)}>{tr('Clear all')}</Button>}
        </div>
      )}
    </Card>
  );
}

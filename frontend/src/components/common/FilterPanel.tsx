import { useId, useState, type ReactNode } from 'react';
import Card from '@mui/material/Card';
import ButtonBase from '@mui/material/ButtonBase';
import { ChevronDown, ListFilter } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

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
export function FilterPanel({ children, activeCount = 0, lead, tail, emptyList = false }: FilterPanelProps) {
  // FR-70-06: a compact panel starts open when a filter is already narrowing the list.
  const [open, setOpen] = useState(Boolean(lead) && activeCount > 0);
  const contentId = useId();
  if (emptyList) return null;

  const toggle = (
      <ButtonBase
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
    </Card>
  );
}

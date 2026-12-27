import { useState, type ReactNode } from 'react';
import { ShowHiddenToggle } from '../../common/ShowHiddenToggle';
import { ChevronDown, Filter, X } from 'lucide-react';
import Divider from '@mui/material/Divider';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import { FilterSelect, type FilterOption } from '../../common/FilterSelect';
import { ShowArchivedToggle } from '../../common/ShowArchivedToggle';
import { tr } from '../../../i18n/translate';
import { ICON_SIZE } from '../../../design/sizes';

/**
 * V101 (FR-101-18, FR-101-19): what the page of a dream gives to the tools
 * above the plan: its filters, the plan assistant and the dream panel.
 */
export type PageTools = {
  area: string;
  priority: string;
  status: string;
  showArchived: boolean;
  /** V102.1 */
  showHidden: boolean;
  onToggleHidden: () => void;
  areaOptions: FilterOption[];
  priorityOptions: FilterOption[];
  statusOptions: FilterOption[];
  onArea: (value: string) => void;
  onPriority: (value: string) => void;
  onStatus: (value: string) => void;
  onToggleArchived: () => void;
  /** Undefined when the assistant cannot be shown (an archived dream). */
  assistantOn?: boolean;
  onToggleAssistant: () => void;
  /** Undefined when the dream's cards stand below the plan instead of in a panel. */
  panelOpen?: boolean;
  onTogglePanel: () => void;
};

/** One choice that is on: its words, and how to turn it off. */
export type Choice = { label: string; off: () => void };

export function filterChoices(page: PageTools): Choice[] {
  const one = (name: string, value: string, options: FilterOption[], pick: (value: string) => void): Choice[] => (
    value ? [{ label: `${name}: ${options.find((option) => option.value === value)?.label ?? value}`, off: () => pick('') }] : []
  );
  return [
    ...one(tr('Vision Area'), page.area, page.areaOptions, page.onArea),
    ...one(tr('Priority'), page.priority, page.priorityOptions, page.onPriority),
    ...one(tr('Status'), page.status, page.statusOptions, page.onStatus),
    ...(page.showArchived ? [{ label: tr('Show archived'), off: page.onToggleArchived }] : []),
    ...(page.showHidden ? [{ label: tr('Show hidden'), off: page.onToggleHidden }] : []),
  ];
}

/** The page's choices that are on, for the chips below the tools. */
export function pageChoices(page: PageTools): Choice[] {
  return [
    ...filterChoices(page),
    ...(page.assistantOn ? [{ label: tr('Show assistant'), off: page.onToggleAssistant }] : []),
    ...(page.panelOpen ? [{ label: tr('Show dream panel'), off: page.onTogglePanel }] : []),
  ];
}

/** FR-101-18: area, priority, status and archived behind one button, with the number that is on. */
export function PageFilters({ page, withArea = true }: Readonly<{ page: PageTools; withArea?: boolean }>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const count = filterChoices(page).length;
  return (
    <>
      <button type="button" className={`map-tool${count ? ' map-tool--on' : ''}`} aria-haspopup="dialog" aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}>
        <Filter size={ICON_SIZE.control} aria-hidden="true" /> {count ? tr('Filters ({count})', { count }) : tr('Filters')}
      </button>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': tr('Filters'), className: 'map-page-filters' } }}>
        {withArea && <FilterSelect label={tr('Vision Area')} value={page.area} onChange={page.onArea} options={page.areaOptions} allLabel={tr('All areas')} />}
        <FilterSelect label={tr('Priority')} value={page.priority} onChange={page.onPriority} options={page.priorityOptions} />
        <FilterSelect label={tr('Status')} value={page.status} onChange={page.onStatus} options={page.statusOptions} />
        <ShowArchivedToggle checked={page.showArchived} onToggle={page.onToggleArchived} />
        <ShowHiddenToggle shown={page.showHidden} toggle={page.onToggleHidden} />
      </Popover>
    </>
  );
}

/** One thing in the View menu that is on or off. */
export function toggleItem(key: string, label: string, on: boolean, toggle: () => void) {
  return (
    <MenuItem key={key} role="menuitemcheckbox" aria-checked={on} onClick={toggle}>
      <span className="map-menu-check" aria-hidden="true">{on ? '✓' : ''}</span>
      {label}
    </MenuItem>
  );
}

export type TreeViewTools = {
  hideCompleted: boolean;
  onToggleHideCompleted: () => void;
  folds: { label: string; fold: () => void }[];
  selectMode: boolean;
  onToggleSelect: () => void;
  helpOpen: boolean;
  onToggleHelp: () => void;
  density: 'standard' | 'compact';
  onDensity: (density: 'standard' | 'compact') => void;
};

/** V122 (FR-122-09): how close the rows stand, for the tree only. */
export function densityItems(density: 'standard' | 'compact', pick: (density: 'standard' | 'compact') => void) {
  return ([['standard', tr('Standard')], ['compact', tr('Compact')]] as const).map(([value, label]) => (
    <MenuItem key={value} role="menuitemradio" aria-checked={density === value} onClick={() => pick(value)}>
      <span className="map-menu-check" aria-hidden="true">{density === value ? '✓' : ''}</span>
      {label}
    </MenuItem>
  ));
}

/** Closes the menu, then does what was chosen. */
export type Then = (action: () => void) => () => void;

/** FR-101-19: how the plan is shown, in one menu. `own` are the entries of the Timeline (V124, FR-124-07), before the page's part. */
export function ViewMenu({ tree, page, own }: Readonly<{ tree?: TreeViewTools; page?: PageTools; own?: (then: Then) => ReactNode[] }>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const then: Then = (action) => () => {
    setAnchor(null);
    action();
  };
  const items: ReactNode[] = own ? own(then) : [];
  if (tree) {
    items.push(
      toggleItem('completed', tr('Hide completed'), tree.hideCompleted, then(tree.onToggleHideCompleted)),
      toggleItem('select', tr('Select'), tree.selectMode, then(tree.onToggleSelect)),
      <Divider key="d-fold" />,
      <ListSubheader key="h-fold" role="presentation">{tr('Fold')}</ListSubheader>,
      ...tree.folds.map(({ label, fold }) => <MenuItem key={label} onClick={then(fold)}>{label}</MenuItem>),
      <Divider key="d-density" />,
      <ListSubheader key="h-density" role="presentation">{tr('Density')}</ListSubheader>,
      ...densityItems(tree.density, (next) => then(() => tree.onDensity(next))()),
      <Divider key="d-page" />,
    );
  }
  if (page?.assistantOn !== undefined) items.push(toggleItem('assistant', tr('Show assistant'), page.assistantOn, then(page.onToggleAssistant)));
  if (page?.panelOpen !== undefined) items.push(toggleItem('panel', tr('Show dream panel'), page.panelOpen, then(page.onTogglePanel)));
  if (tree) items.push(toggleItem('help', tr('Tree help'), tree.helpOpen, then(tree.onToggleHelp)));
  if (items.length === 0) return null;
  return (
    <>
      <button type="button" className="map-tool" data-view-menu aria-haspopup="menu" aria-expanded={Boolean(anchor)}
        onClick={(event) => setAnchor(event.currentTarget)}>
        {tr('View')} <ChevronDown size={ICON_SIZE.control} aria-hidden="true" />
      </button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>{items}</Menu>
    </>
  );
}

/** The View button, for the focus once the thing it stood on is gone. */
export function focusViewMenu() {
  document.querySelector<HTMLElement>('[data-view-menu]')?.focus();
}

/** FR-101-19: a choice that is on shows as a chip; a press turns it off. V124 (FR-124-06): with `onClearAll`, all of them at once. */
export function ChoiceChips({ choices, onClearAll }: Readonly<{ choices: Choice[]; onClearAll?: () => void }>) {
  if (choices.length === 0) return null;
  return (
    <fieldset className="map-chips" aria-label={tr('Choices that are on')}>
      {choices.map(({ label, off }) => (
        <button key={label} type="button" className="map-tool map-tool--on" aria-label={tr('Turn off: {choice}', { choice: label })}
          onClick={() => {
            focusViewMenu();
            off();
          }}>
          {label} <X size={ICON_SIZE.inline} aria-hidden="true" />
        </button>
      ))}
      {onClearAll && (
        <button type="button" className="map-link-button" onClick={() => { focusViewMenu(); onClearAll(); }}>{tr('Clear all')}</button>
      )}
    </fieldset>
  );
}

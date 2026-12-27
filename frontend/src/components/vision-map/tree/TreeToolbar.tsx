import { useState, type ReactNode, type RefObject } from 'react';
import { ChevronDown, ChevronUp, Filter, MoreHorizontal, Search, X } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import ListSubheader from '@mui/material/ListSubheader';
import type { FilterOption } from '../../common/FilterSelect';
import { tr } from '../../../i18n/translate';
import { ChoiceChips, densityItems, focusViewMenu, pageChoices, PageFilters, ViewMenu, type PageTools } from './PageTools';
import { ProgressLegend } from './TreeRowParts';
import type { FoldChoice, QuickFilter } from './treeModel';
import { ICON_SIZE } from '../../../design/sizes';

export const QUICK_LABELS: Record<QuickFilter, string> = {
  attention: 'Needs attention',
  week: 'Due this week',
  hideCompleted: 'Hide completed',
};

export const FOLD_LABELS: Record<FoldChoice, string> = {
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  goalsOnly: 'Goals only',
  downToSteps: 'Down to steps',
};

const KEYS: [string, string][] = [
  ['↑ ↓', 'Move between rows'],
  ['→ ←', 'Open or close a branch'],
  ['Enter', 'Rename the row'],
  ['Space', 'Tick a task, or select a row in Select'],
  ['N', 'Add under the row'],
  ['/', 'Find in plan'],
  ['*', 'Open everything under the row'],
  ['-', 'Close every branch'],
  ['S', 'Turn Select on or off'],
  ['?', 'Open this help'],
];

/**
 * V85 (FR-85-08, FR-85-10): on a phone the page's own filters and the
 * assistant switch live in the tree toolbar, so the page shows one Filters.
 */
export type PhoneTreeTools = {
  priority: string;
  status: string;
  showArchived: boolean;
  priorityOptions: FilterOption[];
  statusOptions: FilterOption[];
  onPriority: (value: string) => void;
  onStatus: (value: string) => void;
  onToggleArchived: () => void;
  showHidden: boolean;
  onToggleHidden: () => void;
  onOpenDreamDetails: () => void;
  /** Undefined when the assistant cannot be shown (an archived dream). */
  assistantOn?: boolean;
  onToggleAssistant: () => void;
};

type Props = {
  find: string;
  onFindChange: (value: string) => void;
  findRef: RefObject<HTMLInputElement | null>;
  matchCount: number;
  /** The match in focus, counted from 0; -1 before the first jump. */
  matchIndex: number;
  onJump: (direction: 1 | -1) => void;
  quick: QuickFilter[];
  onToggleQuick: (filter: QuickFilter) => void;
  onFold: (choice: FoldChoice) => void;
  selectMode: boolean;
  onToggleSelect: () => void;
  helpOpen: boolean;
  onToggleHelp: () => void;
  isPhone: boolean;
  phone?: PhoneTreeTools;
  /** V101: the page's filters, assistant and dream panel, on a wider screen. */
  page?: PageTools;
  /** V122 (FR-122-09) */
  density: 'standard' | 'compact';
  onDensity: (density: 'standard' | 'compact') => void;
  /** V122 (FR-122-11): the column names, which stay in view with the tools. */
  columns: ReactNode;
};

/** V101 (FR-101-19): these stay in the row; Hide completed is in the View menu. */
const ROW_FILTERS: QuickFilter[] = ['attention', 'week'];

/**
 * FR-47-01: the Tree's toolbar, above the dream row and sticky while the Tree
 * scrolls. V101: one row, with everything else in Filters and View. On a phone (FR-47-18) it keeps Find, and folds the quick filters
 * into Filters and the rest into ⋯.
 */
export function TreeToolbar(props: Props) {
  const { find, onFindChange, findRef, matchCount, matchIndex, onJump, quick, onToggleQuick, onFold, selectMode, onToggleSelect,
    helpOpen, onToggleHelp, isPhone, phone, page, density, onDensity, columns } = props;
  const [filterMenu, setFilterMenu] = useState<HTMLElement | null>(null);
  const [moreMenu, setMoreMenu] = useState<HTMLElement | null>(null);
  const filterCount = quick.length + (phone ? [phone.priority, phone.status].filter(Boolean).length + (phone.showArchived ? 1 : 0) + (phone.showHidden ? 1 : 0) : 0);

  const quickButtons = (
    <div className="map-quick" role="group" aria-label={tr('Quick filters')}>
      {ROW_FILTERS.map((filter) => (
        <button key={filter} type="button" className={`map-quick-filter${quick.includes(filter) ? ' map-quick-filter--on' : ''}`}
          aria-pressed={quick.includes(filter)} onClick={() => onToggleQuick(filter)}>
          {tr(QUICK_LABELS[filter])}
        </button>
      ))}
    </div>
  );

  const foldItems = (close: () => void) => (Object.keys(FOLD_LABELS) as FoldChoice[]).map((choice) => (
    <MenuItem key={choice} onClick={() => { close(); onFold(choice); }}>{tr(FOLD_LABELS[choice])}</MenuItem>
  ));

  const chips = [
    ...(quick.includes('hideCompleted') ? [{ label: tr('Hide completed'), off: () => onToggleQuick('hideCompleted') }] : []),
    ...(selectMode ? [{ label: tr('Select'), off: onToggleSelect }] : []),
    ...(page ? pageChoices(page) : []),
  ];

  return (
    <>
    <div className="map-toolbar-wrap">
      <div className="map-toolbar" role="toolbar" aria-label={tr('Tree tools')}>
        <FindBox find={find} onFindChange={onFindChange} findRef={findRef} matchCount={matchCount} matchIndex={matchIndex} onJump={onJump} isPhone={isPhone} />
        {isPhone ? (
          <>
            <ToolButton label={filterCount ? tr('Filters ({count})', { count: filterCount }) : tr('Filters')} icon={<Filter size={ICON_SIZE.control} />}
              onClick={(event) => setFilterMenu(event)} haspopup />
            <IconButton size="small" aria-label={tr('More tree tools')} aria-haspopup="menu" onClick={(event) => setMoreMenu(event.currentTarget)}>
              <MoreHorizontal size={ICON_SIZE.nav} />
            </IconButton>
            <Menu anchorEl={filterMenu} open={Boolean(filterMenu)} onClose={() => setFilterMenu(null)}>
              {(Object.keys(QUICK_LABELS) as QuickFilter[]).map((filter) => (
                <MenuItem key={filter} role="menuitemcheckbox" aria-checked={quick.includes(filter)} onClick={() => onToggleQuick(filter)}>
                  <span className="map-menu-check" aria-hidden="true">{quick.includes(filter) ? '✓' : ''}</span>
                  {tr(QUICK_LABELS[filter])}
                </MenuItem>
              ))}
              {phone && pageFilterItems(phone)}
            </Menu>
            <Menu anchorEl={moreMenu} open={Boolean(moreMenu)} onClose={() => setMoreMenu(null)}>
              {foldItems(() => setMoreMenu(null))}
              {densityItems(density, (next) => { setMoreMenu(null); onDensity(next); })}
              <MenuItem role="menuitemcheckbox" aria-checked={selectMode} onClick={() => { setMoreMenu(null); onToggleSelect(); }}>
                {selectMode ? tr('Leave Select') : tr('Select')}
              </MenuItem>
              {phone && phone.assistantOn !== undefined && (
                <MenuItem role="menuitemcheckbox" aria-checked={phone.assistantOn} onClick={() => { setMoreMenu(null); phone.onToggleAssistant(); }}>
                  {phone.assistantOn ? tr('Hide assistant') : tr('Show assistant')}
                </MenuItem>
              )}
              <MenuItem onClick={() => { setMoreMenu(null); onToggleHelp(); }}>{tr('Help')}</MenuItem>
            </Menu>
          </>
        ) : (
          <>
            {quickButtons}
            {page && <PageFilters page={page} />}
            <ViewMenu page={page} tree={{
              hideCompleted: quick.includes('hideCompleted'), onToggleHideCompleted: () => onToggleQuick('hideCompleted'),
              folds: (Object.keys(FOLD_LABELS) as FoldChoice[]).map((choice) => ({ label: tr(FOLD_LABELS[choice]), fold: () => onFold(choice) })),
              selectMode, onToggleSelect, helpOpen, onToggleHelp, density, onDensity,
            }} />
          </>
        )}
      </div>
      {!isPhone && <ChoiceChips choices={chips} />}
      {columns}
    </div>
    {/* V85 (FR-85-22): help opens below the sticky toolbar, never inside it, so it cannot cover the rows. */}
    {helpOpen && (
      <TreeHelp onClose={() => {
        focusViewMenu();
        onToggleHelp();
      }} />
    )}
    </>
  );
}

function ToolButton({ label, icon, onClick, haspopup = false }: {
  label: string; icon: ReactNode; onClick: (anchor: HTMLElement) => void; haspopup?: boolean;
}) {
  return (
    <button type="button" className="map-tool" aria-haspopup={haspopup ? 'menu' : undefined} onClick={(event) => onClick(event.currentTarget)}>
      {label} {icon}
    </button>
  );
}

/** FR-47-15: the keys and the progress colours, opened from ?. */
function TreeHelp({ onClose }: { onClose: () => void }) {
  return (
    <section className="map-help" aria-label={tr('Tree help')}>
      <div className="map-help-head">
        <h3 className="map-hint--keys">{tr('Keys')}</h3>
        <h3 className="map-hint--touch">{tr('How to use the tree')}</h3>
        <IconButton size="small" aria-label={tr('Close help')} onClick={onClose}><X size={ICON_SIZE.control} /></IconButton>
      </div>
      <dl className="map-help-keys map-hint--keys">
        {KEYS.map(([key, meaning]) => (
          <div key={key}>
            <dt><kbd>{key}</kbd></dt>
            <dd>{tr(meaning)}</dd>
          </div>
        ))}
      </dl>
      <p className="map-meta map-hint--keys">{tr('Drag a row by its handle to move it among its siblings.')}</p>
      <p className="map-meta map-hint--touch">{tr('Tap the circle to complete a task · tap a title to open it · tap the arrow to open or close · tap the status to change it · ⋮ for more, such as Move up')}</p>
      <h3>{tr('Progress colours')}</h3>
      <ProgressLegend />
    </section>
  );
}

/** V85 (FR-85-08): the page's priority, status and archived filters, inside the tree's Filters on a phone. */
function pageFilterItems(phone: PhoneTreeTools) {
  const choice = (key: string, label: string, on: boolean, pick: () => void) => (
    <MenuItem key={key} role="menuitemradio" aria-checked={on} onClick={pick}>
      <span className="map-menu-check" aria-hidden="true">{on ? '✓' : ''}</span>
      {label}
    </MenuItem>
  );
  return [
    <Divider key="d1" />,
    <ListSubheader key="h-priority">{tr('Priority')}</ListSubheader>,
    choice('p-any', tr('Any priority'), phone.priority === '', () => phone.onPriority('')),
    ...phone.priorityOptions.map((option) => choice(`p-${option.value}`, tr(option.label), phone.priority === option.value, () => phone.onPriority(option.value))),
    <ListSubheader key="h-status">{tr('Status')}</ListSubheader>,
    choice('s-any', tr('Any status'), phone.status === '', () => phone.onStatus('')),
    ...phone.statusOptions.map((option) => choice(`s-${option.value}`, tr(option.label), phone.status === option.value, () => phone.onStatus(option.value))),
    <Divider key="d2" />,
    <MenuItem key="archived" role="menuitemcheckbox" aria-checked={phone.showArchived} onClick={phone.onToggleArchived}>
      <span className="map-menu-check" aria-hidden="true">{phone.showArchived ? '✓' : ''}</span>
      {tr('Show archived')}
    </MenuItem>,
    <MenuItem key="hidden" role="menuitemcheckbox" aria-checked={phone.showHidden} onClick={phone.onToggleHidden}>
      <span className="map-menu-check" aria-hidden="true">{phone.showHidden ? '✓' : ''}</span>
      {tr('Show hidden')}
    </MenuItem>,
  ];
}

/** FR-47-03: Find in plan, with the matches to jump through. The Timeline has the same box (V124, FR-124-05). */
export function FindBox({ find, onFindChange, findRef, matchCount, matchIndex, onJump, isPhone }:
Readonly<Pick<Props, 'find' | 'onFindChange' | 'findRef' | 'matchCount' | 'matchIndex' | 'onJump' | 'isPhone'>>) {
  const finding = find.trim() !== '';
  return (
    <div className="map-find" role="search">
      <Search size={ICON_SIZE.control} aria-hidden="true" className="map-find-icon" />
      <input
        ref={findRef}
        className="map-find-input"
        type="search"
        value={find}
        placeholder={tr('Find in plan')}
        aria-label={tr('Find in plan (title, code or owner)')}
        aria-describedby={finding ? 'map-find-count' : undefined}
        onChange={(event) => onFindChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onJump(event.shiftKey ? -1 : 1);
          } else if (event.key === 'Escape') {
            event.preventDefault();
            onFindChange('');
          }
        }}
      />
      {!finding && !isPhone && <kbd className="map-find-key" aria-hidden="true">/</kbd>}
      {finding && (
        <>
          <span id="map-find-count" className="map-find-count">
            {matchCount === 0 ? tr('No match') : tr('{current} of {total}', { current: Math.max(matchIndex, 0) + 1, total: matchCount })}
          </span>
          <IconButton size="small" aria-label={tr('Previous match')} disabled={matchCount === 0} onClick={() => onJump(-1)}>
            <ChevronUp size={ICON_SIZE.control} />
          </IconButton>
          <IconButton size="small" aria-label={tr('Next match')} disabled={matchCount === 0} onClick={() => onJump(1)}>
            <ChevronDown size={ICON_SIZE.control} />
          </IconButton>
          <IconButton size="small" aria-label={tr('Clear find')} onClick={() => onFindChange('')}>
            <X size={ICON_SIZE.control} />
          </IconButton>
        </>
      )}
    </div>
  );
}

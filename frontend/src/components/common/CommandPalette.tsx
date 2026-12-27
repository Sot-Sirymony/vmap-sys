import { useEffect, useMemo, useState } from 'react';
import { ShowHiddenToggle } from './ShowHiddenToggle';
import { useLocation, useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import { CornerDownLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ACTION_WORDS, CREATE_WORDS, SETTING_WORDS, wordsOf } from '../../config/searchWords';
import { navGroupsFor, type NavGroup } from '../layout/nav-items';
import { useOptionalSidebarState } from '../layout/sidebar-context';
import { useSidebarChoices } from '../../hooks/useSidebarChoices';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { useRecordSearch } from '../../hooks/useRecordSearch';
import { findCommands, type Findable } from '../../utils/searchRank';
import { lastPages } from '../../utils/tabMemory';
import { findable, searchPageAt, searchPages } from './searchPages';
import { groupByKind, SEARCH_KINDS, showAllPath } from '../../utils/searchKinds';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

type Command = Findable & {
  key: string;
  code?: string | null;
  /** V77 (FR-77-11): a page the person hid from the sidebar. V98 (FR-98-21): where a record belongs. */
  hint?: string | null;
  /** V117 (FR-117-07): the other word it was found by. */
  foundBy?: string;
  run: () => void;
};

type CommandGroup = {
  key: string;
  label: string;
  commands: Command[];
  showAll?: Command;
  /** How many fit, with those not shown yet. */
  total?: number;
};

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  onShowShortcuts: () => void;
};

/** Pages shown before anything is typed, and of one group once something is. */
const PAGES_AT_FIRST = 12;
const PER_GROUP = 5;
const LAST_PAGES_SHOWN = 5;

const optionId = (command: Command) => `palette-option-${command.key}`;

/** V117 (FR-117-12, D-117-5): before anything is typed, the last pages of this visit, then the first of the menu. */
function beforeTyping(pages: CommandGroup, recent: string[]): CommandGroup[] {
  const last = recent.flatMap((to) => pages.commands.find((page) => page.key === `go-${to}`) ?? []);
  const rest = pages.commands.slice(0, PAGES_AT_FIRST).filter((page) => !last.includes(page));
  return [
    ...(last.length > 0 ? [{ key: 'recent', label: tr('Last opened'), commands: last }] : []),
    { ...pages, commands: rest },
  ];
}

/** V98 (NFR-98-04): what a screen reader hears, and what the line under the box says. */
function statusText(searching: boolean, found: number) {
  if (searching) return tr('Searching…');
  return found === 1 ? tr('1 result') : tr('{count} results', { count: found });
}

/**
 * FR-29.1 command palette (Ctrl/Cmd+K): jump to any page, start a create flow
 * or, since V98 (FR-98-19 to FR-98-25), open any record of the plan, from
 * anywhere. Pages and actions show at once; records follow from the server.
 * ↑/↓ choose, Enter runs, Esc closes.
 */
export function CommandPalette({ open, onClose, onShowShortcuts }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { token, user, logout } = useAuth();
  const setCustomising = useOptionalSidebarState()?.setCustomising;
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const { choices } = useSidebarChoices(token);
  const { hidden: hideWisdom } = useHideWisdom(token);
  const [showHidden, setShowHidden] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  /** V117 (FR-117-11): the groups shown whole, and whether every page is shown because nothing fits. */
  const [unfolded, setUnfolded] = useState<string[]>([]);
  const [allPages, setAllPages] = useState(false);
  const records = useRecordSearch(token, open ? query : '', showHidden);

  useEffect(() => {
    if (open) {
      type('');
      setShowHidden(false);
      const here = searchPageAt(pathname, search);
      setRecent(lastPages().filter((page) => page !== here).slice(0, LAST_PAGES_SHOWN));
    }
    // The pages are read when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function type(text: string) {
    setQuery(text);
    setActiveIndex(0);
    setUnfolded([]);
    setAllPages(false);
  }

  const commands = useMemo<CommandGroup[]>(() => {
    const go = (to: string) => () => {
      onClose();
      navigate(to);
    };
    const act = (action: () => void) => () => {
      onClose();
      action();
    };
    // V77 (FR-77-11): search still finds every page; the ones the person hid say so.
    const links = (shown: NavGroup[]) => new Set(shown.flatMap((group) => group.items.map((item) => item.to)));
    const inSidebar = links(navGroupsFor(user, hideWisdom, choices));
    const byDefault = links(navGroupsFor(user, false));
    return [
      { key: 'go', label: tr('Go to'), commands: searchPages(user).map(({ to, ...page }) => ({
        ...page, key: `go-${to}`, run: go(to),
        hint: byDefault.has(to) && !inSidebar.has(to) ? tr('Hidden from sidebar') : undefined,
      })) },
      { key: 'create', label: tr('Create'), commands: CREATE_WORDS.map(({ key, to, ...words }) => ({ ...findable(words), key, run: go(to) })) },
      { key: 'actions', label: tr('Actions'), commands: [
        { ...findable(ACTION_WORDS.blocked), key: 'blocked', run: go('/tasks?status=BLOCKED') },
        ...(setCustomising ? [{ ...findable(ACTION_WORDS.customise), key: 'customise', run: act(() => setCustomising(true)) }] : []),
        { ...findable(ACTION_WORDS.logout), key: 'logout', run: act(logout) },
      ] },
      { key: 'settings', label: tr('Settings'), commands: SETTING_WORDS.map(({ page, id, name, km, ...words }) => ({
        key: `setting-${id}`,
        label: tr('{page}: {topic}', { page: tr(page === 'appearance' ? 'Appearance' : 'Account'), topic: tr(name) }),
        names: [name, km], words: wordsOf(words), run: go(`/settings/${page}#${id}`),
      })) },
      { key: 'help', label: tr('Help'), commands: [
        { ...findable(ACTION_WORDS.shortcuts), key: 'help', run: act(onShowShortcuts) },
      ] },
    ];
  }, [navigate, onClose, onShowShortcuts, user, choices, hideWisdom, setCustomising, logout]);

  const typed = query.trim();
  const groups = useMemo<CommandGroup[]>(() => {
    const pages = commands[0];
    if (!typed) return beforeTyping(pages, recent);
    const visit = (to: string) => () => {
      onClose();
      navigate(to);
    };
    const found = commands.map((group) => {
      const fits: Command[] = findCommands(group.commands, typed).map(({ command, word }) => ({ ...command, foundBy: word }));
      const total = fits.length;
      const unfold = {
        key: `unfold-${group.key}`, run: () => setUnfolded((current) => [...current, group.key]),
        label: tr(group.key === 'go' ? 'Show all pages ({count})' : 'Show all ({count})', { count: total }),
      };
      return total > PER_GROUP && !unfolded.includes(group.key)
        ? { ...group, commands: fits.slice(0, PER_GROUP), total, showAll: unfold }
        : { ...group, commands: fits, total };
    }).filter((group) => group.total > 0);
    const kinds = groupByKind(records.results).map(({ kind, results }) => {
      const label = tr(SEARCH_KINDS[kind].label);
      return {
        key: kind,
        label,
        commands: results.map((result) => ({
          key: `${kind}-${result.id}`, label: result.title, code: result.code, hint: result.parentTitle,
          run: visit(SEARCH_KINDS[kind].open(result.id)),
        })),
        showAll: { key: `all-${kind}`, label: tr('Show all in {page}', { page: label }), run: visit(showAllPath(kind, typed)) },
      };
    });
    const all = [...found, ...kinds];
    return all.length === 0 && allPages ? [pages] : all;
  }, [commands, typed, records.results, navigate, onClose, recent, unfolded, allPages]);

  const found = groups.reduce((sum, group) => sum + (group.total ?? group.commands.length), 0);
  // V117 (FR-117-14): nothing fits, so every page is offered.
  const nothing = Boolean(typed) && (found === 0 || allPages) && !records.searching && !records.failed;
  const offerPages: Command | null = nothing && !allPages
    ? { key: 'all-pages', label: tr('Show all pages'), run: () => { setAllPages(true); setActiveIndex(0); } } : null;
  const options = [
    ...groups.flatMap((group) => (group.showAll ? [...group.commands, group.showAll] : group.commands)),
    ...(offerPages ? [offerPages] : []),
  ];
  const active: Command | undefined = options[Math.min(activeIndex, options.length - 1)];
  const activeId = active && optionId(active);

  function move(index: number) {
    setActiveIndex(index);
    // The list is longer than its box, and focus stays in the search field.
    document.getElementById(optionId(options[index]))?.scrollIntoView?.({ block: 'nearest' });
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown' && options.length > 0) {
      event.preventDefault();
      move(Math.min(activeIndex + 1, options.length - 1));
    } else if (event.key === 'ArrowUp' && options.length > 0) {
      event.preventDefault();
      move(Math.max(activeIndex - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      active?.run();
    }
  }

  const renderOption = (command: Command, showAll = false) => (
    <li
      key={command.key}
      id={optionId(command)}
      role="option"
      aria-selected={command === active}
      className={`palette-item${command === active ? ' palette-item--active' : ''}${showAll ? ' palette-item--all' : ''}`}
      onClick={() => command.run()}
      // Not on enter: a list that opens under a resting pointer keeps its first result active.
      onMouseMove={() => setActiveIndex(options.indexOf(command))}
    >
      {command.code && <span className="palette-code">{command.code}</span>}
      <span className="palette-label">
        {command.label}
        {command.foundBy && <span className="palette-word"> · {command.foundBy}</span>}
      </span>
      {command.hint && <span className="palette-hint">{command.hint}</span>}
      {command === active && <CornerDownLeft size={ICON_SIZE.inline} aria-hidden="true" />}
    </li>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      className="palette-dialog"
      slotProps={{ paper: { 'aria-label': tr('Command palette') } }}
    >
      <div className="palette">
        {/* Combobox pattern: focus stays in the search box and the active
            option is announced through aria-activedescendant, so the options
            themselves hold no focusable controls (NFR-02). */}
        <TextField
          value={query}
          onChange={(event) => type(event.target.value)}
          placeholder={tr('Type a page, an action, or a title or code…')}
          autoFocus
          size="small"
          fullWidth
          slotProps={{
            htmlInput: {
              // Arrow keys and Enter are read where they are typed (NFR-02).
              onKeyDown: handleKeyDown,
              role: 'combobox',
              'aria-label': tr('Command palette search'),
              'aria-expanded': options.length > 0,
              'aria-controls': 'palette-options',
              'aria-autocomplete': 'list',
              'aria-activedescendant': activeId,
            },
          }}
        />
        {typed && <ShowHiddenToggle shown={showHidden} toggle={() => setShowHidden(!showHidden)} />}
        {typed && <p className="palette-status" role="status">{statusText(records.searching, allPages ? 0 : found)}</p>}
        {records.failed && (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={records.retry}>{tr('Try again')}</Button>}>
            {tr('Your records could not be searched. Pages and actions still work.')}
          </Alert>
        )}
        {nothing && <p className="palette-empty">{tr('Nothing found for "{text}".', { text: typed })}</p>}
        <ul className="palette-list" id="palette-options" role="listbox" aria-label={tr('Commands')}>
          {groups.map((group) => (
            <li key={group.key} role="group" aria-labelledby={`palette-group-${group.key}`}>
              <span className="palette-group" id={`palette-group-${group.key}`}>{group.label}</span>
              <ul role="presentation">
                {group.commands.map((command) => renderOption(command))}
                {group.showAll && renderOption(group.showAll, true)}
              </ul>
            </li>
          ))}
          {offerPages && renderOption(offerPages, true)}
        </ul>
      </div>
    </Dialog>
  );
}

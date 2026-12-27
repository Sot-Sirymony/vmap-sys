import { useEffect, useMemo, useState } from 'react';
import { ShowHiddenToggle } from './ShowHiddenToggle';
import { useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import { CornerDownLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { canSeeNavItem, navGroupsFor, navItems } from '../layout/nav-items';
import { useSidebarChoices } from '../../hooks/useSidebarChoices';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { useRecordSearch } from '../../hooks/useRecordSearch';
import { groupByKind, SEARCH_KINDS, showAllPath } from '../../utils/searchKinds';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

type Command = {
  key: string;
  label: string;
  code?: string | null;
  /** V77 (FR-77-11): a page the person hid from the sidebar. V98 (FR-98-21): where a record belongs. */
  hint?: string | null;
  /** V105 (FR-105-30): other words a setting is looked for by. */
  keywords?: string;
  run: () => void;
};

type CommandGroup = { key: string; label: string; commands: Command[]; showAll?: Command };

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  onShowShortcuts: () => void;
};

/** V105 (FR-105-30): each topic of the settings pages, with the words people use for it. */
const SETTING_TOPICS: [page: 'appearance' | 'account', id: string, label: string, keywords: string][] = [
  ['appearance', 'reading', 'Reading', 'text size, high contrast, reduce motion, density'],
  ['appearance', 'theme', 'Theme and mode', 'dark mode, light mode, theme'],
  ['appearance', 'colours', 'Colours', 'accent, background, picture'],
  ['appearance', 'font', 'Font', 'font, typeface'],
  ['appearance', 'style', 'Interface style', 'interface style, corners, classic, glass'],
  ['appearance', 'menu', 'Menu and tools', 'sidebar, wisdom tools'],
  ['account', 'language', 'Language', 'language, khmer, english'],
  ['account', 'reminders', 'Reminders', 'reminders, notifications, email'],
  ['account', 'time', 'Time for your plans', 'hours, work days'],
  ['account', 'role', 'Role and cohort', 'role, cohort, coach'],
  ['account', 'assistant', 'AI and connected apps', 'ai, assistant, connected apps, claude'],
  ['account', 'signin', 'Sign-in', 'sign-in, password, security'],
  ['account', 'data', 'Your data', 'export, download, backup'],
  ['account', 'delete', 'Delete your account', 'delete account'],
];

/** Pages shown before anything is typed, and of one group once something is. */
const PAGES_AT_FIRST = 12;
const PER_GROUP = 5;

const optionId = (command: Command) => `palette-option-${command.key}`;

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
  const { token, user } = useAuth();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const { choices } = useSidebarChoices(token);
  const { hidden: hideWisdom } = useHideWisdom(token);
  const [showHidden, setShowHidden] = useState(false);
  const records = useRecordSearch(token, open ? query : '', showHidden);

  useEffect(() => {
    if (open) {
      setQuery('');
      setShowHidden(false);
      setActiveIndex(0);
    }
  }, [open]);

  const commands = useMemo<CommandGroup[]>(() => {
    const go = (to: string) => () => {
      onClose();
      navigate(to);
    };
    // V77 (FR-77-11): search still finds every page; hidden ones say so.
    const inSidebar = new Set(navGroupsFor(user, hideWisdom, choices).flatMap((group) => group.items.map((item) => item.to)));
    return [
      { key: 'go', label: tr('Go to'), commands: navItems.filter((item) => canSeeNavItem(user, item)).map((item) => ({
        key: `go-${item.to}`, label: tr(item.label), run: go(item.to),
        // V113 (FR-113-16): its earlier names still find it.
        keywords: item.to === '/dream-coach' ? `Dream Coach, coach, AI ${tr('Dream Coach')}` : undefined,
        hint: item.to === '/dream-coach' || inSidebar.has(item.to) ? undefined : tr('Hidden from sidebar'),
      })) },
      { key: 'create', label: tr('Create'), commands: [
        { key: 'new-area', label: tr('New vision area'), run: go('/vision-areas?create=area') },
        { key: 'new-dream', label: tr('New dream'), run: go('/dreams?create=dream') },
        { key: 'new-goal', label: tr('New goal'), run: go('/goals?create=goal') },
        { key: 'new-step', label: tr('New step'), run: go('/steps?create=step') },
        { key: 'new-task', label: tr('New task'), run: go('/tasks?create=task') },
        { key: 'new-partner', label: tr('New partner'), run: go('/partners?create=partner') },
        { key: 'new-obstacle', label: tr('New obstacle'), run: go('/obstacles?create=obstacle') },
      ] },
      { key: 'settings', label: tr('Settings'), commands: SETTING_TOPICS.map(([page, id, label, keywords]) => ({
        key: `setting-${id}`, label: tr('{page}: {topic}', { page: tr(page === 'appearance' ? 'Appearance' : 'Account'), topic: tr(label) }),
        keywords: `${keywords} ${tr(keywords)}`, run: go(`/settings/${page}#${id}`),
      })) },
      { key: 'help', label: tr('Help'), commands: [
        { key: 'help', label: tr('Keyboard shortcuts'), run: () => { onClose(); onShowShortcuts(); } },
      ] },
    ];
  }, [navigate, onClose, onShowShortcuts, user, choices, hideWisdom]);

  const typed = query.trim();
  const groups = useMemo<CommandGroup[]>(() => {
    if (!typed) {
      return commands.slice(0, 1).map((group) => ({ ...group, commands: group.commands.slice(0, PAGES_AT_FIRST) }));
    }
    const needle = typed.toLowerCase();
    const visit = (to: string) => () => {
      onClose();
      navigate(to);
    };
    return [
      ...commands.map((group) => ({
        ...group, commands: group.commands.filter((command) => (command.keywords ? needle.length > 1 && `${command.label} ${command.keywords}`.toLowerCase().includes(needle) : command.label.toLowerCase().includes(needle))).slice(0, PER_GROUP),
      })).filter((group) => group.commands.length > 0),
      ...groupByKind(records.results).map(({ kind, results }) => {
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
      }),
    ];
  }, [commands, typed, records.results, navigate, onClose]);

  const options = groups.flatMap((group) => (group.showAll ? [...group.commands, group.showAll] : group.commands));
  const found = groups.reduce((sum, group) => sum + group.commands.length, 0);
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
      <span className="palette-label">{command.label}</span>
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
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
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
        {typed && <p className="palette-status" role="status">{statusText(records.searching, found)}</p>}
        {records.failed && (
          <Alert severity="error" action={<Button color="inherit" size="small" onClick={records.retry}>{tr('Try again')}</Button>}>
            {tr('Your records could not be searched. Pages and actions still work.')}
          </Alert>
        )}
        <ul className="palette-list" id="palette-options" role="listbox" aria-label={tr('Commands')}>
          {options.length === 0 && !records.searching && !records.failed && <li className="palette-empty">{tr('No matches.')}</li>}
          {groups.map((group) => (
            <li key={group.key} role="group" aria-labelledby={`palette-group-${group.key}`}>
              <span className="palette-group" id={`palette-group-${group.key}`}>{group.label}</span>
              <ul role="presentation">
                {group.commands.map((command) => renderOption(command))}
                {group.showAll && renderOption(group.showAll, true)}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { CommandPalette } from '../common/CommandPalette';
import { ShortcutHelp } from '../common/ShortcutHelp';
import { keepPlaces } from '../../utils/keepPlace';
import { useCommandPalette } from './command-palette-context';
import { useOptionalSidebarState } from './sidebar-context';
import { searchPageAt } from '../common/searchPages';
import { rememberPage } from '../../utils/tabMemory';
import { useGo } from '../in-place/useGo';
import { GO_TARGETS } from './goShortcuts';
import { tr } from '../../i18n/translate';
import { singleKeysOn } from '../../utils/singleKeys';
import { moveNavFocus, openFocusedNavItem, pressRowAction, pressUndo, toggleFocusedNavItem } from './navShortcuts';

const SEEN_AFTER_MS = 300;

// 'n' opens the current page's create flow via its ?create param.
const CREATE_TARGETS: Record<string, string> = {
  '/vision-areas': '/vision-areas?create=area',
  '/dreams': '/dreams?create=dream',
  '/goals': '/goals?create=goal',
  '/steps': '/steps?create=step',
  '/tasks': '/tasks?create=task',
  // V117 (FR-117-25): the choice of person or resource, as the + there; and a new task over Today.
  '/who-can-help': '/who-can-help?create=who',
  '/partners': '/partners?create=who',
  '/helpers': '/helpers?create=who',
  '/today': '/tasks?create=task',
  '/obstacles': '/obstacles?create=obstacle',
};

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  // V103 (FR-103-31): a tick box takes no letters, so the keys go on working after it was pressed.
  return Boolean(target.closest('input:not([type="checkbox"]), textarea, select, [contenteditable="true"], [role="combobox"]'));
}

/**
 * FR-29.1/29.2 global keys: Ctrl/⌘+K palette anywhere; single-letter keys
 * (g-sequences, n, /, ?) only when focus is not in a field, no dialog is
 * open, and nothing else claimed the event (the Vision Map's own keys call
 * preventDefault, so the tree always wins). Everything here is listed in
 * the ? help dialog.
 */
export function GlobalShortcuts() {
  const navigate = useNavigate();
  const go = useGo();
  const location = useLocation();
  // FR-48.3: the palette's open state is shared, because the Modern sidebar's
  // search button opens the same palette this shortcut does.
  const { open: paletteOpen, closePalette, toggle: togglePalette } = useCommandPalette();
  const [helpOpen, setHelpOpen] = useState(false);
  // It gathers every page, action and setting, so that waits until somebody searches. Then it stays, to close smoothly.
  const [searched, setSearched] = useState(paletteOpen);
  if (paletteOpen && !searched) setSearched(true);
  const toggleSidebar = useOptionalSidebarState()?.toggle;
  const pendingGo = useRef<number | null>(null);
  const goArmed = useRef(false);
  // V116 (FR-116-11): the focus keeps its place in every list of the app.
  useEffect(keepPlaces, []);

  // V117 (FR-117-12): the last pages, for Search. A page that sends on at once, as / does to Today, was not seen.
  useEffect(() => {
    const page = searchPageAt(location.pathname, location.search);
    if (!page) return undefined;
    const seen = window.setTimeout(() => rememberPage(page), SEEN_AFTER_MS);
    return () => window.clearTimeout(seen);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Palette: works everywhere, including inside fields.
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        togglePalette();
        return;
      }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditable(event.target)) {
        return;
      }
      // V116 (FR-116-27): one letter or sign alone can be switched off; Enter goes on opening the row.
      if (event.key.length === 1 && !singleKeysOn()) {
        return;
      }
      // V116 (FR-116-03): Undo also works in an open window or drawer. Held down, it undoes one thing only.
      if (event.key === 'u' && !goArmed.current && !event.repeat && pressUndo()) {
        event.preventDefault();
        return;
      }
      if (document.querySelector('.MuiDialog-root, .record-drawer')) {
        return;
      }

      if (goArmed.current) {
        goArmed.current = false;
        if (pendingGo.current !== null) {
          window.clearTimeout(pendingGo.current);
        }
        const target = GO_TARGETS[event.key.toLowerCase()];
        if (target) {
          event.preventDefault();
          navigate(target);
        }
        return;
      }

      if (event.key === 'g') {
        event.preventDefault();
        goArmed.current = true;
        pendingGo.current = window.setTimeout(() => {
          goArmed.current = false;
        }, 800);
      } else if (event.key === 'n') {
        const target = CREATE_TARGETS[location.pathname];
        if (target) {
          event.preventDefault();
          // On its own list page the form opens there; over another page it opens in a window (V121).
          if (target.startsWith(location.pathname)) navigate(target);
          else go(target);
        }
      } else if (event.key === '/') {
        const search = document.querySelector<HTMLInputElement>(`.search-bar input, .map-find-input, input[placeholder="${tr('Search Here')}"]`);
        if (search) {
          event.preventDefault();
          search.focus();
        }
      } else if (event.key === '[' && toggleSidebar && !document.querySelector('.MuiDrawer-modal')) {
        // V126 (FR-126-08): the same as the header button.
        event.preventDefault();
        toggleSidebar();
      } else if (event.key === '?') {
        event.preventDefault();
        setHelpOpen(true);
      } else if (event.key === 'j' || event.key === 'k') {
        if (moveNavFocus(event.key === 'j' ? 1 : -1)) {
          event.preventDefault();
        }
      } else if ((event.key === 'Enter' || event.key === 'o') && openFocusedNavItem()) {
        event.preventDefault();
      } else if (event.key === 'x' && toggleFocusedNavItem()) {
        event.preventDefault();
      } else if ((event.key === 's' || event.key === 'p' || event.key === 'd') && pressRowAction(event.key)) {
        event.preventDefault();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, go, location.pathname, togglePalette, toggleSidebar]);

  return (
    <>
      {searched && <CommandPalette open={paletteOpen} onClose={closePalette} onShowShortcuts={() => setHelpOpen(true)} />}
      {helpOpen && <ShortcutHelp onClose={() => setHelpOpen(false)} />}
    </>
  );
}

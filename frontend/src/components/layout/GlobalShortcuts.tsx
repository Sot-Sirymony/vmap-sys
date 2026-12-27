import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { CommandPalette } from '../common/CommandPalette';
import { ShortcutHelp } from '../common/ShortcutHelp';
import { keepPlaces } from '../../utils/keepPlace';
import { useCommandPalette } from './command-palette-context';
import { useOptionalSidebarState } from './sidebar-context';
import { tr } from '../../i18n/translate';
import { singleKeysOn } from '../../utils/singleKeys';
import { moveNavFocus, openFocusedNavItem, pressRowAction, pressUndo, toggleFocusedNavItem } from './navShortcuts';

const GO_TARGETS: Record<string, string> = {
  d: '/',
  m: '/vision-map',
  g: '/goals',
  s: '/steps',
  t: '/tasks',
  a: '/vision-areas',
  p: '/partners',
  r: '/reviews',
};

// 'n' opens the current page's create flow via its ?create param.
const CREATE_TARGETS: Record<string, string> = {
  '/vision-areas': '/vision-areas?create=area',
  '/dreams': '/dreams?create=dream',
  '/goals': '/goals?create=goal',
  '/steps': '/steps?create=step',
  '/tasks': '/tasks?create=task',
  '/partners': '/partners?create=partner',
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
  const location = useLocation();
  // FR-48.3: the palette's open state is shared, because the Modern sidebar's
  // search button opens the same palette this shortcut does.
  const { open: paletteOpen, closePalette, toggle: togglePalette } = useCommandPalette();
  const [helpOpen, setHelpOpen] = useState(false);
  const toggleSidebar = useOptionalSidebarState()?.toggle;
  const pendingGo = useRef<number | null>(null);
  const goArmed = useRef(false);
  // V116 (FR-116-11): the focus keeps its place in every list of the app.
  useEffect(keepPlaces, []);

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
        const base = Object.keys(CREATE_TARGETS).find(
          (path) => location.pathname === path || (path !== '/' && location.pathname === path),
        );
        if (base) {
          event.preventDefault();
          navigate(CREATE_TARGETS[base]);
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
  }, [navigate, location.pathname, togglePalette, toggleSidebar]);

  return (
    <>
      <CommandPalette open={paletteOpen} onClose={closePalette} onShowShortcuts={() => setHelpOpen(true)} />
      {helpOpen && <ShortcutHelp onClose={() => setHelpOpen(false)} />}
    </>
  );
}

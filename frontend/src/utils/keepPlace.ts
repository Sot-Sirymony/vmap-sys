import { focusQuietly, pageTarget } from '../components/layout/pageFocus';

/**
 * V116 (FR-116-07 to FR-116-11): the one rule for the focus after an action.
 *
 * A list marks itself with `data-keep-list` and its rows, cards or lines with
 * `data-keep-row`. When the row that had the focus goes away, the focus goes to
 * the next one, else the one before, else the heading. When the row comes back
 * (Undo), so does the focus. Nothing moves while the focus is anywhere else.
 */
const LIST = '[data-keep-list]';
const ROW = '[data-keep-row]';
/** Part of a list whose rows belong together, such as a column of a board. */
const SCOPE = '[data-keep-scope]';
/** Places the person passes through on the way back to the list. */
const PASSING = '.MuiModal-root, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], .toast-stack, [data-keep-bar]';
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';
const KINDS = ['input[type="checkbox"]', 'button', 'a[href]', 'input', FOCUSABLE];
/** How long a list may take to come back, or a button to work again, before the focus goes to what is there. */
const PATIENCE_MS = 1500;

type Place = {
  path: string;
  /** The window the list is in, or null on the page itself. */
  root: Element | null;
  list: string;
  scope: string | null;
  row: string;
  order: string[];
  control: HTMLElement;
  /** Finds the same control in a row: which kind it is, and its number among those. */
  kind: string;
  at: number;
};

type Gone = { path: string; list: string; row: string; placed: HTMLElement };

const rowsIn = (element: Element) => Array.from(element.querySelectorAll<HTMLElement>(ROW));
const isOff = (element: HTMLElement) => element.matches(':disabled');
const nowhere = () => !document.activeElement || document.activeElement === document.body;

function named(selector: string, key: 'keepList' | 'keepScope', name: string, inside: ParentNode = document) {
  return Array.from(inside.querySelectorAll<HTMLElement>(selector)).find((element) => element.dataset[key] === name);
}

function rowNamed(list: Element, name: string) {
  return rowsIn(list).find((row) => row.dataset.keepRow === name);
}

function placeOf(control: HTMLElement): Place | null {
  const row = control.closest<HTMLElement>(ROW);
  const list = row?.closest<HTMLElement>(LIST);
  if (!row || !list) return null;
  const scope = row.closest<HTMLElement>(SCOPE);
  const kind = KINDS.find((selector) => control.matches(selector)) ?? FOCUSABLE;
  return {
    path: window.location.pathname,
    root: row.closest('[role="dialog"]'),
    list: list.dataset.keepList ?? '',
    scope: scope?.dataset.keepScope ?? null,
    row: row.dataset.keepRow ?? '',
    order: rowsIn(scope ?? list).map((item) => item.dataset.keepRow ?? ''),
    control,
    kind,
    at: control === row ? -1 : Array.from(row.querySelectorAll(kind)).indexOf(control),
  };
}

/** The same control in a row, else the row itself, else the first control that works. */
function controlIn(row: HTMLElement, place: Place): HTMLElement | undefined {
  const same = place.at === -1 ? row : row.querySelectorAll<HTMLElement>(place.kind)[place.at];
  if (same && !isOff(same)) return same;
  return wholeRow(row) ?? Array.from(row.querySelectorAll<HTMLElement>(FOCUSABLE)).find((element) => !isOff(element));
}

const wholeRow = (row: HTMLElement) => (row.hasAttribute('tabindex') ? row : undefined);

function put(element: HTMLElement) {
  element.focus({ preventScroll: true });
  // FR-116-09: scrolls only when the new place is out of view.
  element.scrollIntoView?.({ block: 'nearest' });
}

/** Starts the rule for the whole app; returns the function that stops it. */
export function keepPlaces(): () => void {
  let onPage: Place | null = null;
  let inWindow: Place | null = null;
  let gone: Gone | null = null;
  let fromMessage = false;
  let timer: number | undefined;
  let movingOn: number | undefined;

  const forget = () => {
    onPage = null;
    gone = null;
  };

  function current(): Place | null {
    if (inWindow && !inWindow.root?.isConnected) inWindow = null;
    if (inWindow) return inWindow;
    if (onPage && onPage.path !== window.location.pathname) forget();
    // An open window looks after its own focus.
    return document.querySelector('.MuiModal-root:not(.MuiModal-hidden)') ? null : onPage;
  }

  function heading(scope: Element | null | undefined): HTMLElement | null {
    return scope?.querySelector<HTMLElement>('h1, h2, h3') ?? pageTarget();
  }

  /** The row went away: the next one, else the one before, else the first of the new rows, else the heading. */
  function afterGone(place: Place, list: HTMLElement) {
    const scope = place.scope === null ? list : named(SCOPE, 'keepScope', place.scope, list);
    const rows = scope ? rowsIn(scope) : [];
    const at = place.order.indexOf(place.row);
    const next = [...place.order.slice(at + 1), ...place.order.slice(0, at).reverse()]
      .map((name) => rows.find((row) => row.dataset.keepRow === name)).find(Boolean) ?? rows[0];
    const target = next && (wholeRow(next) ?? controlIn(next, place));
    settleOn(place, target ?? null, place.scope === null ? null : scope);
  }

  function settleOn(place: Place, target: HTMLElement | null, scope?: Element | null) {
    const placed = target ?? (place.root ? null : heading(scope));
    if (!placed) return;
    gone = place.root ? null : { path: place.path, list: place.list, row: place.row, placed };
    if (target) put(target);
    else focusQuietly(placed);
  }

  /** `late`: waited long enough. */
  function find(place: Place, late: boolean) {
    const list = named(LIST, 'keepList', place.list, place.root ?? document);
    if (!list) {
      if (late) settleOn(place, null);
      return late;
    }
    const row = rowNamed(list, place.row);
    if (!row) {
      afterGone(place, list);
      return true;
    }
    // The button that was pressed is still working.
    if (place.control.isConnected && row.contains(place.control) && isOff(place.control) && !late) return false;
    const control = controlIn(row, place);
    if (control) put(control);
    return true;
  }

  /** FR-116-08: the record that came back, unless the person has gone on. */
  function comeBack() {
    if (!gone) return;
    if (gone.path !== window.location.pathname) {
      gone = null;
      return;
    }
    if (!nowhere() && document.activeElement !== gone.placed) return;
    const list = named(LIST, 'keepList', gone.list);
    const row = list && rowNamed(list, gone.row);
    if (!row) return;
    gone = null;
    const target = wholeRow(row) ?? Array.from(row.querySelectorAll<HTMLElement>(FOCUSABLE)).find((element) => !isOff(element));
    if (target) put(target);
  }

  function settle(late = false) {
    if (movingOn !== undefined) return;
    comeBack();
    if (!nowhere()) return;
    const place = current();
    if (place) {
      if (find(place, late)) return;
    } else if (!fromMessage || inWindow || document.querySelector('.MuiModal-root:not(.MuiModal-hidden)')) {
      return;
    } else {
      // A message was closed, and there is no list to go back to.
      fromMessage = false;
      const target = pageTarget();
      if (target) focusQuietly(target);
      return;
    }
    if (timer === undefined) {
      timer = window.setTimeout(() => {
        timer = undefined;
        settle(true);
      }, PATIENCE_MS);
    }
  }

  function arrived() {
    window.clearTimeout(movingOn);
    movingOn = undefined;
  }

  /**
   * Tab moves the focus to another control. Chrome has it nowhere in between, and a button that loses its press
   * effect then changes the page: without this, the focus would be pulled back and Tab be needed twice.
   */
  function onBlur(event: FocusEvent) {
    if (!event.relatedTarget) return;
    arrived();
    movingOn = window.setTimeout(() => {
      movingOn = undefined;
      settle();
    });
  }

  function onFocusIn(event: FocusEvent) {
    arrived();
    const element = event.target as HTMLElement;
    fromMessage = Boolean(element.closest('.toast-stack'));
    const place = placeOf(element);
    if (place?.root) {
      inWindow = place;
      return;
    }
    if (place) onPage = place;
    else if (element.closest(PASSING)) {
      if (inWindow?.root?.contains(element)) inWindow = null;
      return;
    } else onPage = null;
    if (gone && gone.placed !== element) gone = null;
  }

  /** A press beside every control is a choice too: the focus is then meant to be nowhere. */
  function onPointerDown(event: PointerEvent) {
    const element = event.target as HTMLElement;
    if (!element.closest?.(`${FOCUSABLE}, label, ${PASSING}`)) {
      forget();
      fromMessage = false;
    }
  }

  const observer = new MutationObserver(() => settle());
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  document.addEventListener('blur', onBlur, true);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('pointerdown', onPointerDown, true);
  return () => {
    observer.disconnect();
    window.clearTimeout(timer);
    arrived();
    document.removeEventListener('blur', onBlur, true);
    document.removeEventListener('focusin', onFocusIn);
    document.removeEventListener('pointerdown', onPointerDown, true);
  };
}

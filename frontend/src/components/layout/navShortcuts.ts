/**
 * BRD 41 §5.4 — list navigation. Rows and cards that take part carry
 * `data-nav-item` (DataTable rows, Tasks board cards); only visible ones count.
 */
function navItems(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('main [data-nav-item]')).filter((item) => !item.closest('[hidden], [aria-hidden="true"]') && getComputedStyle(item).display !== 'none');
}

/** j / k: focus the next or previous row or card. Returns whether it moved. */
export function moveNavFocus(direction: 1 | -1): boolean {
  const items = navItems();
  if (items.length === 0) {
    return false;
  }
  const current = items.findIndex((item) => item === document.activeElement || item.contains(document.activeElement));
  const next = current === -1 ? (direction === 1 ? 0 : items.length - 1) : Math.min(items.length - 1, Math.max(0, current + direction));
  items[next].focus();
  items[next].scrollIntoView?.({ block: 'nearest' });
  return true;
}

/** The row or card that has focus, if any. */
function focusedNavItem(): HTMLElement | null {
  const active = document.activeElement;
  return active instanceof HTMLElement ? active.closest<HTMLElement>('[data-nav-item]') : null;
}

/** Enter / o: open the focused row (its record detail button, else its first link). */
export function openFocusedNavItem(): boolean {
  const item = focusedNavItem();
  if (!item || document.activeElement !== item) {
    return false;
  }
  const opener = item.querySelector<HTMLElement>('.record-open') ?? item.querySelector<HTMLElement>('a[href]');
  opener?.click();
  return Boolean(opener);
}

/** x: tick or clear the focused row's selection box, on tables with bulk actions. */
export function toggleFocusedNavItem(): boolean {
  const item = focusedNavItem();
  const box = item?.querySelector<HTMLInputElement>('input[type="checkbox"]');
  box?.click();
  return Boolean(box);
}

/** V103 (FR-103-29): s, p and d press the status, priority or date of the focused row or card. */
export function pressRowAction(action: 's' | 'p' | 'd'): boolean {
  const button = focusedNavItem()?.querySelector<HTMLButtonElement>(`[data-row-action="${action}"]`);
  button?.click();
  return Boolean(button);
}

/**
 * V103 (FR-103-30), V116 (FR-116-03): u presses the Undo of the newest message that offers one, on every page and in an
 * open window or drawer. Not while a menu or list of choices is open, where a letter chooses.
 */
export function pressUndo(): boolean {
  // One that is fading out is marked as hidden, and takes no more keys.
  if (Array.from(document.querySelectorAll('[role="menu"], [role="listbox"]')).some((menu) => !menu.closest('[aria-hidden="true"]'))) {
    return false;
  }
  const newest = Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-undo]'))
    .reduce<HTMLButtonElement | null>((found, button) => (found && Number(found.dataset.undo) > Number(button.dataset.undo) ? found : button), null);
  newest?.click();
  return Boolean(newest);
}

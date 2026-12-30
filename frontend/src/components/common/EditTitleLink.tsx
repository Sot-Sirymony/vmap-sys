import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router';

/**
 * V141 (FR-141-01, FR-141-02, FR-141-06): the title of a dream or vision area in its list, which opens the edit window.
 * It keeps an address, so Ctrl+click, Cmd+click or a middle click opens that page in a new tab.
 */
export function EditTitleLink({ to, onEdit, className = 'table-title-link', children }: Readonly<{
  to: string;
  onEdit: () => void;
  className?: string;
  children: ReactNode;
}>) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Safari does not focus a pressed link, and the window gives the focus back to what had it (FR-141-11).
    event.currentTarget.focus();
    onEdit();
  }

  // Not draggable itself, so that a board card is what moves when it is dragged by its title (FR-141-07).
  return <Link className={className} to={to} aria-haspopup="dialog" draggable={false} onClick={handleClick}>{children}</Link>;
}

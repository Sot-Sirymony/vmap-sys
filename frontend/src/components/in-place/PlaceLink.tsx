import { forwardRef, type ComponentProps, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { useInPlace } from './InPlaceContext';
import { inPlaceTarget } from './target';

type Props = ComponentProps<typeof Link> & {
  /** The name of the record this link stands on, for the drawer's Back. */
  from?: string;
};

/**
 * V121 (BR-121-1): a link that keeps the person on the page. It still has its address, so a middle click or
 * Ctrl+click opens the page in a new tab, and outside the signed-in app it is an ordinary link.
 */
export const PlaceLink = forwardRef<HTMLAnchorElement, Props>(function PlaceLink({ to, from, onClick, ...rest }, ref) {
  const inPlace = useInPlace();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (!inPlace || typeof to !== 'string' || event.button !== 0
      || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = inPlaceTarget(to);
    if (target?.type === 'record') inPlace.show(target.kind, target.id, from);
    else if (target && inPlace.openForm) inPlace.openForm(target);
    else return;
    event.preventDefault();
  }

  return <Link {...rest} ref={ref} to={to} onClick={handleClick} />;
});

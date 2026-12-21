import Link from '@mui/material/Link';
import { tr } from '../../i18n/translate';

/**
 * V81: a link from inside a guided review to another page. It opens in a new
 * tab, so the review and its unsaved answers stay open in this one.
 */
export function ReviewLink({ to, children }: Readonly<{ to: string; children: string }>) {
  return (
    <Link href={to} target="_blank" rel="noopener" aria-label={`${children} ${tr('(opens in a new tab)')}`}>
      {children}
    </Link>
  );
}

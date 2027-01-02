import { Fragment, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Link from '@mui/material/Link';

const CODE = /\b(?:VA|D|G|S|T|P)-\d{1,6}\b/g;

/** FR-83-20: item codes in the text become links to their pages. */
export function LinkedText({ text, links }: { text: string; links: Record<string, string> }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(CODE)) {
    const path = links[match[0]];
    if (!path || match.index === undefined) {
      continue;
    }
    parts.push(text.slice(last, match.index));
    parts.push(<Link key={`${match[0]}-${match.index}`} component={RouterLink} to={path}>{match[0]}</Link>);
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts.map((part, index) => <Fragment key={index}>{part}</Fragment>)}</>;
}

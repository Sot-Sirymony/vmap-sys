import { Fragment, type ReactNode } from 'react';
import { tr } from '../../i18n/translate';

/**
 * V114 (FR-114-11): one whole sentence with something inside it that is not plain text, such as a link. The sentence
 * is translated as a whole, so Khmer can put {link} where it belongs.
 */
export function Sentence({ text, values, parts }: Readonly<{
  text: string;
  values?: Record<string, string | number>;
  parts: Record<string, ReactNode>;
}>) {
  return tr(text, values).split(/(\{\w+\})/).map((piece, index) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1];
    // A sentence has no other key than the place of its pieces, and they never move.
    return <Fragment key={`${index}-${name ?? ''}`}>{name && name in parts ? parts[name] : piece}</Fragment>;
  });
}

import { useEffect, useState, type ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import { Disclosure } from './Disclosure';

/**
 * V99 (FR-99-04, FR-99-05, FR-99-10): the fields of a form that are not needed
 * first. A form starts with them closed, with a line that names them, and the
 * choice is not remembered. They open when one of them holds something other
 * than its starting value, also when a kept draft fills one later, and when a
 * refused save marks one of them.
 */
export function MoreDetails({ summary, filled, fieldNames, children }: Readonly<{
  /** Names the fields inside. */
  summary: string;
  /** One of the fields holds something other than its starting value. */
  filled: boolean;
  /** The server's names of the fields inside. */
  fieldNames: readonly string[];
  children: ReactNode;
}>) {
  const [open, setOpen] = useState(filled);
  useEffect(() => {
    if (filled) {
      setOpen(true);
    }
  }, [filled]);
  return (
    <Disclosure label={tr('More details')} open={open} onToggle={setOpen} hint={summary} fieldNames={fieldNames}>
      {children}
    </Disclosure>
  );
}

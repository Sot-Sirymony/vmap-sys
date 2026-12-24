import { useEffect, useRef } from 'react';
import MuiAlert from '@mui/material/Alert';
import { tr } from '../../i18n/translate';
import { namedFieldMessage, type FormFailure } from '../../utils/formErrors';
import { useFormErrorScope } from './formErrorScope';

type FormErrorProps = {
  /** The reason the window's action failed: a whole failure, or only its text. */
  failure: FormFailure | string | null;
  /** FR-94-33: the request has run for 30 seconds without an answer. */
  slow?: boolean;
};

/** The field of the same window or form that a failed save marked first. */
function firstMarkedControl(box: HTMLElement) {
  return box.closest('form, [role="dialog"]')?.querySelector<HTMLElement>('.field--invalid [aria-invalid="true"]');
}

/** FR-94-14, FR-94-15: the general message, and the field messages that have no field in the form. */
function messagesOf(failure: FormFailure | string, shown: ReadonlySet<string>) {
  if (typeof failure === 'string') {
    return [failure];
  }
  const names = Object.keys(failure.fields);
  if (names.length === 0) {
    return [failure.message];
  }
  const elsewhere = names.filter((name) => !shown.has(name)).map((name) => namedFieldMessage(name, failure.fields[name]));
  return elsewhere.length < names.length ? [tr('Check the marked fields.'), ...elsewhere] : elsewhere;
}

/**
 * V94 (FR-94-12, FR-94-17): the one message box for a failed action in a
 * window. Put it directly above the window's buttons. It is announced, and
 * takes the focus unless the failure marked a field, which then gets it.
 */
export function FormError({ failure, slow = false }: Readonly<FormErrorProps>) {
  const { shown } = useFormErrorScope();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!failure) {
      return undefined;
    }
    // After the closed sections with a marked field have opened (FR-94-16).
    const timer = setTimeout(() => {
      const target = box.current && (firstMarkedControl(box.current) ?? box.current);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: 'nearest' });
    }, 0);
    return () => clearTimeout(timer);
  }, [failure]);

  const messages = failure ? messagesOf(failure, shown) : [];
  const items = typeof failure === 'object' ? failure?.items ?? [] : [];
  if (slow) {
    messages.push(tr('This is taking long. It may still be saved. Check the list before you try again.'));
  }
  if (messages.length === 0) {
    return null;
  }
  return (
    <MuiAlert ref={box} severity={failure ? 'error' : 'warning'} role="alert" tabIndex={-1} className="form-error field-full">
      {[...new Set(messages)].map((message) => <div key={message}>{message}</div>)}
      {items.length > 0 && <ul className="form-error-items">{items.map((item) => <li key={item}>{item}</li>)}</ul>}
    </MuiAlert>
  );
}
